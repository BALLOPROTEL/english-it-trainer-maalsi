import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {newExam,restoreExam,snapshotExam,summarizeQuiz} from '../src/core/exam-engine.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
test('Release candidate: version and lock agree, dependency pins preserved',()=>{
  const pkg=read('package.json'),lock=read('package-lock.json');
  assert.equal(pkg.version,lock.version);assert.equal(pkg.version,lock.packages[''].version);
  assert.deepEqual(pkg.devDependencies,lock.packages[''].devDependencies);
  assert.equal(Object.keys(pkg.dependencies||{}).length,0);
});
test('Release integrity: both official catalogues and learning engines remain byte-identical',()=>{
  const paths=['src/data/catalogue/maalsi-a4-2026.json','src/data/catalogue/maalsi-a5-2027.json','src/data/programs/maalsi-a4-2026.json','src/data/programs/maalsi-a5-2027.json','src/core/quiz-engine.js','src/core/exam-engine.js','src/core/learning-engine.js','src/core/language-engine.js','src/core/program-engine.js','src/services/storage.js','src/services/progress-repository.js'];
  for(const p of paths){
    const baseline=execFileSync('git',['show','5925ed716f800b9c296637dd48cace7c148db63a:'+p],{maxBuffer:2e6});
    const current=fs.readFileSync(new URL('../'+p,import.meta.url));
    if(p==='src/services/progress-repository.js'){
      // Authorized security-only change: the session ID function; all other bytes must agree.
      const before="export function newSessionId() {\n  return globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+\"-\"+Math.random().toString(36).slice(2);\n}";
      const after="export function newSessionId(provider=globalThis.crypto) {\n  if(typeof provider?.randomUUID===\"function\")return provider.randomUUID();\n  if(typeof provider?.getRandomValues!==\"function\")throw Error(\"Générateur cryptographique indisponible sur ce navigateur.\");\n  const bytes=provider.getRandomValues(new Uint8Array(16));\n  bytes[6]=(bytes[6]&15)|64;\n  bytes[8]=(bytes[8]&63)|128;\n  const hex=Array.from(bytes,b=>b.toString(16).padStart(2,\"0\")).join(\"\");\n  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join(\"-\");\n}";
      assert.ok(baseline.toString('utf8').includes(before));
      assert.deepEqual(current,Buffer.from(baseline.toString('utf8').replace(before,after)),p);
    }else assert.deepEqual(current,baseline,p);
  }
});
test('Complete exams: both programs, all grade boundaries and resume snapshot',()=>{
  for(const id of ['maalsi-a4-2026','maalsi-a5-2027']){
    const program={...read('src/data/programs/'+id+'.json'),data:read('src/data/catalogue/'+id+'.json')};
    for(const [grade,threshold] of Object.entries(program.exam.grades)){
      const quiz=newExam(program,'Final acceptance');
      quiz.answers=quiz.questions.map((q,i)=>({item:q.item,selected:i<threshold?q.item.answer:null,correct:i<threshold}));
      const restored=restoreExam(program,snapshotExam(program,quiz));
      assert.ok(restored);const result=summarizeQuiz(program,restored);
      assert.equal(result.score,threshold);assert.equal(result.grade,grade);assert.equal(result.rows.length,program.exam.total);
    }
  }
});
