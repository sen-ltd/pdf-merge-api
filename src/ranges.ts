// Pure range parser. Input looks like "1-3,5,7-9" and produces a flat,
// ordered, 1-indexed list of page numbers.
//
// The design choices worth noting:
//   - We preserve *order*, not set semantics. "3,1,2" → [3,1,2]. This
//     matters for /split because the caller may want to reorder pages.
//   - Overlapping ranges ARE allowed and produce duplicates. "1-3,2-4"
//     → [1,2,3,2,3,4]. Callers that want dedup should do it themselves.
//   - maxPage is required; we validate every number is in [1, maxPage].
//     Without this we'd generate nonsense on the PDF side.
//   - We throw RangeParseError — a named subclass — so HTTP handlers
//     can map it to 422 without a messy string match.

export class RangeParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RangeParseError';
  }
}

export interface ParseOptions {
  maxPage: number;
}

export function parseRanges(spec: string, opts: ParseOptions): number[] {
  if (typeof spec !== 'string' || spec.trim() === '') {
    throw new RangeParseError('range spec is empty');
  }
  if (!Number.isInteger(opts.maxPage) || opts.maxPage < 1) {
    throw new RangeParseError(`maxPage must be a positive integer, got ${opts.maxPage}`);
  }

  const parts = spec.split(',').map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length === 0) {
    throw new RangeParseError('range spec has no parts after splitting on commas');
  }

  const result: number[] = [];
  for (const part of parts) {
    if (part.includes('-')) {
      const halves = part.split('-');
      if (halves.length !== 2) {
        throw new RangeParseError(`invalid range segment: ${part}`);
      }
      const a = Number(halves[0]);
      const b = Number(halves[1]);
      if (!Number.isInteger(a) || !Number.isInteger(b)) {
        throw new RangeParseError(`range endpoints must be integers: ${part}`);
      }
      if (a < 1 || b < 1) {
        throw new RangeParseError(`range endpoints must be >= 1: ${part}`);
      }
      if (a > opts.maxPage || b > opts.maxPage) {
        throw new RangeParseError(
          `range ${part} exceeds page count ${opts.maxPage}`,
        );
      }
      if (a <= b) {
        for (let i = a; i <= b; i++) result.push(i);
      } else {
        // reverse range: "5-3" → [5,4,3]. Useful for /split reordering.
        for (let i = a; i >= b; i--) result.push(i);
      }
    } else {
      const n = Number(part);
      if (!Number.isInteger(n)) {
        throw new RangeParseError(`page number must be an integer: ${part}`);
      }
      if (n < 1) {
        throw new RangeParseError(`page number must be >= 1: ${part}`);
      }
      if (n > opts.maxPage) {
        throw new RangeParseError(`page ${n} exceeds page count ${opts.maxPage}`);
      }
      result.push(n);
    }
  }

  return result;
}
