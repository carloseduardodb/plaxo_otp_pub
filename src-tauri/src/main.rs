#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod clipboard;
mod commands;
mod crypto;
mod google_drive;
mod otp;
mod qr;
mod state;
mod storage;
mod sync;
mod tray;
mod types;

use tauri::{Emitter, Manager};

use state::AppState;

/// How often the auto-lock timer checks for idleness.
const LOCK_CHECK_INTERVAL_SECS: u64 = 15;

fn main() {
    // Initialize tracing
    tracing_subscriber::fmt()
        .with_env_filter(tracing_subscriber::EnvFilter::from_default_env())
        .init();

    let state = AppState::new();

    tauri::Builder::<tauri::Wry>::new()
        .manage(state)
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                let _ = window.hide();
                api.prevent_close();
            }
        })
        .setup(|app| {
            tray::create_tray(app.handle())?;

            // The app lives in the tray, so an unlocked vault would otherwise
            // stay unlocked for as long as the machine is on.
            let handle = app.handle().clone();
            std::thread::spawn(move || loop {
                std::thread::sleep(std::time::Duration::from_secs(LOCK_CHECK_INTERVAL_SECS));

                let state = handle.state::<AppState>();
                if !state.has_master_password() {
                    continue;
                }

                if state.idle_secs() >= commands::AUTO_LOCK_SECS {
                    state.lock();
                    tracing::info!("Vault auto-locked after inactivity");
                    // Tell the UI to drop back to the password prompt; without
                    // this it would keep rendering stale codes from its own
                    // React state.
                    let _ = handle.emit("vault-locked", ());
                }
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::has_master_password,
            commands::verify_master_password,
            commands::touch_activity,
            commands::lock_vault,
            commands::get_apps,
            commands::add_app,
            commands::edit_app_name,
            commands::delete_app,
            commands::get_codes,
            commands::copy_to_clipboard,
            commands::import_2fas_file,
            commands::decode_qr_from_image,
            commands::decode_qr_from_clipboard,
            commands::set_autostart,
            commands::get_autostart_status,
            commands::reset_master_password,
            commands::google_drive_is_configured,
            commands::google_drive_auth_flow,
            commands::sync_with_google_drive,
            commands::restore_from_google_drive,
            commands::check_google_auth,
            commands::clear_google_auth,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
