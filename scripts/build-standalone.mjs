import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = new URL('../', import.meta.url);
const read = p => fs.readFileSync(new URL(p, root), 'utf8');
const modules = ['src/core/quiz-engine.js','src/core/program-engine.js','src/core/exam-engine.js','src/core/learning-engine.js','src/core/language-engine.js','src/services/storage.js','src/services/progress-repository.js','src/services/speech.js','src/views/app.js'];
function flatten(code) {
  return code.replace(/^import [^\n]*;\n/gm,'').replace(/^export (?=(?:function|const) )/gm,'');
}
export function renderStandalone() {
  const data = JSON.stringify(['maalsi-a4-2026','maalsi-a5-2027'].map(id=>({ ...JSON.parse(read('src/data/programs/'+id+'.json')), data:JSON.parse(read('src/data/catalogue/'+id+'.json')) })));

  const js = modules.map(p=>flatten(read(p))).join('\n') + '\nmountApp(' + data + ');\n';
  if (/^\s*(?:import|export)\s/m.test(js)) throw Error('Unsupported module syntax in standalone generator');
  const template = read('src/index.html');
  const css = read('src/styles/app.css');
  return template
    .replace('  <link rel="stylesheet" href="./styles/app.css">',()=> '  <style>\n'+css+'  </style>')
    .replace('  <script type="module" src="./main.js"></script>',()=> '  <script>\n(function () {\n'+js.replace(/<\/script/gi,'<\\/script')+'})();\n  </script>');
}
if(process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]) {
  const output=renderStandalone();
  if(process.argv.includes('--check')) {
    if(read('index.html')!==output) { console.error('index.html generated artifact is stale'); process.exitCode=1; }
  } else fs.writeFileSync(new URL('index.html',root),output);
}
