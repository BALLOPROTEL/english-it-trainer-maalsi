import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {makeOptions,answerFor} from '../src/core/quiz-engine.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const a4=read('src/data/catalogue/maalsi-a4-2026.json');
const a5=read('src/data/catalogue/maalsi-a5-2027.json');
const program=read('src/data/programs/maalsi-a5-2027.json');
const sourceHash='c0f01696d128d58ef9f5b90d6bed7df153b99ec539c99c18c23816d2bca52208';
test('A5: concordance intégrale avec extraction indépendante du PDF (SHA-256 canonique)',()=>{
  assert.equal(createHash('sha256').update(JSON.stringify(a5),'utf8').digest('hex'),sourceHash);
  assert.equal(program.source.canonicalCatalogueSha256,sourceHash);
});
test('A5: 151 entrées, IDs stables et 50/51/50',()=>{
  assert.equal(a5.length,151);
  assert.equal(new Set(a5.map(x=>x.id)).size,151);
  for(const [type,count,prefix] of [['word',50,'w'],['expression',51,'e'],['definition',50,'d']]){
    const group=a5.filter(x=>x.type===type);
    assert.deepEqual(group.map(x=>x.id),Array.from({length:count},(_,i)=>prefix+String(i+1).padStart(2,'0')));
    for(const x of group){
      assert.ok(x.answer.trim());
      assert.ok(x.sourcePages.every(p=>Number.isInteger(p)&&p>=1&&p<=11));
      assert.equal(x.page,x.sourcePages[0]);
      if(type==='definition'){assert.ok(x.frTerm.trim()&&x.definition.trim()&&x.definitionFr.trim());}
      else assert.ok(x.fr.trim());
    }
  }
});
test('A5: 126 notions communes inchangées hors provenance et définition FR',()=>{
  for(const x of a4){
    const y=a5.find(i=>i.id===x.id);
    assert.ok(y,x.id);
    for(const field of x.type==='definition'?['type','frTerm','answer','definition']:['type','fr','answer']){
      assert.equal(y[field],x[field],x.id+' '+field);
    }
  }
  assert.deepEqual(a5.filter(x=>!a4.some(y=>y.id===x.id)).map(x=>x.id),Array.from({length:25},(_,i)=>'d'+(i+26)));
});
test('A5: pages multiples exactes, 25 nouvelles définitions, règles provisoires',()=>{
  assert.deepEqual(a5.filter(x=>x.sourcePages.length>1).map(x=>[x.id,x.sourcePages]),[['d08',[5,6]],['d15',[6,7]],['d29',[8,9]],['d38',[9,10]],['d46',[10,11]]]);
  assert.deepEqual(program.counts,{word:50,expression:51,definition:50,total:151});
  assert.equal(program.newDefinitionIds.length,25);
  assert.equal(program.exam.status,'provisional');
  assert.equal(program.exam.date,null);
  assert.equal(Object.values(program.exam.quotas).reduce((a,b)=>a+b,0),150);
  assert.deepEqual(program.exam.grades,{A:120,B:90,C:60,D:0});
});
test('A5: moteur existant accepte chaque notion avec quatre choix distincts',()=>{
  for(const x of a5){
    const opts=makeOptions(x,a5);
    assert.equal(opts.length,4);
    assert.equal(new Set(opts).size,4);
    assert.equal(opts.filter(v=>v===answerFor(x)).length,1);
  }
});
