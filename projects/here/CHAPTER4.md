# Chapter 0x04: M-mode Monitor

The Chapter 0x04 demo is a small machine-mode monitor that runs multiple
unprivileged tasks. It reuses the repository's `trap.S` entry/return path and
gives every task a private U-mode stack, M-mode trap stack, and `TrapContext`.

## Monitor services

U-mode code uses one `ecall` ABI (`a7` is the service number; `a0`/`a1` are
arguments):

| Service | Behavior |
| --- | --- |
| `MONITOR_PUTCHAR` | Print one character through the M-mode UART driver |
| `MONITOR_SLEEP` | Block until a future timer tick |
| `MONITOR_SPAWN` | Start a predefined new U-mode task |
| `MONITOR_EXIT` | Terminate the current task |
| `MONITOR_YIELD` | Voluntarily return the CPU to the scheduler |
| `MONITOR_GET_TICKS` | Return the monitor timer tick count |

The ecall handler advances `mepc` by four. The expected illegal instruction is
checked against `mcause`, `mepc`, and `mtval`, then skipped so that its task can
continue. Unexpected exceptions terminate only the offending U-mode task.

## Scheduling phases

The executable performs two phases automatically:

1. A required round-robin phase demonstrates timer preemption, equal time
   slices, task spawning, sleep/wakeup, yield, exit, and illegal-instruction
   recovery.
2. An extension phase enables strict priorities. The highest-priority ready
   task always runs; tasks at the same priority are selected round-robin.

An idle task executes `wfi` whenever every normal task is sleeping. HERE
currently models `wfi` as a no-op, but the same program avoids busy execution
on hardware that implements the architectural wait behavior.

## Build and run

```bash
make -C test_resources bin/monitor.elf dump/monitor.dump
cargo run --release -- test_resources/bin/monitor.elf
```

Successful execution prints PASS summaries for both scheduling phases and
ends with `M-mode monitor final result: PASS`.
