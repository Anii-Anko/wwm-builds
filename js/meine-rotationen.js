// meine-rotationen.js: Private Rotationen: Liste, Editor-Kopf, Speichern, In Build übernehmen
// Private Rotationen (Tabelle rotationen, nur Besitzer)
let pRots=[],pDirty=false,pOpen=-1;
async function loadPRots(){if(!sb||!user||pDirty)return;const {data,error}=await sb.from("rotationen").select("id,name,schritte,waffen").order("id");if(error)return;pRots=data.map(x=>({id:x.id,name:x.name,s:Array.isArray(x.schritte)?x.schritte.map(String).filter(v=>!isMeta(v)):[],ms:msFromS(x.schritte),w:Array.isArray(x.waffen)?x.waffen.map(String).slice(0,2):[]})).map(r=>(r.o=prSnap(r),r));pDirty=false;pOpen=-1;if(!$("v-rotationen").classList.contains("hide"))drawPRots()}
// Mystic Skills einer privaten Rotation in die Slots eines Builds übernehmen. Freie Slots werden gefüllt; belegt ein Build einen Slot schon anders,
// fragt ein Dialog pro Slot (behalten / aus Rotation). Steht der Skill im Build in einem anderen Slot, wird er dorthin verschoben (alter Slot frei).
// Ergebnis: {ms (8 Slots), ch (geänderte Slot-Indizes)} oder null bei Abbrechen.
async function msMerge(d,r,titel){const rm=r.ms||[],ms=Array.from({length:8},(_,i)=>({name:"",prio:"must",alt:"",...((d.ms||[])[i]||{})}));
 const add=[],col=[];rm.forEach((n,i)=>{if(!n||i>7||ms[i].name===n)return;(ms[i].name?col:add).push(i)});
 let take=add.slice();if(col.length){const mv=(i,n)=>ms.findIndex((z,j)=>j!==i&&z.name===n);const ch=await msAsk(col.map(i=>({i,b:ms[i].name,r:rm[i],m:mv(i,rm[i])})),add.map(i=>({i,r:rm[i]})),titel);if(!ch)return null;take=take.concat(ch).sort((a,b)=>a-b)}
 const ch=new Set(take);for(const i of take){const n=rm[i];ms.forEach((z,j)=>{if(j!==i&&!take.includes(j)&&z.name===n){ms[j]={name:"",prio:z.prio||"must",alt:z.alt||""};ch.add(j)}});
  ms[i]=ms[i].name?{name:n,prio:"must",alt:""}:{name:n,prio:ms[i].prio||"must",alt:ms[i].alt||""}}
 return {ms,ch:[...ch].filter(i=>ms[i].name)}}
function msAsk(col,add,titel){return new Promise(res=>{const el=$("msdlg"),prev=document.activeElement;
 const it=n=>`<span class="mdi">${ico("ms:"+n)}<b>${esc(GT(n))}</b></span>`;
 el.innerHTML=`<div class="mdb" role="document"><h3 id="msdlg-h">${T("Mystic Skills already chosen")}</h3><p class="small">${T("The build “{0}” already has other Mystic Skills in these slots. Choose per slot which one to keep.",esc(titel))}</p>
 ${col.map(({i,b,r,m})=>`<fieldset class="mdr"><legend>Mystic Skill ${i+1}</legend><label class="mdo"><input type="radio" name="md${i}" value="b"><span class="small">${T("Keep in build")}</span>${it(b)}</label><label class="mdo"><input type="radio" name="md${i}" value="r" checked><span class="small">${T("From rotation")}</span>${it(r)}${m>=0?`<span class="small mdm">${T("currently in slot {0}, moves here",m+1)}</span>`:""}</label></fieldset>`).join("")}
 ${add.length?`<p class="small">${T("Free slots are filled automatically: {0}",add.map(({i,r})=>(i+1)+" "+esc(GT(r))).join(", "))}</p>`:""}
 <div class="row mdbt"><button type="button" id="md-x">${T("Cancel")}</button><button type="button" class="pri" id="md-ok">${T("Copy into build")}</button></div></div>`;
 el.classList.remove("hide");const done=v=>{el.classList.add("hide");el.innerHTML="";removeEventListener("keydown",key,true);prev&&prev.focus&&prev.focus();res(v)};
 const key=e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();done(null)}};addEventListener("keydown",key,true);
 el.onclick=e=>{if(e.target===el)done(null)};$("md-x").onclick=()=>done(null);
 $("md-ok").onclick=()=>done(col.filter(({i})=>el.querySelector(`input[name="md${i}"]:checked`)?.value==="r").map(({i})=>i));
 $("md-ok").focus()})}
const myBuilds=()=>builds.filter(b=>user&&b.owner===user.id&&b.quelle!=="import");
// Editor-Einbindung in rotEditor: head = Schritt 2/3 (Waffen, Mystic Skills) über der Aktionsleiste; Rotationszeile (Name/×) ist per CSS ausgeblendet
const PX={
 head:(r)=>`<div class="pr-f"><span class="pr-lb"><span class="pr-no">2</span>${esc(GT("Weapons"))}</span><span class="pw">${[0,1].map(k=>`<select class="p-w sm" data-k="${k}" aria-label="${esc(GT("Weapon"))} ${k+1}"><option value="">${esc(GT("Weapon"))} ${k+1} …</option>${G.paths.map(([p,ws])=>`<optgroup label="${esc(GT(p))}">${ws.map(w=>opt(w,w,(r.w||[])[k]===w)).join("")}</optgroup>`).join("")}</select>`).join("")}</span></div>
 <div class="pr-f pms" role="group" aria-label="${esc(T("Mystic Skills of this rotation"))}"><span class="pr-lb"><span class="pr-no">3</span>Mystic Skills</span><span class="small pr-hint">${T("Which skill is on Mystic Skill 1–8? Shown on the tiles and copied into the build.")}</span><div class="pms-g">${[0,1,2,3,4,5,6,7].map(i=>`<label class="pms-c"><span class="pms-n">${i+1}</span><select class="p-ms sm" data-i="${i}" aria-label="Mystic Skill ${i+1}">${opt("","—",!(r.ms||[])[i])}${G.mystic.map(n=>opt(n,n,n===(r.ms||[])[i])).join("")}</select></label>`).join("")}</div></div>
 <div class="pr-lb pr-steps"><span class="pr-no">4</span>${T("Steps")}</div>`,
 bindHead:(hd,r)=>{hd.querySelectorAll(".p-ms").forEach(sel=>sel.addEventListener("change",()=>{r.ms=Array.from({length:8},(_,i)=>(r.ms||[])[i]||"");r.ms[+sel.dataset.i]=sel.value;drawPRots()}));
  hd.querySelectorAll(".p-w").forEach(sel=>sel.addEventListener("change",()=>{r.w=r.w||["",""];r.w[+sel.dataset.k]=sel.value;drawPRots()}))},
 html:()=>"",bind:()=>{},del:g=>prDelete(g)};
// ===== Meine Rotationen: zwei Ebenen =====
// Liste (pOpen = -1): Karten mit Trainieren / Bearbeiten / „…“ (Umbenennen, Duplizieren, In Build übernehmen, Löschen).
// Editor (pOpen = Index): feste Kopfleiste (Zurück, Status, Verwerfen, Trainieren, Speichern, „…“); gespeichert wird nur die offene Rotation.
// Ungespeichert = Abweichung vom zuletzt geladenen/gespeicherten Stand (r.o). Zurück behält Änderungen als Entwurf.
const prSnap=r=>JSON.stringify({n:r.name||"",s:r.s||[],w:(r.w||[]).filter(Boolean),m:(r.ms||[]).filter(Boolean).length?r.ms:[]});
const prTaken=(n,r)=>pRots.some(o=>o!==r&&o.name.trim().toLowerCase()===n.toLowerCase());
const prUniq=(n,r)=>{n=n.trim().slice(0,80);if(!prTaken(n,r))return n;const b=n.replace(/\s*\(\d+\)$/,"");for(let k=2;;k++){const c=`${b} (${k})`;if(!prTaken(c,r))return c}};
const prFocusName=sel=>{const f=$("pr-name");if(!f)return;f.focus();if(sel)f.select();return f};
const prEmpty=r=>!r.id&&!onlySteps(r.s).length&&!r.name.trim()&&!(r.w||[]).some(Boolean);
const prNm=(r,i)=>r.name.trim()||T("Rotation {0}",i+1);
const prMsg=(t,bad)=>{const m=$("pr-msg");m.textContent=t||"";m.classList.toggle("bad",!!bad)};
// Status neu berechnen (nach jeder Eingabe im Editor)
function prStat(){pRots.forEach(r=>{r.dirty=r.id?prSnap(r)!==r.o:!prEmpty(r)});pDirty=pRots.some(r=>r.dirty);
 const r=pRots[pOpen];if(!r)return;const st=$("pr-st");if(!st)return;
 st.className="pr-st"+(r.dirty?" on":"");st.textContent=!r.id?T("New, not saved yet"):r.dirty?T("Unsaved changes"):T("All changes saved");
 $("pr-disc").classList.toggle("hide",!r.dirty);$("pr-save").disabled=!r.dirty&&!!r.id}
// Menü „…“ (Karte und Editor)
function prMenu(r,ed){const bs=myBuilds(),ok=onlySteps(r.s).length>0;
 return `<div class="mnu"><button type="button" class="btn sm ib2 mnu-b" aria-haspopup="menu" aria-expanded="false" title="${esc(T("More actions"))}" aria-label="${esc(T("More actions"))}">⋯</button><div class="mnu-p hide" role="menu">
 ${ed?"":`<button type="button" role="menuitem" data-m="rn">✎ ${T("Rename")}</button>`}<button type="button" role="menuitem" data-m="cp">⧉ ${T("Duplicate")}</button>
 ${bs.length?`<div class="mnu-h">${T("Copy into build")}</div>${bs.map(b=>`<button type="button" role="menuitem" data-m="tb" data-b="${esc(b.id)}" ${ok?"":"disabled"}>→ ${esc(b.titel)}</button>`).join("")}`:""}
 <hr><button type="button" role="menuitem" class="mnu-del" data-m="del">× ${T("Delete rotation")}</button></div></div>`}
function prMenuBind(root,r,rn){root.querySelectorAll(".mnu").forEach(mn=>{const b=mn.querySelector(".mnu-b"),p=mn.querySelector(".mnu-p");
 const close=()=>{p.classList.add("hide");b.setAttribute("aria-expanded","false");removeEventListener("pointerdown",out,true);removeEventListener("keydown",key,true)};
 const out=e=>{if(!mn.contains(e.target))close()},key=e=>{if(e.key==="Escape"){e.preventDefault();close();b.focus()}};
 b.onclick=e=>{e.stopPropagation();if(!p.classList.contains("hide")){close();return}document.querySelectorAll(".mnu-p:not(.hide)").forEach(x=>x.classList.add("hide"));p.classList.remove("hide");b.setAttribute("aria-expanded","true");addEventListener("pointerdown",out,true);addEventListener("keydown",key,true);p.querySelector("button:not([disabled])")?.focus()};
 p.onclick=e=>{e.stopPropagation();const it=e.target.closest("[data-m]");if(!it||it.disabled)return;close();const m=it.dataset.m;
  if(m==="rn"&&rn)rn();else if(m==="cp")prDup(r);else if(m==="tb")prCopy(r,it.dataset.b);else if(m==="del")prDelete(r)}})}
function prDup(r){const c={name:"",s:[...r.s],w:[...(r.w||[])],ms:[...(r.ms||[])]};c.name=prUniq((r.name.trim()||"Rotation")+" ("+T("copy")+")",c);pRots.splice(pRots.indexOf(r)+1,0,c);pOpen=pRots.indexOf(c);RK["pr-rot"]=0;drawPRots();window.scrollTo(0,0);prFocusName(true);prMsg(T("Copy created. Give it a name and save."))}
async function prRename(r,n){n=n.trim();if(!n||n===r.name.trim())return;const wasClean=r.id&&!r.dirty;r.name=prUniq(n,r);
 if(wasClean&&sb){const {error}=await sb.from("rotationen").update({name:r.name,geaendert_am:new Date().toISOString()}).eq("id",r.id);if(error)prMsg(T("Saving failed: ")+error.message,1);else{r.o=prSnap(r);prMsg(T("Renamed to “{0}”.",r.name))}}
 else prMsg(T("Renamed to “{0}”. Open the rotation and save to keep it.",r.name));prStat()}
// Sofort löschen (nach Rückfrage)
async function prDelete(r){const i=pRots.indexOf(r);if(i<0)return;const n=prNm(r,i);if(!confirm(r.id?T("Delete “{0}” permanently?",n):T("Discard the unsaved rotation “{0}”?",n)))return;
 if(r.id&&sb){const {error}=await sb.from("rotationen").delete().eq("id",r.id);if(error){prMsg(T("Deleting failed: ")+error.message,1);return}}
 pRots.splice(pRots.indexOf(r),1);pOpen=-1;prStat();drawPRots();prMsg(T("“{0}” deleted.",n))}
// Speichern: nur die übergebene Rotation
async function prSave(r){if(!r)return false;
 if(!onlySteps(r.s).length){prMsg(T("Add at least one step so the rotation can be saved."),1);return false}
 if(!r.name.trim()){const f=prFocusName();f&&f.classList.add("bad");prMsg(T("Please enter a name for the rotation."),1);return false}
 const n0=r.name.trim();r.name=prUniq(n0,r);const ren=r.name!==n0;$("pr-name").value=r.name;
 const row={name:r.name.slice(0,80),schritte:(k=>[...k,...cleanRot(r.s).slice(0,80-k.length)])(msToMk(r.ms)),waffen:(r.w||[]).slice(0,2).map(x=>x||""),geaendert_am:new Date().toISOString()};
 $("pr-save").disabled=true;prMsg(T("Saving …"));let err="";
 if(!sb)err="offline";else if(r.id){const {error}=await sb.from("rotationen").update(row).eq("id",r.id);if(error)err=error.message}
 else{const {data,error}=await sb.from("rotationen").insert(row).select("id").single();if(error)err=error.message;else r.id=data.id}
 if(err){$("pr-save").disabled=false;prMsg(T("Saving failed: ")+err,1);return false}
 r.o=prSnap(r);prStat();drawPRots();prMsg(ren?T("Name already taken, saved as “{0}”.",r.name):T("“{0}” saved.",r.name));return true}
// In Build übernehmen (Mystic-Kollisionsdialog über msMerge)
async function prCopy(r,id){if(!myBuilds().some(b=>b.id===id)){prMsg(T("This is not your build."),1);return}
 const {data,error}=await sb.from("builds").select("daten").eq("id",id).single();if(error){prMsg(T("Copy failed: ")+error.message,1);return}
 const d=data.daten||{};const mp=await msMerge(d,r,myBuilds().find(b=>b.id===id)?.titel||"");if(!mp){prMsg(T("Copy cancelled."));return}
 d.rot=[...(d.rot||[]),{name:r.name.trim()||"Rotation",s:cleanRot(r.s)}];if(mp.ch.length)d.ms=mp.ms;const u=await sb.from("builds").update({daten:d}).eq("id",id).select("id");
 if(u.error)prMsg(T("Copy failed: ")+u.error.message,1);else if(!u.data?.length)prMsg(T("Copy not allowed: this is not your build."),1);else{prMsg(T("“{0}” copied into the build.",r.name||"Rotation")+(mp.ch.length?" "+T("Mystic Skills set: {0}.",mp.ch.map(i=>(i+1)+" "+GT(mp.ms[i].name)).join(", ")):""));await loadBuilds()}}
function prOpen(i){pOpen=i;RK["pr-rot"]=0;prMsg("");drawPRots();window.scrollTo(0,0)}
function prBack(){const r=pRots[pOpen];pOpen=-1;prStat();drawPRots();prMsg(r&&r.dirty&&!prEmpty(r)?T("“{0}” was kept as a draft. Open it to save or discard the changes.",prNm(r,pRots.indexOf(r))):"")}
function prTrain(r,e){if(r.id&&onlySteps(r.s).length){pick="p|"+r.id;return}e&&e.preventDefault();prSave(r).then(ok=>{if(ok){pick="p|"+r.id;location.hash="#trainer"}})}
function drawPRots(){
 if(pOpen>=pRots.length)pOpen=-1;
 const ed=pOpen>=0,bar=$("pr-bar");bar.classList.toggle("ed",ed);$("pr-list").classList.toggle("hide",ed);$("pr-ed").classList.toggle("hide",!ed);
 if(ed){const r=pRots[pOpen];
  bar.innerHTML=`<button type="button" class="btn sm" id="pr-back">← ${T("All rotations")}</button><span class="pr-st" id="pr-st" aria-live="polite"></span><span class="pr-sp"></span><button type="button" class="btn sm" id="pr-disc" title="${esc(T("Discard changes"))}"><span class="pr-lg">${T("Discard changes")}</span><span class="pr-sh">${T("Discard")}</span></button><a class="btn sm" id="pr-train" href="#trainer" title="${esc(T("Train"))}">▶<span class="pr-tl"> ${T("Train")}</span></a><button type="button" class="pri" id="pr-save">${T("Save")}</button>${prMenu(r,true)}`;
  $("pr-back").onclick=prBack;$("pr-save").onclick=()=>prSave(pRots[pOpen]);$("pr-train").onclick=e=>prTrain(r,e);
  $("pr-disc").onclick=()=>{if(!confirm(r.id?T("Discard all unsaved changes to “{0}”?",prNm(r,pOpen)):T("Discard the unsaved rotation “{0}”?",prNm(r,pOpen))))return;
   if(r.id&&r.o){const o=JSON.parse(r.o);r.name=o.n;r.s=o.s;r.w=o.w;r.ms=o.m;RK["pr-rot"]=0;prStat();drawPRots();prMsg(T("Changes discarded."))}else{pRots.splice(pOpen,1);pOpen=-1;prStat();drawPRots();prMsg("")}};
  prMenuBind(bar,r);
  $("pr-name").value=r.name;$("pr-name").classList.remove("bad");RA["pr-rot"]=0;rotEditor("pr-rot",[r],PX);prStat();return}
 for(let i=pRots.length-1;i>=0;i--)if(prEmpty(pRots[i]))pRots.splice(i,1);
 prStat();
 bar.innerHTML=`<span class="pr-cnt">${pRots.length?T(pRots.length===1?"{0} rotation":"{0} rotations",pRots.length):""}</span><span class="pr-sp"></span><button type="button" class="pri" id="pr-add">+ ${T("New rotation")}</button>`;
 $("pr-add").onclick=()=>{pRots.push(NEWROT());prOpen(pRots.length-1);prFocusName()};
 const L=$("pr-list");
 if(!pRots.length){bar.innerHTML="";L.innerHTML=`<div class="empty"><p><b>${T("No rotations of your own yet.")}</b></p><p class="small">${T("Create your first rotation to practice it in the trainer later or to copy it into a build.")}</p><button type="button" class="pri" id="pr-add0">+ ${T("New rotation")}</button></div>`;$("pr-add0").onclick=()=>{pRots.push(NEWROT());prOpen(pRots.length-1);prFocusName()};return}
 L.innerHTML=`<div class="prl">${pRots.map((r,i)=>{const n=onlySteps(r.s).length,S=secs(r.s),w=(r.w||[]).filter(Boolean);return `<div class="prl-i${r.dirty?" drf":""}" role="button" tabindex="0" data-i="${i}" title="${esc(T("Open and edit"))}"><span class="prl-w">${w.map(wIco).join("")}</span><span class="prl-t"><b>${esc(prNm(r,i))}</b><span class="small">${w.length?esc(w.map(GT).join(" + "))+" · ":""}${T(n===1?"{0} step":"{0} steps",n)}${multi(S)?" · "+T("{0} sections",S.length):""}</span>${r.dirty?`<span class="prl-dirty">● ${r.id?T("Draft: unsaved changes"):T("Draft: not saved yet")}</span>`:""}</span><span class="prl-a">${r.id&&n?`<a class="btn sm" href="#trainer" data-ptr="p|${r.id}">▶ ${T("Train")}</a>`:""}<button type="button" class="btn sm prl-o">${T("Edit")}</button>${prMenu(r,false)}</span></div>`}).join("")}</div>`;
 L.querySelectorAll(".prl-i").forEach(it=>{const i=+it.dataset.i,r=pRots[i];
  it.onclick=e=>{if(e.target.closest(".mnu,.prl-in,[data-ptr]"))return;prOpen(i)};
  it.onkeydown=e=>{if(e.target===it&&(e.key==="Enter"||e.key===" ")){e.preventDefault();prOpen(i)}};
  it.querySelector("[data-ptr]")?.addEventListener("click",e=>{pick=e.currentTarget.dataset.ptr});
  prMenuBind(it,r,()=>{const b=it.querySelector(".prl-t b");if(!b)return;const inp=document.createElement("input");inp.className="prl-in";inp.value=prNm(r,i);inp.maxLength=80;inp.setAttribute("aria-label",T("Rotation name"));b.replaceWith(inp);inp.focus();inp.select();let done=false;
   const fin=async ok=>{if(done)return;const v=inp.value.trim();if(ok&&!v){inp.classList.add("bad");inp.focus();return}done=true;if(ok)await prRename(r,v);drawPRots()};
   inp.onkeydown=e=>{e.stopPropagation();if(e.key==="Enter"){e.preventDefault();fin(true)}else if(e.key==="Escape"){e.preventDefault();fin(false)}};inp.onblur=()=>{if(inp.value.trim())fin(true);else fin(false)};inp.onclick=e=>e.stopPropagation()})});
}
$("pr-name").addEventListener("input",e=>{const r=pRots[pOpen];if(!r)return;r.name=e.target.value;const n=r.name.trim();e.target.classList.toggle("bad",!n);prMsg(n&&prTaken(n,r)?T("A rotation named “{0}” already exists. It will be saved as “{1}”.",n,prUniq(n,r)):"");prStat()});
$("pr-name").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();prSave(pRots[pOpen])}});
["click","input","change","drop"].forEach(t=>$("pr-rot").addEventListener(t,()=>setTimeout(prStat,0)));
addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="s"&&pOpen>=0&&!$("v-rotationen").classList.contains("hide")){e.preventDefault();prSave(pRots[pOpen])}});
{const b=$("pr-bar");if(b&&window.ResizeObserver)new ResizeObserver(()=>document.documentElement.style.setProperty("--prbh",b.offsetHeight+"px")).observe(b)}
window.addEventListener("beforeunload",e=>{if(pDirty){e.preventDefault();e.returnValue=""}});
document.addEventListener("dragend",()=>{dragSrc=null});
$("n-rot-add").addEventListener("click",()=>{rots.push(NEWROT());RK["n-rot"]=0;RA["n-rot"]=rots.length-1;drawRots()});
