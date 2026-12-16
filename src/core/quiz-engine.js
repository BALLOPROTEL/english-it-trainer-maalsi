export function shuffle(array) {
  const a = [...array];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function answerFor(item) { return item.answer; }
export function promptFor(item) { return item.type === "definition" ? item.definition : item.fr; }

export function normalizedTokens(text) {
  return text.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
}

// Pedagogical aliases: source text is never edited.
const MASK_ALIASES = {
  d02:["ERP","Enterprise Resource Planning"], d04:["component testing"],
  d06:["version management","versioning management"], d10:["test policy"],
  d11:["query","queries"], d22:["setting up an audit tool","audit tool"],
  d24:["quality approach"], d33:["milestone"], d34:["critical path"],
  d36:["stakeholder"], d42:["OBS"]
};
export function answerKey(text) {
  return text.normalize("NFKC").toLowerCase().replace(/[\p{P}\p{S}]+/gu," ").replace(/\s+/g," ").trim();
}
export function questionPrompt(item) {
  if(item.type!=="definition") return promptFor(item);
  const variants = [item.answer, ...item.answer.split(/\s*[-–]\s+|\s*\/\s*|\s*\(|\)\s*/).filter(Boolean), ...(MASK_ALIASES[item.id] || [])]
    .map(x=>x.trim()).filter(x=>x.length>1).sort((a,b)=>b.length-a.length);
  let result=promptFor(item);
  for(const term of new Set(variants)) {
    const pattern=Array.from(term,ch=>"\\^$.*+?()[]{}|".includes(ch)?"\\"+ch:ch).join("").replace(/\s+/g,"\\s+");
    result=result.replace(new RegExp("(?<![\\p{L}\\p{N}])"+pattern+"(?![\\p{L}\\p{N}])","giu"),"[…]"); 
  }
  return result;
}
const CONFUSABLE_PAIRS = [["w48","w50"],["e16","e30"],["d16","d29"],["d42","d50"]];
export function distractorAllowed(item,candidate) {
  if(item.id===candidate.id || item.type!==candidate.type) return false;
  if(answerKey(item.answer)===answerKey(candidate.answer)) return false;
  if(CONFUSABLE_PAIRS.some(pair=>pair.includes(item.id)&&pair.includes(candidate.id))) return false;
  const aliases = candidate.answer.split(/\s*\/\s*|\s+[-–]\s+|\s*\(|\)\s*/).map(answerKey).filter(Boolean);
  const correctAliases = item.answer.split(/\s*\/\s*|\s+[-–]\s+|\s*\(|\)\s*/).map(answerKey).filter(Boolean);
  return !aliases.some(alias=>correctAliases.includes(alias));
}
export function makeOptions(item, data) {
  const correct = answerFor(item);
  const pool = data.filter(x => distractorAllowed(item,x));
  const correctTokens = new Set(normalizedTokens(correct));
  const ranked = pool.map(candidate => {
    const value = answerFor(candidate);
    const tokens = normalizedTokens(value);
    const overlap = tokens.filter(t => correctTokens.has(t)).length;
    const lengthGap = Math.abs(value.length - correct.length) / Math.max(value.length, correct.length, 1);
    return { value, score: overlap * 4 - lengthGap + Math.random() * 1.8 };
  }).sort((a, b) => b.score - a.score);
  const picks = [];
  for (const row of ranked) {
    if (![correct,...picks].some(value=>answerKey(value)===answerKey(row.value))) picks.push(row.value);
    if (picks.length === 3) break;
  }
  if (picks.length !== 3) throw Error('Distracteurs insuffisants pour '+item.id);
  return shuffle([correct, ...picks]);
}

export function buildQuestions(items, data) {
  return items.map(item => ({ item, options: makeOptions(item, data) }));
}

export function itemDifficulty(item, stats) {
  const s = stats[item.id] || { attempts: 0, correct: 0, lastWrong: false };
  if (!s.attempts) return -100 + Math.random();
  const accuracy = s.correct / s.attempts;
  return accuracy * 100 + s.attempts * 1.4 + (s.lastWrong ? -30 : 0) + Math.random() * 4;
}

export function gradeFor(score) { return score >= 100 ? "A" : score >= 75 ? "B" : score >= 50 ? "C" : "D"; }
