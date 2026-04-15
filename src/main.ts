import { serve } from '@hono/node-server';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT ?? 8000);
const HOST = process.env.HOST ?? '0.0.0.0';

const app = createApp();

serve(
  {
    fetch: app.fetch,
    port: PORT,
    hostname: HOST,
  },
  (info) => {
    // eslint-disable-next-line no-console
    console.log(
      JSON.stringify({
        t: new Date().toISOString(),
        msg: 'listening',
        host: HOST,
        port: info.port,
      }),
    );
  },
);

function shutdown(signal: string): void {
  // eslint-disable-next-line no-console
  console.log(
    JSON.stringify({ t: new Date().toISOString(), msg: 'shutdown', signal }),
  );
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
