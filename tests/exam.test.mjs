import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {newExam,snapshotExam,restoreExam,summarizeQuiz} from '../src/core/exam-engine.js';
import {questionPrompt,promptFor,makeOptions,answerKey,distractorAllowed} from '../src/core/quiz-engine.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const programs=['maalsi-a4-2026','maalsi-a5-2027'].map(id=>({...read('src/data/programs/'+id+'.json'),data:read('src/data/catalogue/'+id+'.json')}));
test('Masquage des réponses et variantes explicites, sans modification de source',()=>{
  const a5=programs[1];const original=JSON.stringify(a5.data);
  for(const item of a5.data){
    const masked=questionPrompt(item);
    assert.ok(masked.trim());
    if(item.type==='definition') assert.ok(!answerKey(masked).includes(answerKey(item.answer)),item.id);
    else assert.equal(masked,promptFor(item));
  }
  for(const [id,term] of [['d02','ERP'],['d06','Version management'],['d10','test policy'],['d11','query'],['d24','quality approach'],['d33','milestone'],['d34','critical path'],['d36','stakeholder'],['d42','OBS']]){
    assert.ok(!questionPrompt(a5.data.find(i=>i.id===id)).toLowerCase().includes(term.toLowerCase()),id);
  }
  assert.equal(JSON.stringify(a5.data),original);
});
test('Distracteurs distincts normalisés et paires ambiguës exclues',()=>{
  for(const p of programs) for(const item of p.data) for(let i=0;i<3;i++){
    const options=makeOptions(item,p.data);
    assert.equal(options.length,4);assert.equal(new Set(options.map(answerKey)).size,4);
    assert.equal(options.filter(o=>o===item.answer).length,1);
    for(const o of options.filter(x=>x!==item.answer)) assert.ok(p.data.some(c=>c.answer===o&&distractorAllowed(item,c)));
  }
  const p=programs[1];
  assert.equal(distractorAllowed(p.data.find(x=>x.id==='w48'),p.data.find(x=>x.id==='w50')),false);
  assert.throws(()=>makeOptions(p.data[0],[p.data[0]]));
});
test('Reprise: ordre, options, réponse nulle, score exact, aucune confiance dans le score stocké',()=>{
  for(const p of programs){
    const q=newExam(p,'Test');q.answers=q.questions.slice(0,3).map((x,i)=>({item:x.item,selected:i===1?null:x.item.answer,correct:i!==1}));
    const saved=JSON.parse(JSON.stringify(snapshotExam(p,q)));
    const resumed=restoreExam(p,saved);
    assert.equal(resumed.index,3);assert.deepEqual(resumed.questions,q.questions);assert.deepEqual(resumed.answers,q.answers);
    assert.equal(restoreExam(p,{...saved,programId:'other'}),null);
    assert.equal(restoreExam(p,{...saved,selected:['forged']}),null);
    assert.equal(restoreExam(p,{...saved,questions:[saved.questions[0],...saved.questions.slice(0,-1)]}),null);
    assert.throws(()=>summarizeQuiz(p,resumed));
    resumed.answers=resumed.questions.map((x,i)=>({item:x.item,selected:i<40?null:x.item.answer,correct:true}));
    const result=summarizeQuiz(p,resumed);
    assert.equal(result.score,p.exam.total-40);assert.equal(result.mistakes.length,40);assert.equal(result.rows.length,p.exam.total);
    assert.equal(restoreExam(p,snapshotExam(p,resumed)).answers.length,p.exam.total);
  }
});
test('Exhaustif: toutes les questions et aucune note officielle',()=>{
  for(const p of programs){
    const q={exam:false,questions:p.data.map(item=>({item})),answers:p.data.map(item=>({item,selected:null,correct:false}))};
    const result=summarizeQuiz(p,q);assert.equal(result.total,p.counts.total);assert.equal(result.score,0);assert.equal(result.grade,null);
    assert.equal(result.mistakes.length,p.counts.total);
  }
});
