use std::env;
use std::path::PathBuf;
use std::process::Command;

fn main() {
    let target_os = env::var("CARGO_CFG_TARGET_OS").unwrap_or_default();
    if target_os == "macos" {
        println!("cargo:rerun-if-changed=src/touch_id.m");
        println!("cargo:rerun-if-changed=src/macos_pdf.m");
        let out_dir = PathBuf::from(env::var("OUT_DIR").expect("OUT_DIR missing"));
        let touch_obj = out_dir.join("touch_id.o");
        let pdf_obj = out_dir.join("macos_pdf.o");
        let lib_path = out_dir.join("libmacos_native.a");

        for (src, obj) in [("src/touch_id.m", &touch_obj), ("src/macos_pdf.m", &pdf_obj)] {
            let status = Command::new("clang")
                .args(["-c", src, "-fobjc-arc", "-O2", "-o"])
                .arg(obj)
                .status()
                .expect("Failed to invoke clang");
            assert!(status.success(), "clang failed to compile {src}");
        }

        let ar_status = Command::new("ar")
            .args(["rcs"])
            .arg(&lib_path)
            .arg(&touch_obj)
            .arg(&pdf_obj)
            .status()
            .expect("Failed to invoke ar for libmacos_native.a");
        assert!(ar_status.success(), "ar failed to archive libmacos_native.a");

        println!("cargo:rustc-link-search=native={}", out_dir.display());
        println!("cargo:rustc-link-lib=static=macos_native");
        println!("cargo:rustc-link-lib=framework=LocalAuthentication");
        println!("cargo:rustc-link-lib=framework=Security");
        println!("cargo:rustc-link-lib=framework=Foundation");
        println!("cargo:rustc-link-lib=framework=WebKit");
        println!("cargo:rustc-link-lib=framework=AppKit");
    }

    tauri_build::build();
}
