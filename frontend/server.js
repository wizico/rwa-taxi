// Custom Next.js server with node-cron for oracle sync.
// Run with: node server.js (production) or tsx server.ts (dev)
// This replaces `next start` and adds a background cron job.

const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const cron = require('node-cron');

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();

const PORT = parseInt(process.env.PORT || '3000', 10);

app.prepare().then(() => {
  createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  }).listen(PORT, () => {
    console.log(`> DriveToken server running on http://localhost:${PORT}`);
    
    // Schedule oracle sync every 30 minutes
    cron.schedule('*/30 * * * *', async () => {
      console.log('[Oracle] Running scheduled publish_oracle sync...');
      try {
        const baseUrl = `http://localhost:${PORT}`;
        const secret = process.env.CRON_SECRET;
        const headers = { 'Content-Type': 'application/json' };
        if (secret) headers['Authorization'] = `Bearer ${secret}`;
        
        const res = await fetch(`${baseUrl}/api/oracle/sync`, {
          method: 'POST',
          headers,
        });
        const data = await res.json();
        console.log(`[Oracle] Sync result: ${data.processed ?? 0} cars processed`);
        if (data.results) {
          data.results.forEach((r) => {
            if (r.status === 'ok') {
              console.log(`  ✅ ${r.carId.slice(0, 8)}... — TX: ${r.signature}`);
            } else {
              console.log(`  ❌ ${r.carId.slice(0, 8)}... — ${r.message}`);
            }
          });
        }
      } catch (err) {
        console.error('[Oracle] Sync error:', err.message);
      }
    });

    console.log('[Oracle] Cron scheduled: publish_oracle every 30 minutes');
  });
});
