import { Hono } from 'hono';
import { requestLogger } from './middleware/logger.js';
import { mergeRoutes } from './routes/merge.js';
import { splitRoutes } from './routes/split.js';
import { rotateRoutes } from './routes/rotate.js';
import { infoRoutes } from './routes/info.js';
import { healthRoutes, APP_VERSION } from './routes/health.js';

// createApp — factory pattern, so tests can instantiate a fresh app
// and drive it with app.request() over the Fetch spec. No sockets, no
// ports, just in-memory request/response plumbing.
export function createApp(): Hono {
  const app = new Hono();

  app.use('*', requestLogger());

  app.route('/health', healthRoutes());
  app.route('/merge', mergeRoutes());
  app.route('/split', splitRoutes());
  app.route('/rotate', rotateRoutes());
  app.route('/info', infoRoutes());

  app.get('/', (c) => c.html(landingPage()));
  app.get('/docs', (c) => c.html(docsPage()));

  app.notFound((c) => c.json({ error: 'not_found' }, 404));

  return app;
}

function landingPage(): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>pdf-merge-api v${APP_VERSION}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  body { font: 14px/1.5 -apple-system, system-ui, sans-serif; max-width: 760px; margin: 2rem auto; padding: 0 1rem; color: #1f2328; background: #f6f8fa; }
  h1 { font-size: 1.4rem; margin-bottom: 0.2rem; }
  .muted { color: #656d76; }
  h2 { font-size: 1rem; margin-top: 1.6rem; border-bottom: 1px solid #d0d7de; padding-bottom: 0.3rem; }
  code, pre { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 12px; }
  pre { background: #ffffff; border: 1px solid #d0d7de; border-radius: 6px; padding: 0.8rem; overflow-x: auto; }
  code { background: #eaeef2; padding: 1px 4px; border-radius: 3px; }
</style>
</head>
<body>
<h1>pdf-merge-api <span class="muted">v${APP_VERSION}</span></h1>
<p class="muted">Merge / split / rotate / inspect PDFs over HTTP. pdf-lib under the hood. No native dependencies.</p>

<h2>Endpoints</h2>
<ul>
  <li><code>GET  /health</code></li>
  <li><code>POST /merge</code> &nbsp;&nbsp; multipart with <code>files[]</code></li>
  <li><code>POST /split?ranges=1-3,5,7-9</code> &nbsp;&nbsp; multipart <code>file</code></li>
  <li><code>POST /rotate?rotation=90&amp;pages=1,3,5</code></li>
  <li><code>POST /info</code> or <code>GET /info</code></li>
  <li><code>GET  /docs</code></li>
</ul>

<h2>Example</h2>
<pre>curl -F "files=@cover.pdf" -F "files=@body.pdf" \\
     -o merged.pdf http://localhost:8000/merge

curl -F "file=@report.pdf" \\
     "http://localhost:8000/split?ranges=1-3,7" -o excerpt.pdf

curl -F "file=@report.pdf" http://localhost:8000/info</pre>

</body>
</html>`;
}

function docsPage(): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>pdf-merge-api docs</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  body { font: 14px/1.55 -apple-system, system-ui, sans-serif; max-width: 760px; margin: 2rem auto; padding: 0 1rem; color: #1f2328; background: #f6f8fa; }
  h1 { font-size: 1.4rem; }
  h2 { font-size: 1.05rem; border-bottom: 1px solid #d0d7de; padding-bottom: 0.3rem; margin-top: 1.8rem; }
  code, pre { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 12px; }
  pre { background: #ffffff; border: 1px solid #d0d7de; border-radius: 6px; padding: 0.8rem; overflow-x: auto; }
  code { background: #eaeef2; padding: 1px 4px; border-radius: 3px; }
  .muted { color: #656d76; }
</style>
</head>
<body>
<h1>pdf-merge-api — API reference</h1>

<h2>POST /merge</h2>
<p>Combine multiple PDFs into one, in upload order.</p>
<pre>Content-Type: multipart/form-data
Fields:
  files       one File per PDF; at least two required
Responses:
  200 application/pdf   merged document
  413 payload_too_large one input exceeded MAX_UPLOAD_MB
  415 unsupported_media_type  magic bytes wrong
  422 merge_requires_at_least_two_files</pre>

<h2>POST /split?ranges=1-3,5,7-9</h2>
<p>Extract a subset of pages into a new PDF. Order preserved. Reverse ranges allowed: <code>5-3</code> means pages 5,4,3 in that order.</p>
<pre>Query:
  ranges      required, e.g. "1-3,5,7-9"
Form:
  file        exactly one PDF
Responses:
  200 application/pdf
  422 invalid_range | missing_query</pre>

<h2>POST /rotate?rotation=90&pages=1,3</h2>
<p>Rotate specific pages by 90/180/270 degrees. Omit <code>pages</code> to rotate the whole document.</p>

<h2>POST /info</h2>
<p>Introspect a PDF. Returns page count, per-page dimensions, and metadata.</p>
<pre>{
  "page_count": 12,
  "pages": [{ "number": 1, "width": 595, "height": 842, "rotation": 0 }, ...],
  "metadata": { "title": "...", "author": "...", "creator": "...", "producer": "...", "subject": "..." }
}</pre>

<h2>GET /health</h2>
<pre>{ "status": "ok", "version": "...", "pdf_lib_version": "1.17.1", "max_upload_mb": 20 }</pre>

<p class="muted">Full OpenAPI spec: see <code>openapi.yaml</code> in the repo.</p>
</body>
</html>`;
}
