// rotation-editor.js: Rotations-Editor (Aktionsleiste, Abschnitte, Schritte)
let rotActive=0,dragSrc=null,insTxt=null;
// Halten nur bei Angriffen deklarierbar (Martial Art Skill und Mystic Skills immer tippen) (im Rotations-Editor pro Schritt)
const ATK=new Set(["light","heavy","special","dual","bow_shoot"]);
const NOTOOL=new Set(["still_water","lock","bow_shoot","bow_aim"]);
const MS58=/^mystic_([5-8])$/;
const toolActs=(R,X)=>ACTS.filter(a=>!a[0].startsWith("team_")&&!NOTOOL.has(a[0])&&(X||!R||!MS58.test(a[0])||+a[0].slice(7)<=msN()||R.some(r=>onlySteps(r.s).some(x=>step(x).a===a[0]))));
// Höhe der fixierten Kopfleiste für die fixierte Aktionsleiste im Rotations-Editor
{const h=document.querySelector("header");if(h&&window.ResizeObserver)new ResizeObserver(()=>document.documentElement.style.setProperty("--hdrh",h.offsetHeight+"px")).observe(h)}
// Gruppen der Aktionsleiste im Rotations-Editor (Reihenfolge = Anzeige)
const TBG=[["Attack",["light","heavy"]],["Skills",["martial","special","dual"]],["Defense",["defense","dodge","deflect"]],["Weapon",["swap","quick_swap","bow"]],["Mystic Skills",["mystic_1","mystic_2","mystic_3","mystic_4","mystic_5","mystic_6","mystic_7","mystic_8"]],["Other",["execute"]]];
// Gruppen der Aktionsleiste bei der Erklärung zum Build (mehr Aktionen als im Rotations-Editor)
const NBG=[["Attack",["light","heavy"]],["Skills",["martial","special","dual"]],["Defense",["defense","dodge","deflect"]],["Weapon",["swap","quick_swap","bow"]],["Bow",["bow_shoot","bow_aim"]],["Mystic Skills",["mystic_1","mystic_2","mystic_3","mystic_4","mystic_5","mystic_6","mystic_7","mystic_8"]],["Target & interaction",["lock","execute"]],["Team",["team_1","team_2","team_3","team_4","team_5"]]];
// PB[el]: Zeilenumbruch vorgemerkt, der nächste per Klick eingefügte Schritt beginnt eine neue Zeile
const BR_SVG='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 5v6a3 3 0 0 1-3 3H5"/><path d="M9 10l-4 4 4 4"/></svg>';
const RA={},RK={},KT={},PB={},tk=(ri,ki)=>ri+"-"+ki;
const NOTE_SVG='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5h14v10H10l-4 4v-4H5z"/><path d="M9 9h6M9 12h4"/></svg>';
const ARR_SVG=d=>`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d?"M6 9l6 6 6-6":"M6 15l6-6 6 6"}"/></svg>`;
const DUP_SVG='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
// Rotation duplizieren (Build-Formular): Kopie aus Basic wird Advanced (auch im Namen), sonst Name + „(Kopie)“
function rotDup(r){const c=JSON.parse(JSON.stringify(r)),n=(r.name||"").trim(),lv=rlvOf(r);
 if(lv==="b"){c.lv="a";c.name=/basic/i.test(n)?n.replace(/basic/ig,"Advanced"):n?n+" (Advanced)":""}
 else c.name=n?n+" ("+T("copy")+")":"";
 return c}
function rotEditor(el,R,X){const redraw=()=>rotEditor(el,R,X),box=$(el);let rotActive=RA[el]||0;
 rotActive=RA[el]=Math.min(rotActive,Math.max(0,R.length-1));
 const msA=X?(R[0]&&R[0].ms||[]):(typeof readSlots==="function"&&$("n-ms")?readSlots("ms").map(z=>z.name):[]);
 const tl=toolActs(R,X),tb1=([a,n])=>{const sl=slots(a)[0],mm=/^mystic_(\d)$/.exec(a),mn=mm&&msA[+mm[1]-1];return `<button type="button" class="tool ${sl?"":"unb"}${mn?" tms":""}" draggable="true" data-act="${a}" title="${esc(GT(n)+(mn?" – "+GT(mn):"")+ahT(a))}${sl?"":" – "+T("not bound yet")}">${mn?`<span class="tmi">${ico("ms:"+mn)}</span>`:""}${sl?inputIcon(sl.in,false):'<kbd class="kc none">?</kbd>'}<small>${esc(mn?GT(mn):GT(n))}</small></button>`};
 const tg=TBG.map(([g,as])=>[g,tl.filter(x=>as.includes(x[0]))]);tg.push(["More",tl.filter(x=>!TBG.some(([,as])=>as.includes(x[0])))]);
 const tb=tg.filter(([,xs])=>xs.length).map(([g,xs])=>`<div class="tgrp"><span class="tgl">${esc(T(g))}</span><div class="tgi">${xs.map(tb1).join("")}</div></div>`).join("");
 const unb=toolActs(R,X).some(([a])=>!slots(a).length);
 const ctxB=r=>X?{waffen:r.w||[],ms:(r.ms||[]).map(n=>({name:n||""}))}:{waffen:[$("n-w1").value,$("n-w2").value],ms:readSlots("ms")};
 // n > 1: gruppierte Wiederholung (gleicher Schritt n-mal hintereinander), Zähler direkt änderbar
 const chip=(x,si,c,n=1)=>{const {a,h,c:cd,e:em,n:nb}=step(x);const sl=slots(a)[0];return `<span class="chip st ${h?"held":""} ${cd?"cdf":""} ${em?"emp":""} ${nb?"nbr":""} ${n>1?"rpt":""}" draggable="true" data-s="${si}" data-n="${n}">${n>1?`<label class="c-rpt" title="${esc(T("Repeated {0} times",n))}">×<input type="number" class="c-cnt" min="1" max="99" value="${n}" data-s="${si}" aria-label="${esc(T("Number of repetitions"))}"></label>`:""}${si?`<button type="button" class="c-br" data-s="${si}" aria-pressed="${nb}" title="${esc(nb?T("Remove line break before this step"):T("Start a new line with this step (display only)"))}" aria-label="${esc(T("Line break before this step"))}">${BR_SVG}</button>`:""}<span class="sti">${c&&c.sk||""}${c&&c.i?`<span class="cxi" title="${esc(c.t)}">${c.i}</span>`:""}${sl?inputIcon(sl.in,false):'<kbd class="kc none">?</kbd>'}</span>${/^mystic_/.test(a)&&c&&c.t?`<span class="stn" title="${esc(stepNm(x))}">${esc(c.t)}</span>`:`<span class="stn">${esc(stepNm(x))}</span>`}<span class="stm">${a==="deflect"?`<button type="button" class="hbtn cbtn" data-s="${si}" aria-pressed="${cd}" title="${esc(T("Toggle between Deflection and Cancel Deflect"))}">${cdSvg}${cd?"Cancel":"Deflect"}</button>`:""}${EMPA.has(a)?`<button type="button" class="hbtn ebtn" data-s="${si}" aria-pressed="${em}" title="${esc(T("Empowered: skill is altered by a previous buff (on/off)"))}">${empSvg}Empowered</button>`:""}${ATK.has(a)||h?`<button type="button" class="hbtn" data-s="${si}" aria-pressed="${h}" title="${esc(T("Hold key on/off"))}">${holdSvg}${h?T("hold"):T("tap")}</button>`:""}</span><button type="button" class="c-del" data-s="${si}" aria-label="${esc(n>1?T("Remove one repetition"):T("Remove step"))}" title="${esc(n>1?T("Remove one repetition"):T("Remove step"))}">×</button></span>`};
 box.innerHTML=(X&&X.head?`<div class="rhead">${X.head(R[0])}</div>`:"")+`<div class="toolbar-w"><div class="tb-hd"><p class="small">${T("Click to insert into the <b>marked section</b>, or drag. Into the explanation: drag, or click with the cursor in the text.")}${unb?" "+T("? = not bound, <a href=\"#tasten\">key bindings</a>."):""}</p><p class="kbhint">${kbHint()}</p></div><div class="toolbar">${tb}<div class="tgrp"><span class="tgl">${esc(T("Layout"))}</span><div class="tgi"><button type="button" class="tool tbr" draggable="true" aria-pressed="${!!PB[el]}" title="${esc(T("Line break: drag onto a step, or click so the next inserted step starts a new line. Only changes the display."))}"><span class="tbri">${BR_SVG}</span><small>${esc(T("Line break"))}</small></button></div></div></div></div>`+
 R.map((r,ri)=>{const S=secs(r.s),M=multi(S),ak=Math.min(RK[el]||0,S.length-1);
  return `<div class="rotbox ${ri===rotActive?"act":""}" data-r="${ri}"><div class="row"><input class="r-name" value="${esc(r.name)}" placeholder="${esc(T("Name, e.g. Boss Single Target"))}" aria-label="${esc(T("Rotation name"))}" style="flex:1">${X?X.html(r,ri):`<span class="seg r-lv" role="group" aria-label="${esc(T("Rotation level"))}" title="${esc(T("Optional: mark as Basic or Advanced rotation. Click again to remove."))}">${["b","a"].map(l=>`<button type="button" data-lv="${l}" class="${rlvOf(r)===l?"on":""}" aria-pressed="${rlvOf(r)===l}">${RLV[l]}</button>`).join("")}</span>`}${X?"":`<button type="button" class="ib r-dup" title="${esc(T("Duplicate rotation, e.g. to turn a Basic into an Advanced version"))}" aria-label="${esc(T("Duplicate rotation"))}">${DUP_SVG}</button>`}<button type="button" class="x r-del" aria-label="${esc(T("Remove rotation"))}">×</button></div>${X&&X.top?X.top(r,ri):""}
  ${rotSecs(r.s,ctxB(r),(i,k,off,cx,n)=>chip(k.s[i-off],i-off,cx[i],n),"").map(({k,ki,h})=>`<div class="sec ${M?"named":""} ${M&&ri===rotActive&&ki===ak?"act":""} ${k.loop?"loop":""} ${k.solo?"solo":""}" data-k="${ki}">${M?`<div class="sech"><span class="k-no" aria-hidden="true">${ki+1}</span><input class="k-name" value="${esc(k.n)}" placeholder="${esc(T("Section, e.g. Transition"))}" aria-label="${esc(T("Section name"))}"><span class="seg k-lp" role="group" aria-label="${esc(T("Flow"))}"><button type="button" class="k-loop ${k.loop?"":"on"}" data-v="0" aria-pressed="${!k.loop}" title="${esc(T("Runs once (e.g. Opener)"))}">${T("Once")}</button><button type="button" class="k-loop ${k.loop?"on":""}" data-v="1" aria-pressed="${k.loop}" title="${esc(T("Repeated afterwards"))}">↻ Loop</button></span><label class="k-chk" title="${esc(T("Checked: part of the “Whole rotation” exercise. Unchecked: special situation, practiced separately in the trainer"))}"><input type="checkbox" class="k-solo" ${k.solo?"":"checked"}>${T("Full run")}</label><span class="k-ico"><button type="button" class="k-note ${k.t?"on":""}" aria-pressed="${!!(k.t||KT[tk(ri,ki)])}" title="${esc(T("Write an explanation for this section"))}">${NOTE_SVG}<span>${k.t||KT[tk(ri,ki)]?T("Explanation"):"+ "+T("Explanation")}</span></button><button type="button" class="ib k-up" ${ki?"":"disabled"} title="${esc(T("Move up"))}" aria-label="${esc(T("Move section up"))}">${ARR_SVG(0)}</button><button type="button" class="ib k-dn" ${ki<S.length-1?"":"disabled"} title="${esc(T("Move down"))}" aria-label="${esc(T("Move section down"))}">${ARR_SVG(1)}</button><button type="button" class="ib k-del" ${S.length>1?"":"disabled"} title="${esc(T("Remove section"))}" aria-label="${esc(T("Remove section"))}">×</button></span></div>`:""}<div class="secb"><div class="steps dropz" data-r="${ri}" data-k="${ki}">${h||`<span class="meta drophint">${T("Empty: click actions above or drag them here.")}</span>`}</div>${k.t||KT[tk(ri,ki)]?`<div class="k-tw"><textarea class="k-txt" rows="${k.t?2:1}" maxlength="${SECT_MAX}" placeholder="${esc(T("Explanation (optional), e.g. what matters"))}" title="${esc(T("Drag actions or steps in here, or click an action while the cursor is in the text: it then shows everyone their own key."))}" aria-label="${esc(T("Explanation for the section"))}">${esc(k.t||"")}</textarea><p class="k-prev secnote" aria-label="${esc(T("Preview"))}">${hasNtk(k.t)?noteH(k.t,ctxB(r)):""}</p></div>`:""}</div></div>`).join("")}
  <div class="row secadd"><button type="button" class="btn sm k-add">${M?"+ "+T("Section"):"+ "+T("Opener / sections")}</button><span class="small">${M?T("Once runs one time, ↻ Loop is repeated afterwards."):T("Splits the rotation into Opener (once) and Loop (repeated).")}</span></div></div>`}).join("");
 // Erklärtexte wachsen mit dem Inhalt mit (lassen sich zusätzlich unten rechts größer ziehen)
 box.querySelectorAll(".k-txt").forEach(t=>{if(t.scrollHeight>t.clientHeight)t.style.height=t.scrollHeight+2+"px"});
 if(X&&X.head&&R[0])X.bindHead(box.querySelector(".rhead"),R[0]);
 const upd=(ri,f)=>{const S=secs(R[ri].s);f(S);R[ri].s=ser(S)};
 const gN=c=>+c.closest(".chip.st").dataset.n||1;
 const mark=(ri,ki)=>{rotActive=RA[el]=ri;RK[el]=ki;box.querySelectorAll(".rotbox").forEach(x=>x.classList.toggle("act",+x.dataset.r===ri));box.querySelectorAll(".sec.named").forEach(y=>y.classList.toggle("act",+y.closest(".rotbox").dataset.r===ri&&+y.dataset.k===ki))};
 const tbr=box.querySelector(".tool.tbr");
 tbr.onclick=()=>{PB[el]=!PB[el];tbr.setAttribute("aria-pressed",!!PB[el])};
 tbr.ondragstart=e=>{dragSrc={br:1};e.dataTransfer.setData("text/plain","");e.dataTransfer.effectAllowed="copy"};
 box.querySelectorAll(".tool[data-act]").forEach(t=>{
  t.onpointerdown=()=>{const a=document.activeElement;insTxt=a&&a.classList.contains("k-txt")&&box.contains(a)?{a,s:a.selectionStart,e:a.selectionEnd}:null};
  t.onclick=()=>{if(insTxt&&box.contains(insTxt.a)){const {a,s,e}=insTxt,tok="{"+t.dataset.act+"}";insTxt=null;a.focus();a.setRangeText(tok,s,e,"end");a.dispatchEvent(new Event("input",{bubbles:true}));return}insTxt=null;if(!R.length){R.push(NEWROT());RK[el]=0}const ri=Math.min(RA[el]||0,R.length-1);upd(ri,S=>S[Math.min(RK[el]||0,S.length-1)].s.push(t.dataset.act+(PB[el]?":n":"")));PB[el]=false;redraw()};
  t.ondragstart=e=>{dragSrc={act:t.dataset.act};e.dataTransfer.setData("text/plain","{"+t.dataset.act+"}");e.dataTransfer.effectAllowed="copy"};
 });
 box.querySelectorAll(".rotbox").forEach(bx=>{const ri=+bx.dataset.r,r=R[ri];
  bx.querySelector(".r-name").oninput=e=>r.name=e.target.value;
  bx.querySelector(".r-name").onfocus=()=>{if(RA[el]!==ri)mark(ri,0)};
  bx.querySelector(".r-del").onclick=()=>{const g=R.splice(ri,1)[0];if(X&&X.del)X.del(g);redraw()};
  if(!X)bx.querySelector(".r-dup").onclick=()=>{const c=rotDup(r);R.splice(ri+1,0,c);rotActive=RA[el]=ri+1;RK[el]=0;redraw();const n=box.querySelector(`.rotbox[data-r="${ri+1}"]`);if(n){n.scrollIntoView({block:"start",behavior:"smooth"});n.querySelector(".r-name").focus();n.querySelector(".r-name").select()}};
  if(X)X.bind(bx,r,ri);else bx.querySelectorAll(".r-lv button").forEach(b=>b.onclick=()=>{r.lv=rlvOf(r)===b.dataset.lv?"":b.dataset.lv;redraw()});
  bx.querySelector(".k-add").onclick=()=>{let f=0;upd(ri,S=>{if(!multi(S)){S[0].n="Loop";S[0].loop=true;S.unshift({n:"Opener",loop:false,s:[]});f=0}else{f=S[S.length-1].loop?S.length-1:S.length;S.splice(f,0,{n:"",loop:false,s:[]})}});RA[el]=ri;RK[el]=f;redraw();const n=box.querySelector(`.rotbox[data-r="${ri}"] .sec[data-k="${f}"] .k-name`);if(n&&!n.value)n.focus()};
  bx.querySelectorAll(".sec").forEach(sx=>{const ki=+sx.dataset.k;
   sx.addEventListener("pointerdown",()=>mark(ri,ki));sx.addEventListener("focusin",()=>mark(ri,ki));
   const q=c=>sx.querySelector(c);
   if(q(".k-name"))q(".k-name").oninput=e=>upd(ri,S=>{S[ki].n=e.target.value});
   if(q(".k-txt")){q(".k-txt").oninput=e=>{upd(ri,S=>{S[ki].t=e.target.value});const t=e.target;t.style.height="auto";t.style.height=t.scrollHeight+2+"px";const pv=q(".k-prev");if(pv)pv.innerHTML=hasNtk(t.value)?noteH(t.value,ctxB(r)):""};
    q(".k-txt").ondrop=()=>setTimeout(()=>{dragSrc=null},0)}
   sx.querySelectorAll(".k-loop").forEach(b=>b.onclick=()=>{upd(ri,S=>{S[ki].loop=b.dataset.v==="1"});redraw()});
   if(q(".k-solo"))q(".k-solo").onchange=e=>{upd(ri,S=>{S[ki].solo=!e.target.checked});redraw()};
   if(q(".k-note"))q(".k-note").onclick=()=>{const o=!!(sx.querySelector(".k-txt"));if(o&&sx.querySelector(".k-txt").value.trim()){sx.querySelector(".k-txt").focus();return}KT[tk(ri,ki)]=!o;if(o)upd(ri,S=>{S[ki].t=""});redraw();if(!o)box.querySelector(`.rotbox[data-r="${ri}"] .sec[data-k="${ki}"] .k-txt`)?.focus()};
   if(q(".k-up"))q(".k-up").onclick=()=>{for(const x in KT)delete KT[x];upd(ri,S=>{[S[ki-1],S[ki]]=[S[ki],S[ki-1]]});RK[el]=ki-1;redraw()};
   if(q(".k-dn"))q(".k-dn").onclick=()=>{for(const x in KT)delete KT[x];upd(ri,S=>{[S[ki+1],S[ki]]=[S[ki],S[ki+1]]});RK[el]=ki+1;redraw()};
   if(q(".k-del"))q(".k-del").onclick=()=>{for(const x in KT)delete KT[x];upd(ri,S=>{S.splice(ki,1)});RK[el]=Math.max(0,ki-1);redraw()};
   sx.querySelectorAll(".c-br").forEach(c=>c.onclick=()=>{const i=+c.dataset.s;upd(ri,S=>{const o=step(S[ki].s[i]);S[ki].s[i]=mkStep(o.a,{...o,n:!o.n})});redraw()});
   // Zähler einer Gruppe: auf n Wiederholungen setzen (der erste Schritt behält seinen Umbruch)
   sx.querySelectorAll(".c-cnt").forEach(c=>{c.onpointerdown=c.ondragstart=e=>e.stopPropagation();c.onchange=()=>{if(!c.isConnected)return;const i=+c.dataset.s,v=Math.max(1,Math.min(99,Math.round(+c.value)||1));upd(ri,S=>{const a=S[ki].s,k=stepKey(a[i]);let o=1;while(i+o<a.length&&a[i+o]===k)o++;a.splice(i+1,o-1,...Array(v-1).fill(k))});redraw()};c.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();c.blur()}}});
   sx.querySelectorAll(".c-del").forEach(c=>c.onclick=()=>{upd(ri,S=>{S[ki].s.splice(+c.dataset.s,1)});redraw()});
   sx.querySelectorAll(".hbtn:not(.cbtn):not(.ebtn)").forEach(c=>c.onclick=()=>{const i=+c.dataset.s,n=gN(c);upd(ri,S=>{const v=!step(S[ki].s[i]).h;for(let j=i;j<i+n;j++){const o=step(S[ki].s[j]);S[ki].s[j]=mkStep(o.a,{...o,h:v})}});redraw()});
   sx.querySelectorAll(".cbtn").forEach(c=>c.onclick=()=>{const i=+c.dataset.s,n=gN(c);upd(ri,S=>{const v=!step(S[ki].s[i]).c;for(let j=i;j<i+n;j++){const o=step(S[ki].s[j]);S[ki].s[j]=mkStep(o.a,{...o,c:v})}});redraw()});
   sx.querySelectorAll(".ebtn").forEach(c=>c.onclick=()=>{const i=+c.dataset.s,n=gN(c);upd(ri,S=>{const v=!step(S[ki].s[i]).e;for(let j=i;j<i+n;j++){const o=step(S[ki].s[j]);S[ki].s[j]=mkStep(o.a,{...o,e:v})}});redraw()});
   sx.querySelectorAll(".chip.st").forEach(c=>{c.ondragstart=e=>{if(e.target.closest&&e.target.closest(".c-rpt")){e.preventDefault();return}dragSrc={r:ri,k:ki,s:+c.dataset.s,n:+c.dataset.n||1};const o=step(secs(r.s)[ki].s[+c.dataset.s]||"");e.dataTransfer.setData("text/plain",o.a?"{"+mkStep(o.a,{...o,n:false})+"}":"");e.dataTransfer.effectAllowed="copyMove";c.classList.add("dragging")};c.ondragend=()=>c.classList.remove("dragging")});
   const z=sx.querySelector(".dropz");
   const idx=e=>{const cs=[...z.querySelectorAll(".chip.st")];for(const c of cs){const b=c.getBoundingClientRect();if(e.clientY<b.top)return +c.dataset.s;if(e.clientY<=b.bottom&&e.clientX<b.left+b.width/2)return +c.dataset.s}const l=cs[cs.length-1];return l?+l.dataset.s+(+l.dataset.n||1):0};
   z.ondragover=e=>{if(!dragSrc)return;e.preventDefault();z.classList.add("over")};
   z.ondragleave=()=>z.classList.remove("over");
   z.ondrop=e=>{e.preventDefault();z.classList.remove("over");if(!dragSrc)return;let i=idx(e);const d=dragSrc;
    if(d.br){if(i>0&&i<secs(R[ri].s)[ki].s.length)upd(ri,S=>{const o=step(S[ki].s[i]);S[ki].s[i]=mkStep(o.a,{...o,n:true})});else PB[el]=true}
    else if(d.act)upd(ri,S=>{S[ki].s.splice(i,0,d.act)});
    else if(R[d.r]){let v=[];const n=d.n||1;upd(d.r,S=>{v=S[d.k].s.splice(d.s,n)});if(d.r===ri&&d.k===ki&&d.s<i)i=Math.max(d.s,i-n);if(v.length)upd(ri,S=>{S[ki].s.splice(i,0,...v)})}
    RA[el]=ri;RK[el]=ki;dragSrc=null;redraw();box.querySelector(`.rotbox[data-r="${ri}"]`)?.dispatchEvent(new Event("input",{bubbles:true}))};
  });
 });
 // Erklärung zum Build: alle Aktionen (auch Mystic 5–8, Bogen, Anvisieren, Teammitglieder)
 if(el==="n-rot")noteBar(NBG.map(([g,as])=>[g,ACTS.filter(x=>as.includes(x[0]))]).filter(([,xs])=>xs.length).map(([g,xs])=>`<div class="tgrp"><span class="tgl">${esc(T(g))}</span><div class="tgi">${xs.map(tb1).join("")}</div></div>`).join(""));
}
const drawRots=()=>rotEditor("n-rot",rots);
// Erklärung zum Build (#n-d): eigene Aktionsleiste, Klick fügt "{aktion}" an der Cursor-Stelle ein, Ziehen in den Text geht auch. Vorschau zeigt die Icons.
function ndPrev(){const a=$("n-d"),pv=$("n-d-prev");if(!a||!pv)return;pv.innerHTML=hasNtk(a.value)?noteH(a.value,{waffen:[$("n-w1").value,$("n-w2").value],ms:readSlots("ms")}):""}
// Zeichenposition im Textfeld unter dem Mauszeiger (für Drop an der richtigen Stelle)
function ndIdx(a,e){const cp=document.caretPositionFromPoint&&document.caretPositionFromPoint(e.clientX,e.clientY);if(cp&&cp.offsetNode===a)return cp.offset;
 const cs=getComputedStyle(a),m=document.createElement("div"),r=a.getBoundingClientRect();
 for(const k of["fontFamily","fontSize","fontWeight","lineHeight","letterSpacing","paddingTop","paddingRight","paddingBottom","paddingLeft","borderTopWidth","borderRightWidth","borderBottomWidth","borderLeftWidth","boxSizing","tabSize"])m.style[k]=cs[k];
 Object.assign(m.style,{position:"fixed",left:r.left+"px",top:r.top-a.scrollTop+"px",width:r.width+"px",whiteSpace:"pre-wrap",overflowWrap:"break-word",visibility:"hidden",borderStyle:"solid"});
 const v=a.value;m.innerHTML=[...v].map((c,i)=>`<span data-i="${i}">${esc(c)}</span>`).join("")+`<span data-i="${v.length}">\u200b</span>`;document.body.appendChild(m);
 let best=v.length,bd=1e9;for(const sp of m.children){const b=sp.getBoundingClientRect();if(e.clientY<b.top||e.clientY>b.bottom)continue;const d=Math.abs(e.clientX-b.left);if(d<bd){bd=d;best=+sp.dataset.i}}
 if(bd===1e9){let ly=-1;for(const sp of m.children){const b=sp.getBoundingClientRect();if(b.bottom<=e.clientY&&b.bottom>=ly){ly=b.bottom;best=+sp.dataset.i+1}}best=Math.min(best,v.length)}
 m.remove();return best}
let ndSel=null;
function noteBar(tb){const w=$("n-d-tb"),a=$("n-d");if(!w||!a)return;
 w.innerHTML=`<p class="small">${T("Drag actions or steps in here, or click an action while the cursor is in the text: it then shows everyone their own key.")}</p><div class="toolbar ntb">${tb}</div><div class="nd-emo">${EMO_BTN("n-d")}<span class="small">${T("Insert emoji")}</span></div>`;
 w.querySelectorAll(".tool[data-act]").forEach(t=>{
  t.onpointerdown=()=>{ndSel=document.activeElement===a?[a.selectionStart,a.selectionEnd]:null};
  t.onclick=()=>{const tok="{"+t.dataset.act+"}",[s,e]=ndSel||[a.value.length,a.value.length];ndSel=null;a.focus();a.setRangeText(tok,s,e,"end");a.dispatchEvent(new Event("input",{bubbles:true}))};
  t.ondragstart=e=>{e.dataTransfer.setData("text/plain","{"+t.dataset.act+"}");e.dataTransfer.effectAllowed="copy"}});
 if(!a.dataset.nb){a.dataset.nb=1;a.addEventListener("input",ndPrev);a.addEventListener("dragover",e=>{if(e.dataTransfer.types.includes("text/plain")){e.preventDefault();e.dataTransfer.dropEffect="copy"}});
  a.addEventListener("drop",e=>{const tok=e.dataTransfer.getData("text/plain");dragSrc=null;if(!/^\{[a-z][a-z0-9_:]*\}$/.test(tok))return;e.preventDefault();e.stopPropagation();const i=ndIdx(a,e);a.focus();a.setRangeText(tok,i,i,"end");a.dispatchEvent(new Event("input",{bubbles:true}))})}
 ndPrev()}
