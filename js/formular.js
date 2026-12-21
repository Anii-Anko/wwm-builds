// formular.js: Build-Formular: Inner-Way-Tier, Mystic-Slots, Path
// Eintragen / Bearbeiten
let editId=null,rots=[],formFor=undefined;
// Bearbeitungssperre (SQL-Update 54): beim Öffnen holen, alle 2 Min. verlängern (gilt 5 Min.), beim Verlassen freigeben
let lockId=null,lockT=null;
const lockMsg=n=>T("{0} is editing this build right now. Please try again later.",n);
async function lockGet(id){try{const {data,error}=await sb.rpc("build_sperren",{p_id:id});return error?null:data}catch(e){return null}}
function lockStart(id){if(lockId===id)return;lockEnd();lockId=id;lockT=setInterval(()=>lockGet(id),120000)}
function lockEnd(){if(lockT)clearInterval(lockT);lockT=null;if(lockId){const id=lockId;lockId=null;sb.rpc("build_sperren",{p_id:id,p_frei:true}).then(()=>{},()=>{})}}
// Empfohlenes Mindest-Tier je Inner Way (1..6); fehlend = keine Angabe
const tierOk=t=>{t=+t;return Number.isInteger(t)&&t>=1&&t<=6?t:0};
const tierSel=(cls,t,lab)=>{t=tierOk(t);return `<select class="${cls}" aria-label="${lab}" title="${esc(T("Recommended minimum tier"))}"><option value="">Min. Tier</option>${[1,2,3,4,5,6].map(n=>`<option value="${n}"${n===t?" selected":""}>T${n}</option>`).join("")}</select>`};
const tierB=t=>(t=tierOk(t))?` <span class="tierb" title="${esc(T("Recommended minimum tier"))}">Min. T${t}</span>`:"";
function slotRow(kind,i,v){v=v||{};const prio=v.prio||"must";const o=kind==="iw"?iwOpts:msOpts;
 return `<div class="slotrow" data-k="${kind}" data-i="${i}"><span class="num st-grip" draggable="true" title="${esc(T("Drag to sort"))}">${ico(kind+":"+v.name)||""}<span class="nn">${i+1}</span></span><select class="s-name" aria-label="Slot ${i+1}">${o(v.name)}</select>${kind==="iw"?tierSel("s-tier",v.tier,`Min. Tier Slot ${i+1}`):""}<div class="seg pr" role="group"><button type="button" class="${prio==="must"?"on":""}" data-p="must">${T("Required")}</button><button type="button" class="${prio!=="must"?"on":""}" data-p="optional">${T("Optional")}</button></div><select class="s-alt ${prio==="must"?"hide":""}" aria-label="${T("Alternative")}">${o(v.alt).replace(esc(kind==="iw"?T("Choose Inner Way"):T("Choose Mystic Skill")),esc(T("Alternative (optional)")))}</select>${kind==="iw"?tierSel("s-altt"+(prio==="must"?" hide":""),v.altTier,`Min. Tier ${T("Alternative")} Slot ${i+1}`):`<span class="s-enl">${enlSeg(v.name,v.en)}</span><span class="s-aenl${prio==="must"?" hide":""}">${enlSeg(v.alt,v.altEn)}</span>`}<span class="s-mv"><button type="button" class="x st-mv" data-d="-1" aria-label="${esc(T("Move up"))}">↑</button><button type="button" class="x st-mv" data-d="1" aria-label="${esc(T("Move down"))}">↓</button></span></div>`}
function bindSlots(){$("n-ms-more").onclick=()=>{const n=msN();if(n>=8)return;msSet(n+1);drawRots();$("n-ms").querySelectorAll(".s-name")[n]?.focus()};document.querySelectorAll('.slotrow .s-name').forEach(s=>s.onchange=()=>{const r=s.closest(".slotrow"),n=r.querySelector(".num");n.innerHTML=(ico(r.dataset.k+":"+s.value)||"")+`<span class="nn">${+s.closest(".slotrow").dataset.i+1}</span>`;const e=r.querySelector(".s-enl");if(e)e.innerHTML=enlSeg(s.value,"");msMoreUpd();if(r.dataset.k==="ms")drawRots()});$("n-ms").onclick=e=>{const b=e.target.closest(".seg.enl button");if(!b)return;b.parentElement.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b))};document.querySelectorAll('.slotrow[data-k="ms"] .s-alt').forEach(s=>s.addEventListener("change",()=>{const e=s.closest(".slotrow").querySelector(".s-aenl");if(e)e.innerHTML=enlSeg(s.value,"");msMoreUpd()}));document.querySelectorAll(".slotrow .seg.pr button").forEach(b=>b.onclick=()=>{const r=b.closest(".slotrow");r.querySelectorAll(".seg.pr button").forEach(x=>x.classList.toggle("on",x===b));r.querySelector(".s-alt").classList.toggle("hide",b.dataset.p==="must");r.querySelector(".s-altt")?.classList.toggle("hide",b.dataset.p==="must");r.querySelector(".s-aenl")?.classList.toggle("hide",b.dataset.p==="must")});slotOrd("iw");slotOrd("ms")}
// Reihenfolge der Slots: ↑/↓ oder Ziehen an der Nummer. Bei Mystic Skills wandern die Rotationsschritte mit (mystic_N zeigt weiter auf denselben Skill)
let slDrag=null;
const slN=k=>k==="ms"?msN():4;
function slotMvUpd(){["iw","ms"].forEach(k=>{const n=slN(k);document.querySelectorAll(`.slotrow[data-k="${k}"]`).forEach((r,i)=>r.querySelectorAll(".s-mv .st-mv").forEach(b=>b.disabled=+b.dataset.d<0?i===0:i>=n-1))})}
function slotMove(k,i,j){const n=slN(k);if(i===j||i<0||j<0||i>=n||j>=n)return;const l=readSlots(k),ord=l.map((_,x)=>x);
 const [v]=l.splice(i,1);l.splice(j,0,v);const [o]=ord.splice(i,1);ord.splice(j,0,o);
 const box=$("n-"+k);box.innerHTML=l.map((v,x)=>slotRow(k,x,v)).join("");bindSlots();
 if(k==="ms"){msSet(n);const to={};ord.forEach((o,x)=>to[o+1]=x+1);
  rots.forEach(r=>r.s=(r.s||[]).map(x=>{const m=/^mystic_(\d)(.*)$/s.exec(x);return m&&to[+m[1]]?"mystic_"+to[+m[1]]+m[2]:x}));drawRots()}
 else slotMvUpd()}
function slotOrd(k){document.querySelectorAll(`.slotrow[data-k="${k}"]`).forEach(r=>{const i=+r.dataset.i;
 r.querySelectorAll(".s-mv .st-mv").forEach(b=>b.onclick=()=>{const d=+b.dataset.d,j=i+d;if(j<0||j>=slN(k))return;slotMove(k,i,j);const f=document.querySelector(`.slotrow[data-k="${k}"][data-i="${j}"] .st-mv[data-d="${d}"]:not([disabled])`)||document.querySelector(`.slotrow[data-k="${k}"][data-i="${j}"] .st-mv:not([disabled])`);f&&f.focus()});
 const g=r.querySelector(".st-grip");
 g.ondragstart=e=>{slDrag={k,i};e.dataTransfer.setData("text/plain","slot");e.dataTransfer.effectAllowed="move";e.dataTransfer.setDragImage&&e.dataTransfer.setDragImage(r,20,20);r.classList.add("dragging")};
 g.ondragend=()=>{r.classList.remove("dragging");slDrag=null};
 r.ondragover=e=>{if(!slDrag||slDrag.k!==k)return;e.preventDefault();r.classList.add("over")};
 r.ondragleave=()=>r.classList.remove("over");
 r.ondrop=e=>{r.classList.remove("over");if(!slDrag||slDrag.k!==k)return;e.preventDefault();const f=slDrag.i;slDrag=null;slotMove(k,f,i)};
});slotMvUpd()}
// Mystic Skills: 4 Slots fest, + blendet je einen weiteren ein (max. 8); der letzte Zusatz-Slot hat ein ×, solange er leer ist
const msRows=()=>[...document.querySelectorAll('.slotrow[data-k="ms"]')];
const msFull=r=>!!(r.querySelector(".s-name").value||r.querySelector(".s-alt").value);
const msN=()=>+($("n-ms")?.dataset.n||4);
function msSet(n){const box=$("n-ms");box.dataset.n=n=Math.max(4,Math.min(8,n));msRows().forEach((r,i)=>r.classList.toggle("off",i>=n));msMoreUpd()}
function msMoreUpd(){const b=$("n-ms-more");if(!b)return;const n=msN();b.classList.toggle("hide",n>=8);
 slotMvUpd();msRows().forEach((r,i)=>{let x=r.querySelector(".msx");const want=n>4&&i===n-1&&!msFull(r);r.classList.toggle("hasx",want);
  if(want&&!x){x=document.createElement("button");x.type="button";x.className="msx";x.textContent="×";x.title=x.ariaLabel=T("Remove slot {0}",i+1);x.onclick=()=>{msSet(n-1);drawRots();b.focus()};r.append(x)}
  else if(!want&&x)x.remove()})}
const readSlots=k=>[...document.querySelectorAll(`.slotrow[data-k="${k}"]`)].map(r=>{const o={name:r.querySelector(".s-name").value,prio:r.querySelector(".seg.pr .on").dataset.p,alt:r.querySelector(".seg.pr .on").dataset.p==="must"?"":r.querySelector(".s-alt").value};
 if(k==="ms"){const en=r.querySelector(".s-enl .seg.enl .on")?.dataset.en;if(en&&enlOf(o.name,en))o.en=en;const ae=r.querySelector(".s-aenl .seg.enl .on")?.dataset.en;if(o.alt&&ae&&enlOf(o.alt,ae))o.altEn=ae}
 if(k==="iw"){const t=tierOk(r.querySelector(".s-tier")?.value),a=o.alt?tierOk(r.querySelector(".s-altt")?.value):0;if(t&&o.name)o.tier=t;if(a)o.altTier=a}return o});
function updPath(){const ps=[...new Set([W2P[$("n-w1").value],W2P[$("n-w2").value]].filter(Boolean))];$("n-path").innerHTML=ps.length?`Martial Path: <span class="path">${pathsB(ps,1)}</span>${ps.length>1?`<span class="mxh">${T("Mixed build: each weapon keeps its own Martial Path. Substats of both paths are offered.")}</span>`:""}`:T("Choose two weapons, the Martial Path follows from them.")}
{const n=$("fnav")?.closest(".dbar");if(n&&window.ResizeObserver)new ResizeObserver(()=>document.documentElement.style.setProperty("--fnavh",n.offsetHeight+"px")).observe(n)}
