import { defaultState, storageKeyFor } from "./storage.js";
import { restoreExam } from "../core/exam-engine.js";
import { validateLearning } from "../core/learning-engine.js";
import { validLanguageHistoryRow } from "../core/language-engine.js";
export const PROGRESS_DB = "maalsi-english-progress";
export const BACKUP_SCHEMA = "maalsi-english-backup";
function cloneProgress(value) { return JSON.parse(JSON.stringify(value)); }
function plainProgress(value) { return value!==null && typeof value==="object" && !Array.isArray(value); }
function safeProgress(value,depth=0) {
  if(depth>40) throw Error("Structure trop profonde");
  if(value===null || typeof value==="string" || typeof value==="boolean" || (typeof value==="number"&&Number.isFinite(value))) return;
  if(Array.isArray(value)) { for(const x of value) safeProgress(x,depth+1); return; }
  if(!plainProgress(value)) throw Error("Valeur non valide");
  for(const [key,x] of Object.entries(value)){
    if(["__proto__","constructor","prototype"].includes(key)) throw Error("Clé interdite");
    safeProgress(x,depth+1);
  }
}
function intProgress(x,min=0,max=Number.MAX_SAFE_INTEGER) { return Number.isSafeInteger(x)&&x>=min&&x<=max; }
export function validateProgress(program,state) {
  safeProgress(state);
  if(!plainProgress(state)||!plainProgress(state.stats)||!["light","dark"].includes(state.theme)||
    (state.bestExam!==null&&!intProgress(state.bestExam,0,program.exam.total))) throw Error("Progression invalide : "+program.id);
  const items=new Map(program.data.map(x=>[x.id,x]));
  for(const [id,s] of Object.entries(state.stats)) {
    if(!items.has(id)||!plainProgress(s)||!intProgress(s.attempts)||!intProgress(s.correct,0,s.attempts)||
      typeof s.lastWrong!=="boolean"||(s.streak!==undefined&&!intProgress(s.streak,0,s.correct))) throw Error("Statistique invalide : "+id);
  }
  if(state.learning!==undefined)validateLearning(program,state.learning);
  if(state.activeExam!==undefined && !restoreExam(program,state.activeExam)) throw Error("Examen actif incompatible");
  if(state.history!==undefined) {
    if(!Array.isArray(state.history)) throw Error("Historique invalide");
    const seen=new Set();
    for(const session of state.history) {
      if(!plainProgress(session)||typeof session.id!=="string"||!session.id||seen.has(session.id)||
        typeof session.title!=="string"||!Number.isFinite(Date.parse(session.finishedAt))||
        typeof session.exam!=="boolean"||!Array.isArray(session.rows)||!intProgress(session.total,1,program.data.length)||
        session.rows.length!==session.total||!intProgress(session.score,0,session.total)) throw Error("Session invalide");
      seen.add(session.id);
      const ids=new Set();let score=0;
      for(const row of session.rows) {
        const item=items.get(row?.id);
        if(!item||ids.has(row.id)||(row.selected!==null&&!program.data.some(x=>x.type===item.type&&x.answer===row.selected))) throw Error("Réponse historique invalide");
        if(row.practiceMode!==undefined||row.typedResponse!==undefined){
          if(session.exam||!validLanguageHistoryRow(item,row))throw Error("Réponse libre historique invalide");
        }
        ids.add(row.id);if(row.selected===item.answer)score++;
      }
      if(score!==session.score||session.exam&&session.total!==program.exam.total) throw Error("Score historique invalide");
    }
  }
  return cloneProgress(state);
}
export function makeProgressBackup(programs,readState,selectedProgram,now=new Date().toISOString()) {
  return {schema:BACKUP_SCHEMA,version:1,exportedAt:now,selectedProgram,programs:Object.fromEntries(programs.map(p=>[p.id,cloneProgress(readState(p.id))]))};
}
export function validateProgressBackup(programs,value) {
  safeProgress(value);
  if(!plainProgress(value)||value.schema!==BACKUP_SCHEMA||value.version!==1||
    !Number.isFinite(Date.parse(value.exportedAt))||!plainProgress(value.programs)||
    !programs.some(p=>p.id===value.selectedProgram)||
    Object.keys(value.programs).length!==programs.length) throw Error("Format de sauvegarde incompatible");
  const states={};
  for(const p of programs) states[p.id]=validateProgress(p,value.programs[p.id]);
  return {...cloneProgress(value),programs:states};
}
export function makeSessionRecord(quiz,result,now=new Date().toISOString()) {
  return {id:quiz.sessionId,title:quiz.title,exam:quiz.exam,finishedAt:now,total:result.total,score:result.score,
    rows:result.rows.map(row=>({id:row.item.id,selected:row.selected,...(row.practiceMode?{practiceMode:row.practiceMode,typedResponse:row.typedResponse}:{})}))};
}
export function newSessionId(provider=globalThis.crypto) {
  if(typeof provider?.randomUUID==="function")return provider.randomUUID();
  if(typeof provider?.getRandomValues!=="function")throw Error("Générateur cryptographique indisponible sur ce navigateur.");
  const bytes=provider.getRandomValues(new Uint8Array(16));
  bytes[6]=(bytes[6]&15)|64;
  bytes[8]=(bytes[8]&63)|128;
  const hex=Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join("-");
}
function requestProgress(req) {
  return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||Error("IndexedDB : requête échouée"));});
}
function openProgressDB(factory) {
  return new Promise((resolve,reject)=>{
    if(!factory){reject(Error("IndexedDB indisponible"));return;}
    const req=factory.open(PROGRESS_DB,1);
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains("records"))req.result.createObjectStore("records",{keyPath:"key"});};
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||Error("IndexedDB indisponible"));
    req.onblocked=()=>reject(Error("IndexedDB bloqué par un autre onglet"));
  });
}
function transactionProgress(db,mode,work) {
  return new Promise((resolve,reject)=>{
    let tx;try{tx=db.transaction("records",mode);}catch(e){reject(e);return;}
    let result,failed=false;
    tx.oncomplete=()=>{if(!failed)resolve(result);};
    tx.onabort=tx.onerror=()=>{failed=true;reject(tx.error||Error("Transaction interrompue"));};
    Promise.resolve().then(()=>work(tx.objectStore("records"))).then(value=>{result=value;},e=>{failed=true;try{tx.abort();}catch{}reject(e);});
  });
}
export function createProgressRepository(programs,options={}) {
  const local=options.storage ?? (()=>{try{return globalThis.localStorage;}catch{return null;}})();
  const factory=options.indexedDB === undefined ? globalThis.indexedDB : options.indexedDB;
  const onStatus=options.onStatus || (()=>{});
  const cache=new Map(), expected=new Map(), blocked=new Set();
  let db=null,queue=Promise.resolve(), status="initializing", checkpoint=null;
  function notify(next,message) { status=next;onStatus(next,message); }
  function raw(id){return local?.getItem(storageKeyFor(id))??null;}
  function parseLegacy(p,value){
    if(value===null)return defaultState();
    return validateProgress(p,{...defaultState(),...JSON.parse(value)});
  }
  function writeMirror(id,value){
    if(!local)throw Error("localStorage indisponible");
    if(value===null)local.removeItem(storageKeyFor(id));else local.setItem(storageKeyFor(id),value);
    expected.set(id,value);
  }
  function record(id,state,mirror,previousRaw=undefined){
    const row={key:"program:"+id,version:1,state:cloneProgress(state),mirror};
    if(previousRaw!==undefined)row.previousRaw=previousRaw;
    return row;
  }
  async function initialize(){
    const legacy=new Map();
    for(const p of programs){
      try{
        const value=raw(p.id);expected.set(p.id,value);
        legacy.set(p.id,parseLegacy(p,value));
      }catch{blocked.add(p.id);legacy.set(p.id,defaultState());}
      cache.set(p.id,legacy.get(p.id));
    }
    try{
      db=await openProgressDB(factory);
      const rows=await transactionProgress(db,"readwrite",async store=>{
        const existing=await Promise.all(programs.map(p=>requestProgress(store.get("program:"+p.id))));
        checkpoint=(await requestProgress(store.get("checkpoint:import")))?.backup??null;
        const chosen=[];
        for(let i=0;i<programs.length;i++){
          const p=programs[i],old=existing[i],value=expected.get(p.id)??null;
          if(blocked.has(p.id)){
            if(old){chosen.push([p.id,validateProgress(p,old.state),old]);}
            else chosen.push([p.id,legacy.get(p.id),null]);
            continue;
          }
          if(old&&(value===old.mirror||value===null||("previousRaw" in old&&value===old.previousRaw))){
            const state=validateProgress(p,old.state);
            chosen.push([p.id,state,old]);continue;
          }
          if(old)store.put({key:"recovery:"+p.id+":"+newSessionId(),record:old});
          const state=legacy.get(p.id),fresh=record(p.id,state,value);
          store.put(fresh);chosen.push([p.id,state,fresh]);
        }
        return chosen;
      });
      for(const [id,state,row] of rows){
        cache.set(id,state);
        if(row && !blocked.has(id)&&expected.get(id)!==row.mirror){
          try{writeMirror(id,row.mirror);}catch{blocked.add(id);}
        }
      }
      notify(blocked.size?"conflict":"indexeddb",blocked.size?"Données historiques illisibles ou miroir indisponible : sauvegarde protégée.":"IndexedDB actif · journal historique conservé");
    }catch{
      db?.close();db=null;
      notify(blocked.size?"conflict":"fallback",blocked.size?"Données historiques illisibles : aucune écriture destructive.":"IndexedDB indisponible · journal local utilisé");
    }
  }
  function read(id){return cloneProgress(cache.get(id)??defaultState());}
  function save(id,state){
    if(blocked.has(id)){notify("conflict","Écriture bloquée : conserve ou restaure une sauvegarde.");return false;}
    const next=cloneProgress(state),serialized=JSON.stringify(next);
    try{
      if(raw(id)!==expected.get(id)){blocked.add(id);notify("conflict","Un autre onglet a modifié les données. Recharge cette page avant de continuer.");return false;}
      writeMirror(id,serialized);
    }catch{notify("error","Écriture du journal impossible : progression non sauvegardée.");return false;}
    cache.set(id,next);
    if(db){
      queue=queue.then(async()=>{
        if(raw(id)!==serialized)return; // une version plus récente du journal existe
        await transactionProgress(db,"readwrite",store=>{store.put(record(id,next,serialized));});
      }).catch(()=>notify("fallback","IndexedDB non synchronisé · journal local conservé"));
    }
    return true;
  }
  async function flush(){await queue;}
  function backup(selected){return makeProgressBackup(programs,read,selected);}
  async function restore(value,selected){
    const validated=validateProgressBackup(programs,value);
    if(!db)throw Error("Restauration transactionnelle indisponible sans IndexedDB");
    await flush();
    for(const p of programs) if(raw(p.id)!==expected.get(p.id))throw Error("Données modifiées dans un autre onglet : recharge la page");
    const before=backup(selected);
    await transactionProgress(db,"readwrite",store=>{
      store.put({key:"checkpoint:import",backup:before});
      for(const p of programs)store.put(record(p.id,validated.programs[p.id],JSON.stringify(validated.programs[p.id]),expected.get(p.id)??null));
    });
    checkpoint=before;
    let repaired=true;
    for(const p of programs){
      const state=validated.programs[p.id];cache.set(p.id,state);
      try{
        if(raw(p.id)!==expected.get(p.id))throw Error("Conflit");
        writeMirror(p.id,JSON.stringify(state));blocked.delete(p.id);
      }catch{blocked.add(p.id);repaired=false;}
    }
    notify(repaired?"indexeddb":"conflict",repaired?"Sauvegarde restaurée · état précédent conservé":"IndexedDB restauré, journal incomplet : recharge la page avant toute modification");
    return {selectedProgram:validated.selectedProgram,mirrorSynced:repaired};
  }
  function previousBackup(){return checkpoint?cloneProgress(checkpoint):null;}
  return {initialize,read,save,flush,backup,restore,previousBackup,getStatus:()=>status,close:()=>db?.close()};
}
