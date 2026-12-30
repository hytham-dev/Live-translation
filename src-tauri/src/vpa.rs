//! Headset voice-assistant (VPA) button, best effort on Windows.
//!
//! A Bluetooth headset's assistant button usually sends HFP `AT+BVRA=1`, which Windows'
//! own hands-free stack consumes; no public Windows API forwards it to applications, so
//! that path cannot be captured here. Some headsets and USB dongles instead (or also)
//! report the HID Consumer-page Voice Command usage (`0x0C`/`0xCF`). While the media-key
//! switch is on, this listens for exactly that usage through Raw Input and treats it like
//! the Next Track key. When the headset sends neither, Next Track is the default control.
//! Nothing else is read: registration is the Consumer Control collection only, and only
//! the Voice Command usage is acted on.

#[cfg(windows)]
mod windows_impl {
    use std::sync::Mutex;
    use std::time::Instant;

    use tauri::{AppHandle, Manager};
    use windows_sys::Win32::Devices::HumanInterfaceDevice::{
        HidP_GetUsages, HidP_Input, PHIDP_PREPARSED_DATA,
    };
    use windows_sys::Win32::Foundation::{HWND, LPARAM, LRESULT, WPARAM};
    use windows_sys::Win32::UI::Input::{
        GetRawInputData, GetRawInputDeviceInfoW, RAWINPUT, RAWINPUTDEVICE, RID_INPUT,
        RIDEV_INPUTSINK, RIDI_PREPARSEDDATA, RIM_TYPEHID, RegisterRawInputDevices,
    };
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        CreateWindowExW, DefWindowProcW, DestroyWindow, DispatchMessageW, GWLP_USERDATA,
        GetMessageW, GetWindowLongPtrW, HWND_MESSAGE, MSG, PostMessageW, PostQuitMessage,
        RegisterClassW, SetWindowLongPtrW, TranslateMessage, WM_CLOSE, WM_DESTROY, WM_INPUT,
        WNDCLASSW,
    };

    use crate::hotkeys::Hotkeys;
    use crate::sync::lock;
    use crate::tray::{self, TrayCommand};

    const USAGE_PAGE_CONSUMER: u16 = 0x0C;
    const USAGE_CONSUMER_CONTROL: u16 = 0x01;
    const USAGE_VOICE_COMMAND: u16 = 0xCF;
    const HIDP_STATUS_SUCCESS: i32 = 0x0011_0000;

    /// The running listener: its message-only window, posted `WM_CLOSE` to stop it.
    static LISTENER: Mutex<Option<isize>> = Mutex::new(None);

    /// Start or stop the listener to match the media-key switch. Starting twice is a no-op.
    pub fn sync(app: &AppHandle, enabled: bool) {
        let mut listener = lock(&LISTENER);
        if enabled && listener.is_none() {
            let app = app.clone();
            let (tx, rx) = std::sync::mpsc::channel::<isize>();
            std::thread::spawn(move || run(app, &tx));
            // The window handle, or 0 when registration failed: then nothing is held and
            // the next push tries again.
            if let Ok(hwnd) = rx.recv()
                && hwnd != 0
            {
                *listener = Some(hwnd);
            }
        } else if !enabled && let Some(hwnd) = listener.take() {
            unsafe {
                PostMessageW(hwnd as HWND, WM_CLOSE, 0, 0);
            }
        }
    }

    fn run(app: AppHandle, ready: &std::sync::mpsc::Sender<isize>) {
        unsafe {
            let class_name: Vec<u16> = "LiveTranslationVpa\0".encode_utf16().collect();
            let class = WNDCLASSW {
                lpfnWndProc: Some(wnd_proc),
                lpszClassName: class_name.as_ptr(),
                ..Default::default()
            };
            RegisterClassW(&class);
            let hwnd = CreateWindowExW(
                0,
                class_name.as_ptr(),
                class_name.as_ptr(),
                0,
                0,
                0,
                0,
                0,
                HWND_MESSAGE,
                std::ptr::null_mut(),
                std::ptr::null_mut(),
                std::ptr::null(),
            );
            if hwnd.is_null() {
                let _ = ready.send(0);
                return;
            }
            // The app handle travels with the window; freed on WM_DESTROY.
            SetWindowLongPtrW(hwnd, GWLP_USERDATA, Box::into_raw(Box::new(app)) as isize);
            let device = RAWINPUTDEVICE {
                usUsagePage: USAGE_PAGE_CONSUMER,
                usUsage: USAGE_CONSUMER_CONTROL,
                dwFlags: RIDEV_INPUTSINK,
                hwndTarget: hwnd,
            };
            if RegisterRawInputDevices(
                &device,
                1,
                u32::try_from(std::mem::size_of::<RAWINPUTDEVICE>()).unwrap_or(u32::MAX),
            ) == 0
            {
                tracing::warn!("could not register for headset voice-command input");
                DestroyWindow(hwnd);
                let _ = ready.send(0);
                return;
            }
            let _ = ready.send(hwnd as isize);
            let mut msg = MSG::default();
            while GetMessageW(&mut msg, std::ptr::null_mut(), 0, 0) > 0 {
                TranslateMessage(&msg);
                DispatchMessageW(&msg);
            }
        }
    }

    unsafe extern "system" fn wnd_proc(
        hwnd: HWND,
        message: u32,
        wparam: WPARAM,
        lparam: LPARAM,
    ) -> LRESULT {
        // SAFETY: called by Windows with a live window; the app handle in GWLP_USERDATA
        // was boxed in `run` and is freed only on WM_DESTROY.
        unsafe {
            match message {
                WM_INPUT => {
                    if voice_command_pressed(lparam) {
                        let app = GetWindowLongPtrW(hwnd, GWLP_USERDATA) as *const AppHandle;
                        if !app.is_null() {
                            let app = &*app;
                            // Same debounce and held-check as the Next Track key itself.
                            if app.state::<Hotkeys>().accept_media(Instant::now()) {
                                tray::emit(app, TrayCommand::ToggleSession);
                            }
                        }
                    }
                    0
                }
                WM_CLOSE => {
                    DestroyWindow(hwnd);
                    0
                }
                WM_DESTROY => {
                    let app = GetWindowLongPtrW(hwnd, GWLP_USERDATA) as *mut AppHandle;
                    if !app.is_null() {
                        drop(Box::from_raw(app));
                        SetWindowLongPtrW(hwnd, GWLP_USERDATA, 0);
                    }
                    PostQuitMessage(0);
                    0
                }
                _ => DefWindowProcW(hwnd, message, wparam, lparam),
            }
        }
    }

    /// Whether this raw-input report carries the Voice Command usage.
    unsafe fn voice_command_pressed(lparam: LPARAM) -> bool {
        // SAFETY: lparam is the WM_INPUT handle Windows passed; buffers are sized by the
        // API's own size query before each read.
        unsafe {
            let mut size: u32 = 0;
            GetRawInputData(
                lparam as _,
                RID_INPUT,
                std::ptr::null_mut(),
                &mut size,
                u32::try_from(std::mem::size_of::<
                    windows_sys::Win32::UI::Input::RAWINPUTHEADER,
                >())
                .unwrap_or(u32::MAX),
            );
            if size == 0 {
                return false;
            }
            let mut buffer = vec![0u8; size as usize];
            let read = GetRawInputData(
                lparam as _,
                RID_INPUT,
                buffer.as_mut_ptr().cast(),
                &mut size,
                u32::try_from(std::mem::size_of::<
                    windows_sys::Win32::UI::Input::RAWINPUTHEADER,
                >())
                .unwrap_or(u32::MAX),
            );
            if read == u32::MAX || read == 0 {
                return false;
            }
            let raw = &*(buffer.as_ptr() as *const RAWINPUT);
            if raw.header.dwType != RIM_TYPEHID {
                return false;
            }
            let hid = &raw.data.hid;
            let report_len = hid.dwSizeHid.saturating_mul(hid.dwCount);
            if report_len == 0 {
                return false;
            }
            let report = hid.bRawData.as_ptr() as *mut u8;

            // The device's preparsed data maps report bits to usages; without it a byte scan
            // would guess, so a failure means no press.
            let mut preparsed_size: u32 = 0;
            GetRawInputDeviceInfoW(
                raw.header.hDevice,
                RIDI_PREPARSEDDATA,
                std::ptr::null_mut(),
                &mut preparsed_size,
            );
            if preparsed_size == 0 {
                return false;
            }
            let mut preparsed = vec![0u8; preparsed_size as usize];
            if GetRawInputDeviceInfoW(
                raw.header.hDevice,
                RIDI_PREPARSEDDATA,
                preparsed.as_mut_ptr().cast(),
                &mut preparsed_size,
            ) == u32::MAX
            {
                return false;
            }
            let mut usages = [0u16; 32];
            let mut usage_len: u32 = 32;
            let status = HidP_GetUsages(
                HidP_Input,
                USAGE_PAGE_CONSUMER,
                0,
                usages.as_mut_ptr(),
                &mut usage_len,
                preparsed.as_mut_ptr() as PHIDP_PREPARSED_DATA,
                report,
                report_len,
            );
            status == HIDP_STATUS_SUCCESS
                && usages[..usize::try_from(usage_len).unwrap_or(0)].contains(&USAGE_VOICE_COMMAND)
        }
    }
}

#[cfg(windows)]
pub use windows_impl::sync;

/// Other systems: no VPA capture; the media Next Track key is the control.
#[cfg(not(windows))]
pub fn sync(_app: &tauri::AppHandle, _enabled: bool) {}
