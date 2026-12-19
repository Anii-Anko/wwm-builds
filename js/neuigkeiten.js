// neuigkeiten.js: Seite „News“ (#news), ein Log zum Nachsehen, was sich auf der Seite tut.
// Einträge aus Tabelle aktivitaet (SQL-Update 40, Trigger auf Builds, Feedback, Videos, Wünschen, Kommentaren) plus Seiten-Updates
// (gemergte Pull Requests in den Branch website, öffentliche GitHub-API, 5 Minuten im Browser zwischengespeichert; PRs mit Label „intern“ erscheinen nicht).
// Zähler in der Navigation: Einträge anderer seit dem letzten Besuch der Seite (localStorage wwm-nw-seen).
let nwHid=new Set(),nwAdm=false,nwData=null,nwGh=[],nwAt=0,nwErr="",nwF="",nwMax=60,nwPrev=0;
const NW_SEEN="wwm-nw-seen",NW_GH="wwm-nw-gh3",NW_REPO="Anii-Anko/wwm-builds";
const NW_ART=[["","All"],["build","Builds"],["feedback","Feedback"],["video","Videos"],["wunsch","Wishes"],["raid","Raids"],["guide","Guides"],["kommentar","Comments"],["seite","Site updates"]];
const NW_TAG={build:"Build",feedback:"Feedback",video:"Video",wunsch:"Wish",raid:"Raid",guide:"Raid guide",kommentar:"Comment",seite:"Site"};
function nwSeen(){try{const v=+localStorage.getItem(NW_SEEN);if(v)return v;const s=Date.now()-3*864e5;localStorage.setItem(NW_SEEN,s);return s}catch(e){return Date.now()}}
// Seiten-Updates: gemergte PRs in den Branch website
async function nwLoadGh(){try{const c=JSON.parse(localStorage.getItem(NW_GH)||"null");if(c&&Date.now()-c.t<3e5){nwGh=c.d;return}}catch(e){}
 try{const r=await fetch(`https://api.github.com/repos/${NW_REPO}/pulls?state=closed&base=website&sort=updated&direction=desc&per_page=50`,{headers:{Accept:"application/vnd.github+json"}});if(!r.ok)return;
  const d=(await r.json()).filter(p=>p.merged_at&&!(p.labels||[]).some(l=>l.name==="intern")).map(p=>({id:"gh"+p.number,zeit:p.merged_at,art:"seite",aktion:"neu",titel:String(p.title||""),ref:p.html_url}));
  nwGh=d;try{localStorage.setItem(NW_GH,JSON.stringify({t:Date.now(),d}))}catch(e){}}catch(e){}}
async function nwLoad(force){if(!sb||!user||!member)return;if(nwData&&!force&&Date.now()-nwAt<60000){nwBadge();return}
 const [{data,error},hd,adm]=await Promise.all([sb.from("aktivitaet").select("*").order("zeit",{ascending:false}).limit(400),sb.from("news_versteckt").select("schluessel"),sb.rpc("ist_admin"),nwLoadGh()]);
 if(!hd.error)nwHid=new Set((hd.data||[]).map(r=>r.schluessel));nwAdm=!!adm.data;
 nwErr=error?error.message:"";nwData=error?[]:data||[];nwAt=Date.now();nwBadge()}
const nwAll=()=>[...(nwData||[]).filter(x=>rdOn()||!rdNwHide(x)),...nwGh.filter(x=>!nwHid.has(x.id))].sort((a,b)=>new Date(b.zeit)-new Date(a.zeit));
const nwNew=(x,s)=>new Date(x.zeit).getTime()>s&&!(user&&x.user_id===user.id);
function nwBadge(){const el=$("nw-n");if(!el)return;const s=nwSeen(),n=nwData?nwAll().filter(x=>nwNew(x,s)).length:0;
 el.textContent=n>99?"99+":String(n);el.classList.toggle("hide",!n);el.title=T("{0} new",n)+" "+T("since your last visit")}
// Seiten-Update: passenden Bereich der Seite aus dem PR-Titel raten (kein Link zu GitHub); ohne Treffer nur Text
const NW_PG=[[/profil|abzeichen/i,""],[/news|neuigkeit/i,"#news"],[/feedback/i,"#feedback/liste"],[/video/i,"#videos"],[/meine rotation|my rotation/i,"#trainer/rotationen"],[/trainer/i,"#trainer"],[/lexikon|lexicon/i,"#lexikon"],[/rotation/i,"#trainer/rotationen"],[/einstellung|tasten|controller|gamepad/i,"#einstellungen"],[/anleitung/i,"#anleitung"],[/wunsch|wünsche|build|cheatsheet/i,"#builds"]];
const nwPage=t=>(NW_PG.find(([r])=>r.test(t||""))||[])[1]||"";
const nwQ=s=>`„${esc(s)}“`;
const nwSnip=s=>{s=String(s||"").replace(/\s+/g," ").trim();return s?`<p class="nw-s">${esc(s.length>140?s.slice(0,140)+"…":s)}</p>`:""};
// Satz je Eintrag; Namen als Mini-Profil-Link (profil.js), Ziele verlinkt, solange es sie noch gibt
function nwLine(x){const w=mpN(x.user_id,x.wer||"?"),del=x.aktion==="geloescht";
 const bl=(id,t)=>!del&&all().some(b=>b.id===id)?`<a href="#build-${esc(id)}">${nwQ(t)}</a>`:nwQ(t);
 const pa=p=>`<b>${esc(GT(String(p||"").split(" - ")[0]))}</b>`;
 if(x.art==="seite"){const r=nwPage(x.titel);return [T("Site update: {0}",r?`<a href="${r}">${esc(x.titel)}</a>`:esc(x.titel)),""]}
 if(x.art==="build"){const k={neu:"{0} added the build {1}",geaendert:"{0} updated the build {1}",geloescht:"{0} deleted the build {1}"}[x.aktion]||"{0} updated the build {1}";
  return [T(k,w,bl(x.ref,x.titel))+(x.info?` <span class="nw-p">${pa(x.info)}</span>`:""),""]}
 if(x.art==="feedback"){const kat=esc(T(FBKL[x.titel]||x.titel||""));
  if(x.aktion==="status"){const i=x.info.indexOf("|"),st=i<0?x.info:x.info.slice(0,i),tx=i<0?"":x.info.slice(i+1);
   return [T("{0} set a feedback to {1}",w,`<a href="#feedback/liste" class="nw-st nw-st-${esc(st.replace(/\s+/g,"-"))}">${esc(T(FBSTL[st]||st))}</a>`)+` <span class="small">(${kat})</span>`,nwSnip(tx)]}
  if(del)return [T("{0} deleted a feedback",w)+` <span class="small">(${kat})</span>`,nwSnip(x.info)];
  return [T("{0} wrote {1}",w,`<a href="#feedback/liste">${T("feedback")}</a>`)+` <span class="small">(${kat})</span>`,nwSnip(x.info)]}
 if(x.art==="video"){const l=del?nwQ(x.titel):`<a href="#videos/${esc(x.ref)}">${nwQ(x.titel)}</a>`;return [T(del?"{0} removed the video {1}":"{0} shared the video {1}",w,l),""]}
 if(x.art==="wunsch"){if(x.aktion==="erfuellt")return [T("{0} fulfilled the wish for {1}: {2}",w,pa(x.titel),bl(x.ref,x.info)),""];
  return [T("{0} wished for a build for {1}",w,`<a href="#builds" data-nw-wish="1">${pa(x.titel)}</a>`),nwSnip(x.info)]}
 if(x.art==="raid"){const t=x.info&&!isNaN(new Date(x.info))?rdWhen(x.info):"";return [T("{0} planned a raid: {1}",w,`<a href="#raids/raid/${esc(x.ref)}">${nwQ(x.titel)}</a>`)+(t?` <span class="small">${esc(t)}</span>`:""),""]}
 if(x.art==="guide")return [T(x.aktion==="geaendert"?"{0} updated the raid guide {1}":"{0} wrote the raid guide {1}",w,`<a href="#raids/guide/${esc(x.ref)}">${nwQ(x.titel)}</a>`),""];
 if(x.art==="kommentar"){const r=String(x.ref||"");
  if(r[0]==="g")return [T("{0} commented on the raid guide {1}",w,`<a href="#raids/guide/${esc(r.slice(1))}">${nwQ(x.titel)}</a>`),nwSnip(x.info)];
  if(r[0]==="v")return [T("{0} commented on the video {1}",w,`<a href="#videos/${esc(r.slice(1))}">${nwQ(x.titel)}</a>`),nwSnip(x.info)];
  return [T("{0} commented on a {1}",w,`<a href="#feedback/liste">${T("feedback")}</a>`)+(x.titel?` <span class="small">${nwQ(x.titel.length>60?x.titel.slice(0,60)+"…":x.titel)}</span>`:""),nwSnip(x.info)]}
 return [esc(x.titel),""]}
function nwDay(d){const t=new Date();t.setHours(0,0,0,0);const x=new Date(d);x.setHours(0,0,0,0);const n=Math.round((t-x)/864e5);
 return n===0?T("Today"):n===1?T("Yesterday"):new Date(d).toLocaleDateString(LOC,{weekday:"long",day:"numeric",month:"long",year:x.getFullYear()===t.getFullYear()?undefined:"numeric"})}
function nwDraw(){const L=$("nw-list");if(!L)return;
 document.querySelectorAll("#nw-f [data-nf]").forEach(b=>{const on=b.dataset.nf===nwF;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)});
 if(nwErr){L.innerHTML=`<p class="small">${T("Could not load news: ")}${esc(nwErr)}</p>`;return}
 if(!nwData){L.innerHTML=`<p class="small">${T("Loading …")}</p>`;return}
 const xs=nwAll().filter(x=>!nwF||x.art===nwF);
 if(!xs.length){L.innerHTML=`<p class="small">${T("Nothing here yet.")}</p>`;return}
 let h="",day="";
 for(const x of xs.slice(0,nwMax)){const d=nwDay(x.zeit);if(d!==day){h+=`<h3 class="nw-d">${esc(d)}</h3>`;day=d}
  const [l,s]=nwLine(x),nw=nwNew(x,nwPrev);
  h+=`<div class="nw-i nw-${x.art}${nw?" nw-new":""}"><span class="nw-tag">${esc(T(NW_TAG[x.art]||x.art))}</span><div class="nw-b"><div>${l}</div>${s}</div><span class="nw-r"><time datetime="${esc(x.zeit)}" title="${esc(new Date(x.zeit).toLocaleString(LOC))}">${new Date(x.zeit).toLocaleTimeString(LOC,{hour:"2-digit",minute:"2-digit"})}</time>${nwAdm?`<button type="button" class="vg-kd nw-del" data-nd="${esc(String(x.id))}" title="${esc(T("Delete entry (admin)"))}" aria-label="${esc(T("Delete entry (admin)"))}">${BIN_SVG}</button>`:""}</span></div>`}
 if(xs.length>nwMax)h+=`<button type="button" class="btn nw-more" id="nw-more">${T("Show more")} (${xs.length-nwMax})</button>`;
 L.innerHTML=h;mpFill()}
async function renderNews(){const v=$("v-news");
 if(!v.dataset.ok){v.dataset.ok=1;
  v.innerHTML=`<div class="pghead"><h1>${T("News")}</h1></div><p class="meta">${T("What is happening on the site: new and updated builds, feedback, videos, wishes, raids, guides, comments and site updates.")}</p>
<div class="seg nw-f" id="nw-f" role="toolbar" aria-label="${esc(T("Filter"))}">${NW_ART.filter(([k])=>rdOn()||(k!=="raid"&&k!=="guide")).map(([k,l])=>`<button type="button" data-nf="${k}" aria-pressed="false">${esc(T(l))}</button>`).join("")}</div>
<div id="nw-list" class="nw-list"></div>`;
  v.addEventListener("click",e=>{const f=e.target.closest("[data-nf]");if(f){nwF=f.dataset.nf;nwMax=60;nwDraw();return}
   const d=e.target.closest("[data-nd]");if(d){nwDel(d);return}
   if(e.target.closest("#nw-more")){nwMax+=60;nwDraw();return}
   if(e.target.closest("[data-nw-wish]")){favTab=false;wishTab=true;sessionStorage.setItem("wwm-fav-tab","w");favUi()}})}
 nwPrev=nwSeen();nwDraw();await nwLoad(true);nwDraw();
 try{localStorage.setItem(NW_SEEN,Date.now())}catch(e){}nwBadge()}
// Admin: Eintrag löschen (zweimal klicken). Seiten-Updates (gh…) kommen von GitHub und werden in news_versteckt ausgeblendet (SQL-Update 47)
async function nwDel(b){if(!b.dataset.arm){document.querySelectorAll("#nw-list .nw-del.arm").forEach(y=>{delete y.dataset.arm;y.classList.remove("arm")});b.dataset.arm=1;b.classList.add("arm");b.title=T("Click again to delete");return}
 const id=b.dataset.nd;b.disabled=true;
 const {error}=id.startsWith("gh")?await sb.from("news_versteckt").insert({schluessel:id}):await sb.from("aktivitaet").delete().eq("id",+id);
 if(error&&error.code!=="23505"){b.disabled=false;b.title=T("Deleting failed: ")+error.message;return}
 if(id.startsWith("gh"))nwHid.add(id);else nwData=(nwData||[]).filter(x=>String(x.id)!==id);nwDraw();nwBadge()}
const nwVis=()=>!$("v-news").classList.contains("hide");
// Neu laden (live.js ruft das bei neuen Einträgen auf); auf der offenen Seite gilt alles als gelesen
async function nwRefresh(){await nwLoad(true);if(nwVis()){nwDraw();try{localStorage.setItem(NW_SEEN,Date.now())}catch(e){}nwBadge()}}
setInterval(()=>{if(!document.hidden&&user&&member)nwRefresh()},180000);
