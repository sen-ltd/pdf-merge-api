# pdf-merge-api

A small HTTP API for **merging, splitting, rotating and inspecting PDF files**, built on Hono and [`pdf-lib`](https://pdf-lib.js.org/). Pure JavaScript, no native dependencies — no `pdftk`, no `ghostscript`, no 400 MB Java image. Drop it in your compose file or hand it to a designer who needs a `/merge` endpoint, and it does the thing.

The pitch: every team eventually needs *"combine these three PDFs into one"* or *"grab pages 5–10 from this report"*. The usual answer is a one-off shell script around `pdftk`, or a heavier service around Apache PDFBox. Neither one is the right abstraction for a designer or a Rails app that just wants to POST a form. A small self-hosted TypeScript service with clean JSON-over-multipart endpoints is.

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/` | Landing page with usage examples |
| `GET` | `/docs` | HTML API reference |
| `GET` | `/health` | `{status, version, pdf_lib_version, max_upload_mb}` |
| `POST` | `/merge` | Multipart `files[]`, returns one merged PDF |
| `POST` | `/split?ranges=1-3,5,7-9` | Multipart `file`, returns extracted pages |
| `POST` | `/rotate?rotation=90&pages=1,3,5` | Multipart `file`, returns rotated PDF |
| `POST` | `/info` | Multipart `file`, returns JSON metadata |

Max upload size comes from `MAX_UPLOAD_MB` (default 20). Oversize uploads get a 413. Files that don't start with the `%PDF-` magic bytes get a 415 before `pdf-lib` ever touches them.

## Examples

```bash
# Merge
curl -F "files=@cover.pdf" -F "files=@body.pdf" \
     -o merged.pdf http://localhost:8000/merge

# Split: extract pages 1-3 and page 7 into a new document
curl -F "file=@report.pdf" \
     "http://localhost:8000/split?ranges=1-3,7" -o excerpt.pdf

# Rotate pages 1, 3, and 5 by 90 degrees
curl -F "file=@report.pdf" \
     "http://localhost:8000/rotate?rotation=90&pages=1,3,5" -o rotated.pdf

# Info
curl -F "file=@report.pdf" http://localhost:8000/info | jq
```

## Run locally

```bash
npm install
npm run dev      # tsx watch, port 8000
npm test         # vitest
npm run build    # tsc → dist/
npm start        # node dist/main.js
```

## Docker

```bash
docker build -t pdf-merge-api .
docker run --rm -p 8000:8000 pdf-merge-api

curl http://localhost:8000/health
```

Multi-stage `node:20-alpine`, non-root, no filesystem writes. Uploads are held in memory up to `MAX_UPLOAD_MB` and then thrown away. Because `pdf-lib` is pure JavaScript the image stays under 200 MB — compare that to the 400 MB+ you pay for a `pdftk` or `libreoffice` base.

## Design choices

- **`pdf-lib` over `pdftk`/`ghostscript`.** Pure JavaScript means no native dependency nightmare on Alpine, no sandboxed subprocess, no version pinning of system packages. The tradeoff: `pdf-lib` can't rasterize pages and can't extract text. If you need OCR or text, wire in `pdftxt-api` separately.
- **`createApp()` factory.** Tests drive Hono with `app.request()` over the Fetch spec — no network, no ports. The test suite exercises the full multipart parser, magic-byte guard, and every happy and sad path of each route.
- **Magic-byte check as a security boundary.** The upload path runs `assertPdfBytes` before `pdf-lib` ever sees the buffer. A broken magic byte is 415 with a clean message, not a stack trace from deep inside a PDF parser. Reducing the attack surface of a parser is a free win.
- **Ranges parser is a pure module.** `"1-3,5,7-9"` → ordered list. Overlaps allowed, reverse ranges allowed (`5-3` → 5,4,3). Dedicated `RangeParseError` so the HTTP layer can map it straight to 422.
- **In-memory uploads.** We never write to disk. `MAX_UPLOAD_MB` keeps one pathological request from swallowing the heap.
- **Structured JSON logs.** One line per request on stdout — whatever log shipper you use will be happy.

## Tests

```
 ✓ tests/ranges.test.ts       (17 tests)
 ✓ tests/validators.test.ts   ( 5 tests)
 ✓ tests/pdf.test.ts          (14 tests)
 ✓ tests/http.test.ts         (15 tests)
 ✓ tests/main.test.ts         ( 4 tests)
```

Every test generates its own tiny PDF fixture inline with `pdf-lib`'s `PDFDocument.create()`. No on-disk corpus to carry around, no file-I/O flakiness.

## License

MIT

<!-- sen-publish:links -->
## Links

- 📝 dev.to: https://dev.to/sendotltd/pdf-lib-is-an-under-appreciated-gem-a-tiny-pdf-api-in-typescript-1jpk
<!-- /sen-publish:links -->
