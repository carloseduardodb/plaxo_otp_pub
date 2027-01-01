use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager, Runtime};

use crate::commands::{get_autostart_status, set_autostart};

pub fn create_tray<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, "open", "Abrir", true, None::<&str>)?;
    let autostart = CheckMenuItem::with_id(
        app,
        "autostart",
        "Iniciar com o sistema",
        true,
        get_autostart_status().unwrap_or(false),
        None::<&str>,
    )?;
    let quit = MenuItem::with_id(app, "quit", "Sair", true, None::<&str>)?;
    let menu = Menu::with_items(
        app,
        &[
            &open,
            &PredefinedMenuItem::separator(app)?,
            &autostart,
            &PredefinedMenuItem::separator(app)?,
            &quit,
        ],
    )?;

    // The light silhouette suits Linux panels, and macOS recolors it as a
    // template. Windows taskbars may be light, so they get the full-color icon.
    #[cfg(not(windows))]
    let icon = tauri::include_image!("icons/tray-icon.png");
    #[cfg(windows)]
    let icon = tauri::include_image!("icons/32x32.png");

    TrayIconBuilder::with_id("main")
        .icon(icon)
        .icon_as_template(true)
        .tooltip("Plaxo OTP")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(move |app, event| match event.id().as_ref() {
            "open" => show_window(app),
            "autostart" => toggle_autostart(&autostart),
            "quit" => app.exit(0),
            _ => {}
        })
        // Linux does not report tray clicks; there, the menu is the way in.
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                toggle_window(tray.app_handle());
            }
        })
        .build(app)?;

    Ok(())
}

fn show_window<R: Runtime>(app: &AppHandle<R>) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn toggle_window<R: Runtime>(app: &AppHandle<R>) {
    match app.get_webview_window("main") {
        Some(window) if window.is_visible().unwrap_or(false) => {
            let _ = window.hide();
        }
        _ => show_window(app),
    }
}

fn toggle_autostart<R: Runtime>(item: &CheckMenuItem<R>) {
    let result = get_autostart_status().and_then(|enabled| set_autostart(!enabled));
    if let Err(e) = result {
        tracing::error!("Failed to change autostart: {}", e);
    }
    // The click already flipped the check mark; show what is really in effect.
    let _ = item.set_checked(get_autostart_status().unwrap_or(false));
}
