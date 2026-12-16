import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {defaultLearning,readLearning,reviewCard,recordLearningReview,learningStatus,learningOverview,planLearning,validateLearning,LEARNING_INTERVALS,localLearningDay} from '../src/core/learning-engine.js';
import {validateProgressBackup,makeProgressBackup} from '../src/services/progress-repository.js';
import {defaultState} from '../src/services/storage.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const programs=['maalsi-a4-2026','maalsi-a5-2027'].map(id=>({...read('src/data/programs/'+id+'.json'),data:read('src/data/catalogue/'+id+'.json')}));
const DAY=86400000, NOW=Date.parse('2026-12-16T12:00:00Z');
test('Échéances déterministes: 1/3/7/14/30/60/120 jours, plafonnement',()=>{
  let card,at=NOW;
  for(let i=0;i<LEARNING_INTERVALS.length;i++){
    card=reviewCard(card,'good',at);
    assert.equal(card.stage,i+1);assert.equal(card.dueAt-at,LEARNING_INTERVALS[i]*DAY);
    at=card.dueAt;
  }
  assert.equal(reviewCard(card,'good',at).dueAt-at,120*DAY);
});
test('Oubli, difficulté, facilité et absence de promotion avant échéance',()=>{
  const first=reviewCard(null,'good',NOW);
  const early=reviewCard(first,'easy',NOW+1000);
  assert.equal(early.stage,first.stage);assert.equal(early.dueAt,first.dueAt);
  const easy=reviewCard(first,'easy',first.dueAt);
  assert.equal(easy.stage,3);assert.equal(easy.dueAt-first.dueAt,7*DAY);
  const hard=reviewCard(easy,'hard',easy.dueAt);
  assert.equal(hard.stage,1);assert.equal(hard.dueAt-easy.dueAt,DAY);
  const forgot=reviewCard(hard,'again',hard.lastReviewedAt+500);
  assert.equal(forgot.stage,0);assert.equal(forgot.dueAt-forgot.lastReviewedAt,600000);assert.equal(forgot.lapses,1);
  assert.throws(()=>reviewCard(null,'invalid',NOW));
});
test('Historique intact, échéances inconnues à replanifier, objectif unique quotidien',()=>{
  const p=programs[0],state={...defaultState(),stats:{w01:{attempts:5,correct:4,lastWrong:false,streak:3}}};
  const before=JSON.stringify(state);
  assert.equal(learningStatus(p.data[0],state,NOW).kind,'legacy');
  assert.equal(learningOverview(p.data,state,NOW).due,1);
  assert.equal(learningOverview(p.data,state,NOW).new,125);
  assert.equal(JSON.stringify(state),before);
  state.learning=recordLearningReview(state,'w01','good',NOW);
  state.learning=recordLearningReview(state,'w01','good',NOW+1000);
  assert.equal(learningOverview(p.data,state,NOW+1000).reviewedToday,1);
  assert.equal(learningOverview(p.data,state,NOW+2*DAY).reviewedToday,0);
  assert.equal(state.stats.w01.correct,4);
  assert.equal(learningStatus(p.data[0],state,NOW+DAY).kind,'due');
});
test('Sélection mixte déterministe, aucun doublon, aucune omission même avec backlog',()=>{
  for(const p of programs){
    const state=defaultState();
    for(const item of p.data.slice(0,30))state.stats[item.id]={attempts:1,correct:0,lastWrong:true,streak:0};
    const initial=planLearning(p.data,state,15,NOW);
    assert.equal(initial.length,15);assert.equal(initial.filter(x=>state.stats[x.id]).length,10);
    assert.deepEqual(initial,planLearning(p.data,state,15,NOW));
    const seen=new Set();
    while(seen.size<p.data.length){
      const batch=planLearning(p.data,state,15,NOW);
      assert.ok(batch.length>0);
      for(const item of batch){
        assert.ok(!seen.has(item.id));seen.add(item.id);
        state.learning=recordLearningReview(state,item.id,'good',NOW);
      }
    }
    assert.equal(planLearning(p.data,state,15,NOW).length,0);
    const all=planLearning(p.data,state,p.data.length,NOW,true);
    assert.equal(all.length,p.data.length);assert.equal(new Set(all.map(x=>x.id)).size,p.data.length);
    assert.equal(planLearning(p.data,state,15,NOW+DAY).length,15);
  }
});
test('Sauvegardes anciennes compatibles et plan de révision validé par programme',()=>{
  const [a4,a5]=programs;
  const legacy=makeProgressBackup(programs,()=>defaultState(),a4.id);
  assert.deepEqual(validateProgressBackup(programs,legacy),legacy);
  const state={...defaultState(),learning:{...defaultLearning(),goal:5}};
  state.learning=recordLearningReview(state,'d50','easy',NOW);
  const backup=makeProgressBackup(programs,id=>id===a5.id?state:defaultState(),a5.id);
  assert.deepEqual(validateProgressBackup(programs,backup),backup);
  assert.throws(()=>validateLearning(a4,state.learning));
  for(const change of [x=>x.goal=0,x=>x.cards.d50.stage=99,x=>x.cards.d50.dueAt=-1,x=>x.cards.d50.lapses=10,x=>x.cards.d50.lastRating='unknown']){
    const bad=structuredClone(backup);change(bad.programs[a5.id].learning);assert.throws(()=>validateProgressBackup(programs,bad));
  }
});
