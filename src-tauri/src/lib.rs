//! Live Translation & Subtitles — the Tauri core behind the operator window and the caption
//! overlay.
//!
//! Captures a microphone, Windows system audio or one application's audio and turns it into
//! captions with the engine the operator chose: Google Gemini, OpenAI or Mistral over a
//! WebSocket, Whisper locally on the CPU, or the bundled keyless demonstration. The captions
//! reach the operator's transcript and a transparent, always-on-top, click-through overlay.

mod atomic_file;
mod audio;
mod awake;
// Compiled in for the tests that keep the handler, the generated permissions and the two
// capability files in step; `build.rs` reads the same file to generate the permissions.
mod caption_log;
mod cli;
pub mod command_names;
mod commands;
mod deepl;
mod echo;
mod errors;
mod export;
mod gemini;
mod glossary;
mod history;
mod hotkeys;
mod lifecycle;
mod lmstudio;
mod mistral;
mod ondevice;
mod openai;
mod overlay;
mod placement;
mod qwen;
mod realtime;
mod recovery;
mod secrets;
mod session;
mod support;
mod sync;
mod textscale;
mod timing;
mod tray;
mod types;
mod update;
mod vpa;
mod whisper;
mod window_fit;
mod zoom;

use tauri::{Emitter, Manager};
use tracing_subscriber::prelude::*;

use lifecycle::{ACK_TIMEOUT, CloseGuard, OPERATOR_LABEL, OnClose, show_operator_window};
use overlay::OVERLAY_LABEL;
use session::SessionManager;
use tray::TrayMenu;
use types::events;

/// Fail loudly and legibly if the WebView2 Runtime is absent, instead of launching into
/// nothing.
///
/// A packaged desktop app must not silently fail when the runtime is missing: the MSIX
/// package deliberately does not declare WebView2 as a package dependency (declaring it is
/// known to be unreliable), and the release build is a `windows` subsystem binary, so an
/// unexplained exit is all the user would otherwise see. Windows 11 ships the Evergreen
/// Runtime and Windows 10 has had it through Edge for years, so this is a last-resort path.
/// See gate 9 in `docs/microsoft-store.md`.
fn assert_webview_runtime() {
    let Err(error) = tauri::webview_version() else {
        return;
    };
    tracing::error!("WebView2 runtime unavailable: {error}");

    #[cfg(windows)]
    {
        use windows_sys::Win32::UI::WindowsAndMessaging::{MB_ICONERROR, MB_OK, MessageBoxW};

        // Win32 wants NUL-terminated UTF-16.
        fn wide(text: &str) -> Vec<u16> {
            text.encode_utf16().chain(std::iter::once(0)).collect()
        }

        let text = wide(
            "Live Translation & Subtitles needs the Microsoft Edge WebView2 Runtime, which is \
             not installed on this PC.\n\nInstall it from \
             https://developer.microsoft.com/microsoft-edge/webview2/ and start the app again.",
        );
        let caption = wide("Live Translation & Subtitles");
        // SAFETY: both buffers are NUL-terminated and outlive this modal, synchronous call.
        unsafe {
            MessageBoxW(
                std::ptr::null_mut(),
                text.as_ptr(),
                caption.as_ptr(),
                MB_ICONERROR | MB_OK,
            );
        }
    }

    std::process::exit(1);
}

/// What is logged when `RUST_LOG` is not set: the app's own information, and warnings from the
/// rest. Linux's PulseAudio client reports every connection it closes as an error ("Reactor
/// error: Client disconnected"), and cpal opens one for each device list, which the presence
/// checks make every few seconds of a session. A server that really goes away is reported by
/// the capture itself, so that line is left out.
const DEFAULT_LOG_FILTER: &str = "live_translation_lib=info,warn,pulseaudio::client::reactor=off";

/// Crates that, at debug and trace, log the WebSocket handshake whole — OpenAI's and Mistral's
/// `Authorization: Bearer` key included.
const HANDSHAKE_LOGGERS: [&str; 2] = ["tungstenite", "tokio_tungstenite"];

/// Whether an event may be written at all, whatever `RUST_LOG` asks for. Someone asked to run
/// with `RUST_LOG=trace` and send the log would otherwise be sending their provider key. A cap
/// after the filter rather than an `EnvFilter` directive: a more specific target in `RUST_LOG`,
/// `tungstenite::handshake=trace`, outranks any directive added for the crate as a whole.
fn may_log(target: &str, level: tracing::Level) -> bool {
    level <= tracing::Level::INFO
        || !HANDSHAKE_LOGGERS.iter().any(|krate| {
            target
                .strip_prefix(krate)
                .is_some_and(|rest| rest.is_empty() || rest.starts_with("::"))
        })
}

/// The WebKitGTK variable that turns off its accelerated compositing.
#[cfg(target_os = "linux")]
pub(crate) const WEBKIT_COMPOSITING_VAR: &str = "WEBKIT_DISABLE_COMPOSITING_MODE";

/// Linux: render every page without WebKitGTK's accelerated compositing, unless the user has
/// set the variable themselves. With it, the overlay's captions are drawn on a composited layer
/// whose alpha comes out as zero, so a transparent window shows nothing at all: seen on Ubuntu
/// 24.04 (GNOME, X11, WebKitGTK 2.52) without a graphics processor (docs/linux.md). The
/// operator window loses nothing it needs: it has no animation heavy enough to want the GPU.
///
/// Setting the variable from here is too late: WebKit has already read it by the time `run`
/// starts, and the overlay stayed blank although its web processes inherited it. So the app
/// starts itself again, once, with the variable in its environment: `exec` replaces this
/// process, keeping its id and arguments, before any window or thread exists. If that fails,
/// the app carries on as it is.
#[cfg(target_os = "linux")]
fn restart_without_webkit_compositing() {
    use std::os::unix::process::CommandExt;

    if std::env::var_os(WEBKIT_COMPOSITING_VAR).is_some() {
        return;
    }
    let Ok(exe) = std::env::current_exe() else {
        return;
    };
    let mut args = std::env::args_os();
    let mut command = std::process::Command::new(exe);
    if let Some(arg0) = args.next() {
        command.arg0(arg0);
    }
    let error = command.args(args).env(WEBKIT_COMPOSITING_VAR, "1").exec();
    eprintln!("could not restart with {WEBKIT_COMPOSITING_VAR}=1: {error}");
}

pub fn run() {
    #[cfg(target_os = "linux")]
    restart_without_webkit_compositing();

    // Load .env for development (GEMINI_API_KEY etc.); ignored if absent. Debug builds only:
    // `dotenv` searches the working directory and every parent, and an installed app should
    // not pick up whatever `.env` happens to sit above wherever it was launched from.
    #[cfg(debug_assertions)]
    let _ = dotenvy::dotenv();

    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| DEFAULT_LOG_FILTER.into()),
        )
        .finish()
        .with(tracing_subscriber::filter::filter_fn(|event| {
            may_log(event.target(), *event.level())
        }))
        .init();

    assert_webview_runtime();

    // `--toggle`/`--start`/`--stop` (`cli.rs`). Parsed before the builder so a cold
    // `--stop` can leave during setup, and a cold `--start`/`--toggle` can pend until the
    // operator window asks for it.
    let cli_command = cli::parse(
        std::env::args_os()
            .map(|arg| arg.to_string_lossy().into_owned())
            .collect::<Vec<_>>()
            .iter()
            .map(String::as_str),
    );
    let builder = tauri::Builder::default();
    // First in the chain, as the plugin requires. A second launch must reach the running
    // instance: two processes would fight over the same capture devices, and the operator
    // would be looking at a window whose Stop button controls nothing.
    //
    // Not in the App Sandbox (the Mac App Store build): on macOS the plugin listens on a socket
    // in `/tmp`, which the sandbox refuses, so it only logged an error at every start. There,
    // Launch Services already keeps one instance per app: opening it again from Finder, the
    // Dock or Spotlight activates the running one, and `lifecycle::on_run_event` brings its
    // window back. Only `open -n` or starting the executable directly makes a second.
    let builder = if support::app_store_build() {
        builder
    } else {
        builder.plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
            // A command flag is carried out where it stands, window unraised; a plain
            // relaunch raises the window, as before.
            match cli::parse(argv.iter().map(String::as_str)) {
                Some(command) => tray::emit(app, command.tray_command()),
                None => show_operator_window(app),
            }
        }))
    };
    let model_cache = whisper::ModelCache::default();
    builder
        .manage(SessionManager::new(model_cache.clone()))
        .manage(model_cache)
        .manage(whisper::models::ModelManager::default())
        .manage(CloseGuard::default())
        .manage(TrayMenu::default())
        .manage(zoom::ZoomCaptions::default())
        .manage(echo::EchoGuard::default())
        .manage(update::Updates::default())
        .manage(hotkeys::Hotkeys::default())
        .manage(cli::PendingCliCommand::new(cli_command))
        // Registers nothing by itself: the opt-in system-wide keys are asked for by
        // `hotkeys::set_global_shortcuts`, and no window is granted the plugin's own commands.
        .plugin(hotkeys::plugin())
        .invoke_handler(tauri::generate_handler![
            commands::list_microphones,
            commands::list_outputs,
            commands::list_applications,
            commands::has_api_key,
            commands::set_api_key,
            commands::clear_api_key,
            commands::ondevice_readiness,
            commands::whisper_cpu_support,
            commands::whisper_models,
            commands::download_whisper_model,
            commands::cancel_whisper_download,
            commands::remove_whisper_model,
            commands::discard_whisper_pending,
            commands::start_session,
            commands::stop_session,
            commands::pause_session,
            commands::switch_source_engine,
            commands::start_audio_test,
            commands::stop_audio_test,
            commands::set_overlay_click_through,
            commands::show_overlay,
            placement::get_overlay_placement,
            placement::set_overlay_placement,
            placement::display_layout,
            placement::recover_overlay_placement,
            commands::report_overlay_state,
            commands::start_overlay_drag,
            placement::nudge_overlay,
            placement::snap_overlay_to_bottom,
            placement::undo_overlay_move,
            commands::save_transcript,
            commands::export_transcripts,
            commands::text_scale_factor,
            recovery::write_recovery,
            recovery::read_recovery,
            recovery::clear_recovery,
            history::write_history,
            history::append_history,
            history::list_history,
            history::delete_history,
            history::delete_histories,
            history::rename_history,
            caption_log::append_caption_log,
            lifecycle::ack_close,
            lifecycle::set_close_guard,
            lifecycle::set_close_to_tray,
            lifecycle::hide_to_tray,
            lifecycle::show_operator,
            lifecycle::confirm_close,
            tray::set_tray_state,
            support::open_support_page,
            support::support_link_allowed,
            zoom::start_zoom_captions,
            zoom::stop_zoom_captions,
            zoom::send_zoom_test_caption,
            zoom::zoom_captions_status,
            zoom::open_zoom_guide,
            update::update_status,
            update::check_for_update,
            update::set_update_checks,
            update::skip_update_version,
            update::open_release_page,
            hotkeys::set_global_shortcuts,
            cli::take_pending_cli_command,
        ])
        .on_window_event(|window, event| {
            match event {
                tauri::WindowEvent::CloseRequested { api, .. } => {
                    match window
                        .state::<CloseGuard>()
                        .on_close_requested(window.label())
                    {
                        OnClose::Close => return,
                        // As Hide overlay would: the session and its captions carry on, and
                        // the window keeps its place for Show overlay. The front-end is told,
                        // so its toggle and the tray offer Show rather than a Hide that would
                        // take one wasted click (B3).
                        OnClose::Hide => {
                            api.prevent_close();
                            match window.hide() {
                                Ok(()) => {
                                    let _ = window.emit(
                                        events::OVERLAY_STATE,
                                        overlay::OverlayState::hidden(),
                                    );
                                }
                                Err(error) => {
                                    tracing::warn!("could not hide the overlay: {error}");
                                }
                            }
                            return;
                        }
                        // The operator window, while the front-end says there is something
                        // to lose.
                        OnClose::Ask => {}
                    }
                    api.prevent_close();
                    let attempt = window.state::<CloseGuard>().begin_attempt();
                    // Broadcast, like every other core event: the front-end's `listen`
                    // registers against `EventTarget::Any`, which a labeled `emit_to` would
                    // filter straight back out.
                    let _ = window.emit(events::CLOSE_REQUESTED, ());

                    // …and make sure the window still closes if nothing answers. Without this
                    // a renderer that wedged while the transcript was unsaved would leave the
                    // operator with a window that only Task Manager can shut.
                    let window = window.clone();
                    tauri::async_runtime::spawn(async move {
                        tokio::time::sleep(ACK_TIMEOUT).await;
                        let guard = window.state::<CloseGuard>();
                        if guard.acknowledged(attempt) {
                            return;
                        }
                        tracing::warn!(
                            "front-end did not acknowledge close attempt {attempt}; closing anyway"
                        );
                        guard.release();
                        let _ = window.close();
                    });
                }
                // The overlay is undecorated, always-on-top and absent from the taskbar, so
                // outliving the operator window would leave a caption layer floating over
                // everything with nothing left that can dismiss it. Hiding to the tray does
                // not come through here: that window is hidden, never destroyed.
                tauri::WindowEvent::Destroyed if window.label() == OPERATOR_LABEL => {
                    window.app_handle().exit(0);
                }
                _ => {}
            }
        })
        .setup(move |app| {
            // `--stop` with nothing running: this launch is the first instance (a second
            // launch forwards to the running one and exits inside the plugin, before
            // setup), so there is no session to stop and no app was asked for.
            if cli_command == Some(cli::CliCommand::Stop) {
                app.handle().exit(0);
                return Ok(());
            }
            #[cfg(target_os = "macos")]
            lifecycle::install_app_menu(app)?;
            audio::devices::watch(app.handle().clone());
            // Before anything else: once a session is live, the tray is the only surface that
            // can stop it with the window hidden.
            tray::init(app.handle())?;
            // A small display would otherwise leave the title bar and controls off screen.
            window_fit::fit_operator_window(app.handle());

            // Make the overlay click-through from the start so it floats over slides
            // without ever stealing a click. Toggle via `set_overlay_click_through`.
            if let Some(window) = app.get_webview_window(OVERLAY_LABEL) {
                // At the bottom of the primary display until a remembered placement replaces it.
                if let Err(error) = placement::place_new_overlay(app.handle()) {
                    tracing::warn!("could not place the overlay at the bottom: {error}");
                }
                let _ = window.set_ignore_cursor_events(true);
                overlay::set_no_activate(&window, true);
                overlay::raise(&window);
            }
            // Other topmost windows (Zoom, Teams, a slideshow) jump above the overlay when
            // they are activated, so keep re-raising it for as long as the app runs.
            overlay::spawn_topmost_keeper(app.handle());
            // Unplugging the display the overlay sits on would otherwise strand the captions
            // where nobody can see or reach them. See `placement`.
            placement::spawn_display_watcher(app.handle());

            // Windows' accessibility text size does not reach WebView2 content on its own,
            // so the core reads it and the operator window applies it. See `textscale`.
            textscale::watch(app.handle());
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building the Live Translation app")
        .run(|app, event| {
            if let tauri::RunEvent::Exit = event {
                hotkeys::release(app);
                let manager = app.state::<SessionManager>();
                manager.discard_local_pending();
                if manager.is_active() {
                    let _ = tauri::async_runtime::block_on(tokio::time::timeout(
                        std::time::Duration::from_secs(2),
                        manager.stop(app),
                    ));
                }
                app.state::<whisper::ModelCache>().clear();
                whisper::end_all_helpers();
                awake::release();
            }
            lifecycle::on_run_event(app, &event);
        });
}

#[cfg(test)]
mod tests {
    use tracing::Level;

    use super::may_log;

    #[test]
    fn the_default_log_filter_parses_and_leaves_out_pulseaudio_disconnects() {
        let filter: tracing_subscriber::EnvFilter = super::DEFAULT_LOG_FILTER.parse().unwrap();
        assert!(
            filter
                .to_string()
                .contains("pulseaudio::client::reactor=off")
        );
    }

    /// tungstenite traces the request it sends, headers and all, from
    /// `tungstenite::handshake::client`.
    #[test]
    fn the_websocket_handshake_is_never_logged_below_info() {
        for target in [
            "tungstenite",
            "tungstenite::handshake::client",
            "tokio_tungstenite",
            "tokio_tungstenite::compat",
        ] {
            assert!(!may_log(target, Level::TRACE), "{target}");
            assert!(!may_log(target, Level::DEBUG), "{target}");
            assert!(may_log(target, Level::INFO), "{target}");
            assert!(may_log(target, Level::WARN), "{target}");
        }
    }

    #[test]
    fn everything_else_is_left_to_the_filter() {
        for target in [
            "live_translation_lib::realtime::socket",
            "reqwest::connect",
            "tungstenite_lookalike",
        ] {
            assert!(may_log(target, Level::TRACE), "{target}");
        }
    }
}
