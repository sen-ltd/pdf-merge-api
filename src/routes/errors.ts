import type { Context } from 'hono';
import {
  MissingFileError,
  PayloadTooLargeError,
  UnsupportedMediaTypeError,
} from '../validators.js';
import { RangeParseError } from '../ranges.js';

// Central error mapper. Route handlers throw these named errors from
// deeper layers; this function turns them into the right HTTP response
// so we never have to litter every route with the same try/catch.
export function errorResponse(c: Context, err: unknown): Response {
  if (err instanceof MissingFileError) {
    return c.json({ error: 'missing_file', message: err.message }, 422);
  }
  if (err instanceof PayloadTooLargeError) {
    return c.json(
      { error: 'payload_too_large', limit_mb: err.limitMb },
      413,
    );
  }
  if (err instanceof UnsupportedMediaTypeError) {
    return c.json({ error: 'unsupported_media_type', message: err.message }, 415);
  }
  if (err instanceof RangeParseError) {
    return c.json({ error: 'invalid_range', message: err.message }, 422);
  }
  if (err instanceof Error) {
    // pdf-lib throws plain Errors for malformed PDFs. 422 is closer
    // to the truth than 500 — the input parses as PDF-ish but isn't.
    return c.json({ error: 'pdf_processing_failed', message: err.message }, 422);
  }
  return c.json({ error: 'internal_error' }, 500);
}
