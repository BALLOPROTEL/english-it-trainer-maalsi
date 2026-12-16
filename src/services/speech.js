export function speechAvailable(env=globalThis){
  return typeof env.SpeechSynthesisUtterance==="function"&&typeof env.speechSynthesis?.speak==="function";
}
export function stopSpeech(env=globalThis){
  try{env.speechSynthesis?.cancel();}catch{}
}
export function speakText(text,toast,options={}){
  const env=options.env||globalThis;
  const fail=()=>{
    toast?.("La prononciation n’est pas disponible. Tu peux continuer sans audio.");
    options.onUnavailable?.();
  };
  if(!speechAvailable(env)){fail();return false;}
  try{
    stopSpeech(env);
    const utterance=new env.SpeechSynthesisUtterance(text);
    utterance.lang=options.lang||"en-US";
    utterance.rate=options.rate??.9;
    const voices=env.speechSynthesis.getVoices?.()||[];
    const voice=voices.find(v=>v.lang.toLowerCase()===utterance.lang.toLowerCase())||voices.find(v=>v.lang.toLowerCase().startsWith("en"));
    if(voice)utterance.voice=voice;
    utterance.onend=()=>options.onEnd?.();
    utterance.onerror=event=>{if(!["canceled","interrupted"].includes(event.error))fail();};
    env.speechSynthesis.speak(utterance);
    return true;
  }catch{fail();return false;}
}
