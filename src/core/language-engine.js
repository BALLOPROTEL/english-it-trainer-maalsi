// Pedagogical variants are intentionally separate from the official catalogue.
const LANGUAGE_VARIANTS = {
  w08:["Sign up"], w09:["Set a password"], w14:["Integrated development environment","IDE"],
  w23:["Application programming interface","API"], w26:["Content management system","CMS"],
  w27:["Server","Host"], w37:["Search engine optimization","Search engine optimisation","SEO"],
  w38:["Search engine advertising","SEA"], w41:["FTP"], w44:["To download","Download"],
  w47:["Graphical user interface","GUI"], w48:["Mockup","Mock up"],
  e24:["Listen, analyse and write needs"], e31:["Develop mobile applications"],
  e34:["Analyse and identify any potential problems"],
  e37:["Analyse and describe the tasks to be performed by the computer"],
  d02:["Enterprise resource planning","ERP"], d06:["Version management","Versioning management"],
  d14:["Platform as a service","PaaS"], d18:["Pen test","Penetration test"],
  d29:["Service-oriented architecture","SOA"], d30:["Software as a service","SaaS"],
  d34:["Critical path method","CPM"], d38:["Invitation to tender","ITT"],
  d41:["Mockup","Mock up"], d42:["Organizational breakdown structure","Organisational breakdown structure","OBS"],
  d45:["Learning organisation"], d50:["Organisational structure"]
};
export function normalizeLanguage(text){
  return String(text??"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase()
    .replace(/[\u2018\u2019']/g,"").replace(/[\p{P}\p{S}]+/gu," ").replace(/\s+/g," ").trim();
}
export function languageVariants(item){return [...(LANGUAGE_VARIANTS[item.id]||[])];}
export function assessLanguage(item,response){
  const key=normalizeLanguage(response),official=item.answer;
  const variants=languageVariants(item);
  const exact=!!key&&key===normalizeLanguage(official);
  const variant=!exact&&!!key&&variants.some(x=>normalizeLanguage(x)===key);
  return {correct:exact||variant,kind:exact?"official":variant?"variant":key?"incorrect":"empty",official,variants};
}
export function makeLanguageAnswer(item,response,mode){
  if(!["typed","listening"].includes(mode)||response!==null&&(typeof response!=="string"||response.length>500))throw Error("Réponse libre invalide");
  const result=assessLanguage(item,response);
  return {item,selected:result.correct?item.answer:null,correct:result.correct,practiceMode:mode,typedResponse:response};
}
export function validLanguageHistoryRow(item,row){
  if(!["typed","listening"].includes(row.practiceMode)||row.practiceMode==="listening"&&item.type==="definition")return false;
  try{return makeLanguageAnswer(item,row.typedResponse,row.practiceMode).selected===row.selected;}catch{return false;}
}
