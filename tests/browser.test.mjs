import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const data=JSON.parse(await fs.readFile(path.join(root,'src/data/catalogue/maalsi-a4-2026.json'),'utf8'));
const key='maalsi-english-qcm-v1';
const seed={stats:{w01:{attempts:4,correct:4,lastWrong:false,streak:4},e51:{attempts:1,correct:0,lastWrong:true,streak:0}},bestExam:111,theme:'dark'};
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const workerOverrides=new Map();
const server=createServer(async(req,res)=>{
  try{
    const pathname=new URL(req.url,'http://localhost').pathname;
    const prefix='/english-it-trainer-maalsi/';
    if(!pathname.startsWith(prefix)){res.writeHead(404).end();return;}
    const relative=pathname.slice(prefix.length)||'index.html';
    const target=path.resolve(root,relative);
    if(!target.startsWith(root)){res.writeHead(403).end();return;}
    const body=workerOverrides.has(relative)?workerOverrides.get(relative):await fs.readFile(target);
    res.writeHead(200,{'Content-Type':types[path.extname(target)]||'application/octet-stream','Cache-Control':'no-store'}).end(body);
  }catch{res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/english-it-trainer-maalsi/';
const browser=await chromium.launch();
try{
  for(const entry of ['index.html','dist/index.html']){
    await test('Parcours A4: '+entry,async()=>{
      const context=await browser.newContext();
      try{
        const page=await context.newPage(); const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.addInitScript(({key,seed})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},{key,seed});
        await page.goto(url+entry);
        await page.waitForFunction(()=>document.querySelector('#bestStat').textContent==='111/125');
        assert.equal(await page.locator('#masteredStat').textContent(),'1/126');
        assert.equal(await page.locator('#mistakesStat').textContent(),'1');
        assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
        assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),seed);
        await page.locator('#libraryBtn').click();
        assert.equal(await page.locator('.library-item').count(),126);
        await page.locator('#librarySearch').fill('Wireframe');
        assert.equal(await page.locator('.library-item').count(),1);
        await page.locator('#libraryHomeBtn').click();
        await page.locator('[data-section="modes"]').click();
        await page.locator('#mistakeModeBtn').click();
        assert.match(await page.locator('#quizCounter').textContent(),/1 sur 1/);
        assert.equal(await page.locator('.option-btn').count(),4);
        await page.locator('.option-btn').filter({hasText:data.find(i=>i.id==='e51').answer}).click();
        await page.locator('#nextBtn').click();
        assert.equal(await page.locator('#resultScore').textContent(),'1/1');
        await page.locator('#resultHomeBtn').click();
        assert.equal(await page.locator('#mistakesStat').textContent(),'0');
        await page.locator('#themeBtn').click();
        await page.reload();
        await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
        const state=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
        assert.equal(state.bestExam,111); assert.equal(state.stats.w01.correct,4); assert.equal(state.stats.e51.correct,1);
        await page.locator('#smartStartBtn').click();
        assert.match(await page.locator('#quizCounter').textContent(),/1 sur 15/);
        await page.locator('#quitQuizBtn').click();
        await page.locator('[data-section="modes"]').click();
        await page.locator('#categorySelect').selectOption('word');
        await page.locator('#countSelect').selectOption('10');
        await page.locator('#customStartBtn').click();
        assert.match(await page.locator('#quizCounter').textContent(),/1 sur 10/);
        // Keyboard shortcuts must work with a neutral focus and not reactivate the start button.
        await page.evaluate(()=>document.activeElement?.blur());
        await page.keyboard.press('1');
        await page.locator('#nextBtn').waitFor({state:'visible'});
        await page.keyboard.press('Enter');
        await page.waitForFunction(()=>document.querySelector('#quizCounter').textContent==='Question 2 sur 10');
        assert.equal(await page.locator('#quizCounter').textContent(),'Question 2 sur 10');
        await page.keyboard.press('2');
        await page.locator('#nextBtn').waitFor({state:'visible'});
        await page.locator('#nextBtn').focus();
        await page.keyboard.press('Enter');
        await page.waitForFunction(()=>document.querySelector('#quizCounter').textContent==='Question 3 sur 10');
        assert.equal(await page.locator('#quizCounter').textContent(),'Question 3 sur 10');
        page.once('dialog',d=>d.accept()); await page.locator('#quitQuizBtn').click();
        await page.locator('#examStartBtn').click();
        assert.match(await page.locator('#quizCounter').textContent(),/1 sur 125/);
        assert.equal(await page.locator('#feedbackBox').isVisible(),false);
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
    });
    await test('Isolation multi-programmes : '+entry,async()=>{
      const context=await browser.newContext();
      try{
        const page=await context.newPage(); const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.addInitScript(({key,seed})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},{key,seed});
        await page.goto(url+entry);
        await page.waitForFunction(()=>document.querySelector('#bestStat').textContent==='111/125');
        const original=await page.evaluate(k=>localStorage.getItem(k),key);
        await page.locator('#programSelect').selectOption('maalsi-a5-2027');
        assert.equal(await page.locator('#masteredStat').textContent(),'0/151');
        assert.equal(await page.locator('#bestStat').textContent(),'—');
        assert.equal(await page.locator('#mistakesStat').textContent(),'0');
        assert.match(await page.locator('#programNote').textContent(),/provisoire/);
        assert.equal(await page.locator('#examDateLabel').textContent(),'Date à confirmer');
        await page.locator('#libraryBtn').click();
        assert.equal(await page.locator('.library-item').count(),151);
        await page.locator('#newLibraryTab').click();
        assert.equal(await page.locator('.library-item').count(),25);
        await page.locator('#librarySearch').fill('SWOT');
        assert.equal(await page.locator('.library-item').count(),1);
        assert.match(await page.locator('.library-definition-fr').textContent(),/Forces/);
        await page.locator('#programSelect').selectOption('maalsi-a4-2026');
        assert.equal(await page.locator('.library-item').count(),126);
        assert.equal(await page.locator('#newLibraryTab').isVisible(),false);
        await page.locator('#programSelect').selectOption('maalsi-a5-2027');
        assert.equal(await page.locator('.library-item').count(),151);
        await page.locator('#libraryHomeBtn').click();
        await page.locator('[data-section="modes"]').click();
        await page.locator('#categorySelect').selectOption('new');
        await page.locator('#countSelect').selectOption('all');
        await page.locator('#customStartBtn').click();
        assert.match(await page.locator('#quizCounter').textContent(),/1 sur 25/);
        assert.equal(await page.locator('#programSelect').isDisabled(),true);
        await page.locator('#unknownBtn').click();
        await page.locator('#quitQuizBtn').click();
        assert.equal(await page.locator('#mistakesStat').textContent(),'1');
        const k5=key+':maalsi-a5-2027';
        const newState=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),k5);
        assert.equal(Object.keys(newState.stats).length,1);
        assert.match(Object.keys(newState.stats)[0],/^d(2[6-9]|[34][0-9]|50)$/);
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),original);
        await page.reload();
        await page.waitForFunction(()=>document.querySelector('#masteredStat').textContent==='0/151');
        assert.equal(await page.locator('#programSelect').inputValue(),'maalsi-a5-2027');
        assert.equal(await page.locator('#mistakesStat').textContent(),'1');
        await page.locator('#programSelect').selectOption('maalsi-a4-2026');
        assert.equal(await page.locator('#bestStat').textContent(),'111/125');
        assert.equal(await page.locator('#masteredStat').textContent(),'1/126');
        assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),original);
        await page.locator('#programSelect').selectOption('maalsi-a5-2027');
        await page.locator('[data-section="data"]').click();
        page.once('dialog',d=>d.accept()); await page.locator('#resetBtn').click();
        assert.equal(await page.locator('#mistakesStat').textContent(),'0');
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),original);
        await page.locator('[data-section="home"]').click();
        await page.locator('#examStartBtn').click();
        assert.match(await page.locator('#quizCounter').textContent(),/1 sur 150/);
        assert.match(await page.locator('#quizModeTitle').textContent(),/provisoire/);
        await page.locator('#unknownBtn').click();
        await page.waitForFunction(()=>document.querySelector('#quizCounter').textContent==='Question 2 sur 150');
        await page.locator('#homeBtn').click();
        assert.match(await page.locator('#resumeExamBtn').textContent(),/1\/150/);
        const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),k5);
        assert.equal(saved.activeExam.selected.length,1);
        await page.reload();
        await page.locator('#resumeExamBtn').click();
        assert.equal(await page.locator('#quizCounter').textContent(),'Question 2 sur 150');
        assert.equal(await page.locator('#feedbackBox').isVisible(),false);
        const resumed=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),k5);
        assert.deepEqual(resumed,saved);
        await page.locator('#quitQuizBtn').click();
        await page.locator('#programSelect').selectOption('maalsi-a4-2026');
        await page.waitForTimeout(250);
        assert.equal(await page.locator('#homeView').isVisible(),true);
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),original);
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
    });
    await test('Correction exhaustive et reprise A4 : '+entry,async()=>{
      const context=await browser.newContext();
      try{
        const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
        await page.goto(url+entry);
        await page.locator('#examStartBtn').click();
        const q1=await page.locator('#questionText').textContent();
        const options=await page.locator('.option-btn').allTextContents();
        await page.reload();
        await page.locator('#resumeExamBtn').click();
        assert.equal(await page.locator('#questionText').textContent(),q1);
        assert.deepEqual(await page.locator('.option-btn').allTextContents(),options);
        for(let i=1;i<=125;i++){
          assert.equal(await page.locator('#feedbackBox').isVisible(),false);
          await page.locator('#unknownBtn').click();
          if(i<125) await page.waitForFunction(n=>document.querySelector('#quizCounter').textContent==='Question '+n+' sur 125',i+1);
        }
        await page.locator('#resultScore').waitFor({state:'visible'});
        assert.equal(await page.locator('#resultScore').textContent(),'0/125');
        assert.equal(await page.locator('#resultGrade').textContent(),'Note D');
        assert.equal(await page.locator('#resultMistakes .correction-item').count(),125);
        await page.locator('#allCorrectionsSummary').click();
        assert.equal(await page.locator('#allCorrections .correction-item').count(),125);
        const state=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
        assert.equal(state.bestExam,0);assert.equal(state.activeExam,undefined);
        assert.equal(Object.values(state.stats).reduce((s,x)=>s+x.attempts,0),125);
        await page.locator('#resultHomeBtn').click();
        assert.equal(await page.locator('#resumeExamBtn').isVisible(),false);
        await page.locator('[data-section="modes"]').click();
        await page.locator('#exhaustiveModeBtn').click();
        assert.match(await page.locator('#quizCounter').textContent(),/1 sur 126/);
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
    });
    await test('Migration IndexedDB, historique et restauration : '+entry,async()=>{
      const context=await browser.newContext({acceptDownloads:true});
      try{
        const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
        const legacyRaw=JSON.stringify(seed,null,2);
        await page.addInitScript(({key,legacyRaw})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,legacyRaw);},{key,legacyRaw});
        await page.goto(url+entry);
        await page.waitForFunction(()=>document.querySelector('#storageStatus').dataset.status==='indexeddb');
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),legacyRaw);
        const getRecords=()=>page.evaluate(()=>new Promise((resolve,reject)=>{
          const req=indexedDB.open('maalsi-english-progress',1);
          req.onerror=()=>reject(req.error);req.onsuccess=()=>{
            const db=req.result;const tx=db.transaction('records','readonly');const read=tx.objectStore('records').getAll();
            read.onsuccess=()=>{resolve(read.result);db.close();};read.onerror=()=>reject(read.error);
          };
        }));
        const first=await getRecords();
        assert.equal(first.filter(x=>x.key.startsWith('program:')).length,2);
        assert.deepEqual(first.find(x=>x.key==='program:maalsi-a4-2026').state,seed);
        await page.reload();await page.waitForFunction(()=>document.querySelector('#storageStatus').dataset.status==='indexeddb');
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),legacyRaw);
        assert.deepEqual(await getRecords(),first);
        await page.locator('[data-section="modes"]').click();
        await page.locator('#mistakeModeBtn').click();
        await page.locator('#unknownBtn').click();await page.locator('#nextBtn').click();
        await page.locator('#resultScore').waitFor({state:'visible'});
        await page.locator('#resultHomeBtn').click();
        assert.match(await page.locator('#historyCount').textContent(),/1 session/);
        const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
        assert.equal(saved.history.length,1);assert.equal(saved.history[0].score,0);
        await page.locator('[data-section="data"]').click();await page.locator('#technicalBackup summary').click();
        const downloadPromise=page.waitForEvent('download');await page.locator('#exportBackupBtn').click();const download=await downloadPromise;
        const backup=JSON.parse(await fs.readFile(await download.path(),'utf8'));
        assert.equal(backup.version,1);assert.deepEqual(backup.programs['maalsi-a4-2026'],saved);
        const before=await page.evaluate(k=>localStorage.getItem(k),key);
        const bad=structuredClone(backup);bad.programs['maalsi-a4-2026'].stats.w01.correct=999;
        await page.locator('#backupFile').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(bad))});
        await page.waitForFunction(()=>document.querySelector('#toast').textContent.startsWith('Import refusé'));
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),before);
        const valid=structuredClone(backup);valid.programs['maalsi-a4-2026'].bestExam=120;valid.selectedProgram='maalsi-a5-2027';
        page.once('dialog',d=>d.accept());
        await page.locator('#backupFile').setInputFiles({name:'valid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(valid))});
        await page.waitForFunction(()=>document.querySelector('#programSelect').value==='maalsi-a5-2027');
        assert.equal(await page.locator('#masteredStat').textContent(),'0/151');
        await page.locator('#programSelect').selectOption('maalsi-a4-2026');
        assert.equal(await page.locator('#bestStat').textContent(),'120/125');
        assert.equal(await page.locator('#previousBackupBtn').isDisabled(),false);
        await page.locator('[data-section="data"]').click();if(!await page.locator('#technicalBackup').evaluate(el=>el.open))await page.locator('#technicalBackup summary').click();
        const prevPromise=page.waitForEvent('download');await page.locator('#previousBackupBtn').click();const previous=JSON.parse(await fs.readFile(await (await prevPromise).path(),'utf8'));
        assert.deepEqual(previous.programs['maalsi-a4-2026'],saved);
        await page.reload();await page.waitForFunction(()=>document.querySelector('#storageStatus').dataset.status==='indexeddb');
        assert.equal(await page.locator('#bestStat').textContent(),'120/125');
        const records=await getRecords();
        assert.equal(records.find(x=>x.key==='checkpoint:import').backup.programs['maalsi-a4-2026'].bestExam,111);
        assert.equal(records.find(x=>x.key==='program:maalsi-a4-2026').state.bestExam,120);
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
    });
    await test('Répétition espacée et flashcards isolées : '+entry,async()=>{
      const context=await browser.newContext();
      try{
        const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
        await page.addInitScript(({key,seed})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(seed));},{key,seed});
        await page.goto(url+entry);
        await page.waitForFunction(()=>document.querySelector('#bestStat').textContent==='111/125');
        assert.equal(await page.locator('#learningDue').textContent(),'2');
        assert.equal(await page.locator('#learningNew').textContent(),'124');
        await page.locator('[data-section="learning"]').click();
        await page.locator('#reviewGoal').selectOption('5');
        await page.locator('#flashStartBtn').click();
        assert.equal(await page.locator('#quizCounter').textContent(),'Question 1 sur 5');
        assert.equal(await page.locator('#optionsContainer').isVisible(),false);
        for(let i=1;i<=5;i++){
          assert.equal(await page.locator('#flashAnswer').isVisible(),false);
          assert.equal(await page.locator('#flashRatings').isVisible(),false);
          await page.locator('#flashRevealBtn').click();
          assert.equal(await page.locator('#flashAnswer').isVisible(),true);
          await page.locator('[data-rating="'+(i===1?'again':'good')+'"]').click();
          if(i<5)await page.waitForFunction(n=>document.querySelector('#quizCounter').textContent==='Question '+n+' sur 5',i+1);
        }
        await page.locator('#resultScore').waitFor({state:'visible'});
        assert.equal(await page.locator('#resultScore').textContent(),'4/5');
        assert.match(await page.locator('#resultMessage').textContent(),/Autoévaluation/);
        const state=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
        assert.deepEqual(state.stats,seed.stats);assert.equal(state.bestExam,111);
        assert.equal(state.learning.goal,5);assert.equal(Object.keys(state.learning.cards).length,5);
        assert.equal(state.learning.cards.e51.stage,0);
        assert.equal(state.learning.cards.e51.dueAt-state.learning.cards.e51.lastReviewedAt,600000);
        assert.match(state.history[0].title,/Flashcards/);
        await page.locator('#resultHomeBtn').click();
        assert.equal(await page.locator('#learningToday').textContent(),'5/5');
        const original=await page.evaluate(k=>localStorage.getItem(k),key);
        await page.locator('#programSelect').selectOption('maalsi-a5-2027');
        assert.equal(await page.locator('#learningNew').textContent(),'151');
        assert.equal(await page.locator('#reviewGoal').inputValue(),'15');
        await page.locator('[data-section="learning"]').click();
        await page.locator('#dailyStartBtn').click();
        assert.equal(await page.locator('#quizCounter').textContent(),'Question 1 sur 15');
        await page.locator('#unknownBtn').click();
        await page.locator('#quitQuizBtn').click();
        assert.equal(await page.locator('#learningToday').textContent(),'1/15');
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),original);
        await page.reload();await page.waitForFunction(()=>document.querySelector('#learningToday').textContent==='1/15');
        await page.locator('#programSelect').selectOption('maalsi-a4-2026');
        assert.equal(await page.locator('#reviewGoal').inputValue(),'5');
        assert.equal(await page.locator('#learningToday').textContent(),'5/5');
        assert.equal(await page.locator('#bestStat').textContent(),'111/125');
        await page.locator('[data-section="learning"]').click();
        await page.locator('#flashScope').selectOption('all');
        await page.locator('#flashStartBtn').click();
        assert.equal(await page.locator('#quizCounter').textContent(),'Question 1 sur 126');
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
    });
    await test('UX responsive, navigation et contrastes : '+entry,async()=>{
      const context=await browser.newContext({viewport:{width:320,height:780},reducedMotion:'reduce'});
      try{
        const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
        await page.goto(url+entry);
        await page.waitForFunction(()=>document.querySelector('#storageStatus').dataset.status==='indexeddb');
        const noOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Débordement horizontal');
        const contrast=async()=>page.evaluate(()=>{
          function rgb(s){const values=s.match(/[0-9.]+/g);if(!values||values.length<3)throw Error("Couleur RGB non reconnue : "+s);return values.slice(0,3).map(Number);}
          function luminance(s){const c=rgb(s).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;});return .2126*c[0]+.7152*c[1]+.0722*c[2];}
          return ['#smartStartBtn','#programIntro','.stat-label','.mode-meta','#examStartBtn'].map(selector=>{
            const el=document.querySelector(selector),style=getComputedStyle(el);let node=el,bg=style.backgroundColor;
            while(node.parentElement&&(bg==='rgba(0, 0, 0, 0)'||bg==='transparent')){node=node.parentElement;bg=getComputedStyle(node).backgroundColor;}
            const a=luminance(style.color),b=luminance(bg);return {selector,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
          });
        });
        for(const width of [320,390,768,1280]){
          await page.setViewportSize({width,height:800});await noOverflow();
          for(const row of await contrast())assert.ok(row.ratio>=4.5,row.selector+' '+row.ratio);
        }
        await page.setViewportSize({width:390,height:844});
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(()=>document.activeElement.textContent.trim()),'Aller au contenu');
        await page.keyboard.press('Enter');
        assert.equal(await page.evaluate(()=>document.activeElement.id),'mainContent');
        await page.locator('[data-section="learning"]').click();
        assert.equal(await page.evaluate(()=>document.activeElement.id),'learningHeading');
        assert.equal(await page.locator('[data-section="learning"]').getAttribute('aria-current'),'page');
        await page.locator('[data-section="data"]').click();
        assert.equal(await page.evaluate(()=>document.activeElement.id),'dataHeading');
        await page.locator('[data-section="library"]').click();
        assert.equal(await page.locator('.library-item').count(),126);await noOverflow();
        await page.locator('[data-filter="definition"]').click();
        assert.equal(await page.locator('[data-filter="definition"]').getAttribute('aria-pressed'),'true');
        assert.equal(await page.locator('.library-item').count(),25);
        await page.locator('#programSelect').selectOption('maalsi-a5-2027');
        assert.equal(await page.locator('.library-item').count(),151);await noOverflow();
        await page.locator('#themeBtn').click();
        assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
        assert.equal(await page.locator('#themeBtn').getAttribute('aria-label'),'Activer le thème clair');
        await page.locator('[data-section="home"]').click();
        for(const row of await contrast())assert.ok(row.ratio>=4.5,row.selector+' dark '+row.ratio);
        await page.locator('[data-section="learning"]').click();
        assert.ok((await page.locator('#dailyStartBtn').boundingBox()).height>=44);
        await page.locator('[data-section="home"]').click();
        await page.locator('#smartStartBtn').click();
        assert.equal(await page.locator('#mainNav').isVisible(),false);
        assert.equal(await page.locator('#quizProgress').getAttribute('aria-valuenow'),'0');
        await noOverflow();
        await page.keyboard.press('1');
        await page.locator('#nextBtn').waitFor({state:'visible'});
        await page.keyboard.press('Enter');
        assert.equal(await page.locator('#quizCounter').textContent(),'Question 2 sur 15');
        assert.ok(Number(await page.locator('#quizProgress').getAttribute('aria-valuenow'))>0);
        page.once('dialog',d=>d.accept());await page.locator('#quitQuizBtn').click();
        assert.equal(await page.locator('#mainNav').isVisible(),true);await noOverflow();
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
    });
    await test('Traduction libre, dictée et repli audio : '+entry,async()=>{
      const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
      try{
        const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
        await page.addInitScript(({key,seed})=>{
          if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(seed));
          window.audioCalls=[];
          window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
          Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
            cancel(){},getVoices(){return [{lang:'en-US'}];},
            speak(u){window.audioCalls.push({text:u.text,rate:u.rate});queueMicrotask(()=>window.forceAudioError?u.onerror({error:'voice-unavailable'}):u.onend());}
          }});
        },{key,seed});
        await page.goto(url+entry);
        await page.waitForFunction(()=>document.querySelector('#bestStat').textContent==='111/125');
        await page.locator('[data-section="learning"]').click();
        await page.locator('#languageCategory').selectOption('word');
        await page.locator('#languageCount').selectOption('5');
        await page.locator('#typedStartBtn').click();
        assert.equal(await page.locator('#optionsContainer').isVisible(),false);
        for(let i=1;i<=5;i++){
          const prompt=await page.locator('#questionText').textContent();
          const item=data.find(x=>x.type==='word'&&x.fr===prompt);
          assert.ok(item,prompt);
          const answer=i===1?'wrong answer 123':item.answer.toUpperCase();
          await page.locator('#typedInput').fill(answer);
          await page.locator('#typedSubmit').click();
          assert.match(await page.locator('#feedbackBox').textContent(),i===1?/Réponse à revoir/:/Formulation attendue reconnue/);
          assert.equal(await page.locator('#typedInput').isDisabled(),true);
          await page.locator('#nextBtn').click();
        }
        assert.equal(await page.locator('#resultScore').textContent(),'4/5');
        assert.equal(await page.locator('#resultGrade').isVisible(),false);
        assert.match(await page.locator('#resultMistakes').textContent(),/wrong answer 123/);
        const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
        assert.deepEqual(saved.stats,seed.stats);assert.equal(saved.bestExam,111);
        assert.equal(saved.history[0].rows[0].typedResponse,'wrong answer 123');
        assert.equal(saved.history[0].rows[0].practiceMode,'typed');
        await page.locator('#resultHomeBtn').click();
        await page.reload();
        await page.waitForFunction(()=>document.querySelector('#historyCount').textContent.startsWith('1 session'));
        await page.locator('[data-section="learning"]').click();
        await page.locator('#languageCategory').selectOption('word');
        await page.locator('#languageCount').selectOption('5');
        await page.locator('#listeningStartBtn').click();
        assert.equal(await page.locator('#pageRef').isVisible(),false);
        assert.equal(await page.locator('#questionText').textContent(),'Écoute et retranscris le terme ou l’expression.');
        await page.locator('#listenNormalBtn').click();await page.locator('#listenSlowBtn').click();
        const calls=await page.evaluate(()=>window.audioCalls);
        assert.equal(calls.length,2);assert.equal(calls[0].rate,.9);assert.equal(calls[1].rate,.65);
        assert.equal(calls[0].text,calls[1].text);
        await page.locator('#typedInput').fill(calls[0].text);
        await page.locator('#typedSubmit').click();
        assert.match(await page.locator('#feedbackBox').textContent(),/Formulation attendue reconnue/);
        await page.locator('#nextBtn').click();
        await page.evaluate(()=>{window.forceAudioError=true;});
        await page.locator('#listenNormalBtn').click();
        await page.locator('#audioFallbackBtn').waitFor({state:'visible'});
        page.once('dialog',d=>d.accept());await page.locator('#audioFallbackBtn').click();
        assert.match(await page.locator('#quizModeTitle').textContent(),/Traduction libre/);
        assert.equal(await page.locator('#listeningControls').isVisible(),false);
        assert.equal(await page.locator('#quizCounter').textContent(),'Question 1 sur 4');
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
        await page.locator('#quitQuizBtn').click();
        const original=await page.evaluate(k=>localStorage.getItem(k),key);
        await page.locator('#programSelect').selectOption('maalsi-a5-2027');
        assert.equal(await page.locator('#historyCount').textContent(),'0 session(s) terminée(s)');
        await page.evaluate(()=>{Object.defineProperty(window,'SpeechSynthesisUtterance',{value:undefined,configurable:true});});
        await page.locator('[data-section="learning"]').click();
        await page.locator('#listeningStartBtn').click();
        assert.equal(await page.locator('#learningView').isVisible(),true);
        assert.match(await page.locator('#audioAvailability').textContent(),/indisponible/);
        await page.locator('#typedStartBtn').click();
        assert.equal(await page.locator('#typedInput').isVisible(),true);
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),original);
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
    });
    await test('PWA installable, offline, mise à jour et intégrité des données : '+entry,async()=>{
      const context=await browser.newContext();
      const workerPath=entry.replace('index.html','sw.js');
      try{
        const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
        await page.addInitScript(({key,seed})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(seed));},{key,seed});
        await page.goto(url+entry);
        await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
        await page.waitForFunction(()=>document.querySelector('#pwaStatus').textContent.includes('Prêt pour'));
        const manifest=await page.evaluate(async()=>await (await fetch(document.querySelector('link[rel="manifest"]').href)).json());
        assert.equal(manifest.display,'standalone');assert.equal(manifest.scope,'./');assert.equal(manifest.start_url,'./');
        for(const icon of manifest.icons){
          const size=await page.evaluate(async src=>{const img=new Image();img.src=src;await img.decode();return [img.naturalWidth,img.naturalHeight];},icon.src);
          assert.equal(size.join('x'),icon.sizes);
        }
        assert.ok(await page.locator('meta[http-equiv="Content-Security-Policy"]').count());
        await page.evaluate(()=>{window.installInvoked=false;const event=new Event('beforeinstallprompt',{cancelable:true});event.prompt=async()=>{window.installInvoked=true;};event.userChoice=Promise.resolve({outcome:'accepted'});window.dispatchEvent(event);});
        await page.locator('#installAppBtn').click();
        assert.equal(await page.evaluate(()=>window.installInvoked),true);
        await page.locator('#examStartBtn').click();
        await page.locator('#unknownBtn').click();
        await page.locator('#quitQuizBtn').click();
        const previous=await page.evaluate(k=>localStorage.getItem(k),key);
        assert.equal(JSON.parse(previous).activeExam.selected.length,1);
        await page.evaluate(async()=>{await caches.open('other-project-sentinel');});
        const cacheKeys=await page.evaluate(()=>caches.keys());
        const scope=await page.evaluate(async()=>(await navigator.serviceWorker.ready).scope);
        const prefix='english-it-static:'+scope+':';
        assert.equal(cacheKeys.filter(k=>k.startsWith(prefix)).length,1);
        const cacheName=cacheKeys.find(k=>k.startsWith(prefix));
        const entries=await page.evaluate(async n=>(await (await caches.open(n)).keys()).map(r=>r.url),cacheName);
        assert.ok(entries.some(s=>s.endsWith('/index.html')));
        assert.ok(entries.every(s=>s.startsWith(scope)));
        assert.ok(entries.every(s=>!/backup|api\/|localStorage|indexedDB/i.test(s)));
        await context.setOffline(true);
        await page.reload();await page.waitForFunction(()=>document.querySelector('#pwaStatus').textContent.includes('Hors connexion'));
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),previous);
        await page.locator('#resumeExamBtn').click();
        assert.equal(await page.locator('#quizCounter').textContent(),'Question 2 sur 125');
        await page.locator('#quitQuizBtn').click();
        await page.locator('#programSelect').selectOption('maalsi-a5-2027');
        await page.locator('#libraryBtn').click();assert.equal(await page.locator('.library-item').count(),151);
        await page.locator('#libraryHomeBtn').click();await page.locator('#programSelect').selectOption('maalsi-a4-2026');
        await context.setOffline(false);
        const worker=await fs.readFile(path.join(root,workerPath),'utf8');
        assert.match(worker,/const REVISION = "[0-9a-f]{24}";/);
        workerOverrides.set(workerPath,worker.replace(/const REVISION = "[0-9a-f]{24}";/,'const REVISION = "test-update-09";'));
        await page.evaluate(async()=>{await (await navigator.serviceWorker.ready).update();});
        await page.locator('#updateAppBtn').waitFor({state:'visible'});
        await page.locator('[data-section="library"]').click();
        assert.equal(await page.locator('#pwaUpdateNotice').isVisible(),true);
        await page.locator('[data-section="home"]').click();
        await page.locator('#resumeExamBtn').click();
        assert.equal(await page.locator('#updateAppBtn').isVisible(),false);
        assert.equal(await page.locator('#quizCounter').textContent(),'Question 2 sur 125');
        await page.locator('#quitQuizBtn').click();
        page.once('dialog',d=>d.accept());
        await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded'}),page.locator('#updateAppBtn').click()]);
        await page.waitForFunction(()=>document.querySelector('#bestStat').textContent==='111/125');
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),previous);
        const after=await page.evaluate(()=>caches.keys());
        assert.equal(after.filter(k=>k.startsWith(prefix)).length,1);
        assert.ok(after.includes(prefix+'test-update-09'));assert.ok(after.includes('other-project-sentinel'));
        assert.match(await page.locator('#resumeExamBtn').textContent(),/1\/125/);
        assert.deepEqual(errors,[]);
      }finally{workerOverrides.delete(workerPath);await context.close();}
    });
    await test('Recette examen A5 intégral et barème A : '+entry,async()=>{
      const context=await browser.newContext();
      try{
        const page=await context.newPage(),errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.addInitScript(({key,seed})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(seed));},{key,seed});
        await page.goto(url+entry);
        await page.waitForFunction(()=>document.querySelector('#bestStat').textContent==='111/125');
        const original=await page.evaluate(k=>localStorage.getItem(k),key);
        await page.locator('#programSelect').selectOption('maalsi-a5-2027');
        await page.locator('#examStartBtn').click();
        const a5key=key+':maalsi-a5-2027';
        const snapshot=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).activeExam,a5key);
        const a5data=JSON.parse(await fs.readFile(path.join(root,'src/data/catalogue/maalsi-a5-2027.json'),'utf8'));
        const ids=snapshot.questions.map(q=>q.id);
        assert.equal(new Set(ids).size,150);
        for(const [type,quota] of [['word',50],['expression',50],['definition',50]])assert.equal(ids.filter(id=>a5data.find(x=>x.id===id).type===type).length,quota);
        for(let i=0;i<150;i++){
          if(i<120){
            const q=snapshot.questions[i],answer=a5data.find(x=>x.id===q.id).answer;
            await page.locator('.option-btn').nth(q.options.indexOf(answer)).click();
          }else await page.locator('#unknownBtn').click();
        }
        await page.locator('#resultScore').waitFor({state:'visible'});
        assert.equal(await page.locator('#resultScore').textContent(),'120/150');
        assert.equal(await page.locator('#resultGrade').textContent(),'Note A');
        assert.equal(await page.locator('#allCorrections .correction-item').count(),150);
        assert.equal(await page.locator('#resultMistakes .mistake-item').count(),30);
        const final=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),a5key);
        assert.equal(final.bestExam,120);assert.equal(final.activeExam,undefined);assert.equal(final.history[0].rows.length,150);
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),original);
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
    });
    await test('Cinq pages indépendantes, noms MAALSI 1/2 et rapport PDF : '+entry,async()=>{
      const context=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true});
      try{
        const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
        await page.addInitScript(({key,seed})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(seed));},{key,seed});
        await page.goto(url+entry);
        await page.waitForFunction(()=>document.querySelector('#bestStat').textContent==='111/125');
        const original=await page.evaluate(k=>localStorage.getItem(k),key);
        assert.deepEqual(await page.locator('#programSelect option').allTextContents(),['MAALSI 1 — 2026','MAALSI 2 — 2027']);
        for(const width of [320,390,1280]){
          await page.setViewportSize({width,height:844});
          for(const [section,id] of [['home','homeView'],['learning','learningView'],['modes','modesView'],['library','libraryView'],['data','dataView']]){
            await page.locator('[data-section="'+section+'"]').click();
            assert.equal(await page.locator('#'+id).isVisible(),true);
            assert.equal(await page.locator('.view:not(.hidden)').count(),1);
            assert.ok(page.url().endsWith('#'+section));
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
          }
        }
        await page.reload();await page.waitForFunction(()=>!document.querySelector('main').inert);
        assert.equal(await page.locator('#dataView').isVisible(),true);
        assert.equal(await page.locator('#exportBackupBtn').isVisible(),false);
        const downloadPromise=page.waitForEvent('download');await page.locator('#exportPdfBtn').click();
        const download=await downloadPromise;assert.match(download.suggestedFilename(),/\.pdf$/);
        const pdf=await fs.readFile(await download.path(),'utf8');
        assert.ok(pdf.startsWith('%PDF-1.4'));assert.match(pdf,/\/Type \/Pages \/Count \d+/);
        assert.ok(pdf.includes(Buffer.from('MAALSI 1','latin1').toString('hex')));
        assert.ok(pdf.includes(Buffer.from('MAALSI 2','latin1').toString('hex')));
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),original);
        await page.locator('[data-section="learning"]').click();await page.locator('[data-section="modes"]').click();await page.goBack();
        await page.locator('#learningView').waitFor({state:'visible'});
        await page.locator('#programSelect').selectOption('maalsi-a5-2027');
        assert.equal(await page.locator('#learningView').isVisible(),true);
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
    });
    if(entry==='index.html')await test('Récupération de la version LOT-09 réellement précachée sur mobile',async()=>{
      const context=await browser.newContext({viewport:{width:390,height:844}});
      const oldRef='5925ed716f800b9c296637dd48cace7c148db63a';
      try{
        for(const name of ['index.html','sw.js'])workerOverrides.set(name,execFileSync('git',['show',oldRef+':'+name],{cwd:root,maxBuffer:2e6}));
        const page=await context.newPage(),errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.addInitScript(({key,seed})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(seed));},{key,seed});
        await page.goto(url+entry);
        await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
        await page.waitForFunction(()=>document.querySelector('#bestStat').textContent==='111/125');
        await page.locator('#programSelect').selectOption('maalsi-a5-2027');
        assert.match(await page.locator('#programSubtitle').textContent(),/MAALSI A5/);
        await page.locator('#examStartBtn').click();
        await page.locator('#unknownBtn').click();
        await page.locator('#quitQuizBtn').click();
        const a5key=key+':maalsi-a5-2027';
        const before=await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[key,a5key]);
        assert.equal(JSON.parse(before[1]).activeExam.selected.length,1);
        await page.evaluate(async()=>{await caches.open('other-project-sentinel');});
        workerOverrides.delete('index.html');workerOverrides.delete('sw.js');
        await page.reload();
        assert.match(await page.locator('#programSubtitle').textContent(),/MAALSI A5/);
        await page.goto(url+'refresh.html');
        assert.equal(await page.locator('#refreshBtn').isVisible(),true);
        await Promise.all([page.waitForURL('**/index.html#home',{timeout:45000}),page.locator('#refreshBtn').click()]);
        await page.waitForFunction(()=>document.querySelector('#programSubtitle')?.textContent.includes('MAALSI 2'));
        assert.equal(await page.locator('#programSelect').inputValue(),'maalsi-a5-2027');
        assert.deepEqual(await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[key,a5key]),before);
        assert.equal(await page.locator('[data-section="data"]').isVisible(),true);
        await page.locator('[data-section="data"]').click();
        assert.equal(await page.locator('#exportPdfBtn').isVisible(),true);
        await page.locator('[data-section="home"]').click();
        await page.locator('#resumeExamBtn').click();
        assert.equal(await page.locator('#quizCounter').textContent(),'Question 2 sur 150');
        await page.locator('#quitQuizBtn').click();
        const keys=await page.evaluate(()=>caches.keys());
        assert.ok(keys.includes('other-project-sentinel'));
        assert.deepEqual(errors,[]);
      }finally{workerOverrides.delete('index.html');workerOverrides.delete('sw.js');await context.close();}
    });
  }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
