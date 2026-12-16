import test from 'node:test';
import assert from 'node:assert/strict';
import {firefox,webkit} from 'playwright';
import fs from 'node:fs/promises';
import {createServer} from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png'};
const prefix='/english-it-trainer-maalsi/';
const server=createServer(async(req,res)=>{
  try{
    const pathname=new URL(req.url,'http://localhost').pathname;
    if(!pathname.startsWith(prefix)){res.writeHead(404).end();return;}
    const target=path.resolve(root,pathname.slice(prefix.length)||'index.html');
    if(!target.startsWith(root)){res.writeHead(403).end();return;}
    res.writeHead(200,{'Content-Type':types[path.extname(target)]||'application/octet-stream','Cache-Control':'no-store'}).end(await fs.readFile(target));
  }catch{if(!res.headersSent)res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+prefix;
try{
  for(const [name,engine] of [['Firefox',firefox],['WebKit',webkit]]){
    const browser=await engine.launch();
    try{
      for(const entry of ['index.html','dist/index.html']){
        await test(name+' compatibility '+entry,async()=>{
          const context=await browser.newContext({viewport:{width:390,height:844}});
          try{
            const page=await context.newPage(),errors=[];
            page.on('pageerror',error=>errors.push(error.message));
            await page.goto(url+entry);
            await page.waitForFunction(()=>!document.querySelector('main').inert&&document.querySelector('#programSelect').options.length===2);
            await page.locator('#programSelect').selectOption('maalsi-a5-2027');
            await page.locator('#libraryBtn').click();
            assert.equal(await page.locator('.library-item').count(),151);
            await page.locator('#librarySearch').fill('SWOT');
            assert.ok(await page.locator('.library-item').count()>0);
            await page.locator('#libraryHomeBtn').click();
            await page.locator('[data-section="learning"]').click();
            await page.locator('#languageCategory').selectOption('word');
            await page.locator('#languageCount').selectOption('5');
            await page.locator('#typedStartBtn').click();
            await page.locator('#typedInput').fill('wrong answer');
            await page.locator('#typedSubmit').click();
            assert.match(await page.locator('#feedbackBox').textContent(),/Réponse à revoir/);
            await page.locator('#quitQuizBtn').click();
            await page.reload();
            await page.waitForFunction(()=>!document.querySelector('main').inert&&document.querySelector('#programSelect').value==='maalsi-a5-2027');
            assert.equal(await page.locator('#learningToday').textContent(),'1/15');
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
            assert.deepEqual(errors,[]);
          }finally{await context.close();}
        });
      }
    }finally{await browser.close();}
  }
}finally{await new Promise(resolve=>server.close(resolve));}
