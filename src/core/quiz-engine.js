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

export function makeOptions(item, data) {
  const correct = answerFor(item);
  const pool = data.filter(x => x.type === item.type && x.id !== item.id);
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
    if (!picks.includes(row.value) && row.value !== correct) picks.push(row.value);
    if (picks.length === 3) break;
  }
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
