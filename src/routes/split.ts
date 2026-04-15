import { Hono } from 'hono';
import { readPdfFile } from '../upload.js';
import { splitPdf } from '../pdf.js';
import { errorResponse } from './errors.js';

export function splitRoutes(): Hono {
  const app = new Hono();

  app.post('/', async (c) => {
    const ranges = c.req.query('ranges');
    if (!ranges) {
      return c.json({ error: 'missing_query', field: 'ranges' }, 422);
    }
    let form: FormData;
    try {
      form = await c.req.formData();
    } catch {
      return c.json({ error: 'invalid_multipart' }, 400);
    }
    try {
      const file = await readPdfFile(form, 'file');
      const out = await splitPdf(file, ranges);
      return new Response(new Blob([out as BlobPart], { type: 'application/pdf' }), {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="split.pdf"',
          'Content-Length': String(out.byteLength),
        },
      });
    } catch (err) {
      return errorResponse(c, err);
    }
  });

  return app;
}
