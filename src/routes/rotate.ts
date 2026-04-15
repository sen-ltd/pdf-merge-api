import { Hono } from 'hono';
import { readPdfFile } from '../upload.js';
import { rotatePdf } from '../pdf.js';
import { errorResponse } from './errors.js';

export function rotateRoutes(): Hono {
  const app = new Hono();

  app.post('/', async (c) => {
    const rotationRaw = c.req.query('rotation');
    const pageSpec = c.req.query('pages');
    const rotation = Number(rotationRaw);
    if (rotation !== 90 && rotation !== 180 && rotation !== 270) {
      return c.json(
        {
          error: 'invalid_rotation',
          message: 'rotation must be one of 90, 180, 270',
        },
        422,
      );
    }
    let form: FormData;
    try {
      form = await c.req.formData();
    } catch {
      return c.json({ error: 'invalid_multipart' }, 400);
    }
    try {
      const file = await readPdfFile(form, 'file');
      const out = await rotatePdf(file, rotation as 90 | 180 | 270, pageSpec);
      return new Response(new Blob([out as BlobPart], { type: 'application/pdf' }), {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="rotated.pdf"',
          'Content-Length': String(out.byteLength),
        },
      });
    } catch (err) {
      return errorResponse(c, err);
    }
  });

  return app;
}
