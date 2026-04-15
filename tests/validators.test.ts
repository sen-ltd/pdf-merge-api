import { describe, it, expect } from 'vitest';
import {
  isPdfBytes,
  assertPdfBytes,
  UnsupportedMediaTypeError,
} from '../src/validators.js';

describe('magic-byte validators', () => {
  it('accepts bytes starting with %PDF-', () => {
    const bytes = new TextEncoder().encode('%PDF-1.7\n...');
    expect(isPdfBytes(bytes)).toBe(true);
  });

  it('rejects bytes with wrong prefix', () => {
    const bytes = new TextEncoder().encode('<html>fake pdf</html>');
    expect(isPdfBytes(bytes)).toBe(false);
  });

  it('rejects short buffers', () => {
    expect(isPdfBytes(new Uint8Array([0x25, 0x50]))).toBe(false);
    expect(isPdfBytes(new Uint8Array([]))).toBe(false);
  });

  it('assertPdfBytes throws UnsupportedMediaTypeError on bad input', () => {
    const bytes = new TextEncoder().encode('garbage');
    expect(() => assertPdfBytes(bytes)).toThrow(UnsupportedMediaTypeError);
  });

  it('assertPdfBytes passes for real PDF prefix', () => {
    const bytes = new TextEncoder().encode('%PDF-1.4\nfoo');
    expect(() => assertPdfBytes(bytes)).not.toThrow();
  });
});
