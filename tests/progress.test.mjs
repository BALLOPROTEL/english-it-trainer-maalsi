import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createProgressRepository,validateProgressBackup,makeProgressBackup,makeSessionRecord,newSessionId} from '../src/services/progress-repository.js';
import {defaultState,storageKeyFor} from '../src/services/storage.js';
import {newExam,snapshotExam} from '../src/core/exam-engine.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const programs=['maalsi-a4-2026','maalsi-a5-2027'].map(id=>({...read('src/data/programs/'+id+'.json'),data:read('src/data/catalogue/'+id+'.json')}));
const [a4,a5]=programs;
const seed={stats:{w01:{attempts:5,correct:4,lastWrong:false,streak:3}},bestExam:111,theme:'dark',extra:'preserved'};
function memoryStorage(initial={}){
  const m=new Map(Object.entries(initial));return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
}
test('Fallback local : conservation octet pour octet, isolation et conflit',async()=>{
  const key=storageKeyFor(a4.id),storage=memoryStorage({[key]:JSON.stringify(seed,null,2)});
  const original=storage.getItem(key);const repo=createProgressRepository(programs,{storage,indexedDB:null});
  await repo.initialize();assert.equal(repo.getStatus(),'fallback');assert.deepEqual(repo.read(a4.id),seed);
  assert.equal(storage.getItem(key),original);assert.equal(storage.getItem(storageKeyFor(a5.id)),null);
  assert.equal(repo.save(a5.id,{...defaultState(),theme:'dark'}),true);
  assert.equal(storage.getItem(key),original);
  storage.setItem(key,JSON.stringify({...seed,bestExam:120}));
  assert.equal(repo.save(a4.id,seed),false);assert.equal(repo.getStatus(),'conflict');
  assert.equal(JSON.parse(storage.getItem(key)).bestExam,120);
});
test('Sauvegarde complète et validation stricte, reprise incluse',()=>{
  const exam=newExam(a5,'A5');exam.sessionId='resume-test';
  const state={...defaultState(),activeExam:snapshotExam(a5,exam)};
  const backup=makeProgressBackup(programs,id=>id===a4.id?seed:state,a5.id);
  assert.deepEqual(validateProgressBackup(programs,backup),backup);
  for(const change of [b=>b.version=2,b=>delete b.programs[a4.id],b=>b.programs[a4.id].stats.w01.correct=99,b=>b.programs[a5.id].activeExam.programId=a4.id,b=>b.selectedProgram='unknown',b=>b.programs[a4.id].stats.fake={attempts:1,correct:1,lastWrong:false}]){
    const bad=structuredClone(backup);change(bad);assert.throws(()=>validateProgressBackup(programs,bad));
  }
  const polluted=JSON.parse(JSON.stringify(backup).replace('"extra":"preserved"','"__proto__":{"bad":true}'));
  assert.throws(()=>validateProgressBackup(programs,polluted));
});
test('Historique : réponse et score vérifiés',()=>{
  const item=a4.data[0],quiz={sessionId:'session-test',title:'Révision',exam:false};
  const history=[makeSessionRecord(quiz,{score:1,total:1,rows:[{item,selected:item.answer}]})];
  const backup=makeProgressBackup(programs,id=>id===a4.id?{...seed,history}:defaultState(),a4.id);
  assert.deepEqual(validateProgressBackup(programs,backup),backup);
  backup.programs[a4.id].history[0].score=0;assert.throws(()=>validateProgressBackup(programs,backup));
});
test('Import refusé si IndexedDB indisponible : source intacte',async()=>{
  const key=storageKeyFor(a4.id),storage=memoryStorage({[key]:JSON.stringify(seed)});
  const repo=createProgressRepository(programs,{storage,indexedDB:null});await repo.initialize();
  const before=storage.getItem(key);const backup=repo.backup(a4.id);backup.programs[a4.id].bestExam=120;
  await assert.rejects(repo.restore(backup,a4.id));assert.equal(storage.getItem(key),before);
});

test('Identifiants de session : UUID natif, repli cryptographique et absence de source sûre',()=>{
  const native='12345678-1234-4234-8234-123456789abc';
  assert.equal(newSessionId({randomUUID:()=>native}),native);
  let calls=0;
  const provider={getRandomValues(bytes){calls++;bytes.fill(255);return bytes;}};
  assert.equal(newSessionId(provider),'ffffffff-ffff-4fff-bfff-ffffffffffff');
  assert.equal(calls,1);
  assert.throws(()=>newSessionId({}),/cryptographique indisponible/);
  const ids=new Set(Array.from({length:100},()=>newSessionId()));
  assert.equal(ids.size,100);
  for(const id of ids)assert.match(id,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});
test('Les anciens identifiants de session demeurent restaurables',()=>{
  const exam=newExam(a5,'Ancien examen');exam.sessionId='legacy-abc123';
  const state={...defaultState(),activeExam:snapshotExam(a5,exam)};
  const backup=makeProgressBackup(programs,id=>id===a5.id?state:defaultState(),a5.id);
  assert.deepEqual(validateProgressBackup(programs,backup),backup);
});
