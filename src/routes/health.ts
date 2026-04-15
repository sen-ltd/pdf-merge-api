import { Hono } from 'hono';
import { maxUploadMb } from '../upload.js';

export const APP_VERSION = '0.1.0';
// pdf-lib is pinned in package.json; surface the range in /health so
// operators can see what's running without shelling in.
export const PDF_LIB_VERSION = '1.17.1';

export function healthRoutes(): Hono {
  const app = new Hono();

  app.get('/', (c) => {
    return c.json({
      status: 'ok',
      version: APP_VERSION,
      pdf_lib_version: PDF_LIB_VERSION,
      max_upload_mb: maxUploadMb(),
    });
  });

  return app;
}
