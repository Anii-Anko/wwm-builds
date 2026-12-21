// raids.js: Reiter „Raids“ (#raids). Keine wöchentliche Anmeldung mehr (SQL-Update 53): jedes Mitglied trägt einmal ein, was es spielen kann
// (raid_rollen.eintraege, erster Eintrag = Main, weitere = Alternativen, Rollen Tank/Heal/Support/DPS). Daraus entstehen Team-Vorschläge für
// 10er- und 5er-Gruppen (fehlende Plätze spielt eine AI); Raid-Planer speichern sie als Teams (Tabelle raid_teams) und passen Plätze an.
// Dazu Raid-Guides pro Boss (raid_guides, Video + Markdown, raid_guide_kommentare). Planer = Admins + Tabelle raid_planer (RPC ist_raid_planer).
// Ansichten: #raids (Rollen aller), #raids/teams, #raids/guides, #raids/guide/<id>, #raids/guide-neu, #raids/guide-bearbeiten/<id>.
// Alte Links (#raids/raid/<id>, #raids/neu …) landen auf #raids. Tabellen raids/raid_anmeldungen (Update 41–48) werden nicht mehr genutzt.
let rdOk=false,rdTeams=[],rdGuides=[],rdRollen=new Map(),rdPlaner=false,rdAt=0,rdErr="",rdSub="",rdKom=[],rdKomFor=null,rdKomCnt={},rdForm=false,rdPend="";
// Vorschau: Raids sind vorerst nur für Admins und Raid-Planer (Hrucz) sichtbar (Reiter, Raid-Rollen in den Einstellungen, Einträge in den News).
// Für alle freischalten: rdOn auf ()=>true setzen. Planer-Status (RPC ist_raid_planer) wird nach dem Login einmal geholt (rdInit, aus route()).
const rdOn=()=>!!isAdmin||rdPlaner;
let rdAsk=null,rdReady=false;
function rdInit(){if(rdAsk||!sb||!user||!member)return rdAsk;rdAsk=sb.rpc("ist_raid_planer").then(({data})=>{rdPlaner=!!data;rdReady=true});return rdAsk}
const rdNwHide=x=>x.art==="raid"||x.art==="guide"||(x.art==="kommentar"&&String(x.ref||"")[0]==="g");
// Rollen-Symbole im Wuxia-Stil (Linien, currentColor): Schild mit Taiji, Fächer (Heal), Banner (Support), Jian-Schwert (DPS)
const RD_SVG=d=>`<svg class="rd-ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const RD_ROLES=[["tank","Tank",RD_SVG('<path d="M12 2.8l7.5 3v5.4c0 5-3.2 8.3-7.5 10-4.3-1.7-7.5-5-7.5-10V5.8z"/><circle cx="12" cy="11.6" r="4"/><path d="M12 7.6a2 2 0 0 1 0 4a2 2 0 0 0 0 4"/>')],
 ["heal","Heal",RD_SVG('<path d="M12 20L3.5 10.5A12.75 12.75 0 0 1 20.5 10.5Z"/><path d="M12 20L7.2 8.1M12 20V7.3M12 20l4.8-11.9"/><path d="M8.6 16.2a5 5 0 0 1 6.8 0"/><circle cx="12" cy="20" r=".9"/>')],
 ["support","Support",RD_SVG('<path d="M6 2.5v19"/><path d="M6 4.5h12l-3 3.75 3 3.75H6"/><path d="M6 2.5l-1-1.2M6 2.5l1-1.2"/><path d="M9.5 6.5v3.5M12 6.5v3.5"/>')],
 ["dps","DPS",RD_SVG('<path d="M20.5 3.5l-1 3.6-8.6 8.6-2.6-2.6 8.6-8.6z"/><path d="M6.6 11.9l5.5 5.5"/><path d="M9.3 14.7L5.4 18.6"/><circle cx="4.6" cy="19.4" r="1.1"/><path d="M4 20.4c-.4 1.4-1.3 2-2.3 2.1"/>')]];
// Nah- oder Fernkampf je Martial Path (aus PROLE in builds.js)
const rdRange=p=>{const x=(typeof PROLE!=="undefined"&&PROLE[p])||"";return /Ranged/.test(x)?"ranged":/Melee/.test(x)?"melee":""};
const rdRangeH=p=>{const r=rdRange(p);return r?`<span class="rd-rg rd-rg-${r}" title="${esc(T(r==="ranged"?"Ranged":"Melee"))}">${T(r==="ranged"?"Ranged":"Melee")}</span>`:""};
// Standard-Aufstellung je Teamgröße (im Vorschlag änderbar)
const RD_COMP={10:{tank:1,heal:2,support:1,dps:6},5:{tank:1,heal:1,support:0,dps:3}};
const RD_PRIO=["tank","heal","support"];
const rdRN=r=>T((RD_ROLES.find(x=>x[0]===r)||[,r])[1]);
const rdRI=r=>(RD_ROLES.find(x=>x[0]===r)||[,,""])[2];
const rdNorm=s=>String(s||"").trim().toLowerCase();
const rdGuideFor=boss=>rdGuides.find(g=>rdNorm(g.boss)===rdNorm(boss))||null;
const rdName=id=>{const m=mpGet(id);return m?m.name:"?"};
// Für alte News-Einträge „Raid geplant“
const rdWhen=d=>new Date(d).toLocaleDateString(LOC,{weekday:"long",day:"numeric",month:"long"})+" · "+new Date(d).toLocaleTimeString(LOC,{hour:"2-digit",minute:"2-digit"});
async function rdLoad(force){if(!sb||!user||!member)return;if(rdOk&&!force&&Date.now()-rdAt<60000)return;
 const [t,g,ro,pl,k]=await Promise.all([sb.from("raid_teams").select("*").order("groesse",{ascending:false}).order("sort",{ascending:true}),
  sb.from("raid_guides").select("*").order("boss",{ascending:true}),sb.from("raid_rollen").select("user_id,rollen,eintraege"),sb.rpc("ist_raid_planer"),sb.from("raid_guide_kommentare").select("guide_id")]);
 const e=t.error||g.error||ro.error;rdErr=e?e.message:"";
 rdTeams=t.data||[];rdGuides=g.data||[];rdRollen=new Map((ro.data||[]).map(x=>[x.user_id,rdEin(x)]).filter(x=>x[1].length));rdPlaner=!!pl.data;
 rdKomCnt={};(k.data||[]).forEach(x=>{rdKomCnt[x.guide_id]=(rdKomCnt[x.guide_id]||0)+1});rdAt=Date.now();rdOk=true}
function rdMsg(t){const el=$("rd-msg");if(el)el.textContent=t}
// ===== Seite =====
async function renderRaids(sub){const w=$("v-raids");rdSub=sub||"";
 if(!/^(teams|guides|guide\/\d+|guide-neu|guide-bearbeiten\/\d+)?$/.test(rdSub)){history.replaceState(null,"","#raids");rdSub=""}
 if(!w.dataset.ok){w.dataset.ok=1;
  w.innerHTML=`<div class="pghead"><h1>${T("Raids")}</h1><div class="row" id="rd-top"></div></div>
<div class="seg lxtabs rd-tabs" id="rd-tabs" role="tablist" aria-label="Raids"><button type="button" role="tab" data-rt="">${T("Roles")}</button><button type="button" role="tab" data-rt="teams">${T("Teams")}</button><button type="button" role="tab" data-rt="guides">${T("Guides")}</button></div>
<p class="small" id="rd-msg" aria-live="polite"></p><div id="rd-body"></div>`;
  $("rd-tabs").addEventListener("click",e=>{const b=e.target.closest("[data-rt]");if(b)location.hash=b.dataset.rt?"#raids/"+b.dataset.rt:"#raids"});
  w.addEventListener("click",rdClick);w.addEventListener("submit",rdSubmit);w.addEventListener("input",rdInput);w.addEventListener("change",rdChange)}
 rdMsg(rdPend);rdPend="";
 if(!rdOk){$("rd-body").innerHTML=`<p class="meta">${T("Loading …")}</p>`;rdTabs()}
 await Promise.all([rdLoad(),mpLoad()]);
 if($("v-raids").classList.contains("hide")||rdSub!==(sub||"")&&rdSub!=="")return;
 rdDraw()}
function rdTabs(){const k=rdSub.startsWith("guide")?"guides":rdSub==="teams"?"teams":"";document.querySelectorAll("#rd-tabs [data-rt]").forEach(b=>{const on=b.dataset.rt===k;b.classList.toggle("on",on);b.setAttribute("aria-selected",on)})}
function rdDraw(){rdTabs();rdForm=false;const s=rdSub,B=$("rd-body"),top=$("rd-top");
 top.innerHTML=rdPlaner&&s.startsWith("guide")?`<a class="btn pri" href="#raids/guide-neu">${T("+ Write guide")}</a>`:"";
 if(rdErr){B.innerHTML=`<p class="meta">${T("Raids could not be loaded: ")}${esc(rdErr)}</p>`;return}
 let m;
 if(s==="guide-neu"||(m=/^guide-bearbeiten\/(\d+)$/.exec(s))){B.innerHTML=rdGuideForm(m?+m[1]:null);rdForm=true;rdVidHint();return}
 if(m=/^guide\/(\d+)$/.exec(s)){rdGuideView(+m[1]);return}
 if(s==="guides"){rdGuideList();return}
 if(s==="teams"){rdTeamsView();return}
 rdRoster()}
// ===== Rollen aller Mitglieder =====
const rdPathH=p=>p?`<span class="rd-pp">${esc(GT(p))}</span>${rdRangeH(p)}`:"";
const rdChip=(x,main)=>`<span class="rd-chip rd-${x.r}${main?" main":""}"><span aria-hidden="true">${rdRI(x.r)}</span>${esc(rdRN(x.r))}${x.p?` <span class="rd-pp">${esc(GT(x.p))}</span>${rdRangeH(x.p)}`:""}</span>`;
function rdRoster(){$("rd-body").innerHTML=`<p class="meta rd-intro">${T("No weekly sign-up: enter once what you mainly play and what else you can play. The raid planners build the teams from this.")}</p>
<section class="card rd-mine"><h2>${T("My raid roles")}</h2><div id="rd-roles-p"></div></section><div id="rd-all"></div>`;
 rdRolesDraw("rd-roles-p");rdRosterTbl()}
// Zähler je Rolle und Tabelle aller Mitglieder (auch nach dem Speichern der eigenen Rollen neu)
function rdRosterTbl(){const B=$("rd-all");if(!B)return;const me=user.id,ids=[...rdRollen.keys()],ord=r=>RD_ROLES.findIndex(x=>x[0]===r);
 ids.sort((a,b)=>ord(rdRollen.get(a)[0].r)-ord(rdRollen.get(b)[0].r)||rdName(a).localeCompare(rdName(b)));
 const cnt=RD_ROLES.map(([k,l,ic])=>{const m=ids.filter(id=>rdRollen.get(id)[0].r===k).length,a=ids.filter(id=>rdRollen.get(id)[0].r!==k&&rdRollen.get(id).some(x=>x.r===k)).length;
  return `<div class="rd-cnt1 rd-${k}"><span aria-hidden="true">${ic}</span><b>${esc(T(l))}</b><span><b>${m}</b> ${T("main")}</span><span class="small">+${a} ${T("alternative")}</span></div>`}).join("");
 B.innerHTML=`<div class="rd-cnts">${cnt}</div>
${ids.length?`<div class="card rd-tbl-w"><table class="rd-tbl"><thead><tr><th>${T("Name")}</th><th>${T("Main")}</th><th>${T("Can also play")}</th></tr></thead><tbody>${ids.map(id=>{const e=rdRollen.get(id);
 return `<tr${id===me?' class="me"':""}><td>${mpN(id,rdName(id))}</td><td>${rdChip(e[0],true)}</td><td>${e.slice(1).map(x=>rdChip(x)).join(" ")||`<span class="small">–</span>`}</td></tr>`}).join("")}</tbody></table></div>`
 :`<div class="card empty"><p class="meta">${T("Nobody has entered raid roles yet.")}</p></div>`}`;mpFill()}
// ===== Teams =====
// Vorschlag: rdGen = {g:Größe, comp:{rolle:Anzahl}, n:Teams, aus:Set(abgewählte Mitglieder), mix:Zufall, teams:[[{r,u,p}]], rest:[ids]}
let rdGen=null;
function rdGenNew(g){const ids=[...rdRollen.keys()];return {g,comp:{...RD_COMP[g]},n:0,aus:new Set(),mix:0,swap:true,teams:[],rest:[],ids}}
// Zufallszahlen mit festem Startwert, damit „Neu mischen“ wiederholbar bleibt
const rdRnd=seed=>{let a=seed>>>0||1;return ()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}};
// Verteilung: zuerst Tank, Heal, Support mit Menschen in ihrer Main-Rolle, dann dieselben Rollen mit Alternativen (bevorzugt Leute mit DPS-Main),
// dann DPS (Main vor Alternative). Reihum über die Teams, damit alle gleich viele Menschen bekommen. Was leer bleibt, spielt eine AI.
function rdGenRun(G){const size=RD_ROLES.reduce((s,[k])=>s+(+G.comp[k]||0),0),pool=[...rdRollen.keys()].filter(id=>!G.aus.has(id));
 const rnd=rdRnd(G.mix);const sh=a=>{const b=a.map(x=>[G.mix?rnd():0,x]);b.sort((p,q)=>p[0]-q[0]);return b.map(x=>x[1])};
 const n=G.n>0?G.n:Math.max(1,Math.ceil(pool.length/Math.max(1,size)));
 const teams=Array.from({length:n},()=>RD_ROLES.flatMap(([k])=>Array.from({length:+G.comp[k]||0},()=>({r:k,u:null,p:""}))));
 // Beim Mischen mit „Rollen tauschen“: jede Person bekommt zufällig eine ihrer Rollen als Hauptrolle für diesen Vorschlag (Main oder Alternative)
 const swp=new Map();if(G.mix&&G.swap)pool.forEach(id=>{const e=[...(rdRollen.get(id)||[])],i=Math.floor(rnd()*e.length);if(i>0)e.unshift(e.splice(i,1)[0]);swp.set(id,e)});
 const used=new Set(),ent=id=>swp.get(id)||rdRollen.get(id)||[];
 const fill=(r,cands)=>{for(let lvl=0;;lvl++){let any=false;for(const t of teams){const sl=t.filter(s=>s.r===r)[lvl];if(!sl)continue;any=true;if(sl.u)continue;
   const id=cands.find(c=>!used.has(c));if(!id)return;used.add(id);sl.u=id;sl.p=(ent(id).find(x=>x.r===r)||{}).p||""}if(!any)return}};
 const byName=a=>a.sort((x,y)=>rdName(x).localeCompare(rdName(y)));
 const pl=sh(byName(pool));
 RD_PRIO.forEach(r=>fill(r,pl.filter(id=>ent(id)[0].r===r)));
 // Mit getauschten Rollen gilt die gewürfelte Rolle; Alternativen füllen dann erst ganz am Ende noch leere Plätze
 if(!swp.size)RD_PRIO.forEach(r=>{const c=pl.filter(id=>!used.has(id)&&ent(id).slice(1).some(x=>x.r===r));
  c.sort((a,b)=>(ent(a)[0].r==="dps"?0:1)-(ent(b)[0].r==="dps"?0:1)||ent(a).findIndex(x=>x.r===r)-ent(b).findIndex(x=>x.r===r));fill(r,c)});
 fill("dps",pl.filter(id=>ent(id)[0].r==="dps"));
 if(swp.size)RD_PRIO.forEach(r=>fill(r,pl.filter(id=>ent(id).some(x=>x.r===r))));
 fill("dps",pl.filter(id=>ent(id).some(x=>x.r==="dps")));
 G.teams=teams;G.rest=pl.filter(id=>!used.has(id));G.size=size}
const rdSlotH=(s,edit)=>{const me=s.u===user.id;
 const sel=edit?`<select class="rd-ssel" data-ed="${edit}" aria-label="${esc(rdRN(s.r))}"><option value="">🤖 ${T("AI")}</option>${rdCandOpts(s.r,s.u)}</select>`:"";
 return `<div class="rd-s rd-${s.r}${s.u?" on":" ai"}${me?" me":""}"><span class="rd-si" aria-hidden="true" title="${esc(rdRN(s.r))}">${rdRI(s.r)}</span>${edit?sel:s.u?`<span class="rd-sn">${mpN(s.u,rdName(s.u))}</span>${rdPathH(s.p)}${(rdRollen.get(s.u)||[])[0]?.r!==s.r?`<span class="rd-alt" title="${esc(T("Alternative role"))}">${T("alt")}</span>`:""}`:`<span class="rd-sn free">🤖 ${T("AI")}</span>`}</div>`};
function rdCandOpts(r,cur){const ids=[...rdRollen.keys()].filter(id=>rdRollen.get(id).some(x=>x.r===r)||id===cur);
 ids.sort((a,b)=>(rdRollen.get(a)[0].r===r?0:1)-(rdRollen.get(b)[0].r===r?0:1)||rdName(a).localeCompare(rdName(b)));
 return ids.map(id=>`<option value="${esc(id)}"${id===cur?" selected":""}>${esc(rdName(id))}${rdRollen.get(id)?.[0]?.r===r?" ★":""}</option>`).join("")}
function rdTeamCard(name,pl,o){o=o||{};const hum=pl.filter(s=>s.u).length,ord=r=>RD_ROLES.findIndex(x=>x[0]===r);
 const list=pl.map((s,i)=>[s,i]).sort((a,b)=>ord(a[0].r)-ord(b[0].r)||a[1]-b[1]);
 return `<article class="card rd-team${pl.some(s=>s.u===user.id)?" mine":""}"${o.id?` data-team="${o.id}"`:""}><div class="rd-th"><h3>${esc(name)}</h3><span class="small">${T("{0} players · {1} AI",hum,pl.length-hum)}${(()=>{const m=pl.filter(x=>x.u&&rdRange(x.p)==="melee").length,r=pl.filter(x=>x.u&&rdRange(x.p)==="ranged").length;return m||r?" · "+T("{0} melee · {1} ranged",m,r):""})()}</span>
${o.id&&rdPlaner?`<button type="button" class="rd-x" data-tdel="${o.id}" title="${esc(T("Delete team"))}" aria-label="${esc(T("Delete team"))}">×</button>`:""}</div>
<div class="rd-sl">${list.map(([s,i])=>rdSlotH(s,o.edit?o.edit+"|"+i:"")).join("")}</div></article>`}
function rdTeamsView(){const B=$("rd-body"),sizes=[10,5];
 const saved=sizes.map(g=>{const ts=rdTeams.filter(t=>t.groesse===g);if(!ts.length)return "";
  return `<section class="rd-sec"><h2>${T("{0}-player teams",g)}${rdPlaner?` <button type="button" class="btn sm" data-tedit="${g}">${rdEdit===g?T("Done"):T("Change slots")}</button>`:""}</h2><div class="rd-teams">${ts.map(t=>rdTeamCard(t.name,t.plaetze,{id:t.id,edit:rdEdit===g?"t"+t.id:""})).join("")}</div></section>`}).join("");
 const G=rdGen;
 B.innerHTML=`<p class="meta rd-intro">${T("Teams for 10-player and 5-player groups. Missing players are filled with AI. Tank, Heal and Support go to players in their main role first.")}</p>
${saved||`<div class="card empty"><p class="meta">${T("No teams saved yet.")}${rdPlaner?" "+T("Create a suggestion below and save it."):""}</p></div>`}
<section class="card rd-gen"><h2>${T("Team suggestion")}</h2>
<div class="row rd-gsz"><span class="seg" role="group" aria-label="${esc(T("Team size"))}">${sizes.map(g=>`<button type="button" data-gsize="${g}" class="${G&&G.g===g?"on":""}" aria-pressed="${!!(G&&G.g===g)}">${T("{0} players",g)}</button>`).join("")}</span></div>
${G?`<div class="rd-cnt">${RD_ROLES.map(([k,l,ic])=>`<label class="rd-n"><span aria-hidden="true">${ic}</span>${esc(T(l))}<input type="number" min="0" max="${G.g}" data-gc="${k}" value="${G.comp[k]}"></label>`).join("")}
<label class="rd-n">${T("Teams")}<input type="number" min="0" max="20" data-gn value="${G.n||""}" placeholder="${esc(T("auto"))}"></label><span class="small${G.size!==G.g?" err":""}" id="rd-gsum">${T("{0} of {1}",G.size,G.g)}</span></div>
<details class="rd-who"><summary>${T("Who is playing? ({0} of {1})",G.ids.filter(id=>!G.aus.has(id)).length,G.ids.length)}</summary><div class="rd-whol">${G.ids.map(id=>`<button type="button" class="rd-wb${G.aus.has(id)?"":" on"}" data-gw="${esc(id)}" aria-pressed="${!G.aus.has(id)}">${esc(rdName(id))} <span aria-hidden="true">${rdRI(rdRollen.get(id)[0].r)}</span></button>`).join("")}</div></details>
<div class="row rd-act"><button type="button" class="btn sm" data-gmix>${T("Shuffle")}</button><label class="rd-swp"><input type="checkbox" data-gswap${G.swap?" checked":""}> ${T("Also swap main roles when shuffling")}</label>${rdPlaner?`<button type="button" class="btn sm pri" data-gsave>${T("Save as {0}-player teams",G.g)}</button>`:""}</div>
<div class="rd-teams">${G.teams.map((t,i)=>rdTeamCard(T("Team {0}",i+1),t,{edit:rdPlaner?"g"+i:""})).join("")}</div>
${G.rest.length?`<p class="small rd-rest">${T("No fitting slot: {0}",G.rest.map(id=>esc(rdName(id))).join(", "))}</p>`:""}`
 :`<p class="small">${T("Choose a team size.")}</p>`}</section>`;
 mpFill()}
let rdEdit=0;
async function rdSaveGen(b){const G=rdGen;if(!G)return;if(!b.classList.contains("arm")&&rdTeams.some(t=>t.groesse===G.g)){b.classList.add("arm");b.textContent=T("Replace saved {0}-player teams?",G.g);return}
 if(G.size<1||G.size>10){rdMsg(T("Between 1 and {0} slots, please.",10));return}
 b.disabled=true;rdMsg(T("Saving …"));
 const old=rdTeams.filter(t=>t.groesse===G.g).map(t=>t.id);
 if(old.length){const {error}=await sb.from("raid_teams").delete().in("id",old);if(error){b.disabled=false;rdMsg(T("Saving failed: ")+error.message);return}}
 const {error}=await sb.from("raid_teams").insert(G.teams.map((t,i)=>({name:T("Team {0}",i+1),groesse:G.g,sort:i,plaetze:t})));
 b.disabled=false;if(error){rdMsg(T("Saving failed: ")+error.message);return}
 await rdLoad(true);rdDraw();rdMsg(T("Teams saved."))}
// ===== Aktionen =====
async function rdClick(e){const t=e.target.closest("button");if(!t||!$("v-raids").contains(t))return;
 if(t.dataset.gsize){const g=+t.dataset.gsize;rdGen=rdGenNew(g);rdGenRun(rdGen);rdRedraw();return}
 if(t.dataset.gw&&rdGen){const id=t.dataset.gw;rdGen.aus.has(id)?rdGen.aus.delete(id):rdGen.aus.add(id);rdGenRun(rdGen);rdRedraw(true);return}
 if(t.dataset.gmix!=null&&rdGen){rdGen.mix=1+Math.floor(Math.random()*1e9);rdGenRun(rdGen);rdRedraw();return}
 if(t.dataset.gsave!=null)return rdSaveGen(t);
 if(t.dataset.tedit){rdEdit=rdEdit===+t.dataset.tedit?0:+t.dataset.tedit;rdRedraw();return}
 if(t.dataset.tdel){if(!t.classList.contains("arm")){t.classList.add("arm");rdMsg(T("Click × again to delete the team."));return}
  t.disabled=true;const {error}=await sb.from("raid_teams").delete().eq("id",+t.dataset.tdel);t.disabled=false;
  if(error){rdMsg(T("That did not work: ")+error.message);return}await rdLoad(true);rdRedraw();rdMsg(T("Team deleted."));return}
 if(t.dataset.gdel){if(!t.classList.contains("arm")){t.classList.add("arm");t.textContent=T("Really delete?");return}
  t.disabled=true;const {error}=await sb.from("raid_guides").delete().eq("id",+t.dataset.gdel);t.disabled=false;
  if(error){rdMsg(T("That did not work: ")+error.message);return}await rdLoad(true);rdPend=T("Guide deleted.");location.hash="#raids/guides";return}
 if(t.dataset.kd)return rdKDel(t)}
// Platz ändern: im Vorschlag (g<Team>|<Platz>) direkt, bei gespeicherten Teams (t<id>|<Platz>) in der Datenbank
async function rdChange(e){const el=e.target;
 if(el.dataset.ed){const [k,i]=el.dataset.ed.split("|"),u=el.value||null;
  if(k[0]==="g"&&rdGen){const s=rdGen.teams[+k.slice(1)][+i];s.u=u;s.p=u?((rdRollen.get(u)||[]).find(x=>x.r===s.r)||{}).p||"":"";rdRedraw();return}
  if(k[0]==="t"){const tm=rdTeams.find(x=>x.id===+k.slice(1));if(!tm)return;const pl=tm.plaetze.map(x=>({...x})),s=pl[+i];s.u=u;s.p=u?((rdRollen.get(u)||[]).find(x=>x.r===s.r)||{}).p||"":"";
   el.disabled=true;const {error}=await sb.from("raid_teams").update({plaetze:pl}).eq("id",tm.id);el.disabled=false;
   if(error){rdMsg(T("Saving failed: ")+error.message);return}tm.plaetze=pl;rdMsg(T("Saved."));rdRedraw();return}}
 rdInput(e)}
function rdInput(e){const el=e.target;
 if(rdGen&&(el.dataset.gc||el.dataset.gn!=null)){if(e.type!=="change")return;if(el.dataset.gc)rdGen.comp[el.dataset.gc]=Math.max(0,Math.min(10,+el.value||0));else rdGen.n=Math.max(0,Math.min(20,+el.value||0));rdGenRun(rdGen);rdRedraw();return}
 if(rdGen&&el.dataset.gswap!=null){if(e.type!=="change")return;rdGen.swap=el.checked;if(rdGen.mix){rdGenRun(rdGen);rdRedraw()}return}
 if(el.id==="rd-gv")rdVidHint()}
function rdSubmit(e){const f=e.target;if(f.id==="rd-gf"){e.preventDefault();rdSaveGuide(f)}else if(f.id==="rd-kf"){e.preventDefault();rdKSend()}}
// Neu zeichnen ohne Sprung (nach Aktionen und Live-Updates); offene Formulare bleiben unberührt
function rdRedraw(keepWho){if($("v-raids").classList.contains("hide")||rdForm)return;const y=scrollY,who=keepWho||document.querySelector(".rd-who")?.open;
 if(/^guide\/\d+$/.test(rdSub)){const ta=$("rd-kt"),v=ta?ta.value:"",foc=document.activeElement===ta;rdGuideView(+rdSub.slice(6),true);const n=$("rd-kt");if(n){n.value=v;if(foc)n.focus({preventScroll:true})}}
 else if(rdSub===""&&$("rd-all")){rdRosterTbl();return}
 else rdDraw();
 if(who){const d=document.querySelector(".rd-who");if(d)d.open=true}
 scrollTo(0,y)}
// ===== Guides =====
function rdGuideList(){const B=$("rd-body");
 B.innerHTML=`<p class="meta rd-intro">${T("How to beat each boss: a video and a written explanation. Questions go in the comments below each guide.")}</p>
${rdGuides.length?`<div class="rd-gl">${rdGuides.map(g=>{const v=parseVid(g.video),n=rdKomCnt[g.id]||0;
 return `<a class="card rd-gt" href="#raids/guide/${g.id}"><b>${esc(g.boss)}</b><span class="small">${v?"🎬 "+esc(vidName(v))+" · ":""}${T("by {0}",esc(g.autor||"?"))} · ${new Date(g.geaendert_am).toLocaleDateString(LOC,{dateStyle:"medium"})}</span><span class="small">${TALK_SVG}${n}</span></a>`}).join("")}</div>`
 :`<div class="card empty"><p class="meta">${T("No guides yet.")}</p>${rdPlaner?`<a class="btn pri" href="#raids/guide-neu">${T("+ Write guide")}</a>`:""}</div>`}`}
function rdGuideView(id,keep){const B=$("rd-body"),g=rdGuides.find(x=>x.id===id);
 if(!g){B.innerHTML=`<p class="meta">${T("Guide not found.")} <a href="#raids/guides">${T("All guides")}</a></p>`;return}
 const v=parseVid(g.video);
 B.innerHTML=`<article class="card rd-gv"><p class="small"><a href="#raids/guides">← ${T("All guides")}</a></p>
<h2>${esc(g.boss)}</h2><p class="meta">${T("by {0}",mpN(g.user_id,g.autor||"?"))} · ${T("updated {0}",new Date(g.geaendert_am).toLocaleDateString(LOC,{dateStyle:"medium"}))}</p>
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
 const sugg=[];
 return `<form class="card rd-f" id="rd-gf" data-id="${g?g.id:""}" autocomplete="off"><h2>${g?T("Edit guide"):T("Write guide")}</h2>
<div><label for="rd-gb">${T("Boss")}</label><input id="rd-gb" maxlength="80" required list="rd-gbl" value="${esc(g?g.boss:"")}" placeholder="${esc(T("Name of the boss"))}"><datalist id="rd-gbl">${sugg.map(b=>`<option value="${esc(b)}">`).join("")}</datalist></div>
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
// ===== Eigene Raid-Rollen (Reiter Rollen und Einstellungen → Raid-Rollen) =====
// Einträge aus Rolle + Martial Path (SQL-Update 44, Spalte eintraege). Erster Eintrag = Main, weitere = Alternativen (Update 53). Ältere Zeilen ohne eintraege: nur Rollen.
const rdEin=x=>{const e=Array.isArray(x.eintraege)&&x.eintraege.length?x.eintraege:(x.rollen||[]).map(r=>({r,p:""}));return e.filter(y=>y&&RD_ROLES.some(([k])=>k===y.r)).map(y=>({r:y.r,p:String(y.p||"")}))};
let rdMy=null;
function rdRolesDraw(id){const box=$(id||"rd-roles");if(!box||!user)return;
 const row=(x,i)=>`<div class="rd-rr rd-${x.r}${i?"":" main"}"><span class="rd-rk">${rdRI(x.r)} ${i?T("Alternative"):"★ "+T("Main")}</span><select data-ri="${i}" data-f="r" aria-label="${esc(T("Role"))}">${RD_ROLES.map(([k,l,ic])=>`<option value="${k}"${k===x.r?" selected":""}>${esc(T(l))}</option>`).join("")}</select><select data-ri="${i}" data-f="p" aria-label="${esc(T("Martial Path"))}"><option value="">${T("Choose path …")}</option>${PATHS.map(p=>opt(p,p,p===x.p)).join("")}</select>${rdRangeH(x.p)||"<span></span>"}${i?`<button type="button" class="btn sm rd-mk" data-rmain="${i}" title="${esc(T("Make this my main role"))}">★</button>`:"<span></span>"}<button type="button" class="rd-x" data-rx="${i}" title="${esc(T("Remove"))}" aria-label="${esc(T("Remove"))}">×</button></div>`;
 const draw=()=>{if(!rdMy)rdMy=(rdRollen.get(user.id)||[]).map(x=>({...x}));
  box.innerHTML=`${rdMy.length?`<div class="rd-rl">${rdMy.map(row).join("")}</div>`:`<p class="small">${T("No roles yet. Start with the role you mainly play.")}</p>`}
<button type="button" class="btn sm" data-radd${rdMy.length>=12?" disabled":""}>${rdMy.length?T("+ Add alternative"):T("+ Add main role")}</button><p class="small set-hint" data-rm aria-live="polite"></p>`};
 rdMy=null;draw();if(!rdOk)rdLoad().then(()=>{if(!box.contains(document.activeElement)){rdMy=null;draw()}});
 const msg=t=>{const m=box.querySelector("[data-rm]");if(m)m.textContent=t};
 const save=async()=>{const e=rdMy.map(x=>({r:x.r,p:x.p})),rollen=[...new Set(e.map(x=>x.r))];msg(T("Saving …"));
  // Erst ändern, sonst neu anlegen (Spalte user_id ist nicht änderbar, daher kein upsert)
  const geaendert_am=new Date().toISOString();let {data,error}=await sb.from("raid_rollen").update({rollen,eintraege:e,geaendert_am}).eq("user_id",user.id).select("user_id");
  if(!error&&!data?.length)({error}=await sb.from("raid_rollen").insert({user_id:user.id,rollen,eintraege:e}));
  if(error){msg(T("Saving failed: ")+error.message);return}
  if(e.length)rdRollen.set(user.id,e.map(x=>({...x})));else rdRollen.delete(user.id);msg(T("Saved."));rdRosterTbl()};
 box._rd={draw,save,msg};
 if(!box.dataset.ok){box.dataset.ok=1;
  box.addEventListener("change",e=>{const t=e.target;if(!t.matches("[data-ri]"))return;e.stopPropagation();rdMy[+t.dataset.ri][t.dataset.f]=t.value;box._rd.draw();box.querySelector(`[data-ri="${t.dataset.ri}"][data-f="${t.dataset.f}"]`)?.focus();box._rd.save()});
  box.addEventListener("click",e=>{const t=e.target.closest("button");if(!t)return;e.stopPropagation();const R=box._rd;
   if(t.dataset.radd!=null){const used=new Set(rdMy.map(x=>x.r));rdMy.push({r:(RD_ROLES.find(([k])=>!used.has(k))||RD_ROLES[3])[0],p:""});R.draw();box.querySelector(`[data-ri="${rdMy.length-1}"][data-f="p"]`)?.focus();R.save();return}
   if(t.dataset.rmain!=null){const [x]=rdMy.splice(+t.dataset.rmain,1);rdMy.unshift(x);R.draw();R.save();return}
   if(t.dataset.rx!=null){rdMy.splice(+t.dataset.rx,1);R.draw();R.save()}})}}
// Live-Updates (live.js): Daten neu laden, offene Ansicht still neu zeichnen
async function rdLive(){if(!rdOk)return;await rdLoad(true);rdRedraw()}
