import { shuffle, answerFor, promptFor, questionPrompt, buildQuestions, itemDifficulty } from "../core/quiz-engine.js";
import { preparePrograms, filterProgramItems, pageLabel } from "../core/program-engine.js";
import { defaultState, loadState, saveState, storageKeyFor, loadSelectedProgram, saveSelectedProgram } from "../services/storage.js";
import { speakText } from "../services/speech.js";
import { newExam, snapshotExam, restoreExam, summarizeQuiz } from "../core/exam-engine.js";

export function mountApp(entries) {
    const programs = preparePrograms(entries);
    let program = loadSelectedProgram(programs);
    let DATA = program.data;
    const TYPE_LABELS = { word: "Mot métier", expression: "Expression métier", definition: "Définition expert" };
    const $ = (id) => document.getElementById(id);
    const views = ["homeView", "quizView", "resultView", "libraryView"];
    let appState = loadState(undefined, storageKeyFor(program.id));
    let quiz = null;
    let libraryFilter = "all";
    let toastTimer = null;

    function showView(id) {
      views.forEach(v => $(v).classList.toggle("hidden", v !== id));
      $("programSelect").disabled = id === "quizView";
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function persistProgress() {
      const ok=saveState(appState, undefined, storageKeyFor(program.id));
      if(!ok) toast("Stockage indisponible : la progression ne peut pas être sauvegardée sur cet appareil.");
      return ok;
    }

    function startQuiz(items, options = {}) {
      if (!items.length) {
        toast("Aucune question disponible dans ce mode pour le moment.");
        return;
      }
      quiz = {
        title: options.title || "Entraînement",
        exam: !!options.exam,
        immediate: options.immediate !== false,
        questions: buildQuestions(items, DATA),
        index: 0,
        answers: [],
        locked: false
      };
      openQuiz();
    }

    function openQuiz() {
      $("quizModeTitle").textContent = quiz.title;
      $("quitQuizBtn").textContent = quiz.exam ? "Mettre en pause" : "Quitter";
      showView("quizView");
      if (quiz.answers.length === quiz.questions.length) finishQuiz();
      else renderQuestion();
    }

    function startSmart() {
      const selected = [...DATA].sort((a, b) => itemDifficulty(a, appState.stats) - itemDifficulty(b, appState.stats)).slice(0, 15);
      startQuiz(shuffle(selected), { title: "Révision intelligente · 15 questions", immediate: true });
    }

    function startExam() {
      if (appState.activeExam && !confirm("Un examen est déjà sauvegardé. Le remplacer par un nouvel examen ? Les réponses déjà comptabilisées restent dans tes statistiques.")) return;
      quiz = newExam(program, "Examen blanc · "+program.exam.total+" questions"+(program.exam.status === "provisional" ? " · provisoire" : ""));
      appState.activeExam = snapshotExam(program,quiz);
      persistProgress();
      openQuiz();
    }

    function resumeExam() {
      const resumed = restoreExam(program,appState.activeExam);
      if(!resumed) { toast("La session sauvegardée est incompatible. Tu peux lancer un nouvel examen."); return; }
      quiz=resumed;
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
      const q = quiz.questions[quiz.index];
      const item = q.item;
      quiz.locked = false;
      $("quizCounter").textContent = `Question ${quiz.index + 1} sur ${quiz.questions.length}`;
      $("progressFill").style.width = `${(quiz.index / quiz.questions.length) * 100}%`;
      $("questionBadge").textContent = TYPE_LABELS[item.type];
      $("pageRef").textContent = `Source : p. ${pageLabel(item)}`;
      $("questionInstruction").textContent = item.type === "definition" ? "Quel terme anglais correspond à cette définition ?" : "Choisis la traduction anglaise";
      $("questionText").textContent = questionPrompt(item);
      $("questionText").classList.toggle("definition", item.type === "definition");
      $("feedbackBox").className = "feedback hidden";
      $("feedbackBox").innerHTML = "";
      $("nextBtn").classList.add("hidden");
      $("speakBtn").classList.add("hidden");
      $("unknownBtn").disabled = false;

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

    function answerCurrent(selected, clickedBtn = null) {
      if (!quiz || quiz.locked) return;
      quiz.locked = true;
      const q = quiz.questions[quiz.index];
      const correctAnswer = answerFor(q.item);
      const correct = selected === correctAnswer;
      quiz.answers.push({ item: q.item, selected, correct });
      updateItemStats(q.item, correct);
      if (quiz.exam) appState.activeExam = snapshotExam(program,quiz);
      persistProgress();
      $("unknownBtn").disabled = true;
      if (quiz.exam) {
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
      const result = summarizeQuiz(program,quiz);
      const {score,total,percent} = result;
      if (quiz.exam) {
        if (appState.bestExam == null || score > appState.bestExam) appState.bestExam = score;
        delete appState.activeExam;
        persistProgress();
      }

      $("resultScore").textContent = `${score}/${total}`;
      $("resultPercent").textContent = `${percent} %`;
      $("resultTitle").textContent = percent >= 80 ? "Très bonne session" : percent >= 60 ? "Bonne base, continue" : "Encore quelques tours et ça va rentrer";
      $("resultMessage").textContent = quiz.exam
        ? (program.exam.status === "provisional" ? "Simulation A5 : barème sur 150, format à confirmer auprès du CESI." : "Barème A4 historique : 100/75/50 bonnes réponses.")
        : "Tes erreurs ont été enregistrées pour alimenter la révision intelligente.";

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
        const selected=document.createElement("div");selected.className="correction-selected";selected.textContent="Ta réponse : "+(row.selected ?? "Je ne sais pas");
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
      const saved=restoreExam(program,appState.activeExam);
      $("resumeExamBtn").classList.toggle("hidden",!saved);
      if(saved) $("resumeExamBtn").textContent="Reprendre l’examen ("+saved.answers.length+"/"+saved.questions.length+" réponses)";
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
        div.innerHTML = `<div><h3></h3><div class="library-answer"></div><div class="library-meta">${TYPE_LABELS[item.type]} · page ${pageLabel(item)}</div></div><button class="icon-btn" title="Écouter la réponse">▶</button>`;
        div.querySelector("h3").textContent = heading;
        div.querySelector(".library-answer").textContent = secondary;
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
      $("themeBtn").textContent = appState.theme === "dark" ? "☀" : "◐";
    }

    function resetProgress() {
      if (!confirm(`Effacer la progression et le meilleur score de ${program.title} uniquement ?`)) return;
      const theme = appState.theme;
      appState = { ...defaultState(), theme };
      persistProgress();
      updateDashboard();
      toast(`Progression ${program.title} réinitialisée.`);
    }

    function renderProgram() {
      const c = program.counts;
      const isProvisional = program.exam.status === "provisional";
      const news = (program.newDefinitionIds || []).length;
      document.title = "English IT Trainer - " + program.title;
      $("programSelect").value = program.id;
      $("programSubtitle").textContent = `${program.title} · ${c.total} entrées`;
      $("programIntro").textContent = `${c.word} mots, ${c.expression} expressions listées et ${c.definition} définitions issus du support. Une question, quatre choix, une seule bonne réponse.`;
      $("examModeDescription").textContent = `${program.exam.total} questions, sans correction immédiate, avec note A à D.${isProvisional ? " Format provisoire." : ""}`;
      $("examModeMeta").textContent = isProvisional ? "Simulation provisoire" : "Format A4 · quotas fixes";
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
      const inLibrary = !$("libraryView").classList.contains("hidden");
      quiz = null;
      program = next;
      DATA = program.data;
      appState = loadState(undefined, storageKeyFor(program.id));
      saveSelectedProgram(program.id);
      libraryFilter = "all";
      $("librarySearch").value = "";
      $("categorySelect").value = "all";
      document.querySelectorAll(".tab").forEach(tab=>tab.classList.toggle("active",tab.dataset.filter==="all"));
      renderProgram();
      if (inLibrary) renderLibrary();
      else showView("homeView");
    }

    for (const p of programs) {
      const option = document.createElement("option");
      option.value = p.id;
      option.textContent = p.title;
      $("programSelect").appendChild(option);
    }
    $("programSelect").addEventListener("change", event=>selectProgram(event.target.value));

    $("smartStartBtn").addEventListener("click", startSmart);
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
    $("libraryBtn").addEventListener("click", () => { showView("libraryView"); renderLibrary(); });
    $("libraryHomeBtn").addEventListener("click", () => { updateDashboard(); showView("homeView"); });
    $("homeBtn").addEventListener("click", () => { if (!$("quizView").classList.contains("hidden")) { quitQuiz(); return; } quiz = null; updateDashboard(); showView("homeView"); });
    $("quitQuizBtn").addEventListener("click", quitQuiz);
    $("unknownBtn").addEventListener("click", () => answerCurrent(null));
    $("nextBtn").addEventListener("click", nextQuestion);
    $("speakBtn").addEventListener("click", () => {
      const current = quiz?.questions[quiz.index]?.item;
      if (current) speak(answerFor(current));
    });
    $("retryMistakesBtn").addEventListener("click", () => startMistakes(quiz?.finalMistakes || getMistakeItems()));
    $("restartBtn").addEventListener("click", () => { updateDashboard(); showView("homeView"); });
    $("resultHomeBtn").addEventListener("click", () => { updateDashboard(); showView("homeView"); });
    $("resetBtn").addEventListener("click", resetProgress);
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
      document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t === tab));
      renderLibrary();
    });

    document.addEventListener("keydown", (event) => {
      if (!$("quizView").classList.contains("hidden") && quiz) {
        if (["1", "2", "3", "4"].includes(event.key) && !quiz.locked) {
          const btn = document.querySelectorAll(".option-btn")[Number(event.key) - 1];
          btn?.click();
        }
        if (event.key === "Enter" && !$("nextBtn").classList.contains("hidden")) {
          event.preventDefault();
          $("nextBtn").click();
        }
      }
    });

    renderProgram();
}
