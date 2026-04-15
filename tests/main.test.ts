import { describe, it, expect } from 'vitest';
import { maxUploadMb } from '../src/upload.js';
import { APP_VERSION, PDF_LIB_VERSION } from '../src/routes/health.js';

describe('main exports', () => {
  it('maxUploadMb defaults to 20 when env unset', () => {
    const saved = process.env.MAX_UPLOAD_MB;
    delete process.env.MAX_UPLOAD_MB;
    expect(maxUploadMb()).toBe(20);
    if (saved !== undefined) process.env.MAX_UPLOAD_MB = saved;
  });

  it('maxUploadMb reads from env', () => {
    const saved = process.env.MAX_UPLOAD_MB;
    process.env.MAX_UPLOAD_MB = '50';
    expect(maxUploadMb()).toBe(50);
    if (saved === undefined) delete process.env.MAX_UPLOAD_MB;
    else process.env.MAX_UPLOAD_MB = saved;
  });

  it('maxUploadMb falls back on garbage env values', () => {
    const saved = process.env.MAX_UPLOAD_MB;
    process.env.MAX_UPLOAD_MB = 'not-a-number';
    expect(maxUploadMb()).toBe(20);
    process.env.MAX_UPLOAD_MB = '-5';
    expect(maxUploadMb()).toBe(20);
    if (saved === undefined) delete process.env.MAX_UPLOAD_MB;
    else process.env.MAX_UPLOAD_MB = saved;
  });

  it('health constants are non-empty strings', () => {
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
    expect(PDF_LIB_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
