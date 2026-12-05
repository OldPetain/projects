enum {
    STDOUT_FD = 1,
    SYS_WRITE = 64,
    WIDTH = 32,
    HEIGHT = 12,
    GENERATIONS = 10,
};

static unsigned char board[HEIGHT][WIDTH];
static unsigned char next_board[HEIGHT][WIDTH];

static long linux_write(int fd, const void *buffer, unsigned long count) {
    register long a0 __asm__("a0") = fd;
    register const void *a1 __asm__("a1") = buffer;
    register unsigned long a2 __asm__("a2") = count;
    register long a7 __asm__("a7") = SYS_WRITE;

    __asm__ volatile("ecall"
                     : "+r"(a0)
                     : "r"(a1), "r"(a2), "r"(a7)
                     : "memory");
    return a0;
}

static unsigned long string_length(const char *text) {
    unsigned long length = 0;
    while (text[length] != '\0') {
        ++length;
    }
    return length;
}

static void print(const char *text) {
    unsigned long remaining = string_length(text);
    while (remaining != 0) {
        long written = linux_write(STDOUT_FD, text, remaining);
        if (written <= 0) {
            return;
        }
        text += written;
        remaining -= (unsigned long)written;
    }
}

static void print_unsigned(unsigned int value) {
    char digits[10];
    unsigned int used = 0;

    do {
        digits[used++] = (char)('0' + value % 10U);
        value /= 10U;
    } while (value != 0U);

    while (used != 0U) {
        --used;
        linux_write(STDOUT_FD, &digits[used], 1);
    }
}

static void set_cell(int x, int y) {
    if (x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT) {
        board[y][x] = 1;
    }
}

static void seed_patterns(void) {
    /* Glider. */
    set_cell(2, 1);
    set_cell(3, 2);
    set_cell(1, 3);
    set_cell(2, 3);
    set_cell(3, 3);

    /* Lightweight spaceship. */
    set_cell(20, 3);
    set_cell(23, 3);
    set_cell(24, 4);
    set_cell(20, 5);
    set_cell(24, 5);
    set_cell(21, 6);
    set_cell(22, 6);
    set_cell(23, 6);
    set_cell(24, 6);

    /* Blinker, used to make the period-two evolution obvious. */
    set_cell(11, 8);
    set_cell(12, 8);
    set_cell(13, 8);
}

static int wrapped(int value, int limit) {
    if (value < 0) {
        return limit - 1;
    }
    if (value >= limit) {
        return 0;
    }
    return value;
}

static unsigned int neighbor_count(int x, int y) {
    unsigned int count = 0;
    for (int dy = -1; dy <= 1; ++dy) {
        for (int dx = -1; dx <= 1; ++dx) {
            if (dx == 0 && dy == 0) {
                continue;
            }
            count += board[wrapped(y + dy, HEIGHT)][wrapped(x + dx, WIDTH)];
        }
    }
    return count;
}

static void evolve(void) {
    for (int y = 0; y < HEIGHT; ++y) {
        for (int x = 0; x < WIDTH; ++x) {
            unsigned int neighbors = neighbor_count(x, y);
            next_board[y][x] =
                (unsigned char)(neighbors == 3U || (board[y][x] && neighbors == 2U));
        }
    }

    for (int y = 0; y < HEIGHT; ++y) {
        for (int x = 0; x < WIDTH; ++x) {
            board[y][x] = next_board[y][x];
        }
    }
}

static void draw(unsigned int generation) {
    print("\nGeneration ");
    print_unsigned(generation);
    print("\n+");
    for (int x = 0; x < WIDTH; ++x) {
        print("-");
    }
    print("+\n");

    for (int y = 0; y < HEIGHT; ++y) {
        print("|");
        for (int x = 0; x < WIDTH; ++x) {
            print(board[y][x] ? "#" : " ");
        }
        print("|\n");
    }

    print("+");
    for (int x = 0; x < WIDTH; ++x) {
        print("-");
    }
    print("+\n");
}

int app_main(void) {
    print("========================================\n");
    print(" Conway's Game of Life - RISC-V Linux\n");
    print(" raw syscalls, static ELF, toroidal grid\n");
    print("========================================\n");

    seed_patterns();
    for (unsigned int generation = 0; generation < GENERATIONS; ++generation) {
        draw(generation);
        evolve();
    }

    print("Chapter 0x06 user-space demo: PASS\n");
    return 0;
}
