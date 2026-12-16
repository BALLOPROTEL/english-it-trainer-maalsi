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
    assert.deepEqual(fs.readFileSync(new URL('../'+p,import.meta.url)),baseline,p);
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
