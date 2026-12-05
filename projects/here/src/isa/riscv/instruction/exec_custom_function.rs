use super::exec_function::ExecTrait;
use crate::{config::arch_config::WordType, isa::riscv::trap::Exception};

const PACKED_LANES: usize = 4;

/// Apply an operation independently to the four bytes in the low 32 bits.
///
/// Chapter 0x02 defined these instructions as four-lane operations even on
/// RV64. Converting through `u32` both enforces that contract and zero-extends
/// the result when it is written back to an RV64 register.
fn map_packed_u8<F>(lhs: WordType, rhs: WordType, operation: F) -> WordType
where
    F: Fn(u8, u8) -> u8,
{
    let lhs = (lhs as u32).to_le_bytes();
    let rhs = (rhs as u32).to_le_bytes();
    let mut result = [0_u8; PACKED_LANES];

    for lane in 0..PACKED_LANES {
        result[lane] = operation(lhs[lane], rhs[lane]);
    }

    u32::from_le_bytes(result) as WordType
}

/// Four independent unsigned 8-bit wrapping additions.
pub(in super::super) struct ExecPadd8;

impl ExecTrait<Result<WordType, Exception>> for ExecPadd8 {
    fn exec(lhs: WordType, rhs: WordType) -> Result<WordType, Exception> {
        Ok(map_packed_u8(lhs, rhs, u8::wrapping_add))
    }
}

/// Four independent unsigned 8-bit wrapping subtractions.
pub(in super::super) struct ExecPsub8;

impl ExecTrait<Result<WordType, Exception>> for ExecPsub8 {
    fn exec(lhs: WordType, rhs: WordType) -> Result<WordType, Exception> {
        Ok(map_packed_u8(lhs, rhs, u8::wrapping_sub))
    }
}

/// Sum four unsigned 8-bit products and return a zero-extended 32-bit sum.
pub(in super::super) struct ExecPdot8;

impl ExecTrait<Result<WordType, Exception>> for ExecPdot8 {
    fn exec(lhs: WordType, rhs: WordType) -> Result<WordType, Exception> {
        let lhs = (lhs as u32).to_le_bytes();
        let rhs = (rhs as u32).to_le_bytes();
        let result: u32 = lhs
            .into_iter()
            .zip(rhs)
            .map(|(lhs_lane, rhs_lane)| u32::from(lhs_lane) * u32::from(rhs_lane))
            .sum();

        Ok(result as WordType)
    }
}
