// PWA registration is limited to final HTML builds, not Vite dev or file://.
export function setupPwa({canReload=()=>false,flush=async()=>{},notify=()=>{}}={}){
  const status=document.getElementById("pwaStatus"),install=document.getElementById("installAppBtn"),update=document.getElementById("updateAppBtn");
  const notice=document.getElementById("pwaUpdateNotice"),check=document.getElementById("checkUpdateBtn");
  if(!status||!install||!update||!notice||!check)return;
  let prompt=null,registration=null,updating=false,ready=false;
  const setStatus=text=>{status.textContent=text;};
  if(!document.querySelector('link[rel="manifest"]')||!window.isSecureContext||!("serviceWorker" in navigator)||!["https:","http:"].includes(location.protocol)){
    check.disabled=true;
    setStatus("Mode autonome : installation hors connexion indisponible sur cette adresse.");
    return;
  }
  function networkStatus(){
    if(!navigator.onLine)setStatus(ready?"Hors connexion · application disponible":"Hors connexion · cache pas encore prêt");
    else if(registration?.waiting)setStatus("Mise à jour disponible. Termine ta session avant de l’appliquer.");
    else if(ready)setStatus("Prêt pour une utilisation hors connexion.");
    else setStatus("Préparation du cache hors connexion…");
  }
  window.addEventListener("online",()=>{networkStatus();checkUpdate();});
  window.addEventListener("offline",networkStatus);
  window.addEventListener("beforeinstallprompt",event=>{
    event.preventDefault();prompt=event;install.classList.remove("hidden");
  });
  window.addEventListener("appinstalled",()=>{prompt=null;install.classList.add("hidden");notify("Application installée.");});
  install.addEventListener("click",async()=>{
    if(!prompt)return;
    const event=prompt;prompt=null;install.classList.add("hidden");
    try{await event.prompt();await event.userChoice;}catch{notify("Installation indisponible. Utilise le menu du navigateur.");}
  });
  function showUpdate(){
    const available=!!registration?.waiting&&!!navigator.serviceWorker.controller;
    notice.classList.toggle("hidden",!available);
    update.classList.toggle("hidden",!available);
    networkStatus();
  }
  let lastCheck=0,checking=false;
  async function checkUpdate(manual=false){
    if(!registration||!navigator.onLine||checking)return;
    if(!manual&&Date.now()-lastCheck<30000)return;
    checking=true;check.disabled=true;lastCheck=Date.now();
    try{
      await registration.update();
      showUpdate();
      if(manual&&!registration.waiting&&!registration.installing)notify("Aucune nouvelle mise à jour détectée.");
    }catch{if(manual)notify("Vérification indisponible. Réessaie avec une connexion Internet.");}
    finally{checking=false;check.disabled=false;}
  }
  check.addEventListener("click",()=>checkUpdate(true));
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)checkUpdate();});
  update.addEventListener("click",async()=>{
    if(updating||!registration?.waiting)return;
    if(!canReload()){notify("Termine ou mets en pause ta session avant la mise à jour.");return;}
    if(!confirm("Appliquer la mise à jour ? Les données enregistrées restent conservées."))return;
    updating=true;update.disabled=true;
    try{await flush();if(!canReload())throw Error("Session active");registration.waiting.postMessage({type:"ACTIVATE_UPDATE"});}
    catch{updating=false;update.disabled=false;notify("Mise à jour non appliquée. Réessaie depuis l’accueil.");}
  });
  navigator.serviceWorker.addEventListener("controllerchange",()=>{
    if(updating)location.reload();
    else {ready=true;showUpdate();}
  });
  networkStatus();
  navigator.serviceWorker.register(new URL("./sw.js",document.baseURI),{scope:"./",updateViaCache:"none"}).then(reg=>{
    registration=reg;showUpdate();
    const watch=worker=>worker?.addEventListener("statechange",()=>{
      if(worker.state==="installed")showUpdate();
      if(worker.state==="activated"){ready=true;networkStatus();}
      if(worker.state==="redundant"&&!ready)setStatus("Cache indisponible : vérifie ta connexion et recharge.");
    });
    watch(reg.installing);
    reg.addEventListener("updatefound",()=>watch(reg.installing));
    return navigator.serviceWorker.ready;
  }).then(()=>{ready=true;showUpdate();checkUpdate();}).catch(()=>setStatus("Installation hors connexion indisponible. La progression locale reste accessible."));
}
