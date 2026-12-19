// raids.js: Reiter „Raids“ (#raids). Wochenplan für 10er-Raids und Raid-Guides pro Boss (SQL-Update 41).
// Tabellen: raids (Boss, Termin, Notiz, slots = [{r:"tank|heal|dps"}]), raid_anmeldungen (Kandidaten mit Rolle und Martial Path, slot = fester Platz),
// raid_rollen (allgemeine Rollen je Mitglied, Einstellungen → Raid-Rollen), raid_guides (Video + Text als Markdown), raid_guide_kommentare.
// Planen, Plätze vergeben und Guides schreiben dürfen nur Raid-Planer (Admins + Tabelle raid_planer, RPC ist_raid_planer). Eintragen dürfen alle Mitglieder.
// Ansichten: #raids (Termine), #raids/raid/<id> (Termin anspringen), #raids/neu, #raids/bearbeiten/<id>,
// #raids/guides, #raids/guide/<id>, #raids/guide-neu, #raids/guide-bearbeiten/<id>
let rdRaids=null,rdAnm=[],rdGuides=[],rdRollen=new Map(),rdPlaner=false,rdAt=0,rdErr="",rdSub="",rdKom=[],rdKomFor=null,rdKomCnt={},rdForm=false,rdPend="";
// Vorschau: Raids sind vorerst nur für Admins und Raid-Planer (Hrucz) sichtbar (Reiter, Raid-Rollen in den Einstellungen, Einträge in den News).
// Für alle freischalten: rdOn auf ()=>true setzen. Planer-Status (RPC ist_raid_planer) wird nach dem Login einmal geholt (rdInit, aus route()).
const rdOn=()=>!!isAdmin||rdPlaner;
let rdAsk=null,rdReady=false;
function rdInit(){if(rdAsk||!sb||!user||!member)return rdAsk;rdAsk=sb.rpc("ist_raid_planer").then(({data})=>{rdPlaner=!!data;rdReady=true});return rdAsk}
const rdNwHide=x=>x.art==="raid"||x.art==="guide"||(x.art==="kommentar"&&String(x.ref||"")[0]==="g");
const RD_ROLES=[["tank","Tank","🛡️"],["heal","Heal","💚"],["dps","DPS","⚔️"]];
const RD_DEF={tank:1,heal:2,dps:7},RD_MAX=10;
const rdRN=r=>T((RD_ROLES.find(x=>x[0]===r)||[,r])[1]);
const rdRI=r=>(RD_ROLES.find(x=>x[0]===r)||[,,""])[2];
const rdNorm=s=>String(s||"").trim().toLowerCase();
const rdGuideFor=boss=>rdGuides.find(g=>rdNorm(g.boss)===rdNorm(boss))||null;
const rdName=id=>{const m=mpGet(id);if(m)return m.name;const a=rdAnm.find(x=>x.user_id===id);return a?a.name:"?"};
const rdWhen=d=>new Date(d).toLocaleDateString(LOC,{weekday:"long",day:"numeric",month:"long"})+" · "+new Date(d).toLocaleTimeString(LOC,{hour:"2-digit",minute:"2-digit"});
const rdPast=r=>new Date(r.termin).getTime()<Date.now()-6*36e5;
// Zeit für <input type="datetime-local"> (lokale Zeit)
const rdLocal=d=>{const x=new Date(d),p=n=>String(n).padStart(2,"0");return `${x.getFullYear()}-${p(x.getMonth()+1)}-${p(x.getDate())}T${p(x.getHours())}:${p(x.getMinutes())}`};
async function rdLoad(force){if(!sb||!user||!member)return;if(rdRaids&&!force&&Date.now()-rdAt<60000)return;
 const [r,a,g,ro,pl,k]=await Promise.all([sb.from("raids").select("*").order("termin",{ascending:true}),sb.from("raid_anmeldungen").select("*").order("erstellt_am",{ascending:true}),
  sb.from("raid_guides").select("*").order("boss",{ascending:true}),sb.from("raid_rollen").select("user_id,rollen,eintraege"),sb.rpc("ist_raid_planer"),sb.from("raid_guide_kommentare").select("guide_id")]);
 const e=r.error||a.error||g.error;rdErr=e?e.message:"";
 rdRaids=r.data||[];rdAnm=a.data||[];rdGuides=g.data||[];rdRollen=new Map((ro.data||[]).map(x=>[x.user_id,rdEin(x)]));rdPlaner=!!pl.data;
 rdKomCnt={};(k.data||[]).forEach(x=>{rdKomCnt[x.guide_id]=(rdKomCnt[x.guide_id]||0)+1});rdAt=Date.now()}
// Belegung eines Raids: je Slot die fest eingeplante Anmeldung, Kandidaten je Rolle (ohne festen Platz)
function rdState(r){const S=(r.slots||[]).map((s,i)=>({...s,i,a:null})),A=rdAnm.filter(x=>x.raid_id===r.id);
 A.forEach(x=>{if(x.slot!=null&&S[x.slot]&&S[x.slot].r===x.rolle&&!S[x.slot].a)S[x.slot].a=x});
 const fixed=new Set(S.filter(s=>s.a).map(s=>s.a.user_id));
 const cand={};RD_ROLES.forEach(([k])=>{cand[k]=A.filter(x=>x.rolle===k&&!(x.slot!=null&&S[x.slot]?.a===x))});
 const miss=RD_ROLES.map(([k])=>[k,S.filter(s=>s.r===k&&!s.a).length]).filter(x=>x[1]);
 return {S,A,fixed,cand,miss,n:S.filter(s=>s.a).length}}
function rdFillTxt(st){if(!st.miss.length)return T("Full");
 return T("missing: {0}",st.miss.map(([k,n])=>n+" "+rdRN(k)).join(", "))}
function rdMsg(t){const el=$("rd-msg");if(el)el.textContent=t}
// ===== Seite =====
async function renderRaids(sub){const w=$("v-raids");rdSub=sub||"";
 if(!w.dataset.ok){w.dataset.ok=1;
  w.innerHTML=`<div class="pghead"><h1>${T("Raids")}</h1><div class="row" id="rd-top"></div></div>
<div class="seg lxtabs rd-tabs" id="rd-tabs" role="tablist" aria-label="Raids"><button type="button" role="tab" data-rt="plan">${T("Schedule")}</button><button type="button" role="tab" data-rt="guides">${T("Guides")}</button></div>
<p class="small" id="rd-msg" aria-live="polite"></p><div id="rd-body"></div>`;
  $("rd-tabs").addEventListener("click",e=>{const b=e.target.closest("[data-rt]");if(b)location.hash=b.dataset.rt==="guides"?"#raids/guides":"#raids"});
  w.addEventListener("click",rdClick);w.addEventListener("submit",rdSubmit);w.addEventListener("input",rdInput);w.addEventListener("change",rdInput)}
 rdMsg(rdPend);rdPend="";
 if(!rdRaids){$("rd-body").innerHTML=`<p class="meta">${T("Loading …")}</p>`;rdTabs()}
 await Promise.all([rdLoad(),mpLoad()]);
 if($("v-raids").classList.contains("hide")||rdSub!==(sub||""))return;
 rdDraw()}
function rdTabs(){const g=rdSub.startsWith("guide");document.querySelectorAll("#rd-tabs [data-rt]").forEach(b=>{const on=(b.dataset.rt==="guides")===g;b.classList.toggle("on",on);b.setAttribute("aria-selected",on)})}
function rdDraw(){rdTabs();rdForm=false;const s=rdSub,B=$("rd-body"),top=$("rd-top");
 top.innerHTML=rdPlaner?`<a class="btn" href="#raids/guide-neu">${T("+ Write guide")}</a><a class="btn pri" href="#raids/neu">${T("+ Plan raid")}</a>`:"";
 if(rdErr){B.innerHTML=`<p class="meta">${T("Raids could not be loaded: ")}${esc(rdErr)}</p>`;return}
 let m;
 if(s==="neu"||(m=/^bearbeiten\/(\d+)$/.exec(s))){B.innerHTML=rdRaidForm(m?+m[1]:null);rdForm=true;rdSlotRows();return}
 if(s==="guide-neu"||(m=/^guide-bearbeiten\/(\d+)$/.exec(s))){B.innerHTML=rdGuideForm(m?+m[1]:null);rdForm=true;rdVidHint();return}
 if(m=/^guide\/(\d+)$/.exec(s)){rdGuideView(+m[1]);return}
 if(s==="guides"){rdGuideList();return}
 rdPlan();m=/^raid\/(\d+)$/.exec(s);if(m)setTimeout(()=>{const c=$("rd-"+m[1]);if(c){c.scrollIntoView({block:"start"});c.classList.add("rd-hl")}},0)}
// ===== Wochenplan =====
// Path einer Anmeldung (SQL-Update 45) und eigener gespeicherter Path (erster aus den Raid-Rollen, optional für eine Rolle)
const rdPP=a=>a&&a.pfad?`<span class="rd-pp">${esc(GT(a.pfad))}</span>`:"";
// Offene Path-Auswahl: "<raid-id>|<slot>" (Klick auf freien Platz) oder "<raid-id>|r<rolle>" (als Ersatz, wenn die Rolle voll ist)
let rdPick=null;
const rdPickH=(k,rid)=>{const v=(rdAnm.find(a=>a.raid_id===rid&&a.user_id===user.id&&a.rolle===k)||{}).pfad||rdMyPath(k)||rdMyPath();return `<select data-pp aria-label="${esc(T("Martial Path")+" ("+rdRN(k)+")")}"><option value="">${T("Choose path …")}</option>${PATHS.map(p=>opt(p,p,p===v)).join("")}</select><button type="button" class="btn sm pri" data-pok>${T("Sign up")}</button><button type="button" class="rd-x" data-pcan title="${esc(T("Cancel"))}" aria-label="${esc(T("Cancel"))}">×</button>`};
const rdMyPath=k=>{const e=(rdRollen.get(user.id)||[]).filter(x=>x.p&&(!k||x.r===k));return e.length?e[0].p:""};
function rdPlan(){const B=$("rd-body"),up=rdRaids.filter(r=>!rdPast(r)),past=rdRaids.filter(rdPast).reverse().slice(0,20);
 const my=rdRollen.get(user.id)||[];
 B.innerHTML=`<p class="meta rd-intro">${T("Weekly 10-player raids. Sign up for a role, the planners pick who is in.")}</p>
${my.length?"":`<p class="hint rd-hint">${T("Tip: in {0} you can say which roles you can play in general. Planners then see you as a suggestion for open slots.",`<a href="#einstellungen/raids">${T("Settings → Raid roles")}</a>`)}</p>`}
${up.length?up.map(rdCard).join(""):`<div class="card empty"><p class="meta">${T("No raid planned yet.")}</p>${rdPlaner?`<a class="btn pri" href="#raids/neu">${T("+ Plan raid")}</a>`:""}</div>`}
${past.length?`<details class="rd-past"><summary>${T("Past raids ({0})",past.length)}</summary>${past.map(rdCard).join("")}</details>`:""}`;
 mpFill()}
function rdCard(r){const st=rdState(r),g=rdGuideFor(r.boss),me=user.id,past=rdPast(r),mine=st.A.filter(x=>x.user_id===me),fixedMe=st.S.find(s=>s.a&&s.a.user_id===me);
 const slotH=RD_ROLES.map(([k,l,ic])=>{const ss=st.S.filter(s=>s.r===k);if(!ss.length)return "";
  return `<div class="rd-grp rd-${k}"><div class="rd-gh"><span aria-hidden="true">${ic}</span><b>${esc(T(l))}</b><span class="small">${ss.filter(s=>s.a).length}/${ss.length}</span></div><div class="rd-sl">${ss.map(s=>{
   if(!s.a&&!past&&rdPick===r.id+"|"+s.i)return `<div class="rd-s rd-pick">${rdPickH(s.r,r.id)}</div>`;
   if(!s.a&&!past)return `<button type="button" class="rd-s rd-open" data-slot="${s.i}" title="${esc(T("Sign up as {0}",rdRN(s.r)))}"><span class="rd-sn free">${T("open")}</span><span class="rd-add">+ ${T("Sign up")}</span></button>`;
   return `<div class="rd-s${s.a?" on":""}${s.a&&s.a.user_id===me?" me":""}">${s.a?`<span class="rd-sn">${mpN(s.a.user_id,s.a.name)}</span>`:`<span class="rd-sn free">${T("open")}</span>`}${s.a?rdPP(s.a):""}${rdPlaner&&s.a&&!past?`<button type="button" class="rd-x" data-un="${s.a.id}" title="${esc(T("Back to candidates"))}" aria-label="${esc(T("Back to candidates"))}">×</button>`:""}</div>`}).join("")}</div></div>`}).join("");
 // Kandidaten (eingetragen, aber nicht fest)
 const candH=RD_ROLES.map(([k,l,ic])=>{const c=st.cand[k].filter(x=>!st.fixed.has(x.user_id)||rdPlaner);if(!c.length)return "";
  return `<div class="rd-cr"><span class="rd-cl"><span aria-hidden="true">${ic}</span>${esc(T(l))}</span>${c.map(x=>`<span class="rd-ca${x.user_id===me?" me":""}${st.fixed.has(x.user_id)?" fx":""}">${mpN(x.user_id,x.name)}${rdPP(x)}${rdPlaner&&!past&&!st.fixed.has(x.user_id)?`<button type="button" class="rd-pk" data-pick="${x.id}" title="${esc(T("Put in a fixed slot"))}">${T("+ Slot")}</button>`:""}${rdPlaner&&!past&&x.user_id!==me?`<button type="button" class="rd-x" data-del="${x.id}" title="${esc(T("Remove"))}" aria-label="${esc(T("Remove"))}">×</button>`:""}</span>`).join("")}</div>`}).join("");
 // Vorschläge für Planer: Mitglieder mit passender allgemeiner Rolle, die noch nicht eingetragen sind
 let sugH="";if(rdPlaner&&!past&&st.miss.length){const inR=new Set(st.A.map(x=>x.user_id));
  sugH=st.miss.map(([k])=>{const u=[...rdRollen].filter(([id,ro])=>ro.some(x=>x.r===k)&&!inR.has(id)).map(([id])=>id);if(!u.length)return "";
   return `<div class="rd-cr"><span class="rd-cl"><span aria-hidden="true">${rdRI(k)}</span>${esc(rdRN(k))}</span>${u.map(id=>`<span class="rd-ca sug">${mpN(id,rdName(id))}${rdPathsOf(id,k)}<button type="button" class="rd-pk" data-sug="${esc(id)}|${k}" title="${esc(T("Put in a fixed slot"))}">${T("+ Slot")}</button></span>`).join("")}</div>`}).join("")}
 // Eigene Anmeldung
 // Eigene Anmeldung: Eintragen per Klick auf einen freien Platz; ist eine Rolle voll, als Ersatz. Austragen hier.
 const full=RD_ROLES.filter(([k])=>st.S.some(s=>s.r===k)&&!st.S.some(s=>s.r===k&&!s.a)&&!mine.some(x=>x.rolle===k));
 const resPick=rdPick&&rdPick.startsWith(r.id+"|r")?rdPick.slice(String(r.id).length+2):"";
 const meH=past?"":`<div class="rd-me"><span class="small">${fixedMe?T("You are in as {0}.",rdRN(fixedMe.r)):mine.length?T("You signed up. The planners decide."):T("Click an open slot to sign up.")}</span>${mine.map(x=>`<button type="button" class="btn sm rd-role on" data-role="${x.rolle}" title="${esc(T("Sign out as {0}",rdRN(x.rolle)))}"><span aria-hidden="true">${rdRI(x.rolle)}</span>${esc(rdRN(x.rolle))} · ${T("Sign out")}</button>`).join("")}${resPick?`<span class="rd-s rd-pick">${rdPickH(resPick,r.id)}</span>`:full.map(([k,l,ic])=>`<button type="button" class="btn sm" data-res="${k}" title="${esc(T("All {0} slots are taken. Sign up as a substitute.",T(l)))}"><span aria-hidden="true">${ic}</span>+ ${T("Substitute {0}",T(l))}</button>`).join("")}</div>`;
 return `<article class="card rd-c${past?" past":""}" id="rd-${r.id}" data-raid="${r.id}">
<div class="rd-hd"><div><h2>${esc(r.boss)}</h2><p class="meta rd-when"><time datetime="${esc(r.termin)}">${esc(rdWhen(r.termin))}</time>${g?` · <a href="#raids/guide/${g.id}">📖 ${T("Raid guide")}</a>`:""}</p></div>
<div class="rd-fill${st.miss.length?"":" full"}" title="${esc(T("Fixed slots"))}"><b>${st.n}/${st.S.length}</b><span>${esc(rdFillTxt(st))}</span></div></div>
${r.notiz?`<p class="rd-nz">${esc(r.notiz)}</p>`:""}
<div class="rd-grid">${slotH}</div>
${candH?`<div class="rd-cand"><h3>${T("Candidates")}</h3>${candH}</div>`:""}
${sugH?`<div class="rd-cand rd-sug"><h3>${T("Suggestions")} <span class="small">${T("can play this role (from their settings)")}</span></h3>${sugH}</div>`:""}
${meH}
${rdPlaner?`<div class="row rd-act"><a class="btn sm" href="#raids/bearbeiten/${r.id}">${T("Edit")}</a><button type="button" class="btn sm" data-copy="${r.id}">${T("Copy to next week")}</button><button type="button" class="btn sm dng" data-rdel="${r.id}">${T("Delete")}</button></div>`:""}
</article>`}
// ===== Formular Raid =====
function rdRaidForm(id){const r=id?rdRaids.find(x=>x.id===id):null;
 if(!rdPlaner)return `<p class="meta">${T("Only the raid planners can plan raids.")}</p>`;
 if(id&&!r)return `<p class="meta">${T("Raid not found.")} <a href="#raids">${T("To the schedule")}</a></p>`;
 const last=rdRaids[rdRaids.length-1];
 // Neuer Termin: eine Woche nach dem letzten, mindestens in der Zukunft; ohne Raids morgen 20 Uhr
 let d;if(r)d=new Date(r.termin);else if(last){d=new Date(new Date(last.termin).getTime()+7*864e5);while(d.getTime()<Date.now())d=new Date(d.getTime()+7*864e5)}else{d=new Date();d.setDate(d.getDate()+1);d.setHours(20,0,0,0)}
 // Neue Raids starten immer mit 1 Tank, 2 Heal, 7 DPS; beim Bearbeiten zählen die gespeicherten Plätze
 const S=r?r.slots:null,cnt=k=>S?S.filter(s=>s.r===k).length:RD_DEF[k];
 const bosses=[...new Set([...rdGuides.map(g=>g.boss),...rdRaids.map(x=>x.boss)])].sort((a,b)=>a.localeCompare(b));
 return `<form class="card rd-f" id="rd-f" data-id="${r?r.id:""}" autocomplete="off"><h2>${r?T("Edit raid"):T("Plan raid")}</h2>
<div class="two"><div><label for="rd-boss">${T("Boss")}</label><input id="rd-boss" maxlength="80" required list="rd-bl" value="${esc(r?r.boss:last?last.boss:"")}" placeholder="${esc(T("Name of the boss"))}"><datalist id="rd-bl">${bosses.map(b=>`<option value="${esc(b)}">`).join("")}</datalist><p class="small" id="rd-gh"></p></div>
<div><label for="rd-dt">${T("Date and time")}</label><input id="rd-dt" type="datetime-local" required value="${rdLocal(d)}"><p class="small">${T("In your time zone. Everyone sees it in their own.")}</p></div></div>
<div><label>${T("Slots (max. {0})",RD_MAX)}</label><div class="rd-cnt">${RD_ROLES.map(([k,l,ic])=>`<label class="rd-n"><span aria-hidden="true">${ic}</span>${esc(T(l))}<input type="number" min="0" max="${RD_MAX}" data-cnt="${k}" value="${cnt(k)}"></label>`).join("")}<span class="small" id="rd-sum"></span></div></div>
<div><label for="rd-nz">${T("Note (optional)")}</label><textarea id="rd-nz" rows="2" maxlength="1000" placeholder="${esc(T("e.g. meeting point, voice channel, food buffs"))}">${esc(r?r.notiz:"")}</textarea></div>
<div class="row"><button class="pri" type="submit" id="rd-s">${r?T("Save"):T("Plan raid")}</button><a class="btn" href="#raids${r?"/raid/"+r.id:""}">${T("Cancel")}</a><span class="small" id="rd-fm" aria-live="polite"></span></div></form>`}
// Zeilen je Slot mit Build-Auswahl; vorhandene Auswahl bleibt beim Ändern der Anzahl erhalten (je Rolle der n-te Slot)
function rdSlotRows(){const sum=$("rd-sum");if(!sum)return;let tot=0;RD_ROLES.forEach(([k])=>{tot+=Math.max(0,Math.min(RD_MAX,+(document.querySelector(`[data-cnt="${k}"]`)?.value)||0))});
 sum.textContent=T("{0} of {1}",tot,RD_MAX);sum.classList.toggle("err",tot>RD_MAX||tot<1);rdBossHint()}
function rdBossHint(){const el=$("rd-gh");if(!el)return;const g=rdGuideFor($("rd-boss").value);el.innerHTML=g?T("Guide found, it will be linked: {0}",`<a href="#raids/guide/${g.id}">${esc(g.boss)}</a>`):$("rd-boss").value.trim()?T("No guide for this boss yet. As soon as one exists, it is linked automatically."):""}
function rdSlotsFromForm(){const S=[];RD_ROLES.forEach(([k])=>{const n=Math.max(0,Math.min(RD_MAX,+(document.querySelector(`[data-cnt="${k}"]`)?.value)||0));for(let i=0;i<n;i++)S.push({r:k})});return S}
async function rdSaveRaid(f){const id=+f.dataset.id||null,boss=$("rd-boss").value.trim(),dt=$("rd-dt").value,notiz=$("rd-nz").value.trim(),slots=rdSlotsFromForm(),m=$("rd-fm");
 if(!boss){$("rd-boss").focus();return}if(!dt){$("rd-dt").focus();return}
 if(slots.length<1||slots.length>RD_MAX){m.textContent=T("Between 1 and {0} slots, please.",RD_MAX);return}
 const termin=new Date(dt).toISOString();$("rd-s").disabled=true;m.textContent=T("Saving …");
 let res;
 if(id){const r=rdRaids.find(x=>x.id===id),old=r?r.slots:[];
  // Feste Plätze mitnehmen: je Rolle der n-te Slot bleibt der n-te Slot
  const map={},nOld={},nNew={},idxNew={};old.forEach((s,i)=>{nOld[s.r]=(nOld[s.r]||0);map[i]=[s.r,nOld[s.r]++]});slots.forEach((s,i)=>{nNew[s.r]=(nNew[s.r]||0);idxNew[s.r+"|"+nNew[s.r]++]=i});
  const fx=rdAnm.filter(a=>a.raid_id===id&&a.slot!=null);
  if(fx.length){const {error}=await sb.from("raid_anmeldungen").update({slot:null}).eq("raid_id",id).not("slot","is",null);if(error){$("rd-s").disabled=false;m.textContent=T("Saving failed: ")+error.message;return}}
  res=await sb.from("raids").update({boss,termin,notiz,slots}).eq("id",id).select().maybeSingle();
  if(!res.error)for(const a of fx){const o=map[a.slot],ni=o&&o[0]===a.rolle?idxNew[o[0]+"|"+o[1]]:undefined;if(ni!=null)await sb.from("raid_anmeldungen").update({slot:ni}).eq("id",a.id)}}
 else res=await sb.from("raids").insert({boss,termin,notiz,slots}).select().single();
 $("rd-s").disabled=false;
 if(res.error||!res.data){m.textContent=T("Saving failed: ")+(res.error?.message||T("not allowed"));return}
 await rdLoad(true);rdPend=T("Raid saved.");location.hash="#raids/raid/"+res.data.id}
// ===== Aktionen im Wochenplan =====
async function rdClick(e){const t=e.target.closest("button");if(!t||!$("v-raids").contains(t))return;
 const card=t.closest("[data-raid]"),rid=card?+card.dataset.raid:null,r=rid?rdRaids.find(x=>x.id===rid):null;
 const run=async(p,okMsg)=>{t.disabled=true;const {error}=await p;t.disabled=false;if(error){rdMsg(T("That did not work: ")+error.message);return false}await rdLoad(true);rdRedraw();if(okMsg)rdMsg(okMsg);return true};
 if(t.dataset.role&&r){const k=t.dataset.role,mine=rdAnm.find(x=>x.raid_id===rid&&x.user_id===user.id&&x.rolle===k);
  if(mine)return run(sb.from("raid_anmeldungen").delete().eq("id",mine.id),T("Signed out as {0}.",rdRN(k)));return}
 if((t.dataset.slot||t.dataset.res)&&r){rdPick=rid+"|"+(t.dataset.slot||"r"+t.dataset.res);rdRedraw();rdMsg("");$("rd-"+rid)?.querySelector("[data-pp]")?.focus();return}
 if(t.dataset.pcan!=null){rdPick=null;rdRedraw();return}
 if(t.dataset.pok!=null&&r&&rdPick&&rdPick.startsWith(rid+"|")){const x=rdPick.slice(String(rid).length+1),res=x[0]==="r",i=res?null:+x,k=res?x.slice(1):r.slots[i]?.r,pfad=t.parentNode.querySelector("[data-pp]")?.value;
  if(!k)return;if(!pfad){rdMsg(T("Please choose your Martial Path first."));t.parentNode.querySelector("[data-pp]")?.focus();return}
  const row={raid_id:rid,user_id:user.id,rolle:k,pfad};
  // Schon für diese Rolle eingetragen (Kandidat oder anderer Platz): alte Anmeldung ersetzen (neuer Path, neuer Platz)
  const old=rdAnm.find(a=>a.raid_id===rid&&a.user_id===user.id&&a.rolle===k);
  if(old){const {error}=await sb.from("raid_anmeldungen").delete().eq("id",old.id);if(error){rdMsg(T("That did not work: ")+error.message);return}rdAnm=rdAnm.filter(a=>a.id!==old.id)}
  // Planer tragen sich direkt fest auf den Platz ein (vorher eigenen anderen festen Platz freigeben), alle anderen werden Kandidat
  if(rdPlaner&&i!=null){row.slot=i;const fx=rdAnm.find(a=>a.raid_id===rid&&a.user_id===user.id&&a.slot!=null);if(fx){const {error}=await sb.from("raid_anmeldungen").update({slot:null}).eq("id",fx.id);if(error){rdMsg(T("That did not work: ")+error.message);return}}}
  rdPick=null;return run(sb.from("raid_anmeldungen").insert(row),row.slot!=null?T("You are in as {0}.",rdRN(k)):T("Signed up as {0}.",rdRN(k)))}
 if(t.dataset.pick&&r){const a=rdAnm.find(x=>x.id===+t.dataset.pick);if(!a)return;const st=rdState(r),fr=st.S.find(s=>s.r===a.rolle&&!s.a);
  if(!fr){rdMsg(T("No open {0} slot left.",rdRN(a.rolle)));return}
  return run(sb.from("raid_anmeldungen").update({slot:fr.i}).eq("id",a.id),T("{0} is in as {1}.",a.name,rdRN(a.rolle)))}
 if(t.dataset.sug&&r){const [uid,k]=t.dataset.sug.split("|"),st=rdState(r),fr=st.S.find(s=>s.r===k&&!s.a);
  if(!fr){rdMsg(T("No open {0} slot left.",rdRN(k)));return}
  return run(sb.from("raid_anmeldungen").insert({raid_id:rid,user_id:uid,rolle:k,slot:fr.i}),T("{0} is in as {1}.",rdName(uid),rdRN(k)))}
 if(t.dataset.un)return run(sb.from("raid_anmeldungen").update({slot:null}).eq("id",+t.dataset.un),T("Moved back to candidates."));
 if(t.dataset.del){if(!t.classList.contains("arm")){t.classList.add("arm");rdMsg(T("Click × again to remove."));return}
  return run(sb.from("raid_anmeldungen").delete().eq("id",+t.dataset.del),T("Removed."))}
 if(t.dataset.copy&&r){const termin=new Date(new Date(r.termin).getTime()+7*864e5).toISOString();t.disabled=true;
  const {data,error}=await sb.from("raids").insert({boss:r.boss,termin,notiz:r.notiz,slots:r.slots}).select().single();t.disabled=false;
  if(error){rdMsg(T("That did not work: ")+error.message);return}await rdLoad(true);rdPend=T("Copied to {0}.",rdWhen(termin));location.hash="#raids/raid/"+data.id;return}
 if(t.dataset.rdel&&r){if(!t.classList.contains("arm")){t.classList.add("arm");t.textContent=T("Really delete?");return}
  return run(sb.from("raids").delete().eq("id",rid),T("Raid deleted."))}
 if(t.dataset.gdel){if(!t.classList.contains("arm")){t.classList.add("arm");t.textContent=T("Really delete?");return}
  t.disabled=true;const {error}=await sb.from("raid_guides").delete().eq("id",+t.dataset.gdel);t.disabled=false;
  if(error){rdMsg(T("That did not work: ")+error.message);return}await rdLoad(true);rdPend=T("Guide deleted.");location.hash="#raids/guides";return}
 if(t.dataset.kd)return rdKDel(t)}
function rdInput(e){if(e.target.matches("[data-cnt]"))rdSlotRows();if(e.target.id==="rd-boss")rdBossHint();if(e.target.id==="rd-gv")rdVidHint()}
function rdSubmit(e){const f=e.target;if(f.id==="rd-f"){e.preventDefault();rdSaveRaid(f)}else if(f.id==="rd-gf"){e.preventDefault();rdSaveGuide(f)}else if(f.id==="rd-kf"){e.preventDefault();rdKSend()}}
// Neu zeichnen ohne Sprung (nach Aktionen und Live-Updates); offene Formulare bleiben unberührt
function rdRedraw(){if($("v-raids").classList.contains("hide")||rdForm)return;const y=scrollY;
 if(/^guide\/\d+$/.test(rdSub)){const ta=$("rd-kt"),v=ta?ta.value:"",foc=document.activeElement===ta;rdGuideView(+rdSub.slice(6),true);const n=$("rd-kt");if(n){n.value=v;if(foc)n.focus({preventScroll:true})}}
 else{const s=rdSub;rdSub=/^raid\//.test(s)?"":s;rdDraw();rdSub=s}
 scrollTo(0,y)}
// ===== Guides =====
function rdGuideList(){const B=$("rd-body");
 B.innerHTML=`<p class="meta rd-intro">${T("How to beat each boss: a video and a written explanation. Questions go in the comments below each guide.")}</p>
${rdGuides.length?`<div class="rd-gl">${rdGuides.map(g=>{const v=parseVid(g.video),n=rdKomCnt[g.id]||0,nx=rdRaids.find(r=>!rdPast(r)&&rdNorm(r.boss)===rdNorm(g.boss));
 return `<a class="card rd-gt" href="#raids/guide/${g.id}"><b>${esc(g.boss)}</b><span class="small">${v?"🎬 "+esc(vidName(v))+" · ":""}${T("by {0}",esc(g.autor||"?"))} · ${new Date(g.geaendert_am).toLocaleDateString(LOC,{dateStyle:"medium"})}</span><span class="small">${TALK_SVG}${n}${nx?` · ${T("Next raid: {0}",esc(rdWhen(nx.termin)))}`:""}</span></a>`}).join("")}</div>`
 :`<div class="card empty"><p class="meta">${T("No guides yet.")}</p>${rdPlaner?`<a class="btn pri" href="#raids/guide-neu">${T("+ Write guide")}</a>`:""}</div>`}`}
function rdGuideView(id,keep){const B=$("rd-body"),g=rdGuides.find(x=>x.id===id);
 if(!g){B.innerHTML=`<p class="meta">${T("Guide not found.")} <a href="#raids/guides">${T("All guides")}</a></p>`;return}
 const v=parseVid(g.video),up=rdRaids.filter(r=>!rdPast(r)&&rdNorm(r.boss)===rdNorm(g.boss));
 B.innerHTML=`<article class="card rd-gv"><p class="small"><a href="#raids/guides">← ${T("All guides")}</a></p>
<h2>${esc(g.boss)}</h2><p class="meta">${T("by {0}",mpN(g.user_id,g.autor||"?"))} · ${T("updated {0}",new Date(g.geaendert_am).toLocaleDateString(LOC,{dateStyle:"medium"}))}${up.length?` · ${up.map(r=>`<a href="#raids/raid/${r.id}">${T("Raid on {0}",esc(rdWhen(r.termin)))}</a>`).join(" · ")}`:""}</p>
${v?vidBox(v):""}
<div class="rd-tx hl-sec">${g.text.trim()?hlBlocks(g.text.replace(/\r/g,"").split("\n")):`<p class="small">${T("No text yet.")}</p>`}</div>
${rdPlaner?`<div class="row rd-act"><a class="btn sm" href="#raids/guide-bearbeiten/${g.id}">${T("Edit")}</a><button type="button" class="btn sm dng" data-gdel="${g.id}">${T("Delete")}</button></div>`:""}
<h3 class="vg-kh">${T("Comments")} <span id="rd-kn"></span></h3>
<div id="rd-kl" class="vg-kl rd-kl"><p class="small">${T("Loading comments …")}</p></div>
<form id="rd-kf" class="vg-kf"><label for="rd-kt" class="vh">${T("Write a comment")}</label><textarea id="rd-kt" rows="2" maxlength="1000" required placeholder="${esc(T("Questions about the fight? Write a comment …"))}"></textarea><div class="row"><button type="submit" class="btn pri sm" id="rd-ks">${T("Send")}</button>${EMO_BTN()}<span class="small" id="rd-km" aria-live="polite"></span></div></form></article>`;
 $("rd-kt").addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();$("rd-kf").requestSubmit()}});
 if(keep&&rdKomFor===id)rdKDraw();rdKLoad(id);mpFill()}
async function rdKLoad(id){const {data,error}=await sb.from("raid_guide_kommentare").select("*").eq("guide_id",id).order("erstellt_am",{ascending:true});
 if(!$("rd-kl")||rdSub!=="guide/"+id)return;
 if(error){$("rd-kl").innerHTML=`<p class="small">${T("Comments could not be loaded: ")}${esc(error.message)}</p>`;return}
 rdKom=data||[];rdKomFor=id;rdKomCnt[id]=rdKom.length;rdKDraw()}
function rdKDraw(){const L=$("rd-kl");if(!L)return;$("rd-kn").textContent=rdKom.length?`(${rdKom.length})`:"";
 L.innerHTML=rdKom.length?rdKom.map(k=>{const own=k.user_id===user.id;return `<div class="vg-k${own?" own":""}"><div class="vg-kt"><b>${mpN(k.user_id,k.autor)}</b><span class="small">${new Date(k.erstellt_am).toLocaleString(LOC,{dateStyle:"short",timeStyle:"short"})}</span>${own||isAdmin?`<button type="button" class="vg-kd" data-kd="${k.id}" title="${esc(T(own?"Delete your comment":"Delete comment (admin)"))}" aria-label="${esc(T("Delete comment"))}">${BIN_SVG}</button>`:""}</div><p>${esc(k.text)}</p></div>`}).join(""):`<p class="small">${T("No comments yet.")}</p>`;mpFill()}
async function rdKDel(b){if(!b.classList.contains("arm")){document.querySelectorAll("#rd-kl .vg-kd").forEach(y=>y.classList.remove("arm"));b.classList.add("arm");$("rd-km").textContent=T("Click the bin again to delete the comment.");return}
 b.disabled=true;const id=+b.dataset.kd,{data,error}=await sb.from("raid_guide_kommentare").delete().eq("id",id).select("id");
 if(error||!data?.length){b.disabled=false;$("rd-km").textContent=T("Delete failed: ")+(error?.message||T("not allowed"));return}
 rdKom=rdKom.filter(k=>k.id!==id);$("rd-km").textContent=T("Comment deleted.");rdKDraw()}
async function rdKSend(){const ta=$("rd-kt"),t=ta.value.trim(),m=/^guide\/(\d+)$/.exec(rdSub);if(!t||!m)return;const id=+m[1];
 $("rd-ks").disabled=true;$("rd-km").textContent="";
 const {data,error}=await sb.from("raid_guide_kommentare").insert({guide_id:id,text:t}).select().single();
 $("rd-ks").disabled=false;if(error){$("rd-km").textContent=T("Sending failed: ")+error.message;return}
 ta.value="";rdKom.push(data);rdKomCnt[id]=rdKom.length;rdKDraw()}
function rdGuideForm(id){const g=id?rdGuides.find(x=>x.id===id):null;
 if(!rdPlaner)return `<p class="meta">${T("Only the raid planners can write guides.")}</p>`;
 if(id&&!g)return `<p class="meta">${T("Guide not found.")} <a href="#raids/guides">${T("All guides")}</a></p>`;
 const sugg=[...new Set(rdRaids.map(r=>r.boss))].filter(b=>!rdGuideFor(b)).sort((a,b)=>a.localeCompare(b));
 return `<form class="card rd-f" id="rd-gf" data-id="${g?g.id:""}" autocomplete="off"><h2>${g?T("Edit guide"):T("Write guide")}</h2>
<div><label for="rd-gb">${T("Boss")}</label><input id="rd-gb" maxlength="80" required list="rd-gbl" value="${esc(g?g.boss:"")}" placeholder="${esc(T("Name of the boss"))}"><datalist id="rd-gbl">${sugg.map(b=>`<option value="${esc(b)}">`).join("")}</datalist><p class="small">${T("Raids with the same boss name link to this guide automatically.")}</p></div>
<div><label for="rd-gv">${T("Video (optional)")}</label><input id="rd-gv" type="url" inputmode="url" spellcheck="false" maxlength="500" value="${esc(g?g.video:"")}" placeholder="https://youtu.be/…" aria-describedby="rd-gvh"><p class="small" id="rd-gvh" aria-live="polite"></p><div id="rd-gvp"></div></div>
<div><label for="rd-gt">${T("Explanation")}</label><textarea id="rd-gt" rows="14" maxlength="20000" placeholder="${esc(T("Phases, mechanics, what each role has to do …"))}">${esc(g?g.text:"")}</textarea><p class="small">${T("Formatting: ## Heading, - list, **bold**, *italic*, links as https://… An empty line starts a new paragraph.")}</p></div>
<div class="row"><button class="pri" type="submit" id="rd-gs">${g?T("Save"):T("Publish guide")}</button><a class="btn" href="${g?"#raids/guide/"+g.id:"#raids/guides"}">${T("Cancel")}</a><span class="small" id="rd-gm" aria-live="polite"></span></div></form>`}
function rdVidHint(){const el=$("rd-gv");if(!el)return;const raw=el.value.trim(),v=parseVid(raw),bad=!!raw&&!v,h=$("rd-gvh"),p=$("rd-gvp");
 el.classList.toggle("bad",bad);h.classList.toggle("err",bad);
 h.textContent=!raw?T("YouTube, Vimeo, Twitch, Streamable or a video file (.mp4, .webm, .ogg) on your own webspace. Only https links."):bad?T("Invalid link: only https links to YouTube, Vimeo, Twitch, Streamable or video files (.mp4, .webm, .ogg)."):T("Detected: {0}",vidName(v));
 const k=v?v.url:"";if(p.dataset.k!==k){p.dataset.k=k;p.innerHTML=v?vidBox(v):""}}
async function rdSaveGuide(f){const id=+f.dataset.id||null,boss=$("rd-gb").value.trim(),video=$("rd-gv").value.trim(),text=$("rd-gt").value.replace(/\r/g,""),m=$("rd-gm");
 if(!boss){$("rd-gb").focus();return}
 if(video&&!parseVid(video)){m.textContent=T("The video link is invalid. Please fix it.");$("rd-gv").focus();return}
 const dup=rdGuides.find(g=>g.id!==id&&rdNorm(g.boss)===rdNorm(boss));if(dup){m.innerHTML=T("There is already a guide for this boss: {0}",`<a href="#raids/guide/${dup.id}">${esc(dup.boss)}</a>`);return}
 $("rd-gs").disabled=true;m.textContent=T("Saving …");
 const row={boss,video,text},res=id?await sb.from("raid_guides").update(row).eq("id",id).select().maybeSingle():await sb.from("raid_guides").insert(row).select().single();
 $("rd-gs").disabled=false;
 if(res.error||!res.data){m.textContent=T("Saving failed: ")+(res.error?.message||T("not allowed"));return}
 await rdLoad(true);rdPend=T("Guide saved.");location.hash="#raids/guide/"+res.data.id}
// ===== Einstellungen → Raid-Rollen =====
// Einträge aus Rolle + Martial Path (SQL-Update 44, Spalte eintraege), mehrere je Rolle möglich. Ältere Zeilen ohne eintraege: nur Rollen.
const rdEin=x=>{const e=Array.isArray(x.eintraege)&&x.eintraege.length?x.eintraege:(x.rollen||[]).map(r=>({r,p:""}));return e.filter(y=>y&&RD_ROLES.some(([k])=>k===y.r)).map(y=>({r:y.r,p:String(y.p||"")}))};
// Paths eines Mitglieds für eine Rolle (Vorschläge im Wochenplan)
const rdPathsOf=(id,k)=>{const ps=(rdRollen.get(id)||[]).filter(x=>x.r===k&&x.p).map(x=>x.p);return ps.length?`<span class="rd-pp">${ps.map(p=>esc(GT(p))).join(" · ")}</span>`:""};
let rdMy=null;
function rdRolesDraw(){const box=$("rd-roles");if(!box||!user)return;
 const draw=()=>{if(!rdMy)rdMy=(rdRollen.get(user.id)||[]).map(x=>({...x}));
  box.innerHTML=`${rdMy.length?`<div class="rd-rl">${rdMy.map((x,i)=>`<div class="rd-rr rd-${x.r}"><select data-ri="${i}" data-f="r" aria-label="${esc(T("Role"))}">${RD_ROLES.map(([k,l,ic])=>`<option value="${k}"${k===x.r?" selected":""}>${ic} ${esc(T(l))}</option>`).join("")}</select><select data-ri="${i}" data-f="p" aria-label="${esc(T("Martial Path"))}"><option value="">${T("Choose path …")}</option>${PATHS.map(p=>opt(p,p,p===x.p)).join("")}</select><button type="button" class="rd-x" data-rx="${i}" title="${esc(T("Remove"))}" aria-label="${esc(T("Remove"))}">×</button></div>`).join("")}</div>`:`<p class="small">${T("No roles yet.")}</p>`}
<button type="button" class="btn sm" id="rd-radd"${rdMy.length>=12?" disabled":""}>${T("+ Add role")}</button><p class="small set-hint" id="rd-rm" aria-live="polite"></p>`};
 rdMy=null;draw();if(!rdRaids)rdLoad().then(()=>{if(!box.contains(document.activeElement)){rdMy=null;draw()}});
 const save=async()=>{const m=$("rd-rm"),e=rdMy.map(x=>({r:x.r,p:x.p})),rollen=[...new Set(e.map(x=>x.r))];m.textContent=T("Saving …");
  // Erst ändern, sonst neu anlegen (Spalte user_id ist nicht änderbar, daher kein upsert)
  const geaendert_am=new Date().toISOString();let {data,error}=await sb.from("raid_rollen").update({rollen,eintraege:e,geaendert_am}).eq("user_id",user.id).select("user_id");
  if(!error&&!data?.length)({error}=await sb.from("raid_rollen").insert({user_id:user.id,rollen,eintraege:e}));
  if(error){$("rd-rm").textContent=T("Saving failed: ")+error.message;return}rdRollen.set(user.id,e.map(x=>({...x})));$("rd-rm").textContent=T("Saved.")};
 if(!box.dataset.ok){box.dataset.ok=1;
  box.addEventListener("change",e=>{const t=e.target;if(!t.matches("[data-ri]"))return;rdMy[+t.dataset.ri][t.dataset.f]=t.value;if(t.dataset.f==="r")t.closest(".rd-rr").className="rd-rr rd-"+t.value;save()});
  box.addEventListener("click",e=>{const t=e.target.closest("button");if(!t)return;
   if(t.id==="rd-radd"){const used=new Set(rdMy.map(x=>x.r));rdMy.push({r:(RD_ROLES.find(([k])=>!used.has(k))||RD_ROLES[2])[0],p:""});draw();box.querySelector(`[data-ri="${rdMy.length-1}"][data-f="p"]`)?.focus();$("rd-rm").textContent=T("Choose a path, then it is saved.");return}
   if(t.dataset.rx!=null){rdMy.splice(+t.dataset.rx,1);draw();save()}})}}
// Live-Updates (live.js): Daten neu laden, offene Ansicht still neu zeichnen
async function rdLive(){if(!rdRaids)return;await rdLoad(true);rdRedraw()}
