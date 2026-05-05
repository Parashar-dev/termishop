use std::env;
use std::path::PathBuf;

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let proto_files = &[
        "proto/catalog.proto",
        "proto/auth.proto",
        "proto/user.proto",
        "proto/order.proto",
    ];

    let dirs = &["proto"];

    tonic_build::configure()
        .build_server(true)
        .build_client(true)
        .file_descriptor_set_path(
            PathBuf::from(env::var("OUT_DIR").unwrap()).join("descriptor.bin"),
        )
        .compile(proto_files, dirs)?;

    Ok(())
}
