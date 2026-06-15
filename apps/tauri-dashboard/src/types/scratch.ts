export enum ScratchOpcode {
  Const    = "const",
  Add      = "add",
  Sub      = "sub",
  Mul      = "mul",
  Div      = "div",
  CapCheck = "cap_check",
  Call     = "call",
  Alloc    = "alloc",
  Load     = "load",
  Store    = "store",
  Return   = "return",
  Jump     = "jump",
  JumpIf   = "jump_if",
}

export type ArgType = "i64" | "u32" | "u8" | "usize";

export interface BlockPaletteEntry {
  label:       string;
  color:       string;
  emoji:       string;
  argTypes:    ArgType[];
  description: string;
}

export type BlockPalette = Record<ScratchOpcode, BlockPaletteEntry>;

export interface ScratchBlock {
  type: ScratchOpcode;
  args: (number | string)[];
  next: ScratchBlock | null;
}

// Flat array used by the editor UI; serialize to ScratchBlock chain for export.
export interface FlatBlock {
  id:   string;
  type: ScratchOpcode;
  args: (number | string)[];
}
