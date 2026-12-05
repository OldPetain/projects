// TODO: Always allow dead code for now, as we want to release the crate while many dead code exists.
#![allow(dead_code)]
// Only Allow dead code in debug mode
// #![cfg_attr(debug_assertions, allow(dead_code))]
#![allow(incomplete_features)]
#![feature(generic_const_exprs)]
#![feature(macro_metavar_expr_concat)]
#![feature(likely_unlikely)]
#![feature(unsafe_cell_access)]

#[cfg(all(feature = "native-cli", target_arch = "wasm32"))]
compile_error!("feature 'native-cli' is not supported on wasm32 targets");

mod clock;
mod cpu;
mod fpu;
mod utils;

#[cfg(feature = "native-cli")]
pub mod gdb;

#[cfg(any(feature = "native-cli", target_arch = "wasm32"))]
pub mod rvdb;

pub mod board;
pub mod byte_io;
pub mod config;
pub mod device;
pub mod isa;
pub mod load;
pub mod ram;
#[cfg(not(target_arch = "wasm32"))]
pub mod task_spawner;

#[cfg(target_arch = "wasm32")]
pub mod wasm_api;

pub use config::ram_config;

use crate::device::virtio::virtio_device::VirtIODeviceEnum;
use std::{path::PathBuf, str::FromStr};

#[derive(Debug, Clone)]
pub struct DeviceConfig {
    pub dev_type: VirtIODeviceEnum,
    /// Backing path for devices that need one (for example VirtIO block).
    pub path: Option<PathBuf>,
}

impl FromStr for DeviceConfig {
    type Err = String;

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        if s == "virtio-rng" {
            return Ok(DeviceConfig {
                dev_type: VirtIODeviceEnum::VirtIORng,
                path: None,
            });
        }

        let (kind, path) = s
            .split_once(':')
            .ok_or("Device requires TYPE:PATH, or use virtio-rng without a path.")?;
        if path.is_empty() {
            return Err("Device path must not be empty.".into());
        }
        let dev_type = match kind {
            "virtio-block" => VirtIODeviceEnum::VirtIOBlock,
            "virtio-network" => VirtIODeviceEnum::VirtIONet,
            other => return Err(format!("Unknown device type: {other}")),
        };
        Ok(DeviceConfig {
            dev_type,
            path: Some(PathBuf::from(path)),
        })
    }
}

#[cfg(test)]
mod device_config_tests {
    use super::*;

    #[test]
    fn parse_rng_without_path() {
        let config: DeviceConfig = "virtio-rng".parse().unwrap();
        assert_eq!(config.dev_type, VirtIODeviceEnum::VirtIORng);
        assert_eq!(config.path, None);
    }

    #[test]
    fn parse_block_with_path() {
        let config: DeviceConfig = "virtio-block:tmp/disk.img".parse().unwrap();
        assert_eq!(config.dev_type, VirtIODeviceEnum::VirtIOBlock);
        assert_eq!(config.path, Some(PathBuf::from("tmp/disk.img")));
    }

    #[test]
    fn reject_rng_path_and_missing_block_path() {
        assert!("virtio-rng:unused".parse::<DeviceConfig>().is_err());
        assert!("virtio-block".parse::<DeviceConfig>().is_err());
        assert!("virtio-block:".parse::<DeviceConfig>().is_err());
    }
}
