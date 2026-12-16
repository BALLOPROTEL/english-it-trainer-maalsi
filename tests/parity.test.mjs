import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {renderStandalone} from '../scripts/build-standalone.mjs';
import {makeOptions, buildQuestions, promptFor, answerFor, gradeFor} from '../src/core/quiz-engine.js';
import {loadState, saveState, STORAGE_KEY, defaultState} from '../src/services/storage.js';
const read=p=>fs.readFileSync(new URL('../'+p, import.meta.url),'utf8');
const legacy=execFileSync('git',['show','7558841368f79a7e31bcef267627a3c087abaa32:index.html'],{encoding:'utf8',maxBuffer:2e6});
const data=JSON.parse(read('src/data/catalogue/maalsi-a4-2026.json'));
const old=JSON.parse(legacy.match(/const DATA = (\[.*\]);/)[1]);
test('Catalogue: égalité profonde des 126 entrées, champs, ordre et IDs',()=>{
  assert.deepEqual(data,old);
  assert.equal(new Set(data.map(x=>x.id)).size,126);
  assert.deepEqual(['word','expression','definition'].map(t=>data.filter(x=>x.type===t).length),[50,51,25]);
});
test('Refonte LOT-07 : tous les contrôles historiques sont conservés, IDs uniques',()=>{
  const baseline=execFileSync('git',['show','090f00bc1c917fcb2d59658be4a9ad02e86f4d19:src/index.html'],{encoding:'utf8'});
  const current=read('src/index.html'),css=read('src/styles/app.css');
  const ids=s=>[...s.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  const all=ids(current);
  assert.equal(new Set(all).size,all.length);
  for(const id of ids(baseline))assert.ok(all.includes(id),id);
  assert.ok(!/(linear|radial|conic)-gradient\(/.test(css));
  assert.ok([...css.matchAll(/box-shadow:\s*([^;]+);/g)].every(m=>m[1].trim()==='none'));
  assert.ok(current.includes('aria-label="Navigation principale"'));
  assert.ok(current.includes('prefers-reduced-motion')||css.includes('prefers-reduced-motion'));
});
test('Artefact Pages reproductible, JavaScript analysable, aucun import externe',()=>{
  const artifact=read('index.html');
  assert.equal(artifact,renderStandalone());
  const script=artifact.match(/<script>\n([\s\S]*?)<\/script>/)[1];
  assert.doesNotThrow(()=>new vm.Script(script));
  assert.ok(!/<script[^>]+src=/.test(artifact));
  assert.equal(read('.nojekyll'),'');
});
test('QCU: 4 choix uniques et une seule bonne réponse pour chaque notion',()=>{
  for(const item of data) {
    for(let i=0;i<5;i++){
      const options=makeOptions(item,data);
      assert.equal(options.length,4);
      assert.equal(new Set(options).size,4);
      assert.equal(options.filter(o=>o===answerFor(item)).length,1);
    }
    assert.equal(promptFor(item),item.type==='definition'?item.definition:item.fr);
  }
  assert.equal(buildQuestions(data,data).length,126);
});
test('Barème A4: limites inchangées',()=>{
  for(const [n,g] of [[0,'D'],[49,'D'],[50,'C'],[74,'C'],[75,'B'],[99,'B'],[100,'A'],[125,'A']]) assert.equal(gradeFor(n),g);
});
test('Stockage: clé historique, lecture non destructive et sauvegarde compatible',()=>{
  const seed={stats:{w01:{attempts:4,correct:3,lastWrong:false,streak:2},e51:{attempts:1,correct:0,lastWrong:true,streak:0}},bestExam:111,theme:'dark',extra:'preserved'};
  const store=new Map([[STORAGE_KEY,JSON.stringify(seed)]]);
  const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  const before=store.get(STORAGE_KEY);
  assert.equal(STORAGE_KEY,'maalsi-english-qcm-v1');
  assert.deepEqual(loadState(storage),seed); assert.equal(store.get(STORAGE_KEY),before);
  saveState(seed,storage); assert.deepEqual(JSON.parse(store.get(STORAGE_KEY)),seed);
  assert.equal(store.size,1);
  assert.deepEqual(loadState({getItem:()=>'{broken'}),defaultState());
});
test('Documentation de fondation conservée',()=>{
  for(const p of ['docs/AUDIT.md','docs/PROJECT_SCOPE.md','docs/ARCHITECTURE.md','docs/ROADMAP.md','docs/TEST_PLAN.md','docs/RECOVERY.md']) assert.ok(read(p).length>100);
});
