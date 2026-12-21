// trainer.js: Trainer, Waffen-Icons, Schrittzeilen je Waffe
// Trainer
let cdU=0,seq=[],pos=0,t0=0,on=false,streak=0,best=null,fails=0,held=null,wheelT=0,raf=0;
function fillSel(){
 const opts=[],mine=pRots.filter(r=>r.id&&onlySteps(r.s).length).map(r=>["p|"+r.id,r.name]);all().forEach(b=>b.rot.forEach((r,i)=>opts.push([b.id+"|"+i,b.titel+": "+r.name+(rlvOf(r)?" ("+RLV[r.lv]+")":"")])));
 const o2=o=>`<option value="${esc(o[0])}">${esc(o[1])}</option>`;
 $("tr-sel").innerHTML=(mine.length?`<optgroup label="${esc(T("My rotations (private)"))}">${mine.map(o2).join("")}</optgroup>`:"")+`<optgroup label="Builds">${opts.map(o2).join("")}</optgroup>`;
 opts.push(...mine);
 if(pick&&opts.some(o=>o[0]===pick))$("tr-sel").value=pick;
 loadSeq();
}
function loadSeq(){const [id,i]=$("tr-sel").value.split("|");if(id==="p"){const r=pRots.find(x=>String(x.id)===i);trRaw=r?r.s.slice():[];const w=(r&&r.w||[]).filter(Boolean),pm=(r&&r.ms||[]).map(n=>({name:n||""}));trB=w.length||pm.some(z=>z.name)?{priv:true,titel:r.name,path:W2P[w[0]]||"",waffen:(r.w||[]).slice(0,2),ms:pm}:null}else{const b=all().find(x=>x.id===id);trRaw=b&&b.rot[+i]?b.rot[+i].s:[];trB=b||null}trFull=onlySteps(trRaw);trSec=[];{let o=0;secs(trRaw).forEach((k,ki)=>{if(k.s.length)trSec.push({n:k.n||T("Section {0}",ki+1),t:secT(k),loop:k.loop,solo:!!k.solo,from:o,to:o+k.s.length});o+=k.s.length})}
 const ms=multi(secs(trRaw));$("tr-abs").innerHTML=opt("",T("Whole rotation")+(trSec.some(k=>k.solo)&&trSec.some(k=>!k.solo)?" ("+T("without special situations")+")":""),true)+(ms?trSec.map((k,j)=>opt(String(j),k.n+(k.loop?" ↻":"")+(k.solo?" ("+T("separately")+")":""),false)).join(""):"");$("tr-absw").classList.toggle("hide",!ms);setAbs();drawInfo()}
function setAbs(){const v=$("tr-abs").value,k=v===""?null:trSec[+v];let ks=k?[k]:trSec.filter(x=>!x.solo);if(!ks.length)ks=trSec;trIdx=ks.length?ks.flatMap(x=>Array.from({length:x.to-x.from},(_,j)=>x.from+j)):trFull.map((_,j)=>j);trWhole=!k;seq=trIdx.map(j=>trFull[j]);trLoop=trIdx.findIndex(j=>trSec.some(x=>x.loop&&j>=x.from&&j<x.to));on=false;goBtn();pos=0;streak=0;fails=0;best=null;held=null;stats();drawSteps();drawNotes(ks);fitTr();$("tr-msg").textContent=T("Click Start, then press the keys in order.")+" "+(trLoop>0?T("The Opener runs once, then you stay in the Loop. A mistake in the Loop restarts the Loop."):T("A mistake restarts the rotation."))+" "+T("Stop with Stop or Esc.")}
let trB=null,trRaw=[],trFull=[],trSec=[],trIdx=[],trWhole=true,trLoop=-1;
// Neustartpunkt: im Loop (ab erstem Loop-Schritt) zurück zum Loop-Anfang, sonst an den Anfang. Nur Start/Beenden beginnt wieder mit dem Opener.
const rsPos=p=>trLoop>=0&&p>=trLoop?trLoop:0;
$("tr-abs").addEventListener("change",trW(setAbs));
const secAt=i=>trSec.find(k=>k.from===trIdx[i]&&(trSec.length>1||k.n));
const WACT=new Set(["light","heavy","special","martial","defense","deflect","execute"]);
// Waffen-Icons (Inline-SVG, viewBox 24, Farbe über currentColor, Akzent über --wi-acc)
const WICON={
"Sword":'<path class="f" d="M20 4 18.7 6.7 9.7 15.7 8.3 14.3 17.3 5.3Z"/><path d="M6.4 12.4l5.2 5.2M9 15l-3.4 3.4"/><circle cx="4.9" cy="19.1" r="1"/><path class="a" d="M4.3 19.8c-1 .6-1.4 1.5-1.1 2.6M4.9 20.1c-.2 1-.1 1.7.4 2.3"/>',
"Spear":'<path d="M3 21 15.6 8.4"/><path class="f" d="M21 3c-.6 2.6-2.4 4.4-5 5 .6-2.6 2.4-4.4 5-5Z"/><path d="M14.3 7.1l2.6 2.6"/><path class="a" d="M14.9 9.1c-.5 1.6-1.6 2.6-3.2 3M14.4 8.6c-1.2.4-2.1 1.3-2.6 2.6"/>',
"Mo Blade":'<path d="M3 21l7.8-7.8"/><path class="f" d="M21 3 20.2 6.2 12.2 14.2 9.8 11.8 17.8 3.8Z"/><path d="M8.6 10.6l4.8 4.8"/><circle cx="3.4" cy="20.6" r=".5"/>',
"Heng Blade":'<path class="f" d="M7.4 15.4 19.3 3.5 20.7 4.9 8.6 16.6Z"/><path d="M6.5 14.4l3.1 3.1M8 16l-2.4 2.4"/><circle cx="4.4" cy="19.6" r="1.6"/>',
"Dual Blades":'<g><path class="f" d="M18.6 3.6 17.9 5.9 10.6 13.2 9.4 12 16.7 4.7Z"/><path d="M8 10.6l3.4 3.4M10 12.6l-4.2 4.2"/></g><g transform="matrix(-1 0 0 1 24 0)"><path class="f" d="M18.6 3.6 17.9 5.9 10.6 13.2 9.4 12 16.7 4.7Z"/><path d="M8 10.6l3.4 3.4M10 12.6l-4.2 4.2"/></g><path class="a" d="M5.4 17.2c-.9.9-1.2 2-.8 3.2M18.6 17.2c.9.9 1.2 2 .8 3.2"/>',
"Rope Dart":'<path class="f" d="M21 3 19.6 7.3 16.7 7.3 16.7 4.4Z"/><path d="M16.7 7.3c-2.6 2.6-1 4.6-3.3 6.4-2.6 2-5.8-.4-7.4 1.8-1.7 2.3 1 4.6 3.1 3.2 1.9-1.3.4-3.9-2-3.4-2.3.5-3.6 2.4-3.6 4.7"/><path class="a" d="M17.6 6.4l1.8 1.8"/>',
"Fan":'<path class="f" d="M12 20 2.6 14.6A11 11 0 0 1 21.4 14.6Z" fill-opacity=".14"/><path d="M12 20 2.6 14.6A11 11 0 0 1 21.4 14.6L12 20"/><path d="M12 20 5.1 10.6M12 20 8.4 8.5M12 20V7.9M12 20 15.6 8.5M12 20 18.9 10.6"/><path d="M6.8 15.3a6 6 0 0 1 10.4 0"/><circle class="a" cx="12" cy="20" r=".9"/>',
"Umbrella":'<path class="f" fill-opacity=".14" d="M2 12.5C3 6.9 7 3.6 12 3.6s9 3.3 10 8.9c-1.7-1.2-3.3-1.2-5 0-1.7-1.2-3.3-1.2-5 0-1.7-1.2-3.3-1.2-5 0-1.7-1.2-3.3-1.2-5 0Z"/><path d="M2 12.5C3 6.9 7 3.6 12 3.6s9 3.3 10 8.9c-1.7-1.2-3.3-1.2-5 0-1.7-1.2-3.3-1.2-5 0-1.7-1.2-3.3-1.2-5 0-1.7-1.2-3.3-1.2-5 0Z"/><path d="M12 3.6V2M12 3.6c-2.2 2.4-3.3 5.3-3.6 8.5M12 3.6c2.2 2.4 3.3 5.3 3.6 8.5M12 12.5v7a1.6 1.6 0 0 1-3.2 0"/>',
"Gauntlets":'<path d="M7 13V7.6a2 2 0 0 1 2-2h6.3A2.7 2.7 0 0 1 18 8.3V13"/><path d="M10.2 5.6v3.6M13.2 5.6v3.6M16.1 5.9v3.3M7 9.4h4a1.6 1.6 0 0 1 0 3.2H7"/><rect class="f" fill-opacity=".14" x="6.5" y="13" width="11" height="7.6" rx="1.4"/><rect x="6.5" y="13" width="11" height="7.6" rx="1.4"/><path class="a" d="M6.5 16.8h11"/>',
"Waist Drum":'<ellipse cx="5" cy="12" rx="2" ry="5"/><ellipse cx="19" cy="12" rx="2" ry="5"/><path d="M5 7c4.5-1.8 9.5-1.8 14 0M5 17c4.5 1.8 9.5 1.8 14 0"/><path class="a f" d="M12 9.6l2.4 2.4-2.4 2.4-2.4-2.4Z"/><path d="M7 7.4l2.6 4.6L7 16.6M17 7.4l-2.6 4.6 2.6 4.6"/>',
"Bow":'<path d="M6.5 2.5c3.8.6 11 3.8 11 9.5s-7.2 8.9-11 9.5"/><path d="M6.5 2.5v19" stroke-width="1"/><path d="M2.5 12h19M18.8 9.8 21.5 12l-2.7 2.2"/><path class="a" d="M2.5 12l-1-1.8M2.5 12l-1 1.8M4.5 12l-1-1.8M4.5 12l-1 1.8"/>'
};
const wSvg=(t,cls="wi")=>WICON[t]?`<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${WICON[t]}</svg>`:"";
const wTyp=w=>(WEAP[w]||[])[0]||"";
// Martial-Art-Icon der Waffe (DB icons, key ma:<Waffe>), sonst Typ-Symbol
const maI=(w,cls="")=>w&&ICONS["ma:"+w]?`<span class="ico ma ${cls}" role="img" aria-label="${esc(GT(w))}" style="--m:url(${ICONS["ma:"+w]})"></span>`:"";
const wIco=w=>maI(w)||wSvg(wTyp(w)).replace("<svg ",`<svg role="img" aria-label="${esc(GT(wTyp(w)))}" `).replace(' aria-hidden="true"',"");
// Waffenname mit Typ-Icon davor (ohne bekannten Typ nur der Name)
const wNm=(w,pre="")=>`<span class="wn">${wIco(w)}${pre}${esc(GT(w))}</span>`;
// Kontext je Schritt: {t:Text, i:Icon-HTML}
// w = aktive Waffe beim Schritt (Switch gehört noch zur alten Waffe); die Waffe steht als Zeilen-Beschriftung, nicht auf der Kachel
// Waffen-Skill-Icons (DB icons, key wsk:<Waffe>:<Aktion>) – Rauten-Kachel wie im Spiel
const SKA=new Set(["martial","special","dual","light","heavy"]);
const skI=(w,a)=>{const k=`wsk:${w}:${a}`;return w&&ICONS[k]?`<span class="skd" title="${esc(GT(w)+" – "+ANm(a))}"><span class="ico" style="--m:url(${ICONS[k]})"></span></span>`:""};
// sk = Skill-Icon der aktiven Waffe; Switch Weapon zeigt den TAB-Skill der neuen Waffe, Quick Switch keinen.
// w = aktive Waffe (Zeile links); ohne festgelegte Waffe steht dort „Weapon 1“ bzw. „Weapon 2“.
function stepCtx(sq=seq,b=trB){const ws=b?(b.waffen||[]).slice(0,2):[];let w=0;const wn=k=>ws[k]||GT("Weapon")+" "+(k+1);
 const out=sq.map(x=>{const r=stepCx(x);if(r)r.n=step(x).n;return r});
 function stepCx(x){const {a}=step(x);const cw=wn(w);
 const wt=x=>GT(wTyp(x)||x);
 if(a==="swap"||a==="quick_swap"){w=1-w;return {w:cw,sk:a==="swap"?skI(ws[w],"dual"):""}}
 if(a==="dual"&&ws.filter(Boolean).length>1)return {t:ws.map(wt).join(" + "),i:ws.map(wIco).join(""),w:cw,sk:skI(cw,a)};
 if(SKA.has(a))return {w:cw,sk:skI(cw,a)};
 if(a==="bow"||a==="bow_shoot"||a==="bow_aim")return {t:GT("Bow"),i:wSvg("Bow"),w:cw};
 const m=/^mystic_(\d)$/.exec(a);if(m&&b){const ms=(b.ms||[])[+m[1]-1];return ms&&ms.name?{t:GT(ms.name),i:ico("ms:"+ms.name),w:cw}:{w:cw}}
 return {w:cw}}
 // Zwei verschiedene Waffen gleichen Typs (z. B. zwei Spears): links den vollen Namen zeigen
 out.full=!!(ws[0]&&ws[1]&&ws[0]!==ws[1]&&wTyp(ws[0])&&wTyp(ws[0])===wTyp(ws[1]));return out}
// Schritte (globale Indizes) in Zeilen je Waffe: links die Waffe, gilt bis zum nächsten Switch
const wLab=(w,f)=>`<span class="wlab${f?" full":""}" title="${esc(GT(w))}">${wSvg(wTyp(w))}<b>${esc(GT(f?w:wTyp(w)||w))}</b></span>`;
// key(i) = Schritt i ohne Umbruch: ab RPT_MIN gleichen Schritten hintereinander (ohne Umbruch dazwischen) wird nur einer gezeigt, chip(i,n) mit n = Anzahl
const RPT_MIN=4;
function rptGrp(ids,cx,key){const G=[];for(const i of ids){const l=G[G.length-1];if(key&&l&&!(cx[i]&&cx[i].n)&&key(i)===key(l[0]))l.push(i);else G.push([i])}
 return G.flatMap(g=>g.length>=RPT_MIN?[g]:g.map(i=>[i]))}
function wRows(ids,cx,chip,sep='<span class="arrow">→</span>',key){const R=[];for(const i of ids){const w=(cx[i]&&cx[i].w)||"",l=R[R.length-1];if(l&&l.w===w)l.i.push(i);else R.push({w,i:[i]})}
 // Manueller Umbruch (:n) beginnt eine neue Zeile innerhalb der Waffenzeile; am Zeilenanfang wirkungslos
 const st=r=>`<div class="steps">${rptGrp(r.i,cx,key).map((g,j)=>{const i=g[0];return (j?sep+(cx[i]&&cx[i].n?'<span class="lbr" aria-hidden="true"></span>':""):"")+chip(i,g.length)}).join("")}</div>`;
 if(!R.some(r=>r.w))return R.map(st).join("");
 return `<div class="wrows">${R.map(r=>`<div class="wrow">${r.w?wLab(r.w,cx&&cx.full):"<span></span>"}${st(r)}</div>`).join("")}</div>`}
const rng=(a,n)=>Array.from({length:n},(_,j)=>a+j);
function drawInfo(){const el=$("tr-info");if(!el)return;
 const tp=$("tr-tipp"),tx=trB&&!trB.priv&&trB.tipp;tp.classList.toggle("hide",!tx);tp.innerHTML=tx?`<h2 style="margin-top:32px">${T("Explanation of the build")}</h2><div class="card"><p style="white-space:pre-line;margin:0;line-height:1.7">${noteH(tx,trB)}</p></div>`:"";
 if(!trB){el.innerHTML=seq.length?`<span class="meta">${T("Private rotation without weapons. You can set Weapon 1 and 2 under “My Rotations”.")}</span>`:"";el.classList.toggle("hide",!seq.length);return}
 el.classList.remove("hide");const ws=trB.waffen.filter(Boolean),ms=(trB.ms||[]).filter(z=>z&&z.name);
 el.innerHTML=`<div class="row" style="justify-content:space-between;align-items:baseline"><b>${trB.priv?esc(trB.titel)+` <span class="meta">(${T("private")})</span>`:`<a href="#build-${esc(trB.id)}">${esc(trB.titel)}</a>`}</b><span class="tag">${esc(pathsTxt(trB))}</span></div>
 <div class="trw"><span class="meta">${esc(GT("Weapons"))}</span> ${ws.map((w,i)=>`<span class="tag">${wNm(w,(i+1)+". ")}</span>`).join(" ")||"–"}</div>
 ${ms.length?`<div class="trw"><span class="meta">Mystic Skills</span> ${ms.map((m,i)=>`<span class="tag">${ico("ms:"+m.name)}${i+1}. ${esc(GT(m.name))}</span>`).join(" ")}</div>`:""}
 <p class="meta" style="margin:6px 0 0">${T("The active weapon is shown on the left. It applies until the next “{0}” or “{1}” (start with {2} 1).",ANm("swap"),ANm("quick_swap"),GT("Weapon"))}</p>`}
function drawSteps(bad=-1){const cf=stepCtx(trWhole?seq:trFull),cx=trWhole?cf:trIdx.map(j=>cf[j]);const ml=multi(secs(trRaw));const kc=(a,i,n=1)=>{const e=i+n-1,ins=on&&pos>=i&&pos<=e;return keyChip(a,bad>=i&&bad<=e?"bad":e<pos?"done":ins?"now":"",cx[i],n>1?(ins?(pos-i+1)+"/"+n:"×"+n):"")};const el=$("tr-steps");el.classList.toggle("srows",!!ml);
 const ch=ids=>wRows(ids,cx,(i,n)=>kc(seq[i],i,n),undefined,i=>stepKey(seq[i]));
 if(!ml)el.innerHTML=ch(rng(0,seq.length));
 else{let h="",cur=null,ids=[];const fl=()=>{if(cur)h+=secBox(cur,Math.max(0,trSec.indexOf(cur)),ch(ids),"")};seq.forEach((a,i)=>{const k=secAt(i);if(k){fl();cur=k;ids=[]}if(!cur)cur={n:"",loop:false};ids.push(i)});fl();el.innerHTML=h}
 const now=document.querySelector("#tr-steps .now");if(now&&held)now.insertAdjacentHTML("beforeend",'<span class="bar"><i id="hb"></i></span>')}
// Erklärtexte der geübten Abschnitte unter dem Trainer (oben nur die Icons, damit alles auf einen Blick passt)
function drawNotes(ks){const el=$("tr-notes");if(!el)return;const n=(ks||[]).filter(k=>k.t);el.classList.toggle("hide",!n.length);
 el.innerHTML=n.length?`<h2>${T("Explanation of the sections")}</h2>`+n.map(k=>`<div class="trn${k.loop?" loop":""}"><b>${esc(k.n)}${k.loop?` <span class="badge loopb">↻ Loop</span>`:""}</b><p class="secnote">${noteH(k.t,trB)}</p></div>`).join(""):""}
// Schritte verkleinern, bis der ganze Trainer (Schritte, Meldung, Statistik) ins Fenster passt – beim Üben kann man nicht scrollen
function fitTr(){const st=$("tr-steps"),tr=$("tr");if(!st||!tr||tr.offsetParent===null)return;st.style.zoom="";
 const hd=parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hdrh"))||76,avail=innerHeight-hd-24,rest=tr.offsetHeight-st.offsetHeight,h=st.offsetHeight;
 if(h&&rest+h>avail){const z=Math.max(.5,(avail-rest)/h);if(z<1)st.style.zoom=z.toFixed(3)}}
// Trainer beim Start ganz ins Bild holen (unter die feste Kopfzeile)
function showTr(){const tr=$("tr"),hd=parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--hdrh"))||76;fitTr();scrollTo({top:Math.max(0,tr.getBoundingClientRect().top+scrollY-hd-12),behavior:"smooth"})}
addEventListener("resize",()=>{clearTimeout(fitTr.t);fitTr.t=setTimeout(fitTr,150)});
function stats(last){$("s-streak").textContent=streak;$("s-best").textContent=best?best.toFixed(2)+" s":"–";$("s-fail").textContent=fails;$("s-last").textContent=last!==undefined?last.toFixed(2)+" s":"–"}
const hint=()=>{const {a,h}=step(seq[pos]);const s=slots(a);return (s.map(z=>keyTxt(z.in)).join(" "+T("or")+" ")||"?")+(h?" ("+T("hold")+")":"")};
function start(){if(!seq.length)return;gMods=[];gUsed.clear();gpWatch();const miss=[...new Set(seq.map(x=>step(x).a).filter(a=>!slots(a).length))];if(miss.length){$("tr-msg").innerHTML=T("Bind keys first for: ")+miss.map(a=>esc(ANm(a))).join(", ")+`. <a href="#tasten">${T("To key bindings")}</a>`;return}on=true;cdU=0;pos=0;t0=0;held=null;goBtn();drawSteps();$("tr").focus({preventScroll:true});showTr();$("tr-msg").textContent=T("Go: ")+hint()}
// Start/Beenden-Knopf spiegelt den Zustand; Beenden setzt nur den laufenden Durchgang zurück (Statistik bleibt)
function goBtn(){const b=$("tr-go");b.textContent=on?T("Stop"):T("Start");b.classList.toggle("pri",!on)}
function stop(){if(!on)return;on=false;pos=0;t0=0;held=null;cancelAnimationFrame(raf);goBtn();drawSteps();$("tr-msg").textContent=T("Exercise stopped. Press Start to go again.")}
function fail(txt){const bad=pos;cdU=0;fails++;streak=0;held=null;$("s-streak").textContent=0;$("s-fail").textContent=fails;const rs=rsPos(pos);$("tr-msg").textContent=txt+" "+(rs?T("Back to the start of the Loop!"):T("Restart!"));pos=rs;t0=0;drawSteps(bad);const tr=$("tr");tr.classList.remove("shake");void tr.offsetWidth;tr.classList.add("shake");setTimeout(trW(()=>{if(on&&pos===rs&&!held)drawSteps()}),450)}
function advance(){const cd=cdOf(step(seq[pos]).a);cdU=cd?performance.now()+cd:0;pos++;held=null;
 if(pos===seq.length){const t=(performance.now()-t0)/1000;streak++;if(!best||t<best)best=t;stats(t);const rs=rsPos(pos-1);$("tr-msg").textContent=T(trLoop>0?"Loop done in {0} s!":"Done in {0} s!",t.toFixed(2))+" "+(rs?T("Continue in the Loop."):T("Again from the start."));pos=rs;t0=0}
 else{if(pos===trLoop&&trLoop>0)t0=0;const k=multi(secs(trRaw))&&secAt(pos);$("tr-msg").textContent=(k?`${k.n}${k.loop?" (Loop)":""}: `:T("Next: "))+hint()}
 drawSteps();if(cd){const now=document.querySelector("#tr-steps .now");if(now)now.insertAdjacentHTML("beforeend",`<span class="bar"><i class="cd" style="animation-duration:${cd}ms"></i></span>`)}}
function tick(){if(!held)return;const p=Math.min(1,(performance.now()-held.t)/HOLD);const hb=$("hb");if(hb)hb.style.width=p*100+"%";if(p<1)raf=requestAnimationFrame(tick)}
function press(name,id){
 if(!on||held)return;
 if(performance.now()<cdU)return; // Skill läuft noch: Eingabe zählt nicht
 if(!t0)t0=performance.now();
 const {a,h}=step(seq[pos]);const s=slots(a).find(z=>z.in===name);
 if(!s){fail(T("Wrong: {0} instead of {1}.",keyTxt(name),hint()));return}
 if(h&&id){held={id,t:performance.now()};drawSteps();$("tr-msg").textContent=T("Hold …");cancelAnimationFrame(raf);tick();return}
 advance();
}
function release(id){if(!on||!held||held.id!==id)return;const d=performance.now()-held.t;if(d>=HOLD)advance();else fail(T("Held too short ({0} ms).",Math.round(d)))}
const tr=$("tr");
tr.addEventListener("keydown",trW(e=>{if(!on||cap)return;e.preventDefault();if(e.repeat)return;
 if(e.key==="Escape"&&!slots(step(seq[pos]).a).some(z=>z.in==="ESC")){stop();return}
 if(PAD())return; // Controller aktiv: Eingaben kommen über die Gamepad-API
 if(MODS[e.key]){const {a}=step(seq[pos]);if(slots(a).some(z=>z.in===MODS[e.key]))press(MODS[e.key],"k:"+e.code);return}
 press(combo(e),"k:"+e.code)}));
tr.addEventListener("keyup",trW(e=>{if(!on)return;e.preventDefault();release("k:"+e.code)}));
tr.addEventListener("mousedown",trW(e=>{if(!on||PAD()||e.target.closest("#tr-go"))return;e.preventDefault();tr.focus();press(mouseOf(e.button),"m:"+e.button)}));
tr.addEventListener("mouseup",trW(e=>{if(!on||e.target.closest("#tr-go"))return;e.preventDefault();release("m:"+e.button)}));
tr.addEventListener("wheel",trW(e=>{if(!on||PAD())return;e.preventDefault();const n=performance.now();if(n-wheelT<250)return;wheelT=n;press(wheelOf(e),null)}),{passive:false});
tr.addEventListener("contextmenu",e=>{if(on)e.preventDefault()});
tr.addEventListener("auxclick",e=>e.preventDefault());
tr.addEventListener("blur",trW(()=>{if(on&&held)fail(T("Focus lost."))}));
$("tr-sel").addEventListener("change",trW(loadSeq));
$("tr-go").addEventListener("click",trW(()=>on?stop():start()));
$("tr-kp").addEventListener("change",()=>{const v=$("tr-kp").value;trKP=v===kpCur()?null:v;stop();renderTrKp();trW(setAbs)();gpWatch()});
