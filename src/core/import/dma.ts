// DMA Member Data Portability CONNECTIONS snapshot (SPEC §4.4.5).
// ASSUMPTION until T-002's fixture lands: each `snapshotData` row is a flat object with the
// CSV column names. Keys are matched case-insensitively and ignoring spaces/underscores;
// unknown keys are ignored. **Verify against fixtures/dma-connections.sample.json.**
import { FIELD_FOR_KEY, keyOf, normalizeConnections, type RawConnection } from './common';
import type { ImportedConnectionInput } from './types';

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Collects row objects from a snapshot response, one element, or a bare row array. */
function snapshotRows(json: unknown): Record<string, unknown>[] {
  if (Array.isArray(json))
    return json
      .flatMap((x) => (isObject(x) && 'snapshotData' in x ? snapshotRows(x) : [x]))
      .filter(isObject);
  if (!isObject(json)) return [];
  if (Array.isArray(json.elements)) return json.elements.flatMap(snapshotRows);
  if (Array.isArray(json.snapshotData)) return json.snapshotData.filter(isObject);
  return [];
}

function toRaw(obj: Record<string, unknown>): RawConnection {
  const r: RawConnection = {};
  for (const [k, v] of Object.entries(obj)) {
    const field = FIELD_FOR_KEY[keyOf(k)];
    if (field && r[field] === undefined && (typeof v === 'string' || typeof v === 'number')) {
      r[field] = String(v);
    }
  }
  return r;
}

/** Rows without a first or last name are dropped. A missing URL is allowed (dedupe by name). */
export function parseDmaConnections(json: unknown): ImportedConnectionInput[] {
  return normalizeConnections(snapshotRows(json).map(toRaw), 'dma', { requireUrl: false }).rows;
}
