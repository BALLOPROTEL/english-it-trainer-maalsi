export function speakText(text, toast) {
  if (!("speechSynthesis" in window)) {
    toast("La prononciation n’est pas disponible dans ce navigateur.");
    return;
  }
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = .9;
  speechSynthesis.speak(utterance);
}
