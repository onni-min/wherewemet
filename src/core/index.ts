// src/core: pure TypeScript (SPEC §5.2). No react, no expo, no other layers.
// Feature modules (linkedin/, import/, reconcile.ts, …) are added by T-003 onwards.

/** Collapses runs of whitespace and trims. Placeholder utility so the core test project has a subject. */
export function collapseWhitespace(input: string): string {
  return input.replace(/\s+/g, ' ').trim();
}
