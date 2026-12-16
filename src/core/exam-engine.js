import { answerFor, answerKey, buildQuestions, distractorAllowed } from "./quiz-engine.js";
import { sampleProgramExam, gradeForProgram } from "./program-engine.js";
export function newExam(program,title) {
  return {title,exam:true,immediate:false,questions:buildQuestions(sampleProgramExam(program),program.data),index:0,answers:[],locked:false};
}
export function snapshotExam(program,quiz) {
  return {version:1,programId:program.id,format:program.exam.total,title:quiz.title,
    questions:quiz.questions.map(q=>({id:q.item.id,options:[...q.options]})),
    selected:quiz.answers.map(a=>a.selected),...(quiz.sessionId?{sessionId:quiz.sessionId}:{})};
}
export function restoreExam(program,snapshot) {
  if (!snapshot || snapshot.version!==1 || snapshot.programId!==program.id || snapshot.format!==program.exam.total ||
      !Array.isArray(snapshot.questions) || snapshot.questions.length!==program.exam.total ||
      !Array.isArray(snapshot.selected) || snapshot.selected.length>snapshot.questions.length) return null;
  const byId=new Map(program.data.map(x=>[x.id,x]));
  const questions=[],seen=new Set();
  for(const q of snapshot.questions) {
    const item=byId.get(q?.id);
    if(!item||seen.has(q.id)||!Array.isArray(q.options)||q.options.length!==4||
       q.options.some(o=>typeof o!=="string")||new Set(q.options.map(answerKey)).size!==4||
       !q.options.includes(item.answer)||
       q.options.some(o=>o!==item.answer&&!program.data.some(x=>x.answer===o&&distractorAllowed(item,x)))) return null;
    seen.add(q.id);questions.push({item,options:[...q.options]});
  }
  for(const [type,count] of Object.entries(program.exam.quotas)) if(questions.filter(q=>q.item.type===type).length!==count) return null;
  const answers=[];
  for(let i=0;i<snapshot.selected.length;i++){
    const selected=snapshot.selected[i],q=questions[i];
    if(selected!==null&&!q.options.includes(selected)) return null;
    answers.push({item:q.item,selected,correct:selected===answerFor(q.item)});
  }
  return {title:typeof snapshot.title==="string"?snapshot.title:"Examen blanc",exam:true,immediate:false,questions,
    index:Math.min(answers.length,questions.length-1),answers,locked:false,...(typeof snapshot.sessionId==="string"?{sessionId:snapshot.sessionId}:{})};
}
export function summarizeQuiz(program,quiz) {
  const total=quiz.questions.length;
  if(!total || quiz.answers.length!==total || quiz.answers.some((a,i)=>a.item.id!==quiz.questions[i].item.id)) throw Error("Session incomplète");
  const rows=quiz.answers.map(a=>({...a,correct:a.selected===answerFor(a.item)}));
  const score=rows.filter(a=>a.correct).length;
  return {score,total,percent:Math.round(score/total*100),grade:quiz.exam?gradeForProgram(program,score):null,rows,mistakes:rows.filter(a=>!a.correct)};
}
