import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../dist/', import.meta.url));
const port = Number(process.env.PORT ?? 4173);
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.webp':'image/webp', '.mp4':'video/mp4' };
// Dev-only server, localhost, also supports a GitHub Pages-style subpath.
createServer((req,res) => {
  try {
    if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405);res.end();return; }
    let path=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname).replace(/^\/nordlys(?=\/|$)/,'');
    const file=resolve(root,'.'+(path==='/'||path===''?'/index.html':path));
    if (!file.startsWith(resolve(root)+sep)) { res.writeHead(403);res.end();return; }
    const stat=statSync(file);
    if (!stat.isFile()) { res.writeHead(404);res.end();return; }
    const type=mime[extname(file)]||'application/octet-stream';
    const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    let start=0,end=stat.size-1,status=200;
    if(range){start=Number(range[1]);end=range[2]?Math.min(Number(range[2]),end):end;if(start>end){res.writeHead(416,{'Content-Range':`bytes */${stat.size}`});res.end();return;}status=206;}
    const headers={'Content-Type':type,'Content-Length':end-start+1,'Accept-Ranges':'bytes','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
    if(status===206)headers['Content-Range']=`bytes ${start}-${end}/${stat.size}`;
    res.writeHead(status,headers);
    if(req.method==='HEAD'){res.end();return;}
    createReadStream(file,{start,end}).pipe(res);
  } catch { res.writeHead(404);res.end(); }
}).listen(port,'127.0.0.1',()=>console.log(`Nordlys: http://127.0.0.1:${port}/nordlys/`));
