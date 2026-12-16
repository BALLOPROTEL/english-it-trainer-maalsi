import { shuffle } from "./quiz-engine.js";
export function preparePrograms(entries) {
  if (!Array.isArray(entries) || !entries.length) throw Error("Aucun programme disponible");
  const ids = new Set();
  for (const program of entries) {
    if (!program.id || ids.has(program.id)) throw Error("Identifiant de programme invalide");
    ids.add(program.id);
    if (!Array.isArray(program.data) || program.data.length !== program.counts.total) throw Error("Catalogue incomplet : " + program.id);
    if (new Set(program.data.map(x => x.id)).size !== program.data.length) throw Error("Identifiants de notions dupliqués");
    for (const type of ["word","expression","definition"]) {
      if (program.data.filter(x=>x.type===type).length !== program.counts[type]) throw Error("Effectif invalide : " + type);
    }
    const news = program.newDefinitionIds || [];
    if (new Set(news).size !== news.length || news.some(id=>!program.data.some(x=>x.id===id && x.type==="definition"))) throw Error("Nouveautés invalides");
  }
  return entries;
}
export function filterProgramItems(program, category = "all") {
  if (category === "all") return [...program.data];
  if (category === "new") return program.data.filter(item=>(program.newDefinitionIds || []).includes(item.id));
  return program.data.filter(item=>item.type===category);
}
export function sampleProgramExam(program) {
  if (program.exam.sampling === "legacy-random") return shuffle(program.data).slice(0,program.exam.total);
  const items = Object.entries(program.exam.quotas || {}).flatMap(([type,count])=>{
    const pool=filterProgramItems(program,type);
    if (!Number.isInteger(count) || count<0 || pool.length<count) throw Error("Quota invalide : " + type);
    return shuffle(pool).slice(0,count);
  });
  if (items.length!==program.exam.total || new Set(items.map(x=>x.id)).size!==items.length) throw Error("Format d'examen invalide");
  return shuffle(items);
}
export function gradeForProgram(program, score) {
  if (!Number.isInteger(score) || score<0 || score>program.exam.total) throw Error("Score invalide");
  return ["A","B","C","D"].find(grade=>score>=program.exam.grades[grade]);
}
export function pageLabel(item) { return (item.sourcePages || [item.page]).join("–"); }
