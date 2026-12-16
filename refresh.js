// Deliberately outside the app precache. This rescue page is fetched online even
// by previous cache-first workers. It never writes or deletes progress data.
const button=document.getElementById("refreshBtn");
const status=document.getElementById("refreshStatus");
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function waitFor(predicate,timeout=30000){
  const end=Date.now()+timeout;
  while(Date.now()<end){const result=predicate();if(result)return result;await sleep(250);}
  throw Error("Le navigateur n’a pas terminé la mise à jour.");
}
button.addEventListener("click",async()=>{
  if(button.disabled)return;
  button.disabled=true;
  const target=new URL("./index.html#home",location.href);
  try{
    if(!navigator.onLine)throw Error("Connecte-toi à Internet puis réessaie.");
    status.textContent="Recherche de la dernière version…";
    if("serviceWorker" in navigator){
      const registration=await navigator.serviceWorker.getRegistration(new URL("./",location.href));
      if(registration){
        await registration.update();
        if(registration.installing){
          const installing=registration.installing;
          await waitFor(()=>["installed","activated","redundant"].includes(installing.state));
          if(installing.state==="redundant")throw Error("Installation interrompue. Réessaie.");
        }
        const waiting=registration.waiting;
        if(waiting){
          status.textContent="Activation de la nouvelle version…";
          waiting.postMessage({type:"ACTIVATE_UPDATE"});
          await waitFor(()=>waiting.state==="activated"&&registration.active===waiting);
          await waitFor(()=>navigator.serviceWorker.controller===waiting);
        }else if(registration.active){
          await waitFor(()=>navigator.serviceWorker.controller===registration.active);
        }
      }
    }
    status.textContent="Mise à jour vérifiée. Ouverture de l’application…";
    location.replace(target.href);
  }catch(error){
    status.textContent=(error instanceof Error?error.message:"Mise à jour indisponible.")+" Tes données n’ont pas été effacées. Réessaie après avoir fermé les autres onglets.";
    button.disabled=false;
  }
});
