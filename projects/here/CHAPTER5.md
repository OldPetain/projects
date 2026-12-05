# Chapter 0x05：VirtIO-RNG 外设与中断系统

本章实现了可由 Linux 标准 `virtio_rng` 驱动识别的 VirtIO-RNG 设备（Device ID 4）。
设备挂载在第一个 VirtIO-MMIO transport：`0x1000_1000`，使用 PLIC IRQ 1。

## 实现位置

- `src/device/virtio/virtio_rng.rs`：设备状态、Virtqueue 请求解析、异步熵源 worker。
- `src/device/virtio/virtio_queue.rs`：增加设备可写描述符检查。
- `src/board/builder.rs`：构造 RNG 后端并注入统一 `TaskSpawner`。
- `src/lib.rs` / `src/main.rs`：支持无需 backing file 的 `--device=virtio-rng`。
- `dts/virt.dts`：启用 `virtio,mmio` 节点，让 Linux 枚举设备。
- `test_resources/src/virtio_rng_test.c`：裸机 Virtqueue + PLIC + trap 端到端测试。

## 请求与中断时序

1. Guest 协商 `VIRTIO_F_VERSION_1`，配置唯一的 request queue。
2. Guest 提交一个或多个带 `VIRTQ_DESC_F_WRITE` 的缓冲区并敲击 `QueueNotify`。
3. CPU 主线程只解析并投递请求，不执行可能阻塞的宿主随机数读取。
4. `TaskSpawner` 后台 worker 使用宿主 OS 熵源填充 Guest RAM。
5. worker 以 Release 顺序发布 Used Ring，再以 Release 置位 ISR bit 0。
6. PLIC 通过 `irq_level()` 的 Acquire load 观察 ISR，向 CPU 递交外部中断。
7. Guest 读取 Used Ring，向 `InterruptAck` 写 bit 0，并完成 PLIC Claim/Complete。

设备 reset 会向 FIFO worker 投递 drain barrier；只有先前请求全部结束后才清空队列和
ISR，避免异步任务在 reset 后继续访问已归还给 Guest 的描述符缓冲区。

## 裸机验收

```bash
make -C test_resources bin/virtio_rng_test.elf dump/virtio_rng_test.dump
cargo run --release -- test_resources/bin/virtio_rng_test.elf \
  --device=virtio-rng --max-cycles=200000000
```

测试会检查：

- VirtIO magic、MMIO version 和 Device ID 4；
- `VIRTIO_F_VERSION_1` Feature 协商；
- 单描述符和链式描述符的随机数据写入；
- Used Ring 的 `id`、`len` 和单调递增的 `idx`；
- IRQ 1 经 PLIC 到 M-mode trap 的完整链路；
- ISR acknowledge 后中断撤销；
- 连续两次请求获得不同数据。

预期结尾：

```text
device-id=4 irq=2 used=2 bytes=64+64
PASS
```

## Linux 验收

先生成 DTB：

```bash
dtc -I dts -O dtb -o dts/virt.dtb dts/virt.dts
```

使用包含 OpenSBI、Linux 和 BusyBox initramfs 的镜像启动：

```bash
cargo run --release -- /path/to/linux-busybox-rv64gc.bin \
  --dtb=dts/virt.dtb --device=virtio-rng
```

进入 Linux shell 后：

```sh
dmesg | grep -i rng
cat /sys/class/misc/hw_random/rng_available
cat /sys/class/misc/hw_random/rng_current
dd if=/dev/hwrng bs=32 count=1 | od -An -tx1
```

若精简 initramfs 未自动创建设备节点，可先查询设备号再创建：

```sh
cat /sys/class/misc/hw_random/dev
# 使用上一行的 major:minor；常见值为 10:183
mknod /dev/hwrng c 10 183
```

Linux 内核必须启用 `CONFIG_VIRTIO_MMIO`、`CONFIG_HW_RANDOM` 和
`CONFIG_HW_RANDOM_VIRTIO`；缺少相应配置时，MMIO transport 仍可发现设备，但不会生成
`/dev/hwrng`。

### 本次实际验证记录

使用 HERE 官方预构建镜像（OpenSBI 1.5.1、Linux 6.18.2）完成了真实启动验证：

```text
probe of 10001000.virtio_mmio returned 0
probe of virtio0 returned 0
rng_available: virtio_rng.0
rng_current:   virtio_rng.0
/sys/class/misc/hw_random/dev: 10:183
```

创建 `/dev/hwrng` 后连续读取两次 32 字节，获得两组不同数据；关机阶段 Linux 也正常调用
了 `virtio_rng virtio0: shutdown` 和 `virtio-mmio 10001000.virtio_mmio: shutdown`。
