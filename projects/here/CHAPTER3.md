# Chapter 0x03: Backend Execution and Custom Compute Units

The three custom instructions introduced in Chapter 0x02 now use dedicated,
pure compute units that implement `ExecTrait`. CPU state handling remains in
the shared `exec_arith` path:

```text
decode -> get_exec_func -> exec_arith<ExecP*> -> ExecTrait::exec
                                      |
                                      +-> rd writeback, PC + 4, minstret + 1
```

## Compute units

`exec_custom_function.rs` implements:

| Unit | Result |
| --- | --- |
| `ExecPadd8` | Four independent `u8::wrapping_add` operations |
| `ExecPsub8` | Four independent `u8::wrapping_sub` operations |
| `ExecPdot8` | Sum of four unsigned 8-bit products |

The Chapter 0x02 contract is preserved: only the low 32 bits form four lanes,
and every result is zero-extended on RV64. Packed addition and subtraction
convert through four separate bytes, so no carry or borrow can cross a lane.

## Verification

Rust CPU tests cover normal values, zero, all-one values, overflow and
underflow, lane isolation, ignored high RV64 bits, `rd=x0`, PC/minstret
advancement, and a mixed standard/custom instruction pipeline.

The bare-metal program checks all three hardware instructions against
independent C Golden Models over eight input pairs (24 comparisons):

```bash
make -C test_resources TARGET=main
cargo test --features custom-instr test_custom_
cargo run --release --features custom-instr -- test_resources/bin/main.elf
```

Successful execution ends with `Golden Model summary: 24/24 checks passed`
and the board-level `PASS` result.
