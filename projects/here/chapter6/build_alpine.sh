#!/bin/sh
set -eu

ALPINE_BRANCH=${ALPINE_BRANCH:-v3.24}
ALPINE_VERSION=${ALPINE_VERSION:-3.24.3}
APK_TOOLS_VERSION=${APK_TOOLS_VERSION:-3.0.9-r0}
ALPINE_MIRROR=${ALPINE_MIRROR:-https://dl-cdn.alpinelinux.org/alpine}

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
OUTPUT_IMAGE=${1:-"$SCRIPT_DIR/build/alpine_rootfs.img"}
CACHE_DIR="$SCRIPT_DIR/build/downloads"

ROOTFS_NAME="alpine-minirootfs-$ALPINE_VERSION-riscv64.tar.gz"
ROOTFS_URL="$ALPINE_MIRROR/$ALPINE_BRANCH/releases/riscv64/$ROOTFS_NAME"
APK_NAME="apk-tools-static-$APK_TOOLS_VERSION.apk"
APK_URL="$ALPINE_MIRROR/$ALPINE_BRANCH/main/x86_64/$APK_NAME"

mkdir -p "$CACHE_DIR" "$(dirname -- "$OUTPUT_IMAGE")"

download() {
    url=$1
    destination=$2
    if [ ! -s "$destination" ]; then
        echo "Downloading $url"
        curl -fL --retry 3 --output "$destination.part" "$url"
        mv "$destination.part" "$destination"
    fi
}

download "$ROOTFS_URL" "$CACHE_DIR/$ROOTFS_NAME"
download "$ROOTFS_URL.sha256" "$CACHE_DIR/$ROOTFS_NAME.sha256"
download "$APK_URL" "$CACHE_DIR/$APK_NAME"

(
    cd "$CACHE_DIR"
    sha256sum -c "$ROOTFS_NAME.sha256"
)

WORK_DIR=$(mktemp -d "${TMPDIR:-/tmp}/here-ch6-alpine.XXXXXX")
ROOT_DIR="$WORK_DIR/rootfs"
APK_DIR="$WORK_DIR/apk-tools"
mkdir -p "$ROOT_DIR" "$APK_DIR"

cleanup() {
    rm -rf "$WORK_DIR"
}
trap cleanup EXIT HUP INT TERM

tar -xzf "$CACHE_DIR/$ROOTFS_NAME" -C "$ROOT_DIR"
tar -xzf "$CACHE_DIR/$APK_NAME" -C "$APK_DIR" sbin/apk.static

"$APK_DIR/sbin/apk.static" \
    --root "$ROOT_DIR" \
    --arch riscv64 \
    --no-scripts \
    --no-cache \
    add alpine-base gcc musl-dev make

# A 256 MiB teaching image has no room for GCC's optional LTO executables and
# compiler-plugin SDK.  Normal C preprocessing, compilation, dynamic/static
# linking and make remain available.
set -- "$ROOT_DIR"/usr/lib/gcc/riscv64-alpine-linux-musl/*
if [ "$#" -ne 1 ] || [ ! -d "$1" ]; then
    echo "error: expected exactly one installed GCC version directory" >&2
    exit 1
fi
GCC_VERSION=$(basename -- "$1")
GCC_VERSION_DIR=$1
GCC_EXEC_DIR="$ROOT_DIR/usr/libexec/gcc/riscv64-alpine-linux-musl/$GCC_VERSION"
test -d "$GCC_VERSION_DIR/plugin/include"
test -f "$GCC_EXEC_DIR/lto1"
test -f "$ROOT_DIR/usr/bin/lto-dump"
rm -rf "$GCC_VERSION_DIR/plugin/include"
rm -f "$GCC_EXEC_DIR/lto1" "$ROOT_DIR/usr/bin/lto-dump"

# Make the Mini Root FS usable as a serial-console system rather than only as
# a container root.  Passwordless root is intentional for this local lab image.
sed -i \
    -e 's/^tty[1-6]/#&/' \
    -e 's/^#ttyS0/ttyS0/' \
    "$ROOT_DIR/etc/inittab"
sed -i 's/^root:[^:]*:/root::/' "$ROOT_DIR/etc/shadow"
printf '%s\n' here-alpine > "$ROOT_DIR/etc/hostname"

for service in devfs procfs sysfs dmesg mdev; do
    ln -sf "/etc/init.d/$service" "$ROOT_DIR/etc/runlevels/sysinit/$service"
done
for service in bootmisc hostname sysctl; do
    ln -sf "/etc/init.d/$service" "$ROOT_DIR/etc/runlevels/boot/$service"
done

mkdir -p "$ROOT_DIR/root/demo"
install -m 0644 "$SCRIPT_DIR/alpine_demo.c" "$ROOT_DIR/root/demo/hello.c"
install -m 0644 "$SCRIPT_DIR/alpine_demo.mk" "$ROOT_DIR/root/demo/Makefile"
cat > "$ROOT_DIR/root/README.chapter6" <<'EOF'
Chapter 0x06 native compiler check:

    cd /root/demo
    make clean all
    ./hello

LTO and the GCC plugin SDK were removed only to keep this teaching rootfs in a
256 MiB Ext4 image.  Ordinary C compilation and linking are supported.
EOF

used_kib=$(du -sk "$ROOT_DIR" | awk '{print $1}')
if [ "$used_kib" -gt 220000 ]; then
    echo "error: rootfs uses ${used_kib} KiB; it will not safely fit in 256 MiB" >&2
    exit 1
fi

# mke2fs -d runs as the unprivileged host user and must be able to read every
# source file.  Some busybox-suid metadata files intentionally lack that bit;
# the eventual owner is root, so granting only owner-read is appropriate.
chmod -R u+rX "$ROOT_DIR"

truncate -s 256M "$OUTPUT_IMAGE"
mkfs.ext4 -F -q -L HERE_ALPINE -d "$ROOT_DIR" "$OUTPUT_IMAGE"

# Non-root tar extraction gives source files the host user's UID.  Correct the
# image in place so the guest sees a conventional root-owned system.
OWNERSHIP_COMMANDS="$WORK_DIR/ownership.debugfs"
(
    cd "$ROOT_DIR"
    printf 'set_inode_field / uid 0\nset_inode_field / gid 0\n'
    find . -mindepth 1 -print | LC_ALL=C sort | while IFS= read -r path; do
        case "$path" in
            *' '*)
                echo "error: debugfs ownership fix does not support spaces: $path" >&2
                exit 1
                ;;
        esac
        guest_path=/${path#./}
        printf 'set_inode_field %s uid 0\n' "$guest_path"
        printf 'set_inode_field %s gid 0\n' "$guest_path"
    done
) > "$OWNERSHIP_COMMANDS"
debugfs -w -f "$OWNERSHIP_COMMANDS" "$OUTPUT_IMAGE" >/dev/null 2>&1

echo "Created $OUTPUT_IMAGE"
echo "Rootfs payload: ${used_kib} KiB"
debugfs -R 'stat /sbin/init' "$OUTPUT_IMAGE"
debugfs -R 'stat /usr/bin/gcc' "$OUTPUT_IMAGE"
