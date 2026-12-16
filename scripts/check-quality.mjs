import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const dirs=['src','scripts','tests'];
function list(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?list(path.join(dir,e.name)):[path.join(dir,e.name)]);}
const js=[...dirs.flatMap(list).filter(p=>/\.(?:mjs|js)$/.test(p)),'refresh.js'];
for(const file of js)execFileSync(process.execPath,['--check',file],{stdio:'inherit'});
for(const file of list('src').filter(p=>p.endsWith('.js'))){
  const source=fs.readFileSync(file,'utf8');
  assert.ok(!/\beval\s*\(|\bnew\s+Function\s*\(/.test(source),'Dynamic code execution: '+file);
  assert.ok(!/https?:\/\/[^'"\s]+/.test(source),'Unexpected external URL: '+file);
}
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
assert.equal(Object.keys(pkg.dependencies||{}).length,0,'Unexpected runtime dependencies');
console.log('Syntax and static security checks passed: '+js.length+' JavaScript files.');
