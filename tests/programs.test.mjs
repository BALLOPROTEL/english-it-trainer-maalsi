import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {preparePrograms, filterProgramItems, sampleProgramExam, gradeForProgram,pageLabel} from '../src/core/program-engine.js';
import {loadState,saveState,defaultState,storageKeyFor,loadSelectedProgram,saveSelectedProgram,PROGRAM_PREF_KEY,STORAGE_KEY} from '../src/services/storage.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const programs=preparePrograms(['maalsi-a4-2026','maalsi-a5-2027'].map(id=>({...read('src/data/programs/'+id+'.json'),data:read('src/data/catalogue/'+id+'.json')})));
const [a4,a5]=programs;
test('Programmes indépendants : 126/151 notions, 25 nouveautés, provenance A5',()=>{
  assert.equal(filterProgramItems(a4).length,126);
  assert.equal(filterProgramItems(a5).length,151);
  assert.equal(filterProgramItems(a4,'new').length,0);
  assert.deepEqual(filterProgramItems(a5,'new').map(x=>x.id),Array.from({length:25},(_,i)=>'d'+(i+26)));
  assert.equal(pageLabel(a5.data.find(x=>x.id==='d08')),'5–6');
  assert.equal(a5.exam.date,null);
});
test('Examens A4 et A5 stratifiés, sans doublons',()=>{
  for(let i=0;i<20;i++) {
    const old=sampleProgramExam(a4), fresh=sampleProgramExam(a5);
    assert.equal(old.length,125); assert.equal(new Set(old.map(x=>x.id)).size,125);
    assert.deepEqual(['word','expression','definition'].map(t=>old.filter(x=>x.type===t).length),[50,50,25]);
    assert.equal(fresh.length,150); assert.equal(new Set(fresh.map(x=>x.id)).size,150);
    assert.deepEqual(['word','expression','definition'].map(t=>fresh.filter(x=>x.type===t).length),[50,50,50]);
  }
  for(const [p,points] of [[a4,[[0,'D'],[49,'D'],[50,'C'],[74,'C'],[75,'B'],[99,'B'],[100,'A'],[125,'A']]],[a5,[[0,'D'],[59,'D'],[60,'C'],[89,'C'],[90,'B'],[119,'B'],[120,'A'],[150,'A']]]]){
    for(const [score,grade] of points) assert.equal(gradeForProgram(p,score),grade);
    assert.throws(()=>gradeForProgram(p,p.exam.total+1));
  }
});
test('Stockage : aucun transfert implicite, préférence et reset isolés',()=>{
  const legacy={stats:{w01:{attempts:5,correct:4,lastWrong:false,streak:3}},bestExam:111,theme:'dark',extra:'preserved'};
  const data=new Map([[STORAGE_KEY,JSON.stringify(legacy)]]);
  const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const original=data.get(STORAGE_KEY), k4=storageKeyFor(a4.id), k5=storageKeyFor(a5.id);
  assert.equal(k4,STORAGE_KEY);assert.notEqual(k4,k5);
  assert.deepEqual(loadState(storage,k5),defaultState());assert.equal(data.size,1);
  assert.equal(loadSelectedProgram(programs,storage).id,a4.id);
  saveSelectedProgram(a5.id,storage);assert.equal(loadSelectedProgram(programs,storage).id,a5.id);
  assert.equal(data.get(PROGRAM_PREF_KEY),a5.id);
  saveState({...defaultState(),stats:{w01:{attempts:1,correct:0,lastWrong:true,streak:0}}},storage,k5);
  assert.equal(loadState(storage,k5).stats.w01.correct,0);
  assert.deepEqual(loadState(storage,k4),legacy);
  saveState(defaultState(),storage,k5);
  assert.equal(data.get(STORAGE_KEY),original);
  saveSelectedProgram('unknown',storage);assert.equal(loadSelectedProgram(programs,storage).id,a4.id);
});
test('Registre extensible et contrôle des données incohérentes',()=>{
  const third={...a4,id:'future-program',year:2028,title:'Futur',data:a4.data};
  assert.equal(preparePrograms([...programs,third]).length,3);
  assert.throws(()=>preparePrograms([a4,{...a5,id:a4.id}]));
  assert.throws(()=>preparePrograms([{...a5,data:a5.data.slice(1)}]));
});
