# Chapter 0x06：Linux 启动与系统整合

本章交付包含两套可重复构建的 Linux 实验镜像：

- 40 MiB Ext4：注入一个无 libc、静态链接的 RV64 Linux 用户程序；
- 256 MiB Ext4：Alpine Linux 3.24 Rootfs，预装 GCC、musl-dev、make 和 OpenRC。

所有下载、解包和制作文件系统的操作都不需要 `sudo`。生成物位于
`chapter6/build/`，已被 Git 忽略。

## 启动链与本实验的位置

```text
HERE (Host)
  -> OpenSBI (M-mode)
    -> Linux 6.18.2 (S-mode, Sv39)
      -> BusyBox initramfs 或 Alpine Ext4 Rootfs
        -> 用户程序 (U-mode)
```

HERE 把 Hart ID 放入 `a0`，DTB 地址放入 `a1`。OpenSBI 初始化 M-mode
服务后用 `mret` 进入 Linux；Linux 从 DTB 发现 RAM、PLIC、UART 和
VirtIO-MMIO，并通过 SBI TIME/SRST/DBCN 等扩展请求 M-mode 服务。

## 前置工具

```bash
riscv64-unknown-elf-gcc --version
dtc --version
mkfs.ext4 -V
debugfs -V
curl --version
```

HERE 官方预构建固件下载页：

<https://github.com/here-emulator/here/releases/tag/prebuilt-kernels>

下面假设它保存为 `/tmp/linux-busybox-rv64gc.bin`。也可在命令中通过
`LINUX_IMAGE=/path/to/image` 指定其他固件。

## 实践 1：40 MiB Ext4 与用户程序

### 实现

`chapter6/user_app.c` 是 Chapter 1 康威生命游戏的 Linux 用户态版本：

- 32 x 12 环形边界棋盘；
- 同时演示 glider、lightweight spaceship 和 blinker；
- 连续输出 10 代；
- 直接使用 RISC-V Linux `write(64)` 和 `exit(93)` 系统调用；
- 不依赖 newlib/glibc，因此现有 `riscv64-unknown-elf-gcc` 就能生成 Linux
  可加载的静态 `ET_EXEC`。

`chapter6/user_app.ld` 生成两个 `PT_LOAD` 段，入口为 `0x10000`；
`chapter6/Makefile` 使用 `mkfs.ext4 -d` 直接填充文件系统，避免 loop mount
和 root 权限。

### 构建和启动

```bash
make -C chapter6 user-image dtb inspect-user
make -C chapter6 run-user \
  LINUX_IMAGE=/tmp/linux-busybox-rv64gc.bin
```

进入 BusyBox 后：

```sh
devno=$(cat /sys/block/vda/dev)
major=${devno%:*}
minor=${devno#*:}
mknod /dev/vda b "$major" "$minor" 2>/dev/null || true
mkdir -p /mnt
mount -t ext4 /dev/vda /mnt
/mnt/user_app
echo $?
umount /mnt
```

实际验收结果：

```text
virtio_blk virtio0: [vda] 81920 512-byte logical blocks (40.0 MiB)
Conway's Game of Life - RISC-V Linux
...
Chapter 0x06 user-space demo: PASS
USER_APP_RC=0
```

## 实践 2：256 MiB Alpine Rootfs

### 构建内容

```bash
make -C chapter6 alpine-image
```

`build_alpine.sh` 会：

1. 下载 Alpine 3.24.3 riscv64 Mini Root FS 和同分支 x86_64
   `apk-tools-static`；
2. 校验 Alpine 官方 SHA-256；
3. 从宿主为 riscv64 Rootfs 离线安装 `alpine-base gcc musl-dev make`；
4. 启用 OpenRC 基础服务、串口 `ttyS0` 和实验用空密码 root；
5. 注入 `/root/demo/hello.c` 与 Makefile；
6. 制作 256 MiB Ext4，并把全部 inode 的 UID/GID 修正为 root。

完整 GCC 包超过 190 MiB。为了满足实验指定的 256 MiB 镜像，脚本只删除
普通 C 编译不需要的 LTO 可执行文件和 GCC plugin SDK；预处理、编译、动态/
静态链接和 `make` 均保留。最终 Rootfs 数据约 129 MiB。

Alpine 官方来源：

- <https://dl-cdn.alpinelinux.org/alpine/v3.24/releases/riscv64/>
- <https://dl-cdn.alpinelinux.org/alpine/v3.24/main/x86_64/>

### 使用无 initramfs 固件直接启动

`alpine-image` 同时生成 `chapter6/build/virt-alpine.dtb`，其中内核参数是：

```text
root=/dev/vda rw rootwait console=ttyS0 earlycon=sbi
```

当获得无 initramfs 的 OpenSBI + Linux 固件后，直接运行：

```bash
make -C chapter6 run-alpine \
  LINUX_IMAGE=/path/to/no-initramfs-linux.bin
```

Linux 会把 `/dev/vda` 挂载为 `/`，然后执行 Alpine 的 `/sbin/init`。

### 使用当前官方 BusyBox 固件验收

截至 2026-11-06，HERE `prebuilt-kernels` Release 只有以下资产：

- `linux-busybox-rv64gc.bin`；
- `linux-busybox-rv64gc-with-dtb.bin`；
- `autopoweroff-linux-busybox-rv64gc.bin`。

它们都内置 `/init`，所以即使内核收到 `root=/dev/vda`，仍会先运行
initramfs。其交互 shell 也不是 PID 1，不能从 shell 调用 `switch_root`。
在老师提供无 initramfs 固件之前，可按下面方式完成等价的 Rootfs 和工具链
验收：

```bash
make -C chapter6 run-alpine \
  LINUX_IMAGE=/tmp/linux-busybox-rv64gc.bin
```

在 BusyBox 中执行：

```sh
devno=$(cat /sys/block/vda/dev)
major=${devno%:*}
minor=${devno#*:}
mknod /dev/vda b "$major" "$minor" 2>/dev/null || true

mkdir -p /newroot
mount -t ext4 /dev/vda /newroot
mount -t proc proc /newroot/proc
mount -t sysfs sysfs /newroot/sys
mount -t devtmpfs devtmpfs /newroot/dev
mount -t tmpfs tmpfs /newroot/run

chroot /newroot /bin/sh
```

现在命令已在 Alpine 用户空间中运行：

```sh
cat /etc/alpine-release
gcc --version | head -1
make --version | head -1
cd /root/demo
make clean all
./hello
exit
```

退出 chroot 后应正常卸载，避免 Ext4 journal 在下次启动时恢复：

```sh
sync
umount /newroot/run /newroot/dev /newroot/sys /newroot/proc
umount /newroot
poweroff -f
```

实际验收结果：

```text
virtio_blk virtio0: [vda] 524288 512-byte logical blocks (256 MiB)
3.24.3
gcc (Alpine 15.2.0) 15.2.0
GNU Make 4.4.1
Alpine native GCC on the HERE emulator
machine: riscv64
Chapter 0x06 Alpine native build: PASS
ALPINE_RETEST_RC=0
```

官方固件没有 RTC，Guest 时钟从 Unix epoch 开始，所以 `make` 可能报告宿主
注入源码的时间在未来。它不影响编译结果；如需消除提示，在 Guest 中先运行
`touch /root/demo/Makefile /root/demo/hello.c`。

## 系统整合中发现并修复的问题

Alpine 原生 GCC 会产生密集磁盘读取，暴露了 VirtIO-Block 的宿主短读问题：
异步路径原来只调用一次 `read()`，合法短读被错误地返回为 Guest I/O error。
`src/device/virtio/virtio_block.rs` 现在使用 `read_exact()`，与写路径的
`write_all()` 语义对称。

修复后重复执行 Alpine 原生编译：

```text
Chapter 0x06 Alpine native build: PASS
ALPINE_RETEST_RC=0
No guest or emulator I/O errors found
```

最终镜像卸载后通过 `e2fsck -fn`，Rust 默认配置的 341 项测试全部通过。
