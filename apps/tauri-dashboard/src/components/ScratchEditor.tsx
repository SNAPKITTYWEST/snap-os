import React, { useState, useCallback } from "react";
import type { FlatBlock, ScratchBlock, ScratchOpcode } from "../types/scratch";
import palette from "../config/blocks.json";
import styles from "./ScratchEditor.module.css";

// ── helpers ──────────────────────────────────────────────────────────────────

const OPCODES = Object.keys(palette) as ScratchOpcode[];

function uid(): string {
  return Math.random().toString(36).slice(2, 9);
}

/** Flat array → ScratchBlock linked-list (backend JSON format). */
function toLinkedList(blocks: FlatBlock[]): ScratchBlock | null {
  if (blocks.length === 0) return null;
  const nodes: ScratchBlock[] = blocks.map(b => ({ type: b.type, args: b.args, next: null }));
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].next = nodes[i + 1];
  return nodes[0];
}

/** Flat array → EmojiScript string. */
function toEmojiScript(blocks: FlatBlock[]): string {
  return blocks.map(b => {
    const entry = palette[b.type as keyof typeof palette];
    const emoji = entry.emoji;
    // Blocks with numeric args prefix the emoji with 🔢<arg> per arg.
    const argEmoji = b.args.map(a => `🔢${a}`).join("");
    return argEmoji + emoji;
  }).join(" ");
}

// ── component ─────────────────────────────────────────────────────────────────

interface Props {
  initialBlocks?: FlatBlock[];
  onExport: (json: string) => void;
}

export default function ScratchEditor({ initialBlocks = [], onExport }: Props) {
  const [blocks, setBlocks] = useState<FlatBlock[]>(initialBlocks);
  const [selected, setSelected] = useState<ScratchOpcode>(OPCODES[0]);

  const addBlock = useCallback(() => {
    const entry = palette[selected as keyof typeof palette];
    const args: (number | string)[] = entry.argTypes.map(() => 0);
    setBlocks(prev => [...prev, { id: uid(), type: selected, args }]);
  }, [selected]);

  const removeBlock = useCallback((id: string) => {
    setBlocks(prev => prev.filter(b => b.id !== id));
  }, []);

  const updateArg = useCallback((id: string, argIdx: number, raw: string) => {
    const value = raw === "" ? "" : (isNaN(Number(raw)) ? raw : Number(raw));
    setBlocks(prev => prev.map(b =>
      b.id !== id ? b : { ...b, args: b.args.map((a, i) => i === argIdx ? value : a) }
    ));
  }, []);

  const exportJson = useCallback(() => {
    const chain = toLinkedList(blocks);
    const json = JSON.stringify(chain, null, 2);
    onExport(json);
    navigator.clipboard?.writeText(json).catch(() => {});
  }, [blocks, onExport]);

  const exportEmoji = useCallback(() => {
    const emoji = toEmojiScript(blocks);
    onExport(emoji);
    navigator.clipboard?.writeText(emoji).catch(() => {});
  }, [blocks, onExport]);

  return (
    <div className={styles.root}>
      <div className={styles.header}>
        <div>
          <div className={styles.title}>⚡ Soul Forge</div>
          <div className={styles.subtitle}>Sovereign Block Composer · SoulVM</div>
        </div>
      </div>

      {/* Block chain */}
      <div className={styles.chain}>
        {blocks.length === 0 && (
          <div className={styles.empty}>
            ∅ &nbsp; no blocks yet — add one below
          </div>
        )}
        {blocks.map((block, idx) => {
          const entry = palette[block.type as keyof typeof palette];
          return (
            <React.Fragment key={block.id}>
              <div
                className={styles.block}
                style={{ ["--block-color" as string]: entry.color }}
              >
                <span className={styles.blockEmoji}>{entry.emoji}</span>
                <span className={styles.blockLabel}>{entry.label}</span>

                <div className={styles.blockArgs}>
                  {entry.argTypes.map((type, i) => (
                    <label key={i} className={styles.argLabel}>
                      <span>{type}</span>
                      <input
                        className={styles.argInput}
                        type="number"
                        value={block.args[i] ?? 0}
                        onChange={e => updateArg(block.id, i, e.target.value)}
                        style={{ ["--block-color" as string]: entry.color }}
                      />
                    </label>
                  ))}
                </div>

                <button
                  className={styles.removeBtn}
                  onClick={() => removeBlock(block.id)}
                  title="Remove block"
                >
                  ✕
                </button>
              </div>
              {idx < blocks.length - 1 && <div className={styles.connector} />}
            </React.Fragment>
          );
        })}
      </div>

      {/* Add block row */}
      <div className={styles.addRow}>
        <select
          className={styles.opcodeSelect}
          value={selected}
          onChange={e => setSelected(e.target.value as ScratchOpcode)}
        >
          {OPCODES.map(op => {
            const e = palette[op as keyof typeof palette];
            return (
              <option key={op} value={op}>
                {e.emoji} {e.label}
              </option>
            );
          })}
        </select>
        <button className={styles.addBtn} onClick={addBlock}>
          + Add Block
        </button>
      </div>

      {/* Export row */}
      <div className={styles.exportRow}>
        <button className={styles.exportBtn} onClick={exportJson}>
          Export JSON →
        </button>
        <button className={styles.emojiExportBtn} onClick={exportEmoji}>
          Export EmojiScript ✦
        </button>
      </div>
    </div>
  );
}
