import { Hono } from 'hono';
import { readPdfFile } from '../upload.js';
import { infoPdf } from '../pdf.js';
import { errorResponse } from './errors.js';

export function infoRoutes(): Hono {
  const app = new Hono();

  // GET with multipart is unusual but supported; many curl examples use
  // -F with POST though, so we accept both verbs for convenience.
  const handler = async (c: import('hono').Context) => {
    let form: FormData;
    try {
      form = await c.req.formData();
    } catch {
      return c.json({ error: 'invalid_multipart' }, 400);
    }
    try {
      const file = await readPdfFile(form, 'file');
      const info = await infoPdf(file);
      return c.json(info);
    } catch (err) {
      return errorResponse(c, err);
    }
  };

  app.get('/', handler);
  app.post('/', handler);

  return app;
}
