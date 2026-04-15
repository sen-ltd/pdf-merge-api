// Magic-byte check. PDFs *must* start with "%PDF-" — it's the first
// line of the file format spec and every spec-compliant reader relies
// on it. We treat this as a security boundary: if the uploaded bytes
// don't start with the right marker, we reject with 415 before pdf-lib
// ever parses them. This keeps the attack surface of pdf-lib smaller
// and gives a clean error instead of a cryptic parser stack trace.

const PDF_MAGIC = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-

export function isPdfBytes(bytes: Uint8Array): boolean {
  if (bytes.length < PDF_MAGIC.length) return false;
  for (let i = 0; i < PDF_MAGIC.length; i++) {
    if (bytes[i] !== PDF_MAGIC[i]) return false;
  }
  return true;
}

export function assertPdfBytes(bytes: Uint8Array): void {
  if (!isPdfBytes(bytes)) {
    throw new UnsupportedMediaTypeError(
      'uploaded file does not start with %PDF- magic bytes',
    );
  }
}

export class UnsupportedMediaTypeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnsupportedMediaTypeError';
  }
}

export class PayloadTooLargeError extends Error {
  public readonly limitMb: number;
  constructor(limitMb: number) {
    super(`upload exceeds limit of ${limitMb} MB`);
    this.name = 'PayloadTooLargeError';
    this.limitMb = limitMb;
  }
}

export class MissingFileError extends Error {
  constructor(field: string) {
    super(`missing file field: ${field}`);
    this.name = 'MissingFileError';
  }
}
