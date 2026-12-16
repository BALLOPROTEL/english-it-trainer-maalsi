import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));
const template=fs.readFileSync(path.join(root,'scripts/sw-template.js'),'utf8');
const assets=['manifest.webmanifest','icons/icon-192.png','icons/icon-512.png'];
const pwaHead='  <link rel="manifest" href="./manifest.webmanifest">\n  <link rel="icon" href="./icons/icon-192.png" type="image/png">\n  <link rel="apple-touch-icon" href="./icons/icon-192.png">\n';
const policy="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'";
function list(dir,base=''){
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?list(path.join(dir,entry.name),base+entry.name+'/'):[base+entry.name]);
}
export function renderWorker(directory,files){
  const hash=createHash('sha256');hash.update(template);
  for(const name of files){hash.update(name+'\0');hash.update(fs.readFileSync(path.join(directory,name)));hash.update('\0');}
  const revision=hash.digest('hex').slice(0,24);
  return template.replace('__CACHE_REVISION__',JSON.stringify(revision)).replace('__PRECACHE_FILES__',JSON.stringify(files));
}
const dist=process.argv.includes('--dist');
const directory=dist?path.join(root,'dist'):root;
if(dist){
  for(const name of [...assets,"refresh.html","refresh.js","refresh.css"]){const target=path.join(directory,name);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(root,name),target);}
  const index=path.join(directory,'index.html');
  const html=fs.readFileSync(index,'utf8');
  if(!html.includes('rel="manifest"'))fs.writeFileSync(index,html.replace('<head>','<head>\n  <meta http-equiv="Content-Security-Policy" content="'+policy+'">\n'+pwaHead));
}
const files=(dist?list(directory).filter(name=>!['sw.js','refresh.html','refresh.js','refresh.css'].includes(name)):['index.html',...assets]).sort();
const worker=renderWorker(directory,files);
const output=path.join(directory,'sw.js');
if(process.argv.includes('--check')){
  if(!fs.existsSync(output)||fs.readFileSync(output,'utf8')!==worker){console.error('Generated service worker is stale');process.exitCode=1;}
}else fs.writeFileSync(output,worker);
