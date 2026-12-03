import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pathToFileURL } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const prefix = '/source-code-atlas/';
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.txt':'text/plain; charset=utf-8', '.svg':'image/svg+xml' };
const assets = new Set(['index.html','app.js','analysis-worker.js','styles.css','graph.css','atlas.svg','tool-ui/nav.css','tool-ui/nav.js','example/LICENSE.txt','THIRD-PARTY-NOTICES.txt']);

export async function serve(port = 0) {
  const root = await realpath(dist);
  const server = createServer(async (request,response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url,'http://localhost').pathname);
      if (!['GET','HEAD'].includes(request.method) || !pathname.startsWith(prefix)) {
        response.writeHead(404).end();
        return;
      }
      const asset = pathname.slice(prefix.length) || 'index.html';
      if (!assets.has(asset)) {
        response.writeHead(404).end();
        return;
      }
      const path = await realpath(resolve(root, asset));
      if (!path.startsWith(root + sep)) {
        response.writeHead(404).end();
        return;
      }
      const content = await readFile(path);
      response.writeHead(200, { 'Content-Type':types[extname(path)] || 'application/octet-stream', 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff' });
      response.end(request.method === 'HEAD' ? undefined : content);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((ok,fail) => { server.once('error',fail); server.listen(port,'127.0.0.1',ok); });
  return { server, url:`http://127.0.0.1:${server.address().port}${prefix}` };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { url } = await serve(Number(process.argv[2] || 4173));
  console.log(`Local: ${url}`);
}
