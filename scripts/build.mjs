import { renderHome } from './home.mjs';
import { readFile, writeFile, mkdir, rm, cp, readdir, copyFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { renderPrices } from './prices.mjs';
import { keepEmailLinks } from './email.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dist=path.join(root,'dist');
await rm(dist,{recursive:true,force:true});await mkdir(path.join(dist,'assets'),{recursive:true});
const names=['index.html','contact.html','faq.html','prijzen.html','over-ons.html','laserontharing-vrouwen.html','laserontharing-mannen.html','laserontharing-intieme-zones.html','laserontharing-full-body.html','laserontharing-mol.html','laserontharing-pelt.html','laserontharing-leopoldsburg.html','privacybeleid.html','404.html','robots.txt','sitemap.xml','_headers','_routes.json','_redirects'];
for (const name of names) {
  const src = path.join(root,name), out = path.join(dist,name);
  if (!name.endsWith('.html')) { await copyFile(src,out); continue; }
  let html = await readFile(src,'utf8');
  if (name === 'prijzen.html') html = renderPrices(html);
  else if (name === 'index.html') html = await renderHome(html);
  await writeFile(out,keepEmailLinks(html));
}
await cp(path.join(root,'Brand_asset'),path.join(dist,'Brand_asset'),{recursive:true});
for(const name of await readdir(path.join(root,'assets'))){if(!['tailwind-input.css','tailwind.css'].includes(name))await cp(path.join(root,'assets',name),path.join(dist,'assets',name),{recursive:true});}
const result=spawnSync(process.execPath,[path.join(root,'node_modules/tailwindcss/lib/cli.js'),'-c','tailwind.config.cjs','-i','assets/tailwind-input.css','-o','dist/assets/tailwind.css','--minify'],{cwd:root,stdio:'inherit'});
if(result.error||result.status!==0)throw new Error('CSS-build failed');
console.log('Build ready: dist/ (website only; functions/ remains at repo root).');

