import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import {createServer} from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const data=JSON.parse(await fs.readFile(path.join(root,'src/data/catalogue/maalsi-a4-2026.json'),'utf8'));
const key='maalsi-english-qcm-v1';
const seed={stats:{w01:{attempts:4,correct:4,lastWrong:false,streak:4},e51:{attempts:1,correct:0,lastWrong:true,streak:0}},bestExam:111,theme:'dark'};
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json'};
const server=createServer(async(req,res)=>{
  try{
    const pathname=new URL(req.url,'http://localhost').pathname;
    const prefix='/english-it-trainer-maalsi/';
    if(!pathname.startsWith(prefix)){res.writeHead(404).end();return;}
    const relative=pathname.slice(prefix.length)||'index.html';
    const target=path.resolve(root,relative);
    if(!target.startsWith(root)){res.writeHead(403).end();return;}
    const body=await fs.readFile(target);
    res.writeHead(200,{'Content-Type':types[path.extname(target)]||'application/octet-stream'}).end(body);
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
        page.once('dialog',d=>d.accept()); await page.locator('#resetBtn').click();
        assert.equal(await page.locator('#mistakesStat').textContent(),'0');
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),original);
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
        await page.locator('#exhaustiveModeBtn').click();
        assert.match(await page.locator('#quizCounter').textContent(),/1 sur 126/);
        assert.deepEqual(errors,[]);
      }finally{await context.close();}
    });
  }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
