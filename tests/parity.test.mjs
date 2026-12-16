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
test('CSS et structure HTML A4 préservées hors ajouts multi-programmes documentés',()=>{
  assert.ok(read('src/styles/app.css').startsWith(legacy.match(/  <style>\n([\s\S]*?)  <\/style>/)[1]));
  const strip=s=>s.replace(/  <style>\n[\s\S]*?  <\/style>/,'  <link rel="stylesheet" href="./styles/app.css">').replace(/  <script>\n[\s\S]*?  <\/script>/,'  <script type="module" src="./main.js"></script>');
  let template = read('src/index.html');
  template = template.replace("    <div class=\"program-switch\" id=\"programSwitch\">\n      <label for=\"programSelect\">Programme de révision</label>\n      <select id=\"programSelect\" aria-label=\"Programme de révision\"></select>\n    </div>\n",'');
  for(const [before,after] of [["<div class=\"brand-subtitle\">","<div class=\"brand-subtitle\" id=\"programSubtitle\">"],["<p>50 mots, 51 expressions listées","<p id=\"programIntro\">50 mots, 51 expressions listées"],["<strong>17 juillet</strong>","<strong id=\"examDateLabel\">17 juillet</strong>"],["<span>Vendredi matin · <b id=\"countdownText\">","<span><span id=\"examDateNote\">Vendredi matin</span> · <b id=\"countdownText\">"],["<p>125 questions tirées du support","<p id=\"examModeDescription\">125 questions tirées du support"],["<div class=\"mode-meta\">Format complet","<div class=\"mode-meta\" id=\"examModeMeta\">Format complet"],["<div class=\"mode-meta\">Consulter les 126 entrées","<div class=\"mode-meta\" id=\"libraryModeMeta\">Consulter les 126 entrées"],["<option value=\"definition\">25 définitions expert</option>","<option value=\"definition\">25 définitions expert</option>\n              <option value=\"new\" id=\"newCategory\" hidden disabled>Nouvelles définitions</option>"],["<p class=\"footer-note\">","<p class=\"footer-note\" id=\"programNote\">"],["<button class=\"tab\" data-filter=\"definition\">Définitions</button>","<button class=\"tab\" data-filter=\"definition\">Définitions</button>\n          <button class=\"tab hidden\" data-filter=\"new\" id=\"newLibraryTab\">Nouveautés A5</button>"]]) {
    assert.ok(template.includes(after),after);
    template=template.replace(after,before);
  }
  for(const [before,after] of [["              <button class=\"secondary-btn\" id=\"examStartBtn\">Lancer l’examen blanc</button>","              <button class=\"secondary-btn\" id=\"examStartBtn\">Lancer l’examen blanc</button>\n              <button class=\"secondary-btn hidden\" id=\"resumeExamBtn\">Reprendre l’examen</button>"],["        <button class=\"mode-card\" id=\"libraryBtn\">","        <button class=\"mode-card\" id=\"exhaustiveModeBtn\">\n          <div><div class=\"mode-icon\">∞</div><h3>Entraînement exhaustif</h3><p>Toutes les notions, correction immédiate, sans barème officiel.</p></div>\n          <div class=\"mode-meta\" id=\"exhaustiveModeMeta\"></div>\n        </button>\n        <button class=\"mode-card\" id=\"libraryBtn\">"],["        <div class=\"result-actions\">","        <details id=\"allCorrectionsDetails\" class=\"corrections-details\">\n          <summary id=\"allCorrectionsSummary\">Consulter toutes les réponses</summary>\n          <div class=\"mistake-list\" id=\"allCorrections\"></div>\n        </details>\n        <div class=\"result-actions\">"]]) {
    assert.ok(template.includes(after),after);
    template=template.replace(after,before);
  }
  assert.ok(template.includes("      <section class=\"storage-panel\" aria-label=\"Sauvegarde et historique\">\n        <h2>Mes données</h2>\n        <p id=\"storageStatus\" role=\"status\">Initialisation du stockage…</p>\n        <div class=\"storage-actions\">\n          <button class=\"secondary-btn\" id=\"exportBackupBtn\">Exporter A4 et A5</button>\n          <button class=\"secondary-btn\" id=\"importBackupBtn\">Restaurer une sauvegarde</button>\n          <button class=\"ghost-btn\" id=\"previousBackupBtn\" disabled>Exporter l’état avant restauration</button>\n          <input type=\"file\" id=\"backupFile\" accept=\".json,application/json\" hidden>\n        </div>\n        <details class=\"history-details\">\n          <summary>Historique · <span id=\"historyCount\">0 session(s)</span></summary>\n          <div id=\"historyList\"></div>\n        </details>\n      </section>\n"));
  template=template.replace("      <section class=\"storage-panel\" aria-label=\"Sauvegarde et historique\">\n        <h2>Mes données</h2>\n        <p id=\"storageStatus\" role=\"status\">Initialisation du stockage…</p>\n        <div class=\"storage-actions\">\n          <button class=\"secondary-btn\" id=\"exportBackupBtn\">Exporter A4 et A5</button>\n          <button class=\"secondary-btn\" id=\"importBackupBtn\">Restaurer une sauvegarde</button>\n          <button class=\"ghost-btn\" id=\"previousBackupBtn\" disabled>Exporter l’état avant restauration</button>\n          <input type=\"file\" id=\"backupFile\" accept=\".json,application/json\" hidden>\n        </div>\n        <details class=\"history-details\">\n          <summary>Historique · <span id=\"historyCount\">0 session(s)</span></summary>\n          <div id=\"historyList\"></div>\n        </details>\n      </section>\n",'');
  for(const block of ["      <section class=\"learning-panel\" aria-label=\"Plan de révision\">\n        <h2>Mon plan de révision</h2>\n        <div class=\"learning-grid\">\n          <div><span>À réviser</span><strong id=\"learningDue\">0</strong></div>\n          <div><span>Nouvelles notions</span><strong id=\"learningNew\">0</strong></div>\n          <div><span>Stables à 7 jours ou plus</span><strong id=\"learningRetained\">0</strong></div>\n          <div><span>Révisées aujourd’hui</span><strong id=\"learningToday\">0/15</strong></div>\n        </div>\n        <div class=\"learning-goal\">\n          <label for=\"reviewGoal\">Objectif quotidien</label>\n          <select id=\"reviewGoal\"><option>5</option><option>10</option><option selected>15</option><option>20</option><option>30</option><option>50</option></select>\n          <progress id=\"dailyProgress\" max=\"15\" value=\"0\" aria-label=\"Progression de l’objectif quotidien\"></progress>\n          <button class=\"primary-btn\" id=\"dailyStartBtn\">Réviser aujourd’hui</button>\n        </div>\n        <p id=\"learningNext\"></p>\n        <p>Les échéances suivent tes rappels réels. Les notions déjà vues sans date sont à replanifier.</p>\n        <div class=\"learning-goal\">\n          <label for=\"flashScope\">Flashcards</label>\n          <select id=\"flashScope\"><option value=\"due\">Échéances et nouveautés</option><option value=\"all\">Toutes les notions</option></select>\n          <button class=\"secondary-btn\" id=\"flashStartBtn\">Commencer les flashcards</button>\n        </div>\n      </section>\n","          <div id=\"flashControls\" class=\"flash-controls hidden\">\n            <button class=\"primary-btn\" id=\"flashRevealBtn\">Révéler la réponse</button>\n            <div class=\"flash-answer hidden\" id=\"flashAnswer\" aria-live=\"polite\"></div>\n            <div id=\"flashRatings\" class=\"flash-ratings hidden\">\n              <p>As-tu retrouvé la réponse avant de la révéler ?</p>\n              <button class=\"secondary-btn\" data-rating=\"again\">Oublié · 10 min</button>\n              <button class=\"secondary-btn\" data-rating=\"hard\">Difficile</button>\n              <button class=\"secondary-btn\" data-rating=\"good\">Bien</button>\n              <button class=\"secondary-btn\" data-rating=\"easy\">Facile</button>\n            </div>\n          </div>\n"]) {
    assert.ok(template.includes(block));template=template.replace(block,'');
  }
  assert.equal(template,strip(legacy));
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
