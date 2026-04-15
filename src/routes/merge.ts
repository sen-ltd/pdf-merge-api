import { Hono } from 'hono';
import { readPdfFiles } from '../upload.js';
import { mergePdfs } from '../pdf.js';
import { errorResponse } from './errors.js';

export function mergeRoutes(): Hono {
  const app = new Hono();

  app.post('/', async (c) => {
    let form: FormData;
    try {
      form = await c.req.formData();
    } catch {
      return c.json({ error: 'invalid_multipart' }, 400);
    }
    try {
      const files = await readPdfFiles(form, 'files');
      if (files.length < 2) {
        return c.json(
          { error: 'merge_requires_at_least_two_files', count: files.length },
          422,
        );
      }
      const merged = await mergePdfs(files);
      return new Response(new Blob([merged as BlobPart], { type: 'application/pdf' }), {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="merged.pdf"',
          'Content-Length': String(merged.byteLength),
        },
      });
    } catch (err) {
      return errorResponse(c, err);
    }
  });

  return app;
}
