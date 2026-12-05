# Chapter 0x02: Custom Packed-SIMD Instructions

This chapter adds three R-type instructions in RISC-V's `custom-0` opcode
space. Each source register is treated as four unsigned 8-bit lanes in its low
32 bits; RV64 results are zero-extended.

| Instruction | `funct3` | Semantics |
| --- | --- | --- |
| `padd8 rd, rs1, rs2` | `000` | Four lane-wise wrapping additions |
| `psub8 rd, rs1, rs2` | `001` | Four lane-wise wrapping subtractions |
| `pdot8 rd, rs1, rs2` | `010` | Sum of four unsigned 8-bit products |

All instructions use `opcode=0x0b`, `funct7=0`, and the mask
`0xfe00707f`. For `rd=x3`, `rs1=x1`, and `rs2=x2`, their encodings are
`0x0020818b`, `0x0020918b`, and `0x0020a18b` respectively.

Build and test the emulator:

```bash
cargo build --features custom-instr
cargo test --features custom-instr test_custom_
```

Build and run the bare-metal demonstration:

```bash
make -C test_resources TARGET=main
cargo run --release --features custom-instr -- test_resources/bin/main.elf
```

The guest prints the arithmetic checks through the UART. At the historical
`ch2` tag, execution records are also written at info level to
`logs/emulator_rCURRENT.log`. Chapter 0x03 replaces that temporary logging
wrapper with dedicated `ExecTrait` compute units.
