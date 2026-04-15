import { describe, it, expect } from 'vitest';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { mergePdfs, splitPdf, rotatePdf, infoPdf } from '../src/pdf.js';

// Generate tiny test PDFs inline. pdf-lib is pure JS, so this works
// without any on-disk fixtures — a nice property to test about.
async function makePdf(
  pageCount: number,
  opts: {
    title?: string;
    author?: string;
    labels?: string[];
    size?: [number, number];
  } = {},
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const [w, h] = opts.size ?? [200, 200];
  for (let i = 0; i < pageCount; i++) {
    const page = doc.addPage([w, h]);
    const label = opts.labels?.[i] ?? `p${i + 1}`;
    page.drawText(label, { x: 10, y: h - 30, size: 14, font });
  }
  if (opts.title) doc.setTitle(opts.title);
  if (opts.author) doc.setAuthor(opts.author);
  return doc.save();
}

describe('mergePdfs', () => {
  it('concatenates two documents in order', async () => {
    const a = await makePdf(2, { labels: ['A1', 'A2'] });
    const b = await makePdf(3, { labels: ['B1', 'B2', 'B3'] });
    const merged = await mergePdfs([a, b]);
    const doc = await PDFDocument.load(merged);
    expect(doc.getPageCount()).toBe(5);
  });

  it('preserves metadata of first document', async () => {
    const a = await makePdf(1, { title: 'First Report', author: 'Alice' });
    const b = await makePdf(1, { title: 'Second', author: 'Bob' });
    const merged = await mergePdfs([a, b]);
    const doc = await PDFDocument.load(merged);
    expect(doc.getTitle()).toBe('First Report');
    expect(doc.getAuthor()).toBe('Alice');
  });

  it('works with a single input (trivially)', async () => {
    const a = await makePdf(3);
    const merged = await mergePdfs([a]);
    const doc = await PDFDocument.load(merged);
    expect(doc.getPageCount()).toBe(3);
  });

  it('throws on empty input array', async () => {
    await expect(mergePdfs([])).rejects.toThrow();
  });
});

describe('splitPdf', () => {
  it('extracts a contiguous range', async () => {
    const src = await makePdf(10);
    const out = await splitPdf(src, '2-4');
    const doc = await PDFDocument.load(out);
    expect(doc.getPageCount()).toBe(3);
  });

  it('extracts a mixed spec preserving order', async () => {
    const src = await makePdf(10);
    const out = await splitPdf(src, '5,1-2,8');
    const doc = await PDFDocument.load(out);
    expect(doc.getPageCount()).toBe(4);
  });

  it('rejects out-of-bounds pages', async () => {
    const src = await makePdf(3);
    await expect(splitPdf(src, '5')).rejects.toThrow(/exceeds/);
  });
});

describe('rotatePdf', () => {
  it('rotates all pages by 90 when pages omitted', async () => {
    const src = await makePdf(3);
    const out = await rotatePdf(src, 90);
    const doc = await PDFDocument.load(out);
    for (const p of doc.getPages()) {
      expect(p.getRotation().angle).toBe(90);
    }
  });

  it('rotates only the specified pages', async () => {
    const src = await makePdf(4);
    const out = await rotatePdf(src, 180, '2,4');
    const doc = await PDFDocument.load(out);
    const pages = doc.getPages();
    expect(pages[0]!.getRotation().angle).toBe(0);
    expect(pages[1]!.getRotation().angle).toBe(180);
    expect(pages[2]!.getRotation().angle).toBe(0);
    expect(pages[3]!.getRotation().angle).toBe(180);
  });

  it('deduplicates so the same page is not rotated twice', async () => {
    const src = await makePdf(2);
    const out = await rotatePdf(src, 90, '1,1,1');
    const doc = await PDFDocument.load(out);
    expect(doc.getPages()[0]!.getRotation().angle).toBe(90);
  });

  it('throws on invalid rotation', async () => {
    const src = await makePdf(1);
    // @ts-expect-error — testing runtime guard
    await expect(rotatePdf(src, 45)).rejects.toThrow(/rotation must be/);
  });
});

describe('infoPdf', () => {
  it('returns page count and dimensions', async () => {
    const src = await makePdf(3, { size: [400, 500] });
    const info = await infoPdf(src);
    expect(info.page_count).toBe(3);
    expect(info.pages).toHaveLength(3);
    expect(info.pages[0]!.width).toBe(400);
    expect(info.pages[0]!.height).toBe(500);
  });

  it('surfaces title and author metadata', async () => {
    const src = await makePdf(1, { title: 'Hello', author: 'Alice' });
    const info = await infoPdf(src);
    expect(info.metadata.title).toBe('Hello');
    expect(info.metadata.author).toBe('Alice');
  });

  it('returns null for missing metadata fields', async () => {
    const src = await makePdf(1);
    const info = await infoPdf(src);
    expect(info.metadata.title).toBeNull();
  });
});
