import { describe, it, expect } from 'vitest';
import { parseRanges, RangeParseError } from '../src/ranges.js';

describe('parseRanges', () => {
  it('parses a simple single page', () => {
    expect(parseRanges('5', { maxPage: 10 })).toEqual([5]);
  });

  it('parses a single range', () => {
    expect(parseRanges('1-3', { maxPage: 10 })).toEqual([1, 2, 3]);
  });

  it('parses a mixed spec', () => {
    expect(parseRanges('1-3,5,7-9', { maxPage: 10 })).toEqual([1, 2, 3, 5, 7, 8, 9]);
  });

  it('allows duplicates when ranges overlap', () => {
    expect(parseRanges('1-3,2-4', { maxPage: 10 })).toEqual([1, 2, 3, 2, 3, 4]);
  });

  it('preserves caller order (no sorting)', () => {
    expect(parseRanges('3,1,2', { maxPage: 10 })).toEqual([3, 1, 2]);
  });

  it('supports reverse ranges like 5-3', () => {
    expect(parseRanges('5-3', { maxPage: 10 })).toEqual([5, 4, 3]);
  });

  it('ignores whitespace around separators', () => {
    expect(parseRanges('  1-2 , 4 , 6-7 ', { maxPage: 10 })).toEqual([1, 2, 4, 6, 7]);
  });

  it('throws on empty spec', () => {
    expect(() => parseRanges('', { maxPage: 10 })).toThrow(RangeParseError);
    expect(() => parseRanges('   ', { maxPage: 10 })).toThrow(RangeParseError);
  });

  it('throws on only-commas spec', () => {
    expect(() => parseRanges(',,,', { maxPage: 10 })).toThrow(RangeParseError);
  });

  it('throws on out-of-bounds page', () => {
    expect(() => parseRanges('11', { maxPage: 10 })).toThrow(/exceeds page count/);
  });

  it('throws on out-of-bounds range endpoint', () => {
    expect(() => parseRanges('1-11', { maxPage: 10 })).toThrow(/exceeds page count/);
  });

  it('throws on zero page', () => {
    expect(() => parseRanges('0', { maxPage: 10 })).toThrow(/>= 1/);
  });

  it('throws on negative page', () => {
    expect(() => parseRanges('-1', { maxPage: 10 })).toThrow(RangeParseError);
  });

  it('throws on non-integer', () => {
    expect(() => parseRanges('1.5', { maxPage: 10 })).toThrow(/integer/);
  });

  it('throws on malformed range', () => {
    expect(() => parseRanges('1-2-3', { maxPage: 10 })).toThrow(RangeParseError);
  });

  it('throws on non-numeric token', () => {
    expect(() => parseRanges('abc', { maxPage: 10 })).toThrow(RangeParseError);
  });

  it('throws on invalid maxPage', () => {
    expect(() => parseRanges('1', { maxPage: 0 })).toThrow(RangeParseError);
    expect(() => parseRanges('1', { maxPage: -1 })).toThrow(RangeParseError);
  });
});
