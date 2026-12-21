// profil.js: Mini-Profile. Klick auf einen Namen (Builds, Feedback, Kommentare, Videos, Wünsche, Onlineliste) öffnet ein kleines Profil
// mit Zahlen und Abzeichen; neben Namen steht das wichtigste Abzeichen klein. Nur Anerkennung: keine Punkte, keine Rangliste.
// Daten: RPC mitglieder_profile (SQL-Update 38, Spalte daten ab Update 54), einmal nach dem Login und beim Öffnen eines Profils (höchstens alle 30 s) neu geladen.
let mpData=null,mpAt=0,mpReq=null;
// Reihenfolge = welches Abzeichen klein neben dem Namen steht (erstes verdientes). grp: von gestuften Abzeichen zählt nur das höchste.
const MPB=[
 {k:"b10",grp:"b",e:"🏯",n:"Master builder",d:"Shared 10 builds",ok:s=>s.builds>=10},
 {k:"d5",grp:"d",e:"📜",n:"Chronicler",d:"Helped 5 times with missing game data",ok:s=>s.daten>=5},
 {k:"wu",e:"🎁",n:"Wish granter",d:"Made a build another member wished for",ok:s=>s.wuensche_erfuellt>=1},
 {k:"fb",e:"🧩",n:"Co-creator",d:"Feedback that has been done",ok:s=>s.erledigt>=1},
 {k:"b5",grp:"b",e:"⚒️",n:"Builder",d:"Shared 5 builds",ok:s=>s.builds>=5},
 {k:"d1",grp:"d",e:"🔎",n:"Tracker",d:"Helped with missing game data (names or icons)",ok:s=>s.daten>=1},
 {k:"hz",e:"💖",n:"Heart magnet",d:"Received 5 hearts or stars from others",ok:s=>s.herzen>=5},
 {k:"b1",grp:"b",e:"🛠️",n:"First build",d:"Shared a build",ok:s=>s.builds>=1},
 {k:"vid",e:"🎬",n:"Filmmaker",d:"Shared a video",ok:s=>s.videos>=1},
 {k:"idee",e:"💡",n:"Idea giver",d:"Wrote feedback",ok:s=>s.feedbacks>=1},
 {k:"chat",e:"💬",n:"Chatty",d:"Wrote 10 comments",ok:s=>s.kommentare>=10}];
const mpGet=id=>mpData&&id?mpData.get(id):null;
// Verdiente Abzeichen (gestufte nur die höchste Stufe)
function mpEarned(s){if(!s)return [];const g=new Set();return MPB.filter(b=>{if(!b.ok(s)||(b.grp&&g.has(b.grp)))return false;if(b.grp)g.add(b.grp);return true})}
async function mpLoad(force){
 if(!sb||!member)return mpData;if(!force&&mpData&&Date.now()-mpAt<30000)return mpData;if(mpReq)return mpReq;
 mpReq=(async()=>{const {data,error}=await sb.rpc("mitglieder_profile");mpReq=null;if(error){console.warn("Profile:",error.message);return mpData}
  mpData=new Map((data||[]).map(r=>[r.user_id,r]));mpAt=Date.now();mpFill();return mpData})();
 return mpReq}
// Angezeigtes Abzeichen: das selbst gewählte (Spalte abzeichen, SQL-Update 39), wenn es (noch) verdient ist, sonst das wichtigste.
// Bei gestuften zählt die Gruppe: wer „First build“ wählt und inzwischen 5 hat, zeigt „Builder“.
function mpShown(s){const e=mpEarned(s),c=s&&s.abzeichen&&MPB.find(b=>b.k===s.abzeichen);
 if(c&&c.ok(s))return c.grp?e.find(b=>b.grp===c.grp):c;return e[0]||null}
const mpBadgeIn=id=>{const b=mpShown(mpGet(id));return b?`<span class="mp-b" title="${esc(T(b.n))}" aria-label="${esc(T(b.n))}">${b.e}</span>`:""};
// Name als Knopf (öffnet das Profil) plus kleines Abzeichen. Ohne Nutzer-ID nur der Name.
function mpN(id,name){const n=esc(name||"?");if(!id)return n;
 return `<span class="mp-n" role="button" tabindex="0" data-mp="${esc(id)}" title="${esc(T("Show profile"))}">${n}</span><span class="mp-bw" data-mpb="${esc(id)}">${mpBadgeIn(id)}</span>`}
// Nach dem Laden: Abzeichen in schon gezeichneten Namen nachtragen
function mpFill(){document.querySelectorAll("[data-mpb]").forEach(el=>{const h=mpBadgeIn(el.dataset.mpb);if(el.innerHTML!==h)el.innerHTML=h})}
let mpPrev=null;
function mpClose(){const el=$("mpdlg");if(!el||el.classList.contains("hide"))return;el.classList.add("hide");el.innerHTML="";mpPrev&&mpPrev.focus&&mpPrev.focus();mpPrev=null}
async function mpOpen(id,name){
 const el=$("mpdlg");if(!el||!id)return;if(el.classList.contains("hide"))mpPrev=document.activeElement;
 mpDraw(id,name);el.classList.remove("hide");el.querySelector(".mp-x")?.focus();
 await mpLoad();if(!el.classList.contains("hide")&&el.dataset.id===id)mpDraw(id,name)}
function mpDraw(id,name){
 const el=$("mpdlg"),s=mpGet(id),nm=s?.name||name||T("Member"),me=user&&id===user.id;el.dataset.id=id;
 const st=s?[["builds","Builds"],["feedbacks","Feedback"],["kommentare","Comments"],["videos","Videos"],["wuensche_erfuellt","Wishes fulfilled"],["herzen","Hearts received"]]
  .map(([k,l])=>`<div class="mp-s${s[k]?"":" z"}"><b>${s[k]||0}</b><span>${esc(T(l))}</span></div>`).join(""):"";
 const got=mpEarned(s),gk=new Set(got.map(b=>b.k)),grp=new Set(got.filter(b=>b.grp).map(b=>b.grp));
 // Eigenes Profil: noch offene Abzeichen blass als Anregung (bei gestuften nur die nächste Stufe)
 const open=me&&s?MPB.slice().reverse().filter(b=>!gk.has(b.k)&&!b.ok(s)).filter((b,i,a)=>!b.grp||a.findIndex(x=>x.grp===b.grp)===i):[];
 // Eigenes Profil: verdiente Abzeichen sind Knöpfe, ein Klick wählt das Abzeichen neben dem Namen
 const sh=mpShown(s),pick=me&&got.length>1;
 const bd=b=>{const on=gk.has(b.k),sel=on&&sh&&sh.k===b.k,p=pick&&on;
  return `<li class="mp-a${on?"":" off"}${sel?" sel":""}${p?" pk":""}"${p?` role="button" tabindex="0" data-mpk="${esc(b.k)}" aria-pressed="${sel}" title="${esc(T("Show next to my name"))}"`:""}><span class="mp-ae" aria-hidden="true">${b.e}</span><span><b>${esc(T(b.n))}</b><span class="small">${esc(T(b.d))}</span></span>${sel&&got.length>1?`<span class="mp-sel">${T("Shown")}</span>`:""}</li>`};
 const bl=user&&builds.filter(b=>b.owner===id&&b.quelle!=="import"&&!b.entwurf).sort((a,b)=>a.titel.localeCompare(b.titel))||[];
 el.innerHTML=`<div class="mp-box" role="document"><button type="button" class="mp-x" aria-label="${esc(T("Close"))}">×</button>
<div class="mp-hd"><span class="av">${esc(String(nm).slice(0,1).toUpperCase())}</span><div><h3 id="mpdlg-h">${esc(nm)}${me?` <span class="small">(${T("you")})</span>`:""}</h3>${s?.seit?`<span class="small">${T("Member since {0}",new Date(s.seit).toLocaleDateString(LOC,{dateStyle:"medium"}))}</span>`:""}</div></div>
${s?`<div class="mp-st">${st}</div>`:`<p class="small">${mpData?T("No profile found."):T("Loading …")}</p>`}
${s?`<h4>${T("Badges")}</h4>${got.length?`${pick?`<p class="small mp-hint">${T("Tap a badge to show it next to your name.")}${s.abzeichen?` <button type="button" class="mp-auto">${T("Automatic")}</button>`:""}</p>`:""}<ul class="mp-al">${got.map(bd).join("")}</ul><p class="small mp-err" role="alert"></p>`:`<p class="small">${me?T("No badges yet. Share a build or write feedback to earn your first one."):T("No badges yet.")}</p>`}`:""}
${open.length?`<details class="mp-op"><summary>${T("Still open ({0})",open.length)}</summary><ul class="mp-al">${open.map(bd).join("")}</ul></details>`:""}
${bl.length?`<h4>${T("Builds")}</h4><ul class="mp-bl">${bl.map(b=>`<li><a href="#build-${esc(b.id)}">${mpPath(b)}${esc(b.titel)}</a></li>`).join("")}</ul>`:""}
<p class="small mp-th">${T("Thank you for everything you contribute to the guild!")}</p></div>`;
 el.querySelector(".mp-x").onclick=mpClose;
 if(pick){el.querySelectorAll("[data-mpk]").forEach(li=>{li.onclick=()=>mpPick(id,name,li.dataset.mpk);li.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();li.click()}}});
  const a=el.querySelector(".mp-auto");if(a)a.onclick=()=>mpPick(id,name,null)}}
// Eigenes Abzeichen wählen (null = automatisch); danach Namen überall neu zeichnen
async function mpPick(id,name,k){const s=mpGet(id);if(!s||!user||id!==user.id||(s.abzeichen||null)===k)return;
 const {error}=await sb.rpc("abzeichen_setzen",{k});const el=$("mpdlg");
 if(error){const m=el.querySelector(".mp-err");if(m)m.textContent=T("Saving failed: ")+error.message;return}
 s.abzeichen=k;mpFill();if(!el.classList.contains("hide")&&el.dataset.id===id){mpDraw(id,name);(el.querySelector(`[data-mpk="${k}"]`)||el.querySelector(".mp-x"))?.focus()}}
// Klick auf Namen: Capture-Phase, damit umgebende Karten (Links, Wünsche) nicht mit auslösen
const mpHit=e=>{const t=e.target.closest&&e.target.closest("[data-mp]");if(!t)return;e.preventDefault();e.stopPropagation();mpOpen(t.dataset.mp,t.textContent)};
document.addEventListener("click",e=>{const el=$("mpdlg");if(el&&e.target===el){mpClose();return}if(el&&!el.classList.contains("hide")&&e.target.closest&&e.target.closest("#mpdlg a"))mpClose();mpHit(e)},true);
document.addEventListener("keydown",e=>{const d=$("mpdlg");if(e.key==="Escape"&&d&&!d.classList.contains("hide")){e.preventDefault();e.stopPropagation();mpClose();return}if((e.key==="Enter"||e.key===" ")&&e.target.dataset?.mp)mpHit(e)},true);
// Path-Symbol(e) vor dem Build-Namen in der Profil-Liste (Farbe wie auf der Build-Karte, gemischt mit zwei Farben)
const mpPath=b=>{const ps=bPaths(b);if(!ps.length)return "";const c=ps.map(p=>PCOL[p.split(" - ")[0]]||"#6a6a6a"),ic=ps.map(p=>ico("path:"+p)||ico("path:"+p.split(" - ")[0])).join("");return ic?`<span class="pb mp-pb${ps.length>1?" pmx":""}" style="--pc:${c[0]}${ps.length>1?`;--pc2:${c[1]}`:""}" title="${esc(pathsTxt(b))}">${ic}</span>`:""};
