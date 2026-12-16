// Transparent, deterministic spaced repetition. Time is injected for reproducible tests.
export const LEARNING_INTERVALS = [1,3,7,14,30,60,120];
export const LEARNING_GOALS = [5,10,15,20,30,50];
export const LEARNING_RATINGS = ["again","hard","good","easy"];
const LEARNING_DAY = 86400000;
export function defaultLearning(){return {version:1,goal:15,cards:{}};}
export function readLearning(state){return state.learning || defaultLearning();}
export function localLearningDay(time){
  const d=new Date(time);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
}
export function reviewCard(previous,rating,now=Date.now()){
  if(!LEARNING_RATINGS.includes(rating)||!Number.isSafeInteger(now)||now<0||now>8640000000000000-121*LEARNING_DAY)throw Error("Révision invalide");
  const old=previous || {stage:0,reviews:0,lapses:0};
  let stage=old.stage,dueAt;
  const early=previous&&previous.dueAt>now;
  if(rating==="again"){stage=0;dueAt=now+600000;}
  else if(rating==="hard"){
    stage=Math.max(1,stage-1);
    dueAt=now+LEARNING_DAY;
    if(early)dueAt=Math.min(dueAt,previous.dueAt);
  }else if(early){
    // Repeated correct answers before the due date must not artificially extend retention.
    dueAt=previous.dueAt;
  }else{
    stage=Math.min(LEARNING_INTERVALS.length,stage+(rating==="easy"?2:1));
    dueAt=now+LEARNING_INTERVALS[stage-1]*LEARNING_DAY;
  }
  return {stage,dueAt,lastReviewedAt:now,lastRating:rating,reviews:old.reviews+1,lapses:old.lapses+(rating==="again"?1:0)};
}
export function recordLearningReview(state,id,rating,now=Date.now()){
  const learning=readLearning(state);
  return {...learning,cards:{...learning.cards,[id]:reviewCard(learning.cards[id],rating,now)}};
}
export function learningStatus(item,state,now=Date.now()){
  const card=readLearning(state).cards[item.id];
  if(!card)return {kind:state.stats[item.id]?.attempts?"legacy":"new",card:null};
  return {kind:card.dueAt<=now?"due":"scheduled",card};
}
export function learningOverview(data,state,now=Date.now()){
  const result={due:0,new:0,scheduled:0,retained:0,reviewedToday:0,goal:readLearning(state).goal,nextDue:null};
  const day=localLearningDay(now);
  for(const item of data){
    const {kind,card}=learningStatus(item,state,now);
    if(kind==="new")result.new++;
    else if(kind==="legacy"||kind==="due")result.due++;
    else result.scheduled++;
    if(card){
      if(card.stage>=3&&card.dueAt>now)result.retained++;
      if(localLearningDay(card.lastReviewedAt)===day)result.reviewedToday++;
      if(kind==="scheduled"&&(result.nextDue===null||card.dueAt<result.nextDue))result.nextDue=card.dueAt;
    }
  }
  return result;
}
export function planLearning(data,state,limit=15,now=Date.now(),includeFuture=false){
  if(!Number.isSafeInteger(limit)||limit<1)return [];
  const due=[],fresh=[],future=[];
  for(const item of data){
    const s=learningStatus(item,state,now);
    if(s.kind==="new")fresh.push(item);
    else if(s.kind==="scheduled")future.push({item,at:s.card.dueAt});
    else due.push({item,at:s.card?.dueAt??-1,wrong:state.stats[item.id]?.lastWrong===true});
  }
  // Old unscheduled items are reviewed first, actual due cards follow in chronological order.
  due.sort((a,b)=>a.at-b.at||Number(b.wrong)-Number(a.wrong)||a.item.id.localeCompare(b.item.id));
  fresh.sort((a,b)=>a.id.localeCompare(b.id));
  future.sort((a,b)=>a.at-b.at||a.item.id.localeCompare(b.item.id));
  // Reserve a third of mixed sessions for unseen items so a backlog cannot starve them.
  const reserve=due.length&&fresh.length?Math.min(fresh.length,Math.max(1,Math.floor(limit/3))):0;
  const chosen=due.slice(0,limit-reserve).map(x=>x.item);
  chosen.push(...fresh.slice(0,limit-chosen.length));
  if(chosen.length<limit)chosen.push(...due.slice(chosen.filter(x=>due.some(d=>d.item.id===x.id)).length,chosen.filter(x=>due.some(d=>d.item.id===x.id)).length+limit-chosen.length).map(x=>x.item));
  if(includeFuture&&chosen.length<limit)chosen.push(...future.slice(0,limit-chosen.length).map(x=>x.item));
  return chosen;
}
export function validateLearning(program,learning){
  const plain=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
  const integer=(n,min,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
  if(!plain(learning)||learning.version!==1||!LEARNING_GOALS.includes(learning.goal)||!plain(learning.cards))throw Error("Plan de révision invalide");
  const ids=new Set(program.data.map(x=>x.id));
  for(const [id,c] of Object.entries(learning.cards)){
    if(!ids.has(id)||!plain(c)||!integer(c.stage,0,LEARNING_INTERVALS.length)||!integer(c.lastReviewedAt,0,8640000000000000)||
      !integer(c.dueAt,0,8640000000000000)||!integer(c.reviews,1)||!integer(c.lapses,0,c.reviews)||!LEARNING_RATINGS.includes(c.lastRating))throw Error("Échéance invalide : "+id);
  }
  return learning;
}
