use core::slice;
use std::sync::{
    Arc,
    atomic::{AtomicU8, Ordering},
};

use log::{error, info};
use rand::{TryRngCore, rngs::OsRng};
use tokio::sync::{mpsc, watch};

use crate::{
    device::virtio::{
        config::{VIRTQUEUE_MAX_SIZE, VirtIOFeatureSet, virtio_reserved_feature},
        virtio_device::VirtIODeviceTrait,
        virtio_mmio::{VIRTIO_DEVICE_ID_RNG, VirtIODeviceStatus},
        virtio_queue::{VirtQueue, VirtQueueCompletion, VirtQueueDesc},
    },
    task_spawner::{DeviceTask, TaskSpawner},
};

const VIRTIO_RNG_TASK_CAPACITY: usize = VIRTQUEUE_MAX_SIZE as usize;

#[derive(Clone, Copy)]
struct RngBuffer {
    addr: usize,
    len: usize,
}

struct VirtIORngCompletion {
    queue_completion: VirtQueueCompletion,
    isr: Arc<AtomicU8>,
}

impl VirtIORngCompletion {
    fn complete(self, used_len: u32) {
        // Publishing the used index and then the ISR with Release ordering makes
        // every preceding guest-RAM write visible before PLIC observes the IRQ.
        self.queue_completion.complete(used_len);
        self.isr.fetch_or(1, Ordering::Release);
    }
}

enum VirtIORngAsyncTask {
    Fill {
        buffers: Vec<RngBuffer>,
        completion: VirtIORngCompletion,
    },
    /// The worker is FIFO, so reaching this marker drains all older requests.
    DrainBarrier(std::sync::mpsc::SyncSender<()>),
}

trait EntropySource: Send + 'static {
    fn fill(&mut self, buffer: &mut [u8]) -> Result<(), String>;
}

struct HostEntropy;

impl EntropySource for HostEntropy {
    fn fill(&mut self, buffer: &mut [u8]) -> Result<(), String> {
        OsRng
            .try_fill_bytes(buffer)
            .map_err(|error| error.to_string())
    }
}

struct VirtIORngAsyncWorker<S> {
    receiver: mpsc::Receiver<VirtIORngAsyncTask>,
    source: S,
}

impl<S: EntropySource> VirtIORngAsyncWorker<S> {
    fn new(receiver: mpsc::Receiver<VirtIORngAsyncTask>, source: S) -> Self {
        Self { receiver, source }
    }

    fn run_task(&mut self, task: VirtIORngAsyncTask) {
        // Pair with the doorbell's Release fence before following guest pointers.
        std::sync::atomic::fence(Ordering::Acquire);

        match task {
            VirtIORngAsyncTask::Fill {
                buffers,
                completion,
            } => {
                let mut transferred = 0u32;
                for buffer in buffers {
                    let data =
                        unsafe { slice::from_raw_parts_mut(buffer.addr as *mut u8, buffer.len) };
                    if let Err(message) = self.source.fill(data) {
                        error!("virtio-rng host entropy failure: {message}");
                        break;
                    }
                    transferred += buffer.len as u32;
                }
                completion.complete(transferred);
            }
            VirtIORngAsyncTask::DrainBarrier(ack) => {
                let _ = ack.send(());
            }
        }
    }

    #[cfg(test)]
    fn process_one(&mut self) -> bool {
        match self.receiver.try_recv() {
            Ok(task) => {
                self.run_task(task);
                true
            }
            Err(mpsc::error::TryRecvError::Empty | mpsc::error::TryRecvError::Disconnected) => {
                false
            }
        }
    }
}

impl<S: EntropySource> DeviceTask for VirtIORngAsyncWorker<S> {
    async fn run(mut self, mut cancel: watch::Receiver<bool>) {
        loop {
            let task = tokio::select! {
                _ = cancel.changed() => return,
                task = self.receiver.recv() => match task {
                    Some(task) => task,
                    None => return,
                },
            };

            self.run_task(task);
            if *cancel.borrow() {
                return;
            }
        }
    }
}

pub(crate) struct VirtIORngDevice {
    status: u8,
    isr: Arc<AtomicU8>,
    host_feature: VirtIOFeatureSet,
    guest_feature: VirtIOFeatureSet,
    generation: u32,
    ram_base_raw: usize,
    sender: mpsc::Sender<VirtIORngAsyncTask>,
    queue: VirtQueue,
}

impl VirtIORngDevice {
    fn new(ram_base_raw: *mut u8, sender: mpsc::Sender<VirtIORngAsyncTask>) -> Self {
        info!("build virtio RNG device");
        Self {
            status: 0,
            isr: Arc::new(AtomicU8::new(0)),
            host_feature: virtio_reserved_feature::VERSION_1,
            guest_feature: 0,
            generation: 0,
            ram_base_raw: ram_base_raw as usize,
            sender,
            queue: VirtQueue::new(ram_base_raw, 0),
        }
    }
}

impl VirtIODeviceTrait for VirtIORngDevice {
    fn get_device_id(&self) -> u16 {
        VIRTIO_DEVICE_ID_RNG
    }

    fn status(&mut self) -> &mut u8 {
        &mut self.status
    }

    fn get_generation(&self) -> u32 {
        self.generation
    }

    fn reset(&mut self) {
        let (drain_tx, drain_rx) = std::sync::mpsc::sync_channel(0);
        if self
            .sender
            .blocking_send(VirtIORngAsyncTask::DrainBarrier(drain_tx))
            .is_ok()
        {
            let _ = drain_rx.recv();
        }

        self.status = 0;
        self.guest_feature = 0;
        self.queue.reset();
        self.isr.store(0, Ordering::Release);
    }

    fn isr(&self) -> &AtomicU8 {
        &self.isr
    }

    fn irq_level(&mut self) -> bool {
        self.isr.load(Ordering::Acquire) != 0 && self.queue.interrupts_enabled()
    }

    fn get_host_feature(&self) -> VirtIOFeatureSet {
        self.host_feature
    }

    fn set_feature(&mut self, feature: VirtIOFeatureSet) {
        if feature & virtio_reserved_feature::VERSION_1 == 0
            || self.host_feature & feature != feature
        {
            self.status &= !VirtIODeviceStatus::FEATURES_OK.bits();
        } else {
            self.guest_feature = feature;
        }
    }

    fn set_queue_num(&mut self, num: u32) {
        self.queue.set_queue_num(num);
    }

    fn queue_ready(&self) -> bool {
        self.queue.ready()
    }

    fn queue_select(&self, _idx: u32) {
        // VirtIO RNG defines exactly one request queue.
    }

    fn get_num_of_queue(&self) -> u32 {
        1
    }

    fn set_desc(&mut self, addr: u64) {
        self.queue.set_desc(addr);
    }

    fn set_avail(&mut self, addr: u64) {
        self.queue.set_avail(addr);
    }

    fn set_used(&mut self, addr: u64) {
        self.queue.set_used(addr);
    }

    fn manage_one_request(&mut self) -> bool {
        let Ok(permit) = self.sender.try_reserve() else {
            return false;
        };

        let mut buffers = Vec::new();
        let mut valid = true;
        let mut total_len = 0u32;
        let ram_base_raw = self.ram_base_raw;
        let Some(queue_completion) = self.queue.take_one_request(|desc: &VirtQueueDesc, _| {
            if !desc.is_write_only() {
                valid = false;
                return;
            }
            let Some(new_total) = total_len.checked_add(desc.len) else {
                valid = false;
                return;
            };
            total_len = new_total;
            buffers.push(RngBuffer {
                addr: desc.get_request_package::<u8>(ram_base_raw) as usize,
                len: desc.len as usize,
            });
        }) else {
            return false;
        };

        let completion = VirtIORngCompletion {
            queue_completion,
            isr: self.isr.clone(),
        };
        if !valid || buffers.is_empty() {
            completion.complete(0);
            return true;
        }

        permit.send(VirtIORngAsyncTask::Fill {
            buffers,
            completion,
        });
        true
    }

    fn notify(&mut self, _queue_idx: u32) {
        while self.manage_one_request() {}
    }

    fn read_config(&mut self, _offset: u64, _len: u32) -> u64 {
        // VirtIO RNG has no device-specific configuration space.
        0
    }

    fn write_config(&mut self, _offset: u64, _len: u32, _data: u64) {
        // VirtIO RNG has no device-specific configuration space.
    }
}

pub(crate) struct VirtIORngDeviceBuilder {
    device: VirtIORngDevice,
    receiver: mpsc::Receiver<VirtIORngAsyncTask>,
}

impl VirtIORngDeviceBuilder {
    pub(crate) fn new(ram_base_raw: *mut u8) -> Self {
        let (sender, receiver) = mpsc::channel(VIRTIO_RNG_TASK_CAPACITY);
        Self {
            device: VirtIORngDevice::new(ram_base_raw, sender),
            receiver,
        }
    }

    pub(crate) fn get_and_spawn_task(self, task_spawner: &mut TaskSpawner) -> VirtIORngDevice {
        let Self { device, receiver } = self;
        task_spawner.register(VirtIORngAsyncWorker::new(receiver, HostEntropy));
        device
    }

    #[cfg(test)]
    fn get_with_source<S: EntropySource>(
        self,
        source: S,
    ) -> (VirtIORngDevice, VirtIORngAsyncWorker<S>) {
        let Self { device, receiver } = self;
        (device, VirtIORngAsyncWorker::new(receiver, source))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{
        device::{
            DeviceTrait, PlicDevice,
            virtio::{
                virtio_mmio::{VirtIO_MMIO_Offset, VirtIOMMIO},
                virtio_queue::{
                    VirtQueueAvail, VirtQueueAvailFlag, VirtQueueDesc, VirtQueueDescFlag,
                    VirtQueueUsed, VirtQueueUsedFlag,
                },
            },
        },
        ram::Ram,
        ram_config,
    };
    use std::cell::UnsafeCell;

    struct PatternEntropy(u8);

    impl EntropySource for PatternEntropy {
        fn fill(&mut self, buffer: &mut [u8]) -> Result<(), String> {
            for byte in buffer {
                *byte = self.0;
                self.0 = self.0.wrapping_add(1);
            }
            Ok(())
        }
    }

    #[test]
    fn rng_mmio_device_fills_chained_buffers_and_signals_irq() {
        const QUEUE_NUM: usize = 8;
        let mut ram = Ram::new();
        let ram_base = &mut ram[0] as *mut u8;
        let (device, mut worker) =
            VirtIORngDeviceBuilder::new(ram_base).get_with_source(PatternEntropy(0x40));
        let mut mmio = VirtIOMMIO::new(Box::new(UnsafeCell::new(device)));

        assert_eq!(
            mmio.read_u32(VirtIO_MMIO_Offset::DeviceId as u64).unwrap(),
            VIRTIO_DEVICE_ID_RNG as u32
        );
        mmio.write_u32(VirtIO_MMIO_Offset::Status as u64, 0x0b)
            .unwrap();
        mmio.write_u32(VirtIO_MMIO_Offset::DriverFeaturesSelect as u64, 1)
            .unwrap();
        mmio.write_u32(VirtIO_MMIO_Offset::DriverFeatures as u64, 1)
            .unwrap();
        mmio.write_u32(VirtIO_MMIO_Offset::Status as u64, 0x0f)
            .unwrap();

        let desc_base = 0x8000_2000;
        let avail_base = 0x8000_2100;
        let used_base = 0x8000_2200;
        mmio.write_u32(VirtIO_MMIO_Offset::QueueSelect as u64, 0)
            .unwrap();
        mmio.write_u32(VirtIO_MMIO_Offset::QueueNum as u64, QUEUE_NUM as u32)
            .unwrap();
        mmio.init_queue(desc_base, avail_base, used_base);

        let desc = unsafe {
            slice::from_raw_parts_mut(
                &mut ram[(desc_base - ram_config::BASE_ADDR) as usize] as *mut u8
                    as *mut VirtQueueDesc,
                QUEUE_NUM,
            )
        };
        desc[0].init(
            0x8000_2300,
            32,
            VirtQueueDescFlag::VIRTQ_DESC_F_WRITE | VirtQueueDescFlag::VIRTQ_DESC_F_NEXT,
            1,
        );
        desc[1].init(0x8000_2340, 16, VirtQueueDescFlag::VIRTQ_DESC_F_WRITE, 0);

        let avail = unsafe {
            (&mut ram[(avail_base - ram_config::BASE_ADDR) as usize] as *mut u8
                as *mut VirtQueueAvail)
                .as_mut()
                .unwrap()
        };
        avail.init(VirtQueueAvailFlag::Default);
        VirtQueueAvail::mut_ring(avail as *mut _ as u64, QUEUE_NUM as u32)[0] = 0;
        avail.idx_atomic_add(1);

        let used = unsafe {
            (&mut ram[(used_base - ram_config::BASE_ADDR) as usize] as *mut u8
                as *mut VirtQueueUsed)
                .as_mut()
                .unwrap()
        };
        used.init(VirtQueueUsedFlag::Default);

        mmio.write_u32(VirtIO_MMIO_Offset::QueueNotify as u64, 0)
            .unwrap();
        assert_eq!(used.get_index(), 0);
        assert_eq!(
            mmio.read_u32(VirtIO_MMIO_Offset::InterruptStatus as u64)
                .unwrap(),
            0
        );
        assert!(worker.process_one());

        assert_eq!(used.get_index(), 1);
        assert_eq!(used.ring(QUEUE_NUM as u32)[0].get_id(), 0);
        assert_eq!(used.ring(QUEUE_NUM as u32)[0].get_len(), 48);
        let first_buffer: Vec<_> = (0x2300..0x2300 + 32).map(|idx| ram[idx]).collect();
        let second_buffer: Vec<_> = (0x2340..0x2340 + 16).map(|idx| ram[idx]).collect();
        assert_eq!(first_buffer, (0x40u8..0x60).collect::<Vec<_>>());
        assert_eq!(second_buffer, (0x60u8..0x70).collect::<Vec<_>>());
        assert!(mmio.irq_level());
        mmio.write_u32(VirtIO_MMIO_Offset::InterruptAck as u64, 1)
            .unwrap();
        assert!(!mmio.irq_level());
    }

    #[test]
    fn rng_rejects_driver_read_only_buffer() {
        const QUEUE_NUM: usize = 2;
        let mut ram = Ram::new();
        let ram_base = &mut ram[0] as *mut u8;
        let (mut device, mut worker) =
            VirtIORngDeviceBuilder::new(ram_base).get_with_source(PatternEntropy(1));
        let desc_base = 0x8000_3000;
        let avail_base = 0x8000_3100;
        let used_base = 0x8000_3200;
        device.set_queue_num(QUEUE_NUM as u32);
        device.set_desc(desc_base);
        device.set_avail(avail_base);
        device.set_used(used_base);

        let desc = unsafe {
            (&mut ram[(desc_base - ram_config::BASE_ADDR) as usize] as *mut u8
                as *mut VirtQueueDesc)
                .as_mut()
                .unwrap()
        };
        desc.init(0x8000_3300, 16, VirtQueueDescFlag::empty(), 0);
        let avail = unsafe {
            (&mut ram[(avail_base - ram_config::BASE_ADDR) as usize] as *mut u8
                as *mut VirtQueueAvail)
                .as_mut()
                .unwrap()
        };
        avail.init(VirtQueueAvailFlag::Default);
        VirtQueueAvail::mut_ring(avail as *mut _ as u64, QUEUE_NUM as u32)[0] = 0;
        avail.idx_atomic_add(1);
        let used = unsafe {
            (&mut ram[(used_base - ram_config::BASE_ADDR) as usize] as *mut u8
                as *mut VirtQueueUsed)
                .as_mut()
                .unwrap()
        };
        used.init(VirtQueueUsedFlag::Default);

        device.notify(0);
        assert_eq!(used.get_index(), 1);
        assert_eq!(used.ring(QUEUE_NUM as u32)[0].get_len(), 0);
        assert_eq!(device.isr.load(Ordering::Acquire), 1);
        assert!(!worker.process_one());
    }
}
