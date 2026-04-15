import { describe, it, expect, beforeAll } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { createApp } from '../src/app.js';

// Use app.request() with a real FormData so we exercise Hono's
// multipart parser end-to-end. No socket, no port.

process.env.NODE_ENV = 'test';

let tinyA: Uint8Array;
let tinyB: Uint8Array;

beforeAll(async () => {
  const a = await PDFDocument.create();
  a.addPage([100, 100]);
  a.addPage([100, 100]);
  a.setTitle('A-title');
  tinyA = await a.save();

  const b = await PDFDocument.create();
  b.addPage([100, 100]);
  b.addPage([100, 100]);
  b.addPage([100, 100]);
  b.setTitle('B-title');
  tinyB = await b.save();
});

function pdfFile(bytes: Uint8Array, name: string): File {
  // pdf-lib returns a Uint8Array that's a view over a larger buffer;
  // slice off a fresh copy so File/Blob sees exactly the PDF bytes.
  const clean = bytes.slice();
  return new File([clean], name, { type: 'application/pdf' });
}

describe('GET /health', () => {
  it('returns ok', async () => {
    const app = createApp();
    const res = await app.request('/health');
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('ok');
    expect(body.pdf_lib_version).toBeTypeOf('string');
    expect(body.max_upload_mb).toBeGreaterThan(0);
  });
});

describe('POST /merge', () => {
  it('merges two PDFs and returns application/pdf', async () => {
    const app = createApp();
    const form = new FormData();
    form.append('files', pdfFile(tinyA, 'a.pdf'));
    form.append('files', pdfFile(tinyB, 'b.pdf'));
    const res = await app.request('/merge', { method: 'POST', body: form });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/pdf');
    const merged = new Uint8Array(await res.arrayBuffer());
    const doc = await PDFDocument.load(merged);
    expect(doc.getPageCount()).toBe(5);
  });

  it('422 when fewer than two files', async () => {
    const app = createApp();
    const form = new FormData();
    form.append('files', pdfFile(tinyA, 'a.pdf'));
    const res = await app.request('/merge', { method: 'POST', body: form });
    expect(res.status).toBe(422);
  });

  it('415 when magic bytes are wrong', async () => {
    const app = createApp();
    const form = new FormData();
    form.append(
      'files',
      new File([new TextEncoder().encode('<html>nope</html>')], 'a.pdf', {
        type: 'application/pdf',
      }),
    );
    form.append('files', pdfFile(tinyB, 'b.pdf'));
    const res = await app.request('/merge', { method: 'POST', body: form });
    expect(res.status).toBe(415);
  });

  it('422 when no files provided', async () => {
    const app = createApp();
    const form = new FormData();
    const res = await app.request('/merge', { method: 'POST', body: form });
    expect(res.status).toBe(422);
  });
});

describe('POST /split', () => {
  it('extracts the requested pages', async () => {
    const app = createApp();
    const form = new FormData();
    form.append('file', pdfFile(tinyB, 'b.pdf'));
    const res = await app.request('/split?ranges=1,3', {
      method: 'POST',
      body: form,
    });
    expect(res.status).toBe(200);
    const out = await PDFDocument.load(new Uint8Array(await res.arrayBuffer()));
    expect(out.getPageCount()).toBe(2);
  });

  it('422 on missing ranges query', async () => {
    const app = createApp();
    const form = new FormData();
    form.append('file', pdfFile(tinyB, 'b.pdf'));
    const res = await app.request('/split', { method: 'POST', body: form });
    expect(res.status).toBe(422);
  });

  it('422 on out-of-bounds range', async () => {
    const app = createApp();
    const form = new FormData();
    form.append('file', pdfFile(tinyA, 'a.pdf'));
    const res = await app.request('/split?ranges=99', {
      method: 'POST',
      body: form,
    });
    expect(res.status).toBe(422);
  });
});

describe('POST /rotate', () => {
  it('rotates all pages 90', async () => {
    const app = createApp();
    const form = new FormData();
    form.append('file', pdfFile(tinyB, 'b.pdf'));
    const res = await app.request('/rotate?rotation=90', {
      method: 'POST',
      body: form,
    });
    expect(res.status).toBe(200);
    const out = await PDFDocument.load(new Uint8Array(await res.arrayBuffer()));
    for (const p of out.getPages()) {
      expect(p.getRotation().angle).toBe(90);
    }
  });

  it('422 on bad rotation', async () => {
    const app = createApp();
    const form = new FormData();
    form.append('file', pdfFile(tinyA, 'a.pdf'));
    const res = await app.request('/rotate?rotation=45', {
      method: 'POST',
      body: form,
    });
    expect(res.status).toBe(422);
  });
});

describe('POST /info', () => {
  it('returns page count and metadata', async () => {
    const app = createApp();
    const form = new FormData();
    form.append('file', pdfFile(tinyA, 'a.pdf'));
    const res = await app.request('/info', { method: 'POST', body: form });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.page_count).toBe(2);
    expect(body.metadata.title).toBe('A-title');
  });

  it('415 on non-PDF upload', async () => {
    const app = createApp();
    const form = new FormData();
    form.append(
      'file',
      new File([new TextEncoder().encode('not a pdf')], 'x.pdf'),
    );
    const res = await app.request('/info', { method: 'POST', body: form });
    expect(res.status).toBe(415);
  });
});

describe('404 and landing', () => {
  it('returns 404 JSON on unknown path', async () => {
    const app = createApp();
    const res = await app.request('/nope');
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error).toBe('not_found');
  });

  it('serves HTML on /', async () => {
    const app = createApp();
    const res = await app.request('/');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
  });

  it('serves HTML on /docs', async () => {
    const app = createApp();
    const res = await app.request('/docs');
    expect(res.status).toBe(200);
  });
});
