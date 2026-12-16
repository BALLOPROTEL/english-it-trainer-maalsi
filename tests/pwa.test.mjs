import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url));
test('Manifest scoped and correct PNG dimensions',()=>{
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.display,'standalone');
  assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');assert.equal(manifest.id,'./');
  for(const icon of manifest.icons){
    const png=read(icon.src);
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),icon.sizes);
  }
  assert.ok(manifest.icons.some(i=>i.sizes==='512x512'&&i.purpose.includes('maskable')));
});
test('Worker caches only static allowlisted files; revision derived from all bytes',()=>{
  const worker=read('sw.js').toString('utf8');
  const template=read('scripts/sw-template.js').toString('utf8');
  const list=JSON.parse(worker.match(/const FILES = (.*);/)[1]);
  assert.deepEqual(list,['icons/icon-192.png','icons/icon-512.png','index.html','manifest.webmanifest']);
  const hash=createHash('sha256');hash.update(template);
  for(const name of list){hash.update(name+'\0');hash.update(read(name));hash.update('\0');}
  assert.equal(worker.match(/const REVISION = "(.*)";/)[1],hash.digest('hex').slice(0,24));
  assert.ok(worker.includes('name.startsWith(prefix)'));
  assert.ok(!/localStorage|indexedDB/.test(worker));
});
test('Standalone CSP uses exact script hash and denies eval/external scripts',()=>{
  const html=read('index.html').toString('utf8');
  const inline=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const hash=createHash('sha256').update(inline).digest('base64');
  const csp=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.ok(csp.includes("script-src 'self' 'sha256-"+hash+"'"));
  assert.ok(!csp.match(/script-src[^;]*unsafe-inline|unsafe-eval/));
  assert.ok(csp.includes("object-src 'none'"));
  assert.ok(csp.includes("base-uri 'none'"));
  assert.ok(read('index.html').length<300*1024,'Standalone size budget 300 KiB');
});

test('Dépannage en ligne indépendant de l’ancien cache et non destructif',()=>{
  const html=read('refresh.html').toString('utf8'),js=read('refresh.js').toString('utf8');
  assert.ok(html.includes('id="refreshBtn"'));assert.ok(html.includes('script-src'));
  assert.ok(js.includes('registration.update()'));assert.ok(js.includes('ACTIVATE_UPDATE'));
  assert.ok(!/\.(?:clear|deleteDatabase|removeItem|unregister)\s*\(/.test(js));
  assert.ok(!JSON.parse(read('sw.js').toString('utf8').match(/const FILES = (.*);/)[1]).some(x=>x.startsWith('refresh.')));
});
