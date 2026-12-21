// wuensche.js: Build-Wünsche, eigener Tab „Wünsche“ auf der Builds-Seite. Wer einen Build für einen Martial Path vermisst, wünscht ihn sich (Pfad + optionaler Kommentar).
// Klick auf einen Wunsch öffnet das Build-Formular mit passenden Waffen; beim Speichern wird der Wunsch mit dem neuen Build verknüpft (erfüllt).
// Tabelle build_wuensche (SQL-Update 34, build_id aus 35), Herzchen in build_wunsch_herzen (36), Reservieren (claim_*) über RPC wunsch_claimen (42), Entwurf zum Wunsch (claim_build) über RPC wunsch_entwurf (49). Lesen/Anlegen/Erfüllen: Mitglieder. Löschen: eigene Wünsche, Admins alle (auch per RLS erzwungen).
let bwData=null,bwAt=0,bwErr="",bwForm=false,bwFor=null,bwHz=null;
const bwMine=x=>!!(user&&x&&x.user_id===user.id);
async function bwLoad(force){if(!sb||!user||!member)return;if(bwData&&!force&&Date.now()-bwAt<60000)return;
 const [{data,error},hz]=await Promise.all([sb.from("build_wuensche").select("*").order("erstellt_am",{ascending:false}),sb.from("build_wunsch_herzen").select("wunsch_id,user_id")]);
 if(error){bwErr=error.message;bwData=[];return}
 bwHz=hz.error?null:hz.data||[];
 bwErr="";bwData=data||[];bwAt=Date.now();bwCnt()}
// Zähler im Tab: nur offene Wünsche
function bwCnt(){const el=$("bw-n");if(!el)return;const n=bwData?bwData.filter(x=>!bwDone(x)).length:0;el.textContent=n?String(n):""}
// Herzchen (SQL-Update 36): andere Mitglieder markieren, dass sie den Wunsch auch wollen. Fehlt die Tabelle, bleiben sie aus.
const bwHn=id=>bwHz?bwHz.filter(h=>h.wunsch_id===id).length:0;
const bwHm=id=>!!bwHz&&!!user&&bwHz.some(h=>h.wunsch_id===id&&h.user_id===user.id);
function bwHeart(x,done){if(!bwHz)return"";const n=bwHn(x.id);
 if(bwMine(x)||done)return n||!done?`<span class="fb-like own bw-hz${n?" got":""}" title="${esc(T(done?"Members who also wanted this build":"Members who also want your wish"))}" aria-label="${esc(T("Also wanted by: {0}",n))}">${HEART}<span>${n}</span></span>`:"";
 const on=bwHm(x.id);return `<button type="button" class="fb-like bw-hz${on?" on":""}" data-hz="${x.id}" aria-pressed="${on}" title="${esc(T(on?"Remove heart":"I want this build too"))}" aria-label="${esc(T("Also wanted by: {0}",n))}">${HEART}<span>${n}</span></button>`}
const bwDone=x=>!!(x.build_id&&all().some(b=>b.id===x.build_id));
// Tab umschalten: Filter und Build-Liste aus, Wunschliste an
function bwTabUpd(){$("bw").classList.toggle("hide",!wishTab);$("b-filters").classList.toggle("hide",wishTab);$("list").classList.toggle("hide",wishTab)}
async function renderWishes(force){const w=$("bw");if(!w)return;
 if(!sb||!user||!member){w.innerHTML="";return}
 if(!bwData)w.innerHTML=`<p class="small">${T("Loading …")}</p>`;
 await bwLoad(force);if(wishTab)bwDraw()}
function bwCard(x){const done=bwDone(x),b=done&&all().find(y=>y.id===x.build_id),f=String(x.pfad).split(" - ")[0];
 return `<div class="card bw-i${bwMine(x)?" own":""}${done?" done":""}${PCOL[f]?" pt":""}"${PCOL[f]?` style="--pc:${PCOL[f]}"`:""}${done?"":` role="button" tabindex="0" data-bw="${x.id}" title="${esc(T("Create a build for this wish"))}"`}>
<div class="bw-h"><span class="path">${pathB(x.pfad)}</span>${bwHeart(x,done)}${bwMine(x)||isAdmin?`<button type="button" class="vg-kd bw-d" data-id="${x.id}" title="${esc(T(bwMine(x)?"Delete your wish":"Delete wish (admin)"))}" aria-label="${esc(T("Delete wish"))}">${BIN_SVG}</button>`:""}</div>
${x.kommentar?`<p>${esc(x.kommentar)}</p>`:""}
<span class="small">${T("Wished by {0}",mpN(x.user_id,x.autor))} · ${new Date(x.erstellt_am).toLocaleDateString(LOC,{dateStyle:"medium"})}</span>
${done?`<a class="bw-ok" href="#build-${esc(b.id)}">✓ ${T("Fulfilled")}: ${esc(b.titel)}</a>`:`${bwClaim(x)}<span class="bw-go">${T(bwMyDraft(x)?"Continue draft":"Create build")} →</span>`}</div>`}
// Reservieren („Ich baue das“, SQL-Update 42): zeigt anderen, dass jemand den Build schon plant. Fehlt die Spalte, bleibt es aus.
const bwCm=x=>!!(user&&x.claim_user===user.id);
// Eigener Entwurf zu diesem Wunsch (claim_build, SQL-Update 49): Klick auf die Karte öffnet ihn statt eines neuen Builds
const bwMyDraft=x=>bwCm(x)&&x.claim_build&&all().some(b=>b.id===x.claim_build)?x.claim_build:null;
function bwClaim(x){if(!("claim_user" in x))return"";
 if(!x.claim_user)return `<div class="bw-c"><button type="button" class="btn sm bw-cb" data-cl="${x.id}" data-on="1" title="${esc(T("Reserve this wish so others know you are building it"))}">📌 ${T("I'll build this")}</button></div>`;
 const me=bwCm(x),rel=me||isAdmin?`<button type="button" class="btn sm bw-cb" data-cl="${x.id}" data-on="0" title="${esc(T(me?"Release your reservation":"Release reservation (admin)"))}">${T("Release")}</button>`:"";
 return `<div class="bw-c claimed${me?" me":""}"${x.claim_am?` title="${esc(T("since {0}",new Date(x.claim_am).toLocaleDateString(LOC,{dateStyle:"medium"})))}"`:""}><span class="bw-ct">${x.claim_build?`<span class="bw-hm" aria-hidden="true">🔨</span> ${me?T("You are building this"):T("{0} is building this",mpN(x.claim_user,x.claim_name))}`:`📌 ${me?T("Claimed by you"):T("Claimed by {0}",mpN(x.claim_user,x.claim_name))}`}</span>${rel}</div>`}
function bwDraw(){const w=$("bw");if(!w||!bwData)return;
 const open=bwData.filter(x=>!bwDone(x)).sort((a,b)=>bwHn(b.id)-bwHn(a.id)||new Date(b.erstellt_am)-new Date(a.erstellt_am)),done=bwData.filter(bwDone);
 w.innerHTML=`<div class="bw-top"><p class="meta">${T("Missing a build? Wish for one. Click a wish to create the build for it.")}${bwHz?" "+T("Want one too? Click the heart, the most wanted are on top."):""}</p></div>
${bwForm?`<form class="card bw-f" id="bw-f" autocomplete="off"><div><label for="bw-p">${T("Martial Path")}</label><select id="bw-p" required><option value="">${T("Choose …")}</option>${PATHS.map(p=>opt(p)).join("")}</select></div>
<div class="bw-fk"><label for="bw-k">${T("Comment (optional)")}</label><textarea id="bw-k" rows="2" maxlength="500" placeholder="${esc(T("e.g. for PvP, with Dear Sword, for beginners …"))}"></textarea></div>
<div class="row"><button type="submit" class="btn pri sm" id="bw-s">${T("Add wish")}</button><button type="button" class="btn sm" id="bw-x">${T("Cancel")}</button><span class="small" id="bw-m" aria-live="polite"></span></div></form>`:""}
${bwErr?`<p class="small">${T("Wishes could not be loaded: ")}${esc(bwErr)}</p>`:""}
<p class="small" id="bw-m2" aria-live="polite"></p>
${open.length?`<div class="grid bw-l">${open.map(bwCard).join("")}</div>`:bwErr?"":`<div class="card empty"><h3>${T("No open wishes")}</h3><p class="meta">${T("Every wish has been fulfilled. Missing a build? Add a wish.")}</p></div>`}
${done.length?`<h3 class="bw-dh">${T("Fulfilled")} <small>${done.length}</small></h3><div class="grid bw-l">${done.map(bwCard).join("")}</div>`:""}`;
 bwCnt();
 if(bwForm){$("bw-f").addEventListener("submit",bwSend);$("bw-x").onclick=()=>{bwForm=false;bwDraw()};
  $("bw-k").addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();$("bw-f").requestSubmit()}})}
 w.querySelectorAll("[data-bw]").forEach(c=>{const go=e=>{if(e.target.closest(".bw-d,.bw-hz,.bw-cb,.mp-n,a"))return;bwStart(+c.dataset.bw)};c.onclick=go;c.onkeydown=e=>{if((e.key==="Enter"||e.key===" ")&&e.target===c){e.preventDefault();go(e)}}});
 w.querySelectorAll("button.bw-hz").forEach(b=>b.onclick=async e=>{e.stopPropagation();const id=+b.dataset.hz;if(!user||b.disabled||!bwHz)return;const on=bwHm(id),bak=bwHz.slice();
  const paint=()=>{const m=bwHm(id),n=bwHn(id);b.classList.toggle("on",m);b.setAttribute("aria-pressed",m);b.title=T(m?"Remove heart":"I want this build too");b.setAttribute("aria-label",T("Also wanted by: {0}",n));b.querySelector("span").textContent=n};
  bwHz=on?bwHz.filter(h=>!(h.wunsch_id===id&&h.user_id===user.id)):[...bwHz,{wunsch_id:id,user_id:user.id}];paint();b.disabled=true;
  const {error}=on?await sb.from("build_wunsch_herzen").delete().eq("wunsch_id",id).eq("user_id",user.id):await sb.from("build_wunsch_herzen").insert({wunsch_id:id});
  b.disabled=false;if(error){bwHz=bak;paint();$("bw-m2").textContent=T("Heart failed: ")+error.message}});
 w.querySelectorAll(".bw-cb").forEach(b=>b.onclick=async e=>{e.stopPropagation();if(b.disabled)return;b.disabled=true;const id=+b.dataset.cl,on=b.dataset.on==="1";
  const {data,error}=await sb.rpc("wunsch_claimen",{p_id:id,p_an:on});
  if(error){b.disabled=false;$("bw-m2").textContent=T("Reservation failed: ")+error.message;bwLoad(true).then(bwDraw);return}
  const y=bwData.find(z=>z.id===id);if(y&&data)Object.assign(y,data);bwDraw();$("bw-m2").textContent=T(on?"Reserved. Others now see that you are building it.":"Reservation released.")});
 w.querySelectorAll(".bw-d").forEach(b=>b.onclick=async e=>{e.stopPropagation();
  if(!b.dataset.arm){w.querySelectorAll(".bw-d").forEach(y=>{delete y.dataset.arm;y.classList.remove("arm")});b.dataset.arm=1;b.classList.add("arm");$("bw-m2").textContent=T("Click the bin again to delete the wish.");return}
  b.disabled=true;const id=+b.dataset.id;const {data:del,error}=await sb.from("build_wuensche").delete().eq("id",id).select("id");
  if(error||!del?.length){b.disabled=false;$("bw-m2").textContent=T("Delete failed: ")+(error?.message||T("not allowed"));return}
  bwData=bwData.filter(x=>x.id!==id);if(bwHz)bwHz=bwHz.filter(h=>h.wunsch_id!==id);bwDraw();$("bw-m2").textContent=T("Wish deleted.")})}
async function bwSend(e){e.preventDefault();const p=$("bw-p").value,k=$("bw-k").value.trim();
 if(!p){$("bw-m").textContent=T("Please choose a Martial Path.");return}
 $("bw-s").disabled=true;$("bw-m").textContent="";
 const {data,error}=await sb.from("build_wuensche").insert({pfad:p,kommentar:k}).select().single();
 if(error){$("bw-s").disabled=false;$("bw-m").textContent=T("Sending failed: ")+error.message;return}
 bwData=[data,...(bwData||[])];bwForm=false;bwDraw();$("bw-m2").textContent=T("Wish added.")}
// Header-Button: in den Wünsche-Tab wechseln und Formular öffnen
function bwOpenForm(){bwForm=true;favTab=false;wishTab=true;sessionStorage.setItem("wwm-fav-tab","w");favUi();
 if(location.hash!=="#builds"&&location.hash!==""){location.hash="builds"}else renderList();
 setTimeout(()=>$("bw-p")?.focus(),50)}
$("bw-add").addEventListener("click",bwOpenForm);
// Wunsch → neues Build-Formular (Pfad über die zwei Waffen des Pfads vorbelegt)
function bwStart(id){const x=bwData?.find(y=>y.id===id);if(!x)return;
 const d=bwMyDraft(x);if(d){location.hash="build-"+d;return}
 editId=null;formFor=undefined;location.hash="neu";bwFor={...x,filled:false}}
function bwPrefill(){const n=$("n-bw");if(!n)return;
 if(!bwFor||editId){n.classList.add("hide");n.innerHTML="";return}
 if(!bwFor.filled){bwFor.filled=true;const ws=(G.paths.find(p=>p[0]===bwFor.pfad)||[])[1]||[];
  if(ws[0]&&ws[1]){$("n-w1").value=ws[0];$("n-w2").value=ws[1];$("n-w1").dispatchEvent(new Event("change"))}}
 n.innerHTML=`<span>${T("Build for the wish of {0}",esc(bwFor.autor||"?"))}: <span class="path">${pathB(bwFor.pfad)}</span>${bwFor.kommentar?` <span class="meta">„${esc(bwFor.kommentar)}“</span>`:""}</span><button type="button" class="vg-kd" id="n-bw-x" title="${esc(T("Do not link this build to the wish"))}" aria-label="${esc(T("Do not link this build to the wish"))}">×</button>`;
 n.classList.remove("hide");$("n-bw-x").onclick=()=>{bwFor=null;bwPrefill()}}
async function bwFulfill(bid){const x=bwFor;bwFor=null;if(!x)return;
 const {error}=await sb.from("build_wuensche").update({build_id:bid}).eq("id",x.id);
 if(error){console.warn("build_wuensche:",error.message);return}
 const y=bwData?.find(z=>z.id===x.id);if(y)y.build_id=bid}
setInterval(()=>{if(!document.hidden&&user&&member)bwLoad(true).then(()=>{if(wishTab&&!$("v-builds").classList.contains("hide")&&!bwForm)bwDraw()})},180000);
// Entwurf aus einem Wunsch gespeichert: Wunsch reservieren + Entwurf merken („X is building“). Fehler (z. B. schon von anderen reserviert) nur in der Konsole.
async function bwDraft(bid){const x=bwFor;bwFor=null;if(!x||!sb)return;
 const {data,error}=await sb.rpc("wunsch_entwurf",{p_id:x.id,p_build:bid});
 if(error){console.warn("wunsch_entwurf:",error.message);return}
 const y=bwData?.find(z=>z.id===x.id);if(y&&data)Object.assign(y,data)}
// Entwurf veröffentlicht: verknüpften offenen Wunsch erfüllen
async function bwPublished(bid){if(!sb||!user||!member)return;await bwLoad(true);
 const x=bwData?.find(z=>z.claim_build===bid&&!z.build_id);if(!x)return;
 const {error}=await sb.from("build_wuensche").update({build_id:bid}).eq("id",x.id);
 if(error){console.warn("build_wuensche:",error.message);return}
 x.build_id=bid}
