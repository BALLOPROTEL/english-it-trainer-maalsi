import fs from 'node:fs';
import {createHash} from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root = new URL('../', import.meta.url);
const read = p => fs.readFileSync(new URL(p, root), 'utf8');
const modules = ['src/core/quiz-engine.js','src/core/program-engine.js','src/core/exam-engine.js','src/core/learning-engine.js','src/core/language-engine.js','src/services/storage.js','src/services/progress-repository.js','src/services/speech.js','src/services/pwa.js','src/services/progress-report.js','src/views/app.js'];
function flatten(code) {
  return code.replace(/^import [^\n]*;\n/gm,'').replace(/^export (?=(?:function|const) )/gm,'');
}
export function renderStandalone() {
  const data = JSON.stringify(['maalsi-a4-2026','maalsi-a5-2027'].map(id=>({ ...JSON.parse(read('src/data/programs/'+id+'.json')), data:JSON.parse(read('src/data/catalogue/'+id+'.json')) })));

  const js = modules.map(p=>flatten(read(p))).join('\n') + '\nmountApp(' + data + ');\n';
  if (/^\s*(?:import|export)\s/m.test(js)) throw Error('Unsupported module syntax in standalone generator');
  const template = read('src/index.html');
  const css = read('src/styles/app.css');
  const inline = '\n(function () {\n'+js.replace(/<\/script/gi,'<\\/script')+'})();\n  ';
  const hash=createHash('sha256').update(inline).digest('base64');
  const policy="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'".replace("script-src 'self'","script-src 'self' 'sha256-"+hash+"'");
  const head='  <meta http-equiv="Content-Security-Policy" content="'+policy+'">\n'+"  <link rel=\"manifest\" href=\"./manifest.webmanifest\">\n  <link rel=\"icon\" href=\"./icons/icon-192.png\" type=\"image/png\">\n  <link rel=\"apple-touch-icon\" href=\"./icons/icon-192.png\">\n";
  return template
    .replace('  <link rel="stylesheet" href="./styles/app.css">',()=>head+'  <style>\n'+css+'  </style>')
    .replace('  <script type="module" src="./main.js"></script>',()=> '  <script>'+inline+'</script>');
}
if(process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]) {
  const output=renderStandalone();
  if(process.argv.includes('--check')) {
    if(read('index.html')!==output) { console.error('index.html generated artifact is stale'); process.exitCode=1; }
  } else fs.writeFileSync(new URL('index.html',root),output);
}
