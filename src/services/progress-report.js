// Local, dependency-free PDF 1.4 report using standard Helvetica/WinAnsi fonts.
export function displayProgramName(program){
  return (program.level==="A4"?"MAALSI 1":program.level==="A5"?"MAALSI 2":program.title)+" — "+program.year;
}
export function displaySessionTitle(title){
  return String(title??"").replace(/\b(?:MAALSI )?A4\b/g,"MAALSI 1").replace(/\b(?:MAALSI )?A5\b/g,"MAALSI 2");
}
function reportHex(value){
  const special={"€":128,"’":146,"‘":145,"“":147,"”":148,"–":150,"—":151,"…":133,"œ":156,"Œ":140,"Ÿ":159};
  return Array.from(String(value??"").normalize("NFC"),c=>{
    const code=c.codePointAt(0);
    return (special[c]??(code>=32&&code<=255?code:63)).toString(16).padStart(2,"0");
  }).join("");
}
export function createProgressPdf(programs,readState,now=new Date()){
  const pages=[];let commands=[],y=0,activeProgram='';
  const text=(x,top,value,size=11,bold=false,color="0.10 0.16 0.21")=>commands.push("BT /"+(bold?"F2":"F1")+" "+size+" Tf "+color+" rg 1 0 0 1 "+x+" "+(842-top)+" Tm <"+reportHex(value)+"> Tj ET");
  const rule=top=>commands.push("0.81 0.85 0.87 RG 0.6 w 44 "+(842-top)+" m 551 "+(842-top)+" l S");
  function page(){
    if(commands.length)pages.push(commands);
    commands=[];y=100;
    text(44,40,"ENGLISH IT TRAINER",12,true,"0.12 0.35 0.31");
    text(44,62,"Rapport personnel de progression",19,true);
    if(activeProgram)text(380,40,activeProgram,10,true,"0.12 0.35 0.31");
    rule(78);
  }
  function ensure(height){if(y+height>770)page();}
  function wrap(value,max=65){
    const words=String(value).replace(/\s+/g," ").trim().split(" ");const lines=[];let line="";
    for(const word of words){
      const parts=word.length>max?word.match(new RegExp(".{1,"+max+"}","gu")):[word];
      for(const part of parts){if(line&&(line.length+part.length+1>max)){lines.push(line);line="";}line+=(line?" ":"")+part;}
    }
    if(line)lines.push(line);return lines.length?lines:[""];
  }
  function paragraph(value,{bold=false,size=10,indent=0,max=65}={}){
    for(const line of wrap(value,max)){ensure(15);text(44+indent,y,line,size,bold);y+=15;}
  }
  function section(title){ensure(45);y+=8;text(44,y,title,14,true,"0.12 0.35 0.31");y+=21;rule(y-10);}
  function metric(label,value){ensure(18);text(44,y,label,11);text(375,y,value,11,true);y+=20;}
  page();
  paragraph("Édité le "+now.toLocaleString("fr-FR"),{size:10});
  paragraph("Données locales des deux programmes. Les scores QCU et les autoévaluations sont distincts.");
  for(const p of programs){
    activeProgram=displayProgramName(p);
    if(p!==programs[0])page();
    const state=readState(p.id),stats=state.stats||{},history=state.history||[],cards=state.learning?.cards||{};
    const rows=Object.values(stats),attempts=rows.reduce((n,s)=>n+(s.attempts||0),0),correct=rows.reduce((n,s)=>n+(s.correct||0),0);
    section(displayProgramName(p));
    metric("Notions du programme",String(p.data.length));
    metric("Notions maîtrisées (QCU)",String(p.data.filter(i=>{const s=stats[i.id];return s&&s.correct>=2&&s.correct/s.attempts>=.75;}).length)+" / "+p.data.length);
    metric("Précision QCU",attempts?Math.round(correct/attempts*100)+" %":"Non évaluée");
    metric("Tentatives / bonnes réponses",attempts+" / "+correct);
    metric("Meilleur examen",state.bestExam==null?"Non évalué":state.bestExam+" / "+p.exam.total);
    metric("Notions planifiées",String(Object.keys(cards).length));
    metric("Objectif quotidien",String(state.learning?.goal||15));
    metric("Sessions terminées",String(history.length));
    if(p.exam.status==="provisional")paragraph("Simulation : format et barème à confirmer auprès du CESI.",{size:10});
    section("Résultats par catégorie");
    for(const [type,label] of [["word","Mots métier"],["expression","Expressions"],["definition","Définitions"]]){
      const group=p.data.filter(i=>i.type===type),seen=group.filter(i=>stats[i.id]?.attempts>0);
      const n=group.reduce((sum,i)=>sum+(stats[i.id]?.attempts||0),0),c=group.reduce((sum,i)=>sum+(stats[i.id]?.correct||0),0);
      paragraph(label+" : "+seen.length+"/"+group.length+" notions travaillées en QCU ; "+(n?Math.round(c/n*100)+" % de réussite":"non évalué"));
    }
    section("Historique des sessions");
    if(!history.length)paragraph("Aucune session terminée enregistrée.");
    for(const session of [...history].reverse()){
      ensure(45);paragraph(new Date(session.finishedAt).toLocaleString("fr-FR")+"  |  "+session.score+"/"+session.total+" ("+Math.round(session.score/session.total*100)+" %)",{bold:true});
      paragraph(displaySessionTitle(session.title),{indent:8,max:65});
    }
    section("Suivi des notions travaillées");
    const worked=p.data.filter(i=>stats[i.id]?.attempts||cards[i.id]);
    if(!worked.length)paragraph("Aucune notion travaillée enregistrée.");
    for(const item of worked){
      const stat=stats[item.id],card=cards[item.id];
      ensure(50);paragraph(item.answer,{bold:true,max:65});
      paragraph("QCU : "+(stat?stat.correct+"/"+stat.attempts+" bonnes réponses":"non évalué")+" ; prochaine révision : "+(card?new Date(card.dueAt).toLocaleDateString("fr-FR"):"non planifiée"),{indent:8,max:65});
    }
    y+=12;
  }
  section("À propos du rapport");
  paragraph("Ce document résume la progression locale et ne contient pas les données nécessaires à une restauration. Pour transférer ou restaurer tes données, utilise la sauvegarde technique.");
  pages.push(commands);
  const objects=[null,"<< /Type /Catalog /Pages 2 0 R >>","", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"];
  const kids=[];
  pages.forEach((ops,index)=>{
    const pageId=objects.length,streamId=pageId+1;kids.push(pageId+" 0 R");
    const body=ops.join("\n")+"\nBT /F1 9 Tf 0.3 0.35 0.4 rg 1 0 0 1 44 38 Tm <"+reportHex("Document personnel — "+(index+1)+"/"+pages.length)+"> Tj ET\n";
    objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents "+streamId+" 0 R >>","<< /Length "+body.length+" >>\nstream\n"+body+"endstream");
  });
  objects[2]="<< /Type /Pages /Count "+pages.length+" /Kids ["+kids.join(" ")+"] >>";
  let pdf="%PDF-1.4\n";const offsets=[0];
  for(let i=1;i<objects.length;i++){offsets.push(pdf.length);pdf+=i+" 0 obj\n"+objects[i]+"\nendobj\n";}
  const xref=pdf.length;pdf+="xref\n0 "+objects.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(n=>String(n).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+objects.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n";
  return new TextEncoder().encode(pdf);
}
