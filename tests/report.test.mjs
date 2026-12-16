import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createProgressPdf,displayProgramName,displaySessionTitle} from '../src/services/progress-report.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const programs=['maalsi-a4-2026','maalsi-a5-2027'].map(id=>({...read('src/data/programs/'+id+'.json'),data:read('src/data/catalogue/'+id+'.json')}));
test('PDF export: both programs, valid xref and streams, no data mutation',()=>{
  const state={stats:{w01:{attempts:4,correct:3,lastWrong:false}},bestExam:111,history:[{title:'Révision libre',score:4,total:5,finishedAt:'2026-12-16T10:00:00Z'}]};
  const before=JSON.stringify(state);
  const bytes=createProgressPdf(programs,id=>id===programs[0].id?state:{stats:{}},new Date('2026-12-16T12:00:00Z'));
  const pdf=Buffer.from(bytes).toString('ascii');
  assert.equal(displayProgramName(programs[0]),'MAALSI 1 — 2026');assert.equal(displayProgramName(programs[1]),'MAALSI 2 — 2027');
  assert.equal(displaySessionTitle('Examen blanc MAALSI A5 — 2027'),'Examen blanc MAALSI 2 — 2027');
  assert.equal(displaySessionTitle('Simulation A4'),'Simulation MAALSI 1');
  assert.ok(pdf.startsWith('%PDF-1.4'));assert.ok(pdf.endsWith('%%EOF\n'));
  const xref=Number(pdf.match(/startxref\n(\d+)/)[1]);assert.equal(pdf.slice(xref,xref+4),'xref');
  const offsets=[...pdf.matchAll(/^(\d{10}) 00000 n $/gm)].map(m=>Number(m[1]));
  offsets.forEach((offset,i)=>assert.ok(pdf.slice(offset).startsWith((i+1)+' 0 obj\n')));
  for(const m of pdf.matchAll(/\/Length (\d+) >>\nstream\n([\s\S]*?)endstream/g))assert.equal(m[2].length,Number(m[1]));
  const strings=[...pdf.matchAll(/<([0-9a-f]+)> Tj/g)].map(m=>Buffer.from(m[1],'hex').toString('latin1')).join('\n');
  for(const expected of ['MAALSI 1','MAALSI 2','111 / 125','Révision libre','Rapport personnel de progression'])assert.ok(strings.includes(expected),expected);
  assert.equal(JSON.stringify(state),before);
});
test('PDF pagination with many sessions and long titles',()=>{
  const history=Array.from({length:100},(_,i)=>({title:'Session '+i+' '+('texte '.repeat(60)),score:4,total:5,finishedAt:'2026-12-16T10:00:00Z'}));
  const pdf=Buffer.from(createProgressPdf(programs,()=>({stats:{},history}))).toString('ascii');
  assert.ok(Number(pdf.match(/\/Type \/Pages \/Count (\d+)/)[1])>5);
  assert.ok(pdf.includes(Buffer.from('Session 99','latin1').toString('hex')));
});
