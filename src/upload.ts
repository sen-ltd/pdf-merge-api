// Multipart upload helpers. Each route gets a File (or File[]) from
// the parsed form, enforces the size limit, then runs the magic-byte
// check. Keeping this in one place means the size and type policy is
// consistent across /merge, /split, /rotate, /info.

import {
  PayloadTooLargeError,
  MissingFileError,
  assertPdfBytes,
} from './validators.js';

export function maxUploadMb(): number {
  const raw = process.env.MAX_UPLOAD_MB;
  if (!raw) return 20;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return 20;
  return n;
}

export async function readPdfFile(
  form: FormData,
  field: string,
): Promise<Uint8Array> {
  const entry = form.get(field);
  if (!(entry instanceof File)) {
    throw new MissingFileError(field);
  }
  const limit = maxUploadMb() * 1024 * 1024;
  if (entry.size > limit) {
    throw new PayloadTooLargeError(maxUploadMb());
  }
  const buf = new Uint8Array(await entry.arrayBuffer());
  if (buf.byteLength > limit) {
    throw new PayloadTooLargeError(maxUploadMb());
  }
  assertPdfBytes(buf);
  return buf;
}

export async function readPdfFiles(
  form: FormData,
  field: string,
): Promise<Uint8Array[]> {
  // Accept both `files[]` and `files` as field names because HTML form
  // libraries disagree. `FormData.getAll` returns both.
  const entries = [...form.getAll(field), ...form.getAll(`${field}[]`)];
  const files = entries.filter((e): e is File => e instanceof File);
  if (files.length === 0) {
    throw new MissingFileError(field);
  }
  const limit = maxUploadMb() * 1024 * 1024;
  const out: Uint8Array[] = [];
  for (const f of files) {
    if (f.size > limit) {
      throw new PayloadTooLargeError(maxUploadMb());
    }
    const buf = new Uint8Array(await f.arrayBuffer());
    if (buf.byteLength > limit) {
      throw new PayloadTooLargeError(maxUploadMb());
    }
    assertPdfBytes(buf);
    out.push(buf);
  }
  return out;
}
