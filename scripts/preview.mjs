// Static preview only. The real form is disabled; deploy to Cloudflare preview to test Functions and email.
import http from 'node:http';import path from 'node:path';import { fileURLToPath } from 'node:url';import { stat,readFile } from 'node:fs/promises';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../dist');
const redirects=new Map((await readFile(path.join(root,'_redirects'),'utf8')).split(/\r?\n/).filter(line=>line.trim()&&!line.startsWith('#')).map(line=>{const [source,destination,status]=line.trim().split(/\s+/);return [source,{destination,status:Number(status)}];}));
const port=Number(process.env.PORT||3000);const mime={'.webp':'image/webp','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
 try {const u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/api/intake'){res.writeHead(req.method==='GET'?200:503,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify({enabled:false,ok:false,message:'Lokale preview: formulier uitgeschakeld.'}));}
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end();}
 const redirect=redirects.get(u.pathname);
 if(redirect){res.writeHead(redirect.status,{Location:redirect.destination});return res.end();}
 let p=decodeURIComponent(u.pathname);if(p==='/' )p='/index.html';if(/^\/[^/.]+$/.test(p))p+='.html';
 if(p.split('/').some(v=>v.startsWith('.')||v.startsWith('_'))){res.writeHead(404);return res.end('Niet gevonden');}
 let full=path.resolve(root,'.'+p);if(!full.startsWith(root+path.sep)){res.writeHead(404);return res.end('Niet gevonden');}
 let status=200;try{if(!(await stat(full)).isFile())throw new Error();}catch{full=path.join(root,'404.html');status=404;}
 const data=await readFile(full);res.writeHead(status,{'Content-Type':mime[path.extname(full)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Content-Length':data.length});res.end(req.method==='HEAD'?undefined:data);
 }catch{res.writeHead(500);res.end('Preview niet beschikbaar. Voer npm run build uit.');}
});server.listen(port,'127.0.0.1',()=>console.log(`Preview: http://127.0.0.1:${port}`));

