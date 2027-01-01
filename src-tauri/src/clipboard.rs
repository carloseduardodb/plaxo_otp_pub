//! Text clipboard.
//!
//! On Linux this goes through GTK instead of `arboard`. Under X11, arboard
//! 3.6.1 advertises `text/plain;charset=utf-8` but refuses requests for it,
//! answering only `UTF8_STRING`. Apps that ask for the former, such as Chrome
//! on Wayland, paste nothing. GTK serves every format it advertises.

use tauri::{AppHandle, Runtime};

use crate::types::{AppError, Result};

fn copy_error(e: impl std::fmt::Display) -> AppError {
    AppError::Io(format!("Failed to copy to clipboard: {}", e))
}

#[cfg(target_os = "linux")]
pub fn write_text<R: Runtime>(app: &AppHandle<R>, text: String) -> Result<()> {
    // GTK may only be used from the main thread.
    app.run_on_main_thread(move || {
        gtk::Clipboard::get(&gtk::gdk::SELECTION_CLIPBOARD).set_text(&text);
    })
    .map_err(copy_error)
}

#[cfg(target_os = "linux")]
pub fn clear_if_unchanged<R: Runtime>(app: &AppHandle<R>, text: String) {
    let _ = app.run_on_main_thread(move || {
        gtk::Clipboard::get(&gtk::gdk::SELECTION_CLIPBOARD).request_text(
            move |clipboard, current| {
                if current == Some(text.as_str()) {
                    clipboard.set_text("");
                    tracing::debug!("Cleared OTP code from clipboard");
                }
            },
        );
    });
}

#[cfg(not(target_os = "linux"))]
pub fn write_text<R: Runtime>(_app: &AppHandle<R>, text: String) -> Result<()> {
    arboard::Clipboard::new()
        .and_then(|mut clipboard| clipboard.set_text(text))
        .map_err(copy_error)
}

#[cfg(not(target_os = "linux"))]
pub fn clear_if_unchanged<R: Runtime>(_app: &AppHandle<R>, text: String) {
    let Ok(mut clipboard) = arboard::Clipboard::new() else {
        return;
    };
    if clipboard.get_text().is_ok_and(|current| current == text) {
        let _ = clipboard.set_text(String::new());
        tracing::debug!("Cleared OTP code from clipboard");
    }
}
