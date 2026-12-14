use serde::Serialize;

#[derive(Serialize)]
pub struct TouchIdStatus {
    pub available: bool,
    pub enabled: bool,
}

#[cfg(target_os = "macos")]
mod mac_touch_id {
    use std::ffi::{CStr, CString};
    use std::os::raw::{c_char, c_int};

    extern "C" {
        fn sn_touch_id_available() -> c_int;
        fn sn_touch_id_has_secret() -> c_int;
        fn sn_touch_id_save_secret(secret_utf8: *const c_char) -> c_int;
        fn sn_touch_id_read_secret(
            reason_utf8: *const c_char,
            out_buf: *mut c_char,
            out_buf_len: c_int,
        ) -> c_int;
        fn sn_touch_id_clear_secret() -> c_int;
        fn sn_export_html_to_pdf(html_utf8: *const c_char, output_path_utf8: *const c_char) -> c_int;
    }

    pub fn export_pdf(html: &str, output_path: &str) -> Result<(), String> {
        let c_html = CString::new(html).map_err(|_| "Invalid HTML content".to_string())?;
        let c_path =
            CString::new(output_path).map_err(|_| "Invalid output file path".to_string())?;
        let rc = unsafe { sn_export_html_to_pdf(c_html.as_ptr(), c_path.as_ptr()) };
        if rc == 0 {
            Ok(())
        } else {
            Err(format!("Failed to generate PDF on macOS (code {rc})."))
        }
    }

    pub fn status() -> super::TouchIdStatus {
        unsafe {
            super::TouchIdStatus {
                available: sn_touch_id_available() == 1,
                enabled: sn_touch_id_has_secret() == 1,
            }
        }
    }

    pub fn enable(secret: &str) -> Result<(), String> {
        let c_secret = CString::new(secret).map_err(|_| "Invalid secret format".to_string())?;
        let rc = unsafe { sn_touch_id_save_secret(c_secret.as_ptr()) };
        match rc {
            0 => Ok(()),
            -1 => Err("Touch ID is not available or not enrolled on this Mac.".to_string()),
            -2 => Err("Touch ID authentication was cancelled or failed.".to_string()),
            _ => Err("Failed to save Touch ID credential in macOS Keychain.".to_string()),
        }
    }

    pub fn unlock(reason: &str) -> Result<String, String> {
        let c_reason =
            CString::new(reason).unwrap_or_else(|_| CString::new("Unlock SuperNotes Vault").unwrap());
        let mut buf = vec![0u8; 4096];
        let rc = unsafe {
            sn_touch_id_read_secret(
                c_reason.as_ptr(),
                buf.as_mut_ptr() as *mut c_char,
                buf.len() as c_int,
            )
        };
        if rc != 0 {
            buf.fill(0);
            return Err(match rc {
                -1 => "Touch ID is not available on this Mac.".to_string(),
                -2 => "Touch ID authentication was cancelled or failed.".to_string(),
                -3 => "Touch ID unlock is not enabled yet.".to_string(),
                _ => "Failed to read Touch ID credential from macOS Keychain.".to_string(),
            });
        }
        let secret = unsafe { CStr::from_ptr(buf.as_ptr() as *const c_char) }
            .to_string_lossy()
            .into_owned();
        buf.fill(0);
        Ok(secret)
    }

    pub fn disable() -> Result<(), String> {
        let rc = unsafe { sn_touch_id_clear_secret() };
        if rc == 0 {
            Ok(())
        } else {
            Err("Failed to remove Touch ID credential from macOS Keychain.".to_string())
        }
    }
}

#[tauri::command]
fn touch_id_status() -> TouchIdStatus {
    #[cfg(target_os = "macos")]
    {
        mac_touch_id::status()
    }
    #[cfg(not(target_os = "macos"))]
    {
        TouchIdStatus {
            available: false,
            enabled: false,
        }
    }
}

#[tauri::command]
async fn touch_id_enable(secret: String) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        tauri::async_runtime::spawn_blocking(move || mac_touch_id::enable(&secret))
            .await
            .map_err(|e| e.to_string())?
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = secret;
        Err("Touch ID is only supported on macOS.".to_string())
    }
}

#[tauri::command]
async fn touch_id_unlock(reason: Option<String>) -> Result<String, String> {
    #[cfg(target_os = "macos")]
    {
        let msg = reason.unwrap_or_else(|| "Unlock SuperNotes Vault".to_string());
        tauri::async_runtime::spawn_blocking(move || mac_touch_id::unlock(&msg))
            .await
            .map_err(|e| e.to_string())?
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = reason;
        Err("Touch ID is only supported on macOS.".to_string())
    }
}

#[tauri::command]
fn touch_id_disable() -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        mac_touch_id::disable()
    }
    #[cfg(not(target_os = "macos"))]
    {
        Ok(())
    }
}

#[tauri::command]
async fn export_html_to_pdf(html: String, output_path: String) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        tauri::async_runtime::spawn_blocking(move || mac_touch_id::export_pdf(&html, &output_path))
            .await
            .map_err(|e| e.to_string())?
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = (html, output_path);
        Err("Native PDF export command is only used on macOS.".to_string())
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            touch_id_status,
            touch_id_enable,
            touch_id_unlock,
            touch_id_disable,
            export_html_to_pdf
        ])
        .run(tauri::generate_context!())
        .expect("error while running SuperNotes");
}
