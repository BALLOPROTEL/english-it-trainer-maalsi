import { shuffle, answerFor, promptFor, questionPrompt, buildQuestions } from "../core/quiz-engine.js";
import { preparePrograms, filterProgramItems, pageLabel } from "../core/program-engine.js";
import { defaultState, loadSelectedProgram, saveSelectedProgram } from "../services/storage.js";
import { speakText, stopSpeech, speechAvailable } from "../services/speech.js";
import { setupPwa } from "../services/pwa.js";
import { createProgressPdf, displayProgramName, displaySessionTitle } from "../services/progress-report.js";
import { assessLanguage, makeLanguageAnswer } from "../core/language-engine.js";
import { newExam, snapshotExam, restoreExam, summarizeQuiz } from "../core/exam-engine.js";
import { createProgressRepository, newSessionId, makeSessionRecord, validateProgressBackup } from "../services/progress-repository.js";
import { readLearning, recordLearningReview, learningOverview, learningStatus, planLearning, LEARNING_GOALS } from "../core/learning-engine.js";

export function mountApp(entries) {
    const programs = preparePrograms(entries);
    let program = loadSelectedProgram(programs);
    let DATA = program.data;
    const TYPE_LABELS = { word: "Mot métier", expression: "Expression métier", definition: "Définition expert" };
    const $ = (id) => document.getElementById(id);
    const sections={home:"homeView",learning:"learningView",modes:"modesView",library:"libraryView",data:"dataView"};
    const headings={homeView:"homeHeading",learningView:"learningHeading",modesView:"modesHeading",libraryView:"libraryHeading",dataView:"dataHeading"};
    const views = [...Object.values(sections),"quizView","resultView"];
    let currentView="homeView",currentRoute="home",initialized=false;
    let appState = defaultState();
    let restoring = false;
    const repository = createProgressRepository(programs,{onStatus:(status,message)=>{
      $("storageStatus").textContent=message;
      $("storageStatus").dataset.status=status;
    }});
    document.querySelector("main").inert=true;
    let quiz = null;
    let libraryFilter = "all";
    let toastTimer = null;

    function showView(id,routeMode="push") {
      if(!views.includes(id))return;
      if(id!=="quizView")stopSpeech();
      currentView=id;
      views.forEach(v=>$(v).classList.toggle("hidden",v!==id));
      $("programSelect").disabled=id==="quizView";
      $("mainNav").classList.toggle("hidden",id==="quizView"||id==="resultView");
      const section=Object.keys(sections).find(key=>sections[key]===id);
      if(section){
        currentRoute=section;
        const hash="#"+section;
        if(location.hash!==hash&&routeMode!=="none"){
          if(routeMode==="replace")history.replaceState(null,"",hash);
          else history.pushState(null,"",hash);
        }
      }
      document.querySelectorAll("#mainNav button").forEach(button=>{
        if(button.dataset.section===section)button.setAttribute("aria-current","page");
        else button.removeAttribute("aria-current");
      });
      if(id==="dataView")renderHistory();
      if(id==="libraryView")renderLibrary();
      window.scrollTo({top:0,behavior:"instant"});
      const heading=$(headings[id]||(id==="resultView"?"resultTitle":"questionText"));
      if(initialized&&heading)heading.focus({preventScroll:true});
    }

    function routeFromUrl(){
      const route=location.hash.slice(1);
      if(currentView==="quizView"){
        history.replaceState(null,"","#"+currentRoute);
        toast("Termine ou quitte la session avant de changer de page.");
        return;
      }
      if(!Object.hasOwn(sections,route)){if(route==="mainContent")return;showView("homeView","replace");return;}
      quiz=null;updateDashboard();showView(sections[route],"none");
    }

    window.addEventListener("popstate",()=>{if(initialized)routeFromUrl();});
    window.addEventListener("hashchange",()=>{if(initialized&&location.hash!=="#"+currentRoute)routeFromUrl();});

    function persistProgress() {
      const ok=repository.save(program.id,appState);
      if(!ok) toast("Stockage indisponible : la progression ne peut pas être sauvegardée sur cet appareil.");
      return ok;
    }

    function startQuiz(items, options = {}) {
      if (!items.length) {
        toast("Aucune question disponible dans ce mode pour le moment.");
        return;
      }
      quiz = {
        sessionId:newSessionId(),
        title: options.title || "Entraînement",
        exam: !!options.exam,
        immediate: options.immediate !== false,
        flash:!!options.flash,
        practiceMode: options.practiceMode || null,
        questions: options.flash || options.practiceMode ? items.map(item=>({item,options:[]})) : buildQuestions(items, DATA),
        index: 0,
        answers: [],
        locked: false
      };
      openQuiz();
    }

    function openQuiz() {
      $("quizModeTitle").textContent = displaySessionTitle(quiz.title);
      $("quitQuizBtn").textContent = quiz.exam ? "Mettre en pause" : "Quitter";
      showView("quizView");
      if (quiz.answers.length === quiz.questions.length) finishQuiz();
      else renderQuestion();
    }

    function startSmart() {
      const selected=planLearning(DATA,appState,15);
      if(!selected.length){toast("Aucune révision échue ou nouvelle notion. Tu peux choisir un entraînement libre.");return;}
      startQuiz(selected,{title:"Révision intelligente · "+selected.length+" questions",immediate:true});
    }

    function startDaily() {
      const o=learningOverview(DATA,appState);
      const selected=planLearning(DATA,appState,o.reviewedToday>=o.goal?o.goal:o.goal-o.reviewedToday);
      if(!selected.length){toast("Toutes les notions sont à jour. Reviens à la prochaine échéance.");return;}
      startQuiz(selected,{title:"Révision du jour · "+selected.length+" questions",immediate:true});
    }

    function startFlashcards() {
      const all=$("flashScope").value==="all";
      const items=planLearning(DATA,appState,all?DATA.length:readLearning(appState).goal,Date.now(),all);
      if(!items.length){toast("Aucune carte à réviser maintenant. Choisis toutes les notions pour t’entraîner librement.");return;}
      startQuiz(items,{title:"Flashcards · autoévaluation · "+items.length+" cartes",immediate:true,flash:true});
    }

    function startLanguage(mode,items=null) {
      if(mode==="listening"&&!speechAvailable()){
        toast("Audio indisponible : la traduction libre reste accessible.");
        $("audioAvailability").textContent="Audio indisponible sur ce navigateur. Utilise la traduction libre.";
        return;
      }
      const category=$("languageCategory").value;
      let pool=items||filterProgramItems(program,category);
      if(mode==="listening")pool=pool.filter(x=>x.type!=="definition");
      if(!pool.length){toast("Aucune notion disponible pour ce mode. Choisis les mots ou expressions.");return;}
      const count=$("languageCount").value;
      const chosen=items?shuffle(pool):shuffle(pool).slice(0,count==="all"?pool.length:Number(count));
      startQuiz(chosen,{title:(mode==="typed"?"Traduction libre":"Dictée anglaise")+" · "+chosen.length+" questions",practiceMode:mode,immediate:true});
    }

    function playListening(rate) {
      if(quiz?.practiceMode!=="listening"||quiz.locked)return;
      const session=quiz,index=quiz.index;
      const unavailable=()=>{
        if(quiz!==session||quiz.index!==index||quiz.locked)return;
        $("listeningStatus").textContent="Audio indisponible. Passe en traduction libre pour cette session.";
        $("audioFallbackBtn").classList.remove("hidden");
      };
      $("listeningStatus").textContent="Lecture demandée…";
      speakText(answerFor(quiz.questions[index].item),toast,{rate,onUnavailable:unavailable,onEnd:()=>{
        if(quiz===session&&quiz.index===index&&!quiz.locked)$("listeningStatus").textContent="Écoute terminée. Saisis ce que tu as entendu.";
      }});
    }

    function startExam() {
      if (appState.activeExam && !confirm("Un examen est déjà sauvegardé. Le remplacer par un nouvel examen ? Les réponses déjà comptabilisées restent dans tes statistiques.")) return;
      quiz = newExam(program, "Examen blanc · "+program.exam.total+" questions"+(program.exam.status === "provisional" ? " · provisoire" : ""));
      quiz.sessionId=newSessionId();
      appState.activeExam = snapshotExam(program,quiz);
      persistProgress();
      openQuiz();
    }

    function resumeExam() {
      const resumed = restoreExam(program,appState.activeExam);
      if(!resumed) { toast("La session sauvegardée est incompatible. Tu peux lancer un nouvel examen."); return; }
      quiz=resumed;
      quiz.sessionId=quiz.sessionId || newSessionId();
      openQuiz();
    }

    function getMistakeItems() {
      return DATA.filter(item => appState.stats[item.id]?.lastWrong);
    }

    function startMistakes(items = null) {
      const selected = items || getMistakeItems();
      startQuiz(shuffle(selected), { title: "Révision de mes erreurs", immediate: true });
    }

    function renderQuestion() {
      stopSpeech();
      const q = quiz.questions[quiz.index];
      const item = q.item;
      quiz.locked = false;
      $("quizCounter").textContent = `Question ${quiz.index + 1} sur ${quiz.questions.length}`;
      const progress=Math.round(quiz.index/quiz.questions.length*100);
      $("progressFill").style.width=progress+"%";
      $("quizProgress").setAttribute("aria-valuenow",String(progress));
      $("questionBadge").textContent = TYPE_LABELS[item.type];
      $("pageRef").textContent = `Source : p. ${pageLabel(item)}`;
      $("questionInstruction").textContent = item.type === "definition" ? "Quel terme anglais correspond à cette définition ?" : "Choisis la traduction anglaise";
      $("questionText").textContent = questionPrompt(item);
      $("questionText").classList.toggle("definition", item.type === "definition");
      $("questionText").focus({preventScroll:true});
      $("feedbackBox").className = "feedback hidden";
      $("feedbackBox").innerHTML = "";
      $("nextBtn").classList.add("hidden");
      $("speakBtn").classList.add("hidden");
      $("unknownBtn").disabled = false;
      $("unknownBtn").classList.toggle("hidden",!!quiz.flash);
      $("optionsContainer").classList.toggle("hidden",!!quiz.flash||!!quiz.practiceMode);
      $("flashControls").classList.toggle("hidden",!quiz.flash);
      $("flashRevealBtn").classList.remove("hidden");
      $("flashAnswer").textContent="";
      $("flashAnswer").classList.add("hidden");
      $("flashRatings").classList.add("hidden");
      quiz.revealed=false;
      document.querySelector(".shortcut-note").classList.toggle("hidden",!!quiz.flash||!!quiz.practiceMode);
      $("languageControls").classList.toggle("hidden",!quiz.practiceMode);
      $("listeningControls").classList.toggle("hidden",quiz.practiceMode!=="listening");
      $("typedInput").value="";$("typedInput").disabled=false;$("typedSubmit").disabled=false;
      $("audioFallbackBtn").classList.add("hidden");
      $("listenNormalBtn").disabled=false;$("listenSlowBtn").disabled=false;
      if(quiz.practiceMode){
        $("optionsContainer").replaceChildren();
        const listening=quiz.practiceMode==="listening";
        $("questionText").textContent=listening?"Écoute et retranscris le terme ou l’expression.":questionPrompt(item);
        $("questionInstruction").textContent=listening?"Dictée anglaise":"Écris la réponse en anglais, sans propositions.";
        $("pageRef").classList.toggle("hidden",listening);
        $("listeningStatus").textContent="Appuie sur Écouter pour commencer.";
        $("questionText").focus({preventScroll:true});
        return;
      }
      $("pageRef").classList.remove("hidden");
      if(quiz.flash){
        $("questionInstruction").textContent="Retrouve la réponse de mémoire, puis révèle-la.";
        $("optionsContainer").replaceChildren();
        return;
      }

      const container = $("optionsContainer");
      container.innerHTML = "";
      q.options.forEach((option, i) => {
        const btn = document.createElement("button");
        btn.className = "option-btn";
        btn.dataset.answer = option;
        btn.innerHTML = `<span class="option-key">${i + 1}</span><span></span>`;
        btn.querySelector("span:last-child").textContent = option;
        btn.addEventListener("click", () => answerCurrent(option, btn));
        container.appendChild(btn);
      });
    }

    function updateItemStats(item, correct) {
      const s = appState.stats[item.id] || { attempts: 0, correct: 0, lastWrong: false, streak: 0 };
      s.attempts += 1;
      if (correct) {
        s.correct += 1;
        s.lastWrong = false;
        s.streak = (s.streak || 0) + 1;
      } else {
        s.lastWrong = true;
        s.streak = 0;
      }
      appState.stats[item.id] = s;
    }

    function revealFlashcard() {
      if(!quiz?.flash||quiz.locked||quiz.revealed)return;
      quiz.revealed=true;
      const item=quiz.questions[quiz.index].item;
      $("flashAnswer").textContent=answerFor(item)+(item.frTerm?" · "+item.frTerm:"");
      $("flashAnswer").classList.remove("hidden");
      $("flashRevealBtn").classList.add("hidden");
      $("flashRatings").classList.remove("hidden");
      $("speakBtn").classList.remove("hidden");
    }

    function rateFlashcard(rating) {
      if(!quiz?.flash||!quiz.revealed||quiz.locked)return;
      answerCurrent(rating==="again"?null:answerFor(quiz.questions[quiz.index].item),null,rating);
    }

    function answerCurrent(selected, clickedBtn = null, rating = null) {
      if (!quiz || quiz.locked || (quiz.flash&&(!quiz.revealed||!rating))) return;
      quiz.locked = true;
      const q = quiz.questions[quiz.index];
      const correctAnswer = answerFor(q.item);
      const rawResponse=selected;
      const row=quiz.practiceMode?makeLanguageAnswer(q.item,rawResponse,quiz.practiceMode):{item:q.item,selected,correct:selected===correctAnswer};
      const correct=row.correct;
      quiz.answers.push(row);
      if(!quiz.flash&&!quiz.practiceMode) updateItemStats(q.item, correct);
      appState.learning=recordLearningReview(appState,q.item.id,rating||(correct?"good":"again"));
      if (quiz.exam) appState.activeExam = snapshotExam(program,quiz);
      persistProgress();
      $("unknownBtn").disabled = true;
      if(quiz.practiceMode){
        stopSpeech();$("typedInput").disabled=true;$("typedSubmit").disabled=true;
        $("listenNormalBtn").disabled=true;$("listenSlowBtn").disabled=true;
        $("audioFallbackBtn").classList.add("hidden");
        $("pageRef").classList.remove("hidden");
      }
      if (quiz.exam || quiz.flash) {
        nextQuestion();
        return;
      }

      if (!quiz.immediate) {
        const currentQuiz = quiz;
        setTimeout(() => { if (quiz === currentQuiz) nextQuestion(); }, 170);
        return;
      }

      document.querySelectorAll(".option-btn").forEach(btn => {
        btn.disabled = true;
        if (btn.dataset.answer === correctAnswer) btn.classList.add("correct");
        if (clickedBtn && btn === clickedBtn && !correct) btn.classList.add("wrong");
      });

      const feedback = $("feedbackBox");
      feedback.className = `feedback ${correct ? "success" : "error"}`;
      feedback.innerHTML = `<div class="feedback-title">${correct ? "Bonne réponse." : "À retenir."}</div><div>Réponse correcte : <span class="feedback-answer"></span></div>`;
      feedback.querySelector(".feedback-answer").textContent = correctAnswer;
      if(quiz.practiceMode){
        const assessment=assessLanguage(q.item,rawResponse);
        feedback.querySelector(".feedback-title").textContent=assessment.kind==="variant"?"Variante acceptée.":assessment.kind==="official"?"Formulation attendue reconnue.":assessment.kind==="empty"?"Réponse non donnée.":"Réponse à revoir.";
        const detail=document.createElement("p");detail.textContent="Ta réponse : "+(rawResponse??"Je ne sais pas")+(q.item.fr?" · Français : "+q.item.fr:"");feedback.append(detail);
        const help=document.createElement("p");help.textContent=assessment.kind==="variant"?"Cette variante est admise pour l’entraînement. Apprends aussi la formulation officielle ci-dessus.":assessment.kind==="incorrect"?"Compare les mots et leur ordre avec la formulation du support. Seules les variantes explicitement prévues sont acceptées.":"La casse, les accents et la ponctuation sont neutralisés pour la correction.";
        feedback.append(help);
      }
      $("nextBtn").textContent = quiz.index === quiz.questions.length - 1 ? "Voir les résultats" : "Question suivante";
      $("nextBtn").classList.remove("hidden");
      $("speakBtn").classList.remove("hidden");
    }

    function nextQuestion() {
      if (!quiz || !quiz.locked) return;
      if (quiz.index < quiz.questions.length - 1) {
        quiz.index += 1;
        renderQuestion();
      } else {
        finishQuiz();
      }
    }

    function finishQuiz() {
      $("progressFill").style.width = "100%";
      $("quizProgress").setAttribute("aria-valuenow","100");
      const result = summarizeQuiz(program,quiz);
      const {score,total,percent} = result;
      if (quiz.exam) {
        if (appState.bestExam == null || score > appState.bestExam) appState.bestExam = score;
        delete appState.activeExam;
      }
      const history=appState.history || (appState.history=[]);
      if(!history.some(session=>session.id===quiz.sessionId))history.push(makeSessionRecord(quiz,result));
      persistProgress();

      $("resultScore").textContent = `${score}/${total}`;
      $("resultPercent").textContent = `${percent} %`;
      $("resultTitle").textContent = percent >= 80 ? "Très bonne session" : percent >= 60 ? "Bonne base, continue" : "Encore quelques tours et ça va rentrer";
      $("resultMessage").textContent = quiz.exam
        ? (program.exam.status === "provisional" ? "Simulation MAALSI 2 : barème sur 150, format à confirmer auprès du CESI." : "Barème MAALSI 1 historique : 100/75/50 bonnes réponses.")
        : quiz.practiceMode ? "Entraînement linguistique enregistré dans l’historique et le planning, sans modifier tes statistiques QCU." : quiz.flash ? "Autoévaluation enregistrée dans le planning de mémorisation, sans modifier tes statistiques QCU." : "Tes erreurs ont été enregistrées pour alimenter la révision intelligente.";

      if (quiz.exam && total === program.exam.total) {
        const grade = result.grade;
        $("resultGrade").textContent = `Note ${grade}`;
        $("resultGrade").classList.remove("hidden");
      } else {
        $("resultGrade").classList.add("hidden");
      }

      const types = ["word", "expression", "definition"];
      $("breakdownGrid").innerHTML = types.map(type => {
        const rows = quiz.answers.filter(a => a.item.type === type);
        if (!rows.length) return "";
        const ok = rows.filter(a => a.correct).length;
        return `<div class="breakdown"><span class="stat-label">${TYPE_LABELS[type]}</span><strong>${ok}/${rows.length}</strong></div>`;
      }).join("");

      const mistakes = result.mistakes;
      $("mistakeSection").classList.toggle("hidden", mistakes.length === 0);
      $("retryMistakesBtn").classList.toggle("hidden", mistakes.length === 0);
      $("resultMistakes").innerHTML = "";
      function correctionRow(row) {
        const div = document.createElement("div");
        div.className = "mistake-item correction-item";
        const prompt=document.createElement("div");prompt.className="prompt";prompt.textContent=promptFor(row.item);
        const selected=document.createElement("div");selected.className="correction-selected";selected.textContent="Ta réponse : "+((row.practiceMode?row.typedResponse:row.selected) ?? "Je ne sais pas");
        const answer=document.createElement("div");answer.className="answer";answer.textContent="Réponse correcte : "+answerFor(row.item);
        const source=document.createElement("div");source.className="library-meta";source.textContent=(row.correct?"Correct":"À revoir")+" · "+TYPE_LABELS[row.item.type]+" · p. "+pageLabel(row.item);
        div.append(prompt,selected,answer,source);
        return div;
      }
      mistakes.forEach(row=>$("resultMistakes").appendChild(correctionRow(row)));
      $("allCorrections").replaceChildren(...result.rows.map(correctionRow));
      $("allCorrectionsDetails").open=false;
      $("allCorrectionsSummary").textContent="Consulter les "+total+" réponses de la session";

      quiz.finalMistakes = mistakes.map(m => m.item);
      updateDashboard();
      showView("resultView");
    }

    function quitQuiz() {
      if (quiz?.exam) {
        appState.activeExam=snapshotExam(program,quiz);
        persistProgress();
        quiz=null;
        updateDashboard();
        showView("homeView");
        return;
      }
      if (!quiz || quiz.index === 0 || confirm("Quitter cette session ? La progression déjà répondue restera enregistrée.")) {
        quiz = null;
        updateDashboard();
        showView("homeView");
      }
    }

    function speak(text) { speakText(text, toast); }

    function updateDashboard() {
      const rows = Object.values(appState.stats);
      const attempts = rows.reduce((sum, s) => sum + (s.attempts || 0), 0);
      const correct = rows.reduce((sum, s) => sum + (s.correct || 0), 0);
      const mastered = DATA.filter(item => {
        const s = appState.stats[item.id];
        return s && s.correct >= 2 && s.correct / s.attempts >= .75;
      }).length;
      const mistakes = getMistakeItems().length;
      $("masteredStat").textContent = `${mastered}/${program.counts.total}`;
      $("bestStat").textContent = appState.bestExam == null ? "—" : `${appState.bestExam}/${program.exam.total}`;
      $("mistakesStat").textContent = mistakes;
      $("accuracyStat").textContent = attempts ? `${Math.round(correct / attempts * 100)} %` : "—";
      $("mistakeModeMeta").textContent = mistakes ? `${mistakes} question${mistakes > 1 ? "s" : ""} disponible${mistakes > 1 ? "s" : ""}` : "Aucune erreur";
      $("mistakeModeBtn").disabled = mistakes === 0;
      $("historyCount").textContent=(appState.history||[]).length+" session(s) terminée(s)";
      if(currentView==="dataView")renderHistory();
      renderLearning();
      const saved=restoreExam(program,appState.activeExam);
      $("resumeExamBtn").classList.toggle("hidden",!saved);
      if(saved) $("resumeExamBtn").textContent="Reprendre l’examen ("+saved.answers.length+"/"+saved.questions.length+" réponses)";
    }

    function renderLearning() {
      const o=learningOverview(DATA,appState);
      $("learningDue").textContent=o.due;
      $("learningNew").textContent=o.new;
      $("learningRetained").textContent=o.retained+"/"+DATA.length;
      $("learningToday").textContent=o.reviewedToday+"/"+o.goal;
      $("reviewGoal").value=String(o.goal);
      $("dailyProgress").max=o.goal;
      $("dailyProgress").value=Math.min(o.reviewedToday,o.goal);
      $("learningNext").textContent=o.nextDue===null?"Aucune échéance future enregistrée.":"Prochaine échéance future : "+new Date(o.nextDue).toLocaleString("fr-FR");
      $("dailyStartBtn").disabled=o.due+o.new===0;
      $("dailyStartBtn").textContent=o.reviewedToday>=o.goal?"Objectif atteint · Réviser davantage":"Réviser aujourd’hui";
    }

    function renderHistory() {
      const history=appState.history || [];
      $("historyCount").textContent=history.length+" session(s) terminée(s)";
      const list=$("historyList");
      list.replaceChildren();
      if(!history.length){const p=document.createElement("p");p.textContent="Aucune session enregistrée depuis cette mise à jour. Les anciens scores sont conservés.";list.append(p);return;}
      for(const row of [...history].reverse()){
        const detail=document.createElement("details");detail.className="history-item";
        const title=document.createElement("summary");
        title.textContent=new Date(row.finishedAt).toLocaleString("fr-FR")+" · "+displaySessionTitle(row.title)+" · "+row.score+"/"+row.total;
        detail.append(title);
        for(const answer of row.rows){
          const item=DATA.find(x=>x.id===answer.id);
          if(!item)continue;
          const p=document.createElement("p");
          p.textContent=(answer.selected===item.answer?"Correct":"À revoir")+" · "+promptFor(item)+" — Ta réponse : "+((answer.practiceMode?answer.typedResponse:answer.selected)??"Je ne sais pas")+" — Attendu : "+item.answer;
          detail.append(p);
        }
        list.append(detail);
      }
    }

    function downloadBackup(value,name) {
      const blob=new Blob([JSON.stringify(value,null,2)],{type:"application/json"});
      const href=URL.createObjectURL(blob),link=document.createElement("a");
      link.href=href;link.download=name;document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(href),1000);
    }

    async function importBackup(file) {
      if(!file || restoring)return;
      restoring=true;
      try{
        if(file.size>20*1024*1024)throw Error("Fichier trop volumineux (20 Mio maximum)");
        const value=validateProgressBackup(programs,JSON.parse(await file.text()));
        if(!confirm("Restaurer les deux programmes depuis ce fichier ? Les données actuelles seront conservées dans le point de récupération précédent."))return;
        document.querySelector("main").inert=true;
        const result=await repository.restore(value,program.id);
        program=programs.find(p=>p.id===result.selectedProgram);
        DATA=program.data;appState=repository.read(program.id);
        saveSelectedProgram(program.id);quiz=null;libraryFilter="all";
        $("categorySelect").value="all";$("librarySearch").value="";
        document.querySelectorAll(".tab").forEach(tab=>{const active=tab.dataset.filter==="all";tab.classList.toggle("active",active);tab.setAttribute("aria-pressed",String(active));});
        renderProgram();showView("homeView");
        $("previousBackupBtn").disabled=!repository.previousBackup();
        toast(result.mirrorSynced?"Sauvegarde restaurée.":"Restauration IndexedDB effectuée : recharge la page pour réparer le journal.");
      }catch(error){toast("Import refusé : "+error.message);}
      finally{restoring=false;document.querySelector("main").inert=false;$("backupFile").value="";}
    }

    function renderCountdown() {
      if (!program.exam.date) {
        $("examDateLabel").textContent = "Date à confirmer";
        $("examDateNote").textContent = "Consignes du pilote";
        $("countdownText").textContent = "Non renseignée";
        return;
      }
      $("examDateLabel").textContent = program.exam.dateLabel || program.exam.date;
      $("examDateNote").textContent = program.exam.dateNote || "";
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const [year,month,day] = program.exam.date.split("-").map(Number);
      const target = new Date(year, month - 1, day);
      const days = Math.ceil((target - today) / 86400000);
      $("countdownText").textContent = days > 1 ? `J-${days}` : days === 1 ? "demain" : days === 0 ? "aujourd’hui" : "date passée";
    }

    function renderLibrary() {
      const query = $("librarySearch").value.trim().toLowerCase();
      const items = filterProgramItems(program, libraryFilter).filter(item => {
        const haystack = [item.fr, item.frTerm, item.answer, item.definition, item.definitionFr].filter(Boolean).join(" ").toLowerCase();
        return !query || haystack.includes(query);
      });
      const list = $("libraryList");
      list.innerHTML = "";
      if (!items.length) {
        list.innerHTML = '<div class="empty">Aucun résultat.</div>';
        return;
      }
      items.forEach(item => {
        const div = document.createElement("article");
        div.className = "library-item";
        const heading = item.type === "definition" ? item.definition : item.fr;
        const secondary = item.type === "definition" ? `${item.answer} · ${item.frTerm}` : item.answer;
        div.innerHTML = `<div><h3></h3><div class="library-answer"></div><div class="library-meta">${TYPE_LABELS[item.type]} · page ${pageLabel(item)}</div></div><button class="icon-btn" title="Écouter la réponse" aria-label="Écouter la réponse"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 9h4l5-4v14l-5-4H3zM16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/></svg></button>`;
        div.querySelector("h3").textContent = heading;
        div.querySelector(".library-answer").textContent = secondary;
        const ls=learningStatus(item,appState);
        const info=document.createElement("div");info.className="library-meta";
        info.textContent=ls.kind==="new"?"Jamais révisée":ls.kind==="legacy"?"À replanifier (historique sans date)":ls.kind==="due"?"Révision échue":"Niveau "+ls.card.stage+" · prochaine révision "+new Date(ls.card.dueAt).toLocaleString("fr-FR");
        div.querySelector(".library-meta").after(info);
        if (item.definitionFr) {
          const detail = document.createElement("p");
          detail.className = "library-definition-fr";
          detail.textContent = item.definitionFr;
          div.querySelector(".library-answer").after(detail);
        }
        div.querySelector("button").addEventListener("click", () => speak(item.answer));
        list.appendChild(div);
      });
    }

    function toast(message) {
      clearTimeout(toastTimer);
      $("toast").textContent = message;
      $("toast").classList.remove("hidden");
      toastTimer = setTimeout(() => $("toast").classList.add("hidden"), 2800);
    }

    function applyTheme() {
      document.documentElement.dataset.theme = appState.theme;
      $("themeBtn").innerHTML=appState.theme==="dark"?"<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5\"/></svg>":"<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z\"/></svg>";
      $("themeBtn").setAttribute("aria-label",appState.theme==="dark"?"Activer le thème clair":"Activer le thème sombre");
      $("themeBtn").title=$("themeBtn").getAttribute("aria-label");
    }

    function resetProgress() {
      if (!confirm(`Effacer la progression, les examens et l’historique de ${displayProgramName(program)} uniquement ? Exporte une sauvegarde au préalable si nécessaire.`)) return;
      const theme = appState.theme;
      appState = { ...defaultState(), theme };
      persistProgress();
      updateDashboard();
      toast(`Progression ${displayProgramName(program)} réinitialisée.`);
    }

    function renderProgram() {
      const c = program.counts;
      const isProvisional = program.exam.status === "provisional";
      const news = (program.newDefinitionIds || []).length;
      document.title = "English IT Trainer - " + displayProgramName(program);
      $("programSelect").value = program.id;
      $("programSubtitle").textContent = `${displayProgramName(program)} · ${c.total} entrées`;
      $("programIntro").textContent = `${c.word} mots, ${c.expression} expressions listées et ${c.definition} définitions issus du support. Une question, quatre choix, une seule bonne réponse.`;
      $("examModeDescription").textContent = `${program.exam.total} questions, sans correction immédiate, avec note A à D.${isProvisional ? " Format provisoire." : ""}`;
      $("examModeMeta").textContent = isProvisional ? "Simulation provisoire" : "Format MAALSI 1 · quotas fixes";
      $("exhaustiveModeMeta").textContent=c.total+" questions · sans note A à D";
      $("libraryModeMeta").textContent = `Consulter les ${c.total} entrées`;
      for (const [type,label] of [["word","mots métier"],["expression","expressions métier"],["definition","définitions expert"]]) {
        $("categorySelect").querySelector(`option[value="${type}"]`).textContent = `${c[type]} ${label}`;
      }
      $("newCategory").hidden = !news;
      $("newCategory").disabled = !news;
      $("newCategory").textContent = `${news} nouvelles définitions`;
      $("newLibraryTab").classList.toggle("hidden", !news);
      $("programNote").textContent = isProvisional
        ? `Le catalogue contient ${c.total} notions. Examen blanc provisoire sur ${program.exam.total} questions : le support mentionne 25 et 50 définitions ; format à confirmer auprès du pilote CESI.`
        : `Le support annonce 50 expressions, mais ${c.expression} lignes sont listées. Les ${c.total} entrées sont conservées ; examen blanc sur ${program.exam.total} questions (50 mots, 50 expressions, 25 définitions).`;
      renderCountdown();
      applyTheme();
      updateDashboard();
    }

    function selectProgram(id) {
      const next = programs.find(p=>p.id===id);
      if (!next || next===program || !$("quizView").classList.contains("hidden")) { $("programSelect").value=program.id; return; }
      const destination=Object.hasOwn(headings,currentView)?currentView:"homeView";
      quiz = null;
      program = next;
      DATA = program.data;
      appState = repository.read(program.id);
      saveSelectedProgram(program.id);
      libraryFilter = "all";
      $("librarySearch").value = "";
      $("categorySelect").value = "all";
      document.querySelectorAll(".tab").forEach(tab=>{const active=tab.dataset.filter==="all";tab.classList.toggle("active",active);tab.setAttribute("aria-pressed",String(active));});
      renderProgram();
      showView(destination,"replace");
    }

    for (const p of programs) {
      const option = document.createElement("option");
      option.value = p.id;
      option.textContent = displayProgramName(p);
      $("programSelect").appendChild(option);
    }
    $("programSelect").addEventListener("change", event=>selectProgram(event.target.value));

    $("mainNav").addEventListener("click",event=>{
      const button=event.target.closest("[data-section]");
      if(!button||currentView==="quizView")return;
      quiz=null;updateDashboard();showView(sections[button.dataset.section]);
    });
    $("typedStartBtn").addEventListener("click",()=>startLanguage("typed"));
    $("listeningStartBtn").addEventListener("click",()=>startLanguage("listening"));
    $("typedForm").addEventListener("submit",event=>{
      event.preventDefault();
      if(!quiz?.practiceMode||quiz.locked)return;
      const value=$("typedInput").value.trim();
      if(!value){$("typedInput").focus();return;}
      answerCurrent(value);
    });
    $("listenNormalBtn").addEventListener("click",()=>playListening(.9));
    $("listenSlowBtn").addEventListener("click",()=>playListening(.65));
    $("audioFallbackBtn").addEventListener("click",()=>{
      if(quiz?.practiceMode!=="listening"||quiz.locked)return;
      const remaining=quiz.questions.slice(quiz.index).map(q=>q.item);
      stopSpeech();
      if(quiz.answers.length&&!confirm("Passer en traduction libre ? Les révisions déjà effectuées restent enregistrées, mais la session de dictée inachevée ne sera pas ajoutée à l’historique."))return;
      startLanguage("typed",remaining);
    });
    $("smartStartBtn").addEventListener("click", startSmart);
    $("dailyStartBtn").addEventListener("click",startDaily);
    $("flashStartBtn").addEventListener("click",startFlashcards);
    $("flashRevealBtn").addEventListener("click",revealFlashcard);
    $("flashRatings").addEventListener("click",event=>{const btn=event.target.closest("[data-rating]");if(btn)rateFlashcard(btn.dataset.rating);});
    $("reviewGoal").addEventListener("change",()=>{const goal=Number($("reviewGoal").value);if(!LEARNING_GOALS.includes(goal))return;appState.learning={...readLearning(appState),goal};persistProgress();renderLearning();});
    $("smartModeBtn").addEventListener("click", startSmart);
    $("examStartBtn").addEventListener("click", startExam);
    $("resumeExamBtn").addEventListener("click", resumeExam);
    $("exhaustiveModeBtn").addEventListener("click",()=>startQuiz(shuffle(DATA),{title:"Entraînement exhaustif · "+DATA.length+" questions",immediate:true}));
    $("examModeBtn").addEventListener("click", startExam);
    $("mistakeModeBtn").addEventListener("click", () => startMistakes());
    $("customStartBtn").addEventListener("click", () => {
      const category = $("categorySelect").value;
      const countValue = $("countSelect").value;
      let pool = filterProgramItems(program, category);
      pool = shuffle(pool);
      const count = countValue === "all" ? pool.length : Math.min(Number(countValue), pool.length);
      startQuiz(pool.slice(0, count), {
        title: `Entraînement personnalisé · ${count} questions`,
        immediate: $("instantToggle").checked
      });
    });
    $("libraryBtn").addEventListener("click", () => showView("libraryView"));
    $("libraryHomeBtn").addEventListener("click", () => { updateDashboard(); showView("homeView"); });
    $("homeBtn").addEventListener("click", () => { if (!$("quizView").classList.contains("hidden")) { quitQuiz(); return; } quiz = null; updateDashboard(); showView("homeView"); });
    $("quitQuizBtn").addEventListener("click", quitQuiz);
    $("unknownBtn").addEventListener("click", () => answerCurrent(null));
    $("nextBtn").addEventListener("click", nextQuestion);
    $("speakBtn").addEventListener("click", () => {
      const current = quiz?.questions[quiz.index]?.item;
      if (current) speak(answerFor(current));
    });
    $("retryMistakesBtn").addEventListener("click", () => {if(quiz?.practiceMode)startLanguage(quiz.practiceMode,quiz.finalMistakes);else startMistakes(quiz?.finalMistakes || getMistakeItems());});
    $("restartBtn").addEventListener("click", () => { updateDashboard(); showView("homeView"); });
    $("resultHomeBtn").addEventListener("click", () => { updateDashboard(); showView("homeView"); });
    $("resetBtn").addEventListener("click", resetProgress);
    $("exportPdfBtn").addEventListener("click",()=>{
      try{
        const bytes=createProgressPdf(programs,id=>repository.read(id));
        const blob=new Blob([bytes],{type:"application/pdf"});
        const href=URL.createObjectURL(blob),link=document.createElement("a");
        link.href=href;link.download="english-it-trainer-progression-"+new Date().toISOString().slice(0,10)+".pdf";
        document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(href),1000);
      }catch{toast("Impossible de générer le rapport PDF. Réessaie depuis Mes données.");}
    });
    $("exportBackupBtn").addEventListener("click",()=>downloadBackup(repository.backup(program.id),"english-it-trainer-sauvegarde.json"));
    $("previousBackupBtn").addEventListener("click",()=>{const backup=repository.previousBackup();if(backup)downloadBackup(backup,"english-it-trainer-avant-restauration.json");});
    $("importBackupBtn").addEventListener("click",()=>$("backupFile").click());
    $("backupFile").addEventListener("change",event=>importBackup(event.target.files?.[0]));
    window.addEventListener("storage",event=>{
      if(event.key==="maalsi-english-qcm-v1"||event.key?.startsWith("maalsi-english-qcm-v1:")){
        $("storageStatus").textContent="Modification dans un autre onglet : recharge la page avant de continuer.";
      }
    });
    $("themeBtn").addEventListener("click", () => {
      appState.theme = appState.theme === "dark" ? "light" : "dark";
      persistProgress();
      applyTheme();
    });
    $("librarySearch").addEventListener("input", renderLibrary);
    $("libraryTabs").addEventListener("click", (event) => {
      const tab = event.target.closest(".tab");
      if (!tab) return;
      libraryFilter = tab.dataset.filter;
      document.querySelectorAll(".tab").forEach(t => {t.classList.toggle("active",t===tab);t.setAttribute("aria-pressed",String(t===tab));});
      renderLibrary();
    });

    document.addEventListener("keydown", (event) => {
      if (!$("quizView").classList.contains("hidden") && quiz && !quiz.flash) {
        if (!quiz.practiceMode && ["1", "2", "3", "4"].includes(event.key) && !quiz.locked) {
          const btn = document.querySelectorAll(".option-btn")[Number(event.key) - 1];
          btn?.click();
        }
        if (event.key === "Enter" && !$("nextBtn").classList.contains("hidden") && !(quiz.practiceMode && event.target.closest("button:not(#nextBtn)"))) {
          event.preventDefault();
          $("nextBtn").click();
        }
      }
    });

    function refreshLearningWhenHome(){
      if(!document.querySelector("main").inert && (currentView==="homeView"||currentView==="learningView"))renderLearning();
    }
    window.addEventListener("focus",refreshLearningWhenHome);
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshLearningWhenHome();});
    setInterval(refreshLearningWhenHome,60000);

    setupPwa({canReload:()=>!document.querySelector("main").inert&&!restoring&&!$("homeView").classList.contains("hidden"),flush:()=>repository.flush(),notify:toast});
    repository.initialize().then(()=>{
      appState=repository.read(program.id);
      $("audioAvailability").textContent=speechAvailable()?"Synthèse vocale du navigateur · écoute normale ou lente.":"Audio indisponible : la traduction libre reste accessible.";
      renderProgram();
      initialized=true;routeFromUrl();
      $("previousBackupBtn").disabled=!repository.previousBackup();
      $("importBackupBtn").disabled=repository.getStatus()==="fallback";
    }).catch(()=>toast("Initialisation du stockage impossible. Recharge la page.")).finally(()=>{document.querySelector("main").inert=false;});
}
