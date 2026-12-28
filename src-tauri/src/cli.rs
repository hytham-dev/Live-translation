//! Command-line control: `--toggle`, `--start` and `--stop`.
//!
//! A second launch never opens a second app (`tauri-plugin-single-instance`): its arguments
//! reach the running instance, which carries the command out through the same tray-command
//! path as the headset Next Track key, so consent and readiness checks still apply and the
//! window is not raised. A first launch with `--start` or `--toggle` keeps the command
//! pending until the operator window has loaded and asks for it, by which time the setup it
//! starts is the one the window shows. A first launch with `--stop` has nothing to stop:
//! `lib.rs` exits during setup instead of opening an app nobody asked for.

use std::sync::Mutex;

use crate::sync::lock;
use crate::tray::TrayCommand;

/// What the command line asked for, if anything.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CliCommand {
    Toggle,
    Start,
    Stop,
}

impl CliCommand {
    /// The tray command that carries this out in the operator window.
    pub fn tray_command(self) -> TrayCommand {
        match self {
            Self::Toggle => TrayCommand::ToggleSession,
            Self::Start => TrayCommand::StartSession,
            Self::Stop => TrayCommand::StopSession,
        }
    }
}

/// The first recognised argument wins; anything else (the executable's own path, flags other
/// tools add) is ignored, so a plain relaunch still just raises the window.
pub fn parse<'a>(args: impl IntoIterator<Item = &'a str>) -> Option<CliCommand> {
    args.into_iter().find_map(|arg| match arg {
        "--toggle" => Some(CliCommand::Toggle),
        "--start" => Some(CliCommand::Start),
        "--stop" => Some(CliCommand::Stop),
        _ => None,
    })
}

/// A `--start`/`--toggle` from the launch that opened the app, held until the operator
/// window is ready to act on it. Taken once: a window reload must not start a second session.
#[derive(Default)]
pub struct PendingCliCommand(Mutex<Option<TrayCommand>>);

impl PendingCliCommand {
    pub fn new(command: Option<CliCommand>) -> Self {
        Self(Mutex::new(match command {
            // Stop never pends: with no instance running it exits in setup, and with one
            // running it arrives through the single-instance callback instead.
            Some(CliCommand::Stop) | None => None,
            Some(command) => Some(command.tray_command()),
        }))
    }
}

/// The pending launch command, if any. Operator-only: starting a session is the operator
/// window's business, like Start itself.
#[tauri::command]
#[expect(
    clippy::needless_pass_by_value,
    reason = "Tauri commands receive their arguments by value"
)]
pub fn take_pending_cli_command(
    pending: tauri::State<'_, PendingCliCommand>,
) -> Option<TrayCommand> {
    lock(&pending.0).take()
}

#[cfg(test)]
mod tests {
    use super::{CliCommand, PendingCliCommand, parse};
    use crate::sync::lock;
    use crate::tray::TrayCommand;

    #[test]
    fn each_flag_parses_and_a_plain_launch_does_not() {
        assert_eq!(
            parse(["live-translation.exe", "--toggle"]),
            Some(CliCommand::Toggle)
        );
        assert_eq!(
            parse(["live-translation.exe", "--start"]),
            Some(CliCommand::Start)
        );
        assert_eq!(
            parse(["live-translation.exe", "--stop"]),
            Some(CliCommand::Stop)
        );
        assert_eq!(parse(["live-translation.exe"]), None);
        assert_eq!(parse(["live-translation.exe", "--unknown"]), None);
    }

    #[test]
    fn the_first_recognised_flag_wins() {
        assert_eq!(parse(["app", "--stop", "--start"]), Some(CliCommand::Stop));
    }

    #[test]
    fn only_start_and_toggle_pend_for_the_window() {
        assert!(matches!(
            *lock(&PendingCliCommand::new(Some(CliCommand::Start)).0),
            Some(TrayCommand::StartSession)
        ));
        assert!(matches!(
            *lock(&PendingCliCommand::new(Some(CliCommand::Toggle)).0),
            Some(TrayCommand::ToggleSession)
        ));
        assert!(lock(&PendingCliCommand::new(Some(CliCommand::Stop)).0).is_none());
        assert!(lock(&PendingCliCommand::new(None).0).is_none());
    }
}
