use std::env;
use std::path::PathBuf;
use std::process::Command;

fn main() {
    let target_os = env::var("CARGO_CFG_TARGET_OS").unwrap_or_default();
    if target_os == "macos" {
        println!("cargo:rerun-if-changed=src/touch_id.m");
        let out_dir = PathBuf::from(env::var("OUT_DIR").expect("OUT_DIR missing"));
        let obj_path = out_dir.join("touch_id.o");
        let lib_path = out_dir.join("libtouch_id.a");

        let status = Command::new("clang")
            .args(["-c", "src/touch_id.m", "-fobjc-arc", "-O2", "-o"])
            .arg(&obj_path)
            .status()
            .expect("Failed to invoke clang for touch_id.m");
        assert!(status.success(), "clang failed to compile src/touch_id.m");

        let ar_status = Command::new("ar")
            .args(["rcs"])
            .arg(&lib_path)
            .arg(&obj_path)
            .status()
            .expect("Failed to invoke ar for libtouch_id.a");
        assert!(ar_status.success(), "ar failed to archive libtouch_id.a");

        println!("cargo:rustc-link-search=native={}", out_dir.display());
        println!("cargo:rustc-link-lib=static=touch_id");
        println!("cargo:rustc-link-lib=framework=LocalAuthentication");
        println!("cargo:rustc-link-lib=framework=Security");
        println!("cargo:rustc-link-lib=framework=Foundation");
    }

    tauri_build::build();
}
