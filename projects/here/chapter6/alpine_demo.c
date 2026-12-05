#include <stdio.h>
#include <sys/utsname.h>

int main(void) {
    struct utsname system_info;

    puts("========================================");
    puts(" Alpine native GCC on the HERE emulator");
    puts("========================================");

    if (uname(&system_info) == 0) {
        printf("kernel : %s %s\n", system_info.sysname, system_info.release);
        printf("machine: %s\n", system_info.machine);
    }

    puts("Chapter 0x06 Alpine native build: PASS");
    return 0;
}
