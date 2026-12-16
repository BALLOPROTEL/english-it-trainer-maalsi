const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root,p));
const html = read('index.html');
const source = html.toString('utf8');
const blob = b => crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
test('A4: application et fichier Pages strictement identiques à la référence', () => {
  assert.equal(blob(html),'dcaecb7b1c2afdaa3946efb275c8a697618d95e4');
  assert.equal(blob(read('.nojekyll')),'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391');
});
test('A4: catalogue JSON valide, 126 entrées et répartition exacte', () => {
  const match = source.match(/const DATA = (\[.*\]);/);
  assert.ok(match);
  const items = JSON.parse(match[1]);
  assert.equal(items.length,126);
  assert.equal(new Set(items.map(i=>i.id)).size,126);
  for (const [type,count,prefix] of [['word',50,'w'],['expression',51,'e'],['definition',25,'d']]) {
    const group = items.filter(i=>i.type===type);
    assert.equal(group.length,count);
    assert.deepEqual(group.map(i=>i.id),Array.from({length:count},(_,n)=>prefix+String(n+1).padStart(2,'0')));
    for (const i of group) {
      assert.ok(typeof i.answer==='string' && i.answer.trim());
      assert.ok(Number.isInteger(i.page) && i.page>0);
      if(type==='definition') { assert.ok(i.definition?.trim()); assert.ok(i.frTerm?.trim()); }
      else assert.ok(i.fr?.trim());
    }
  }
});
test('A4: JavaScript syntaxiquement valide et contrat historique présent', () => {
  const match = source.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match);
  assert.doesNotThrow(()=>new vm.Script(match[1]));
  for(const name of ['maalsi-english-qcm-v1','startSmart','startExam','startMistakes','renderLibrary','speechSynthesis','localStorage','bestExam','theme']) assert.ok(source.includes(name),name);
});
test('LOT-00: documentation présente', () => {
  for(const file of ['README.md','CHANGELOG.md','docs/AUDIT.md','docs/PROJECT_SCOPE.md','docs/ARCHITECTURE.md','docs/ROADMAP.md','docs/TEST_PLAN.md','docs/RECOVERY.md']) assert.ok(read(file).length>100,file);
});
