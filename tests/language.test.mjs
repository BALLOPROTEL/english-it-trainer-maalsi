import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {normalizeLanguage,assessLanguage,makeLanguageAnswer,validLanguageHistoryRow} from '../src/core/language-engine.js';
import {speechAvailable,speakText,stopSpeech} from '../src/services/speech.js';
import {summarizeQuiz} from '../src/core/exam-engine.js';
import {makeSessionRecord,validateProgressBackup,makeProgressBackup} from '../src/services/progress-repository.js';
import {defaultState} from '../src/services/storage.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const programs=['maalsi-a4-2026','maalsi-a5-2027'].map(id=>({...read('src/data/programs/'+id+'.json'),data:read('src/data/catalogue/'+id+'.json')}));
const item=id=>programs[1].data.find(x=>x.id===id);
test('Toutes les réponses officielles reconnues ; normalisation prudente',()=>{
  for(const p of programs)for(const x of p.data){
    assert.equal(assessLanguage(x,x.answer).kind,'official',x.id);
    assert.equal(assessLanguage(x,'  '+x.answer.toUpperCase()+'  ').correct,true,x.id);
    assert.equal(assessLanguage(x,'').correct,false);
  }
  assert.equal(normalizeLanguage('  DÉJÀ — Vu!  '),'deja vu');
  assert.equal(normalizeLanguage('client’s'),'clients');
  assert.equal(assessLanguage(item('w48'),'Mock up').correct,true);
  assert.equal(assessLanguage(item('w23'),'API').kind,'variant');
  assert.equal(assessLanguage(item('w37'),'Search engine optimisation').kind,'variant');
  assert.equal(assessLanguage(item('e34'),'Analyse and identify any potential problems').kind,'variant');
  assert.equal(assessLanguage(item('w44'),'upload').correct,false);
  assert.equal(assessLanguage(item('w17'),'data').correct,false);
  assert.equal(assessLanguage(item('w17'),'not a database').correct,false);
});
test('Réponse réelle, score recalculé et sauvegarde compatible',()=>{
  const p=programs[1],rows=[makeLanguageAnswer(item('w23'),'API','typed'),makeLanguageAnswer(item('w17'),'wrong answer','listening'),makeLanguageAnswer(item('d29'),null,'typed')];
  const quiz={sessionId:'lang-1',title:'Traduction et dictée',exam:false,questions:rows.map(r=>({item:r.item})),answers:rows};
  const result=summarizeQuiz(p,quiz);assert.equal(result.score,1);assert.equal(result.grade,null);
  const history=[makeSessionRecord(quiz,result)];
  assert.equal(history[0].rows[0].typedResponse,'API');
  assert.equal(history[0].rows[1].typedResponse,'wrong answer');
  const backup=makeProgressBackup(programs,id=>id===p.id?{...defaultState(),history}:defaultState(),p.id);
  assert.deepEqual(validateProgressBackup(programs,backup),backup);
  for(const change of [r=>r.typedResponse='incorrect',r=>r.typedResponse='x'.repeat(501),r=>r.practiceMode='bad',r=>delete r.typedResponse]){
    const bad=structuredClone(backup);change(bad.programs[p.id].history[0].rows[0]);assert.throws(()=>validateProgressBackup(programs,bad));
  }
  assert.equal(validLanguageHistoryRow(item('d29'),{practiceMode:'listening',typedResponse:null,selected:null}),false);
  assert.throws(()=>makeLanguageAnswer(item('w23'),'a'.repeat(501),'typed'));
});
test('Synthèse vocale : voix anglaise, vitesse, arrêt et repli explicite',()=>{
  let failures=0,ended=0,spoken,cancels=0;
  assert.equal(speechAvailable({}),false);
  assert.equal(speakText('API',()=>{}, {env:{},onUnavailable:()=>failures++}),false);
  const env={SpeechSynthesisUtterance:class{constructor(text){this.text=text;}},speechSynthesis:{
    cancel:()=>cancels++,getVoices:()=>[{lang:'fr-FR'},{lang:'en-US'}],speak:u=>{spoken=u;}
  }};
  assert.equal(speechAvailable(env),true);
  assert.equal(speakText('Database',()=>{}, {env,rate:.65,onUnavailable:()=>failures++,onEnd:()=>ended++}),true);
  assert.equal(spoken.text,'Database');assert.equal(spoken.rate,.65);assert.equal(spoken.voice.lang,'en-US');
  spoken.onend();assert.equal(ended,1);
  spoken.onerror({error:'canceled'});assert.equal(failures,1);
  spoken.onerror({error:'voice-unavailable'});assert.equal(failures,2);
  stopSpeech(env);assert.equal(cancels,2);
  env.speechSynthesis.speak=()=>{throw Error('failed');};
  assert.equal(speakText('Test',()=>{}, {env,onUnavailable:()=>failures++}),false);assert.equal(failures,3);
});
