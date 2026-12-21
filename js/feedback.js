// feedback.js: Feedback: Status, Zähler, Bilder, Liste; Icons laden
let isAdmin=false;
const FBST=["neu","in Arbeit","erledigt"];
// Feedback: gespeicherte Werte (Status/Kategorie) bleiben deutsch, Anzeige übersetzt
const FBSTL={"neu":"New","in Arbeit":"In progress","erledigt":"Done"},FBKL={"Wunsch":"Request","Bug":"Bug","Daten fehlen/falsch":"Data missing/wrong","Sonstiges":"Other"};
const fbSt=s=>T(FBSTL[s]||s),fbKat=k=>T(FBKL[k]||k);
// Zähler ungelesener Einträge am Menüpunkt Feedback: neue offene Tickets und neue Kommentare anderer seit dem letzten Öffnen der Liste „Eingereicht“.
// Gelesen-Stand pro Person im Browser (localStorage), als Zeitstempel des neuesten gesehenen Eintrags aus der Datenbank (keine Uhr-Abweichung).
const fbSeenK=()=>"wwm-fb-seen-"+(user?.id||"");
const fbSeenGet=()=>{try{return +localStorage.getItem(fbSeenK())||0}catch(e){return 0}};
// Einstellung „Zahl neben Feedback anzeigen“ (Einstellungen → Benachrichtigungen), pro Browser
const FBZ_LS="wwm-fb-zahl",fbZahlAn=()=>{try{return localStorage.getItem(FBZ_LS)!=="0"}catch(e){return true}};
let fbLastN=0;
$("fb-zahl").checked=fbZahlAn();$("fb-zahl").addEventListener("change",e=>{try{localStorage.setItem(FBZ_LS,e.target.checked?"1":"0")}catch(x){}fbBadge(fbLastN)});
function fbBadge(n){fbLastN=n;if(!fbZahlAn())n=0;[$("fb-n"),$("fb-tn")].forEach(b=>{if(!b)return;b.textContent=n>99?"99+":String(n||0);b.classList.toggle("hide",!n);b.title=T("{0} new",n)+" "+T("since your last visit")})}
const fbListOpen=()=>!$("v-feedback").classList.contains("hide")&&!$("fb-p-liste").classList.contains("hide");
// Ungelesen aus geladenen Daten; ist die Liste offen, gilt alles als gelesen
function fbUnread(){if(!user)return 0;
 if(fbListOpen()){const m=Math.max(0,...fbData.map(f=>tms(f.erstellt_am)),...(fbKom||[]).map(k=>tms(k.erstellt_am)));if(m>fbSeenGet())try{localStorage.setItem(fbSeenK(),String(m+1))}catch(e){}return 0}
 const t=fbSeenGet(),ids=new Set(fbData.filter(f=>f.status!=="erledigt"&&f.user_id!==user.id&&tms(f.erstellt_am)>t).map(f=>f.id));
 (fbKom||[]).forEach(k=>{if(k.user_id!==user.id&&tms(k.erstellt_am)>t)ids.add(k.feedback_id)});return ids.size}
let fbCntAt=0;
async function fbCount(){if(!sb||!user||!member)return;fbCntAt=Date.now();const ab=new Date(fbSeenGet()).toISOString();
 const [f,k]=await Promise.all([sb.from("feedback").select("id").neq("status","erledigt").neq("user_id",user.id).gt("erstellt_am",ab),sb.from("feedback_kommentare").select("feedback_id").neq("user_id",user.id).gt("erstellt_am",ab)]);
 if(f.error)return;const ids=new Set(f.data.map(x=>x.id));if(!k.error)k.data.forEach(x=>ids.add(x.feedback_id));fbBadge(ids.size)}
setInterval(()=>{if(!document.hidden)fbCount()},180000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&Date.now()-fbCntAt>60000)fbCount()});
async function loadFeedback(){
 if(!sb)return;
 const {data:adm}=await sb.rpc("ist_admin");isAdmin=!!adm;
 const {data,error}=await sb.from("feedback").select("*").order("erstellt_am",{ascending:false});
 if(error){$("fb-list").innerHTML=`<p class="meta">${T("Entries could not be loaded: ")}${esc(error.message)}</p>`;return}
 fbData=data||[];
 const [lk,km]=await Promise.all([sb.from("feedback_likes").select("feedback_id,user_id"),sb.from("feedback_kommentare").select("*").order("erstellt_am",{ascending:true}),rxLoad()]);
 fbKom=km.error?null:km.data||[];
 fbLikes=lk.error?null:lk.data||[];$("fb-so-w").classList.toggle("hide",!fbLikes);
 fbUrls={};const all=fbData.filter(f=>isAdmin||f.user_id===user?.id).flatMap(f=>f.bilder||[]);if(all.length){const {data:su}=await sb.storage.from(FBB).createSignedUrls(all,3600);(su||[]).forEach(x=>{if(x.signedUrl)fbUrls[x.path]=x.signedUrl})}
 fbBadge(fbUnread());drawFeedback()}
// Feedback-Bilder: privater Bucket, nur Admins sehen sie (Signed URLs). Claude holt sie beim Feedback-Lesen ab und löscht sie danach.
const FBB="feedback-bilder",FBMAX=4,FBSIZE=20*1024*1024,FBTYPES=["image/png","image/jpeg","image/webp"];
let fbUrls={},fbFiles=[];
function fbPicsHtml(f){const b=f.bilder||[],mine=isAdmin||f.user_id===user?.id;
 if(!b.length)return mine&&f.bilder_verarbeitet>0?`<div class="fb-ni">✓ ${T(f.bilder_verarbeitet===1?"{0} image received and processed":"{0} images received and processed",f.bilder_verarbeitet)}</div>`:"";
 if(!mine)return `<div class="fb-ni">🖼 ${T(b.length===1?"{0} image attached (only visible to the admin)":"{0} images attached (only visible to the admin)",b.length)}</div>`;
 return `<div class="fb-pics">${b.map(p=>fbUrls[p]?`<a class="fb-pic" href="${esc(fbUrls[p])}" target="_blank" rel="noopener" title="${esc(T("Open image"))}"><img src="${esc(fbUrls[p])}" alt="" loading="lazy"></a>`:`<span class="fb-pic" title="${esc(T("Image no longer available"))}"></span>`).join("")}</div>`}
// Zu große Bilder im Browser verkleinern statt ablehnen: erst nur neu kodieren (WebP 0.92), dann schrittweise kleiner (max. 4096 px), bis es unter das Limit passt
async function fbShrink(f){const bm=await createImageBitmap(f);let sc=Math.min(1,4096/Math.max(bm.width,bm.height));
 for(let i=0;i<8;i++){const c=document.createElement("canvas");c.width=Math.round(bm.width*sc);c.height=Math.round(bm.height*sc);c.getContext("2d").drawImage(bm,0,0,c.width,c.height);
  const b=await new Promise(r=>c.toBlob(r,"image/webp",.92));if(b&&b.type==="image/webp"&&b.size<=FBSIZE){bm.close?.();return new File([b],(f.name||"screenshot").replace(/\.\w+$/,"")+".webp",{type:"image/webp"})}sc*=.8}
 bm.close?.();return null}
async function fbAddFiles(list){let msg="";for(let f of list){if(fbFiles.length>=FBMAX){msg=T("Maximum {0} images.",FBMAX);break}
  if(!FBTYPES.includes(f.type)){msg=T("Only PNG, JPG or WebP images.");continue}
  if(f.size>FBSIZE){alertMsg(T("Compressing large image …"));const g=await fbShrink(f).catch(()=>null);if(!g){msg=T("“{0}” could not be compressed below 20 MB.",f.name||"Screenshot");continue}f=g;msg=T("Large image was compressed automatically.")}
  fbFiles.push({file:f,url:URL.createObjectURL(f)})}
 alertMsg(msg);fbDrawPv()}
function fbDrawPv(){$("fb-pv").innerHTML=fbFiles.map((x,i)=>`<span class="fb-pic"><img src="${x.url}" alt=""><button type="button" class="dng" data-i="${i}" title="${esc(T("Remove image"))}" aria-label="${esc(T("Remove image"))}">×</button></span>`).join("");
 $("fb-pv").querySelectorAll("button").forEach(b=>b.onclick=()=>{const [x]=fbFiles.splice(+b.dataset.i,1);URL.revokeObjectURL(x.url);fbDrawPv()})}
function fbClearFiles(){fbFiles.forEach(x=>URL.revokeObjectURL(x.url));fbFiles=[];fbDrawPv()}
$("fb-img").addEventListener("change",e=>{fbAddFiles([...e.target.files]);e.target.value=""});
$("fb-t").addEventListener("paste",e=>{const fs=[...(e.clipboardData?.items||[])].filter(i=>i.kind==="file"&&i.type.startsWith("image/")).map(i=>i.getAsFile()).filter(Boolean);if(fs.length){e.preventDefault();fbAddFiles(fs)}});
let fbData=[],fbLikes=null,fbDoneOpen=false,fbKom=null;const fbKOpen=new Set();
// Kommentare (SQL-Update 33): alle Mitglieder lesen und schreiben, löschen: eigene, Admins alle (auch per RLS erzwungen)
const fbKOf=id=>fbKom?fbKom.filter(k=>k.feedback_id===id):[];
function fbKomHtml(f){if(!fbKom)return"";const L=fbKOf(f.id),me=k=>!!user&&k.user_id===user.id;
 return `<details class="fb-k" data-id="${f.id}"${fbKOpen.has(f.id)?" open":""}><summary>${T("Comments")}${L.length?` (${L.length})`:""}</summary>
<div class="fb-kl">${L.length?L.map(k=>`<div class="vg-k${me(k)?" own":""}"><div class="vg-kt"><b>${mpN(k.user_id,k.autor)}</b><span class="small">${new Date(k.erstellt_am).toLocaleString(LOC,{dateStyle:"short",timeStyle:"short"})}</span>${me(k)||isAdmin?`<button type="button" class="vg-kd fb-kd" data-id="${k.id}" title="${esc(T(me(k)?"Delete your comment":"Delete comment (admin)"))}" aria-label="${esc(T("Delete comment"))}">${BIN_SVG}</button>`:""}</div><p>${esc(k.text)}</p>${rxBar("k",k.id)}</div>`).join(""):`<p class="small">${T("No comments yet.")}</p>`}</div>
<form class="vg-kf fb-kf" data-id="${f.id}"><label class="vh" for="fb-kt-${f.id}">${T("Write a comment")}</label><textarea id="fb-kt-${f.id}" rows="2" maxlength="1000" required placeholder="${esc(T("Write a comment …"))}"></textarea><div class="row"><button type="submit" class="btn pri sm">${T("Send")}</button>${EMO_BTN()}<span class="small fb-km" aria-live="polite"></span></div></form></details>`}
const HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 7 4.5c2.1 0 3.6 1.2 5 3 1.4-1.8 2.9-3 5-3 3.6 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>';
const fbCnt=id=>fbLikes?fbLikes.filter(l=>l.feedback_id===id).length:0;
const fbMine=id=>!!fbLikes&&fbLikes.some(l=>l.feedback_id===id&&l.user_id===user?.id);
function drawFeedback(){const q=$("fb-q").value.trim().toLowerCase(),fk=$("fb-fk").value,fs=$("fb-fs").value,fa=$("fb-fa").value;
 const L=fbData.filter(f=>(!fa||f.user_id===user?.id)&&(!fk||f.kategorie===fk)&&(!fs||f.status===fs)&&(!q||(f.text+" "+(f.autor||"")).toLowerCase().includes(q)));
 const byLk=fbLikes&&$("fb-so").value==="likes";L.sort((a,b)=>(a.status==="erledigt")-(b.status==="erledigt")||(byLk?fbCnt(b.id)-fbCnt(a.id):0)||new Date(b.erstellt_am)-new Date(a.erstellt_am));
 const likeBtn=f=>{if(!fbLikes)return"";if(f.user_id===user?.id){const n=fbCnt(f.id);return `<span class="fb-like own${n?" got":""}" title="${esc(T("Likes your entry received from other members"))}" aria-label="${esc(T("Likes received: {0}",n))}">${HEART}<span>${n}</span></span>`}const n=fbCnt(f.id),on=fbMine(f.id);return `<button type="button" class="fb-like${on?" on":""}" data-id="${f.id}" aria-pressed="${on}" title="${on?T("Remove like"):T("Like it, please prioritize")}" aria-label="Likes: ${n}">${HEART}<span>${n}</span></button>`};
 const own=fbLikes?fbData.filter(f=>f.user_id===user?.id):[],got=own.reduce((s,f)=>s+fbCnt(f.id),0);
 $("fb-sum").classList.toggle("hide",!own.length);if(own.length)$("fb-sum").innerHTML=`${HEART}<span>${got===1?T("Your entries received {0} like from other members.","<b>1</b>"):T("Your entries received {0} likes from other members.",`<b>${got}</b>`)}</span>${fa?"":`<button type="button" class="btn sm" id="fb-sum-me">${T("Show mine")}</button>`}`;
 if($("fb-sum-me"))$("fb-sum-me").onclick=()=>{$("fb-fa").value="me";drawFeedback()};
 const card=f=>`<div class="card fbi"><div class="row" style="justify-content:space-between"><span><span class="tag">${esc(fbKat(f.kategorie))}</span> <span class="meta">${mpN(f.user_id,f.autor)}${f.user_id===user?.id?" ("+T("you")+")":""} · ${new Date(f.erstellt_am).toLocaleString(LOC,{dateStyle:"short",timeStyle:"short"})}</span></span><span class="fb-r">${likeBtn(f)}${isAdmin?`<select class="fb-st st-${FBST.indexOf(f.status)}" data-id="${f.id}" aria-label="Status">${FBST.map(x=>opt(x,fbSt(x),x===f.status)).join("")}</select>`:`<span class="tag st-${FBST.indexOf(f.status)}">${esc(fbSt(f.status))}</span>`}${isAdmin||f.user_id===user?.id?`<button type="button" class="fb-del dng" data-id="${f.id}" title="${esc(T(isAdmin?"Delete ticket (admin only)":"Delete your entry"))}">${T("Delete")}</button>`:""}</span></div><p style="white-space:pre-line;margin:10px 0 0">${esc(f.text)}</p>${fbPicsHtml(f)}${rxBar("f",f.id)}${fbKomHtml(f)}</div>`;
 // Erledigte nicht verstecken: eigener aufklappbarer Bereich „Erledigt (n)“ unter den offenen; bei Suche oder Status-Filter „Erledigt“ automatisch offen
 const LO=L.filter(f=>f.status!=="erledigt"),LD=L.filter(f=>f.status==="erledigt"),dOpen=fbDoneOpen||!!q||fs==="erledigt";
 const nO=fbData.filter(f=>f.status!=="erledigt").length;$("fb-cnt").textContent=fbData.length?T("{0} entries · {1} open · {2} done",fbData.length,nO,fbData.length-nO):"";
 $("fb-list").innerHTML=(L.length?LO.map(card).join("")+(LD.length?`<details class="fb-done"${dOpen?" open":""}><summary>${T("Done")} (${LD.length})</summary><div style="display:grid;gap:10px">${LD.map(card).join("")}</div></details>`:""):"")||`<p class="meta">${fbData.length?T("No entries for this filter."):T("No entries yet.")}</p>`;
 const dd=$("fb-list").querySelector(".fb-done");if(dd)dd.ontoggle=()=>{if(!q&&fs!=="erledigt")fbDoneOpen=dd.open};
 document.querySelectorAll("button.fb-like").forEach(b=>b.onclick=async()=>{const id=+b.dataset.id;if(!user||b.disabled)return;const on=fbMine(id),bak=fbLikes.slice();
  const paint=()=>{const m=fbMine(id),n=fbCnt(id);b.classList.toggle("on",m);b.setAttribute("aria-pressed",m);b.title=m?T("Remove like"):T("Like it, please prioritize");b.setAttribute("aria-label","Likes: "+n);b.querySelector("span").textContent=n};
  fbLikes=on?fbLikes.filter(l=>!(l.feedback_id===id&&l.user_id===user.id)):[...fbLikes,{feedback_id:id,user_id:user.id}];paint();
  const {error}=on?await sb.from("feedback_likes").delete().eq("feedback_id",id).eq("user_id",user.id):await sb.from("feedback_likes").insert({feedback_id:id});
  if(error){fbLikes=bak;paint();alertMsg(T("Like failed: ")+error.message)}});
 // Admin: Ticket löschen mit Rückfrage (zweiter Klick bestätigt)
 document.querySelectorAll(".fb-del").forEach(b=>b.onclick=async()=>{const id=+b.dataset.id;
  if(!b.dataset.arm){document.querySelectorAll(".fb-del").forEach(x=>{delete x.dataset.arm;x.textContent=T("Delete")});b.dataset.arm="1";b.textContent=T("Really delete?");alertMsg(T("Click again to delete permanently."));return}
  b.disabled=true;const pics=(fbData.find(f=>f.id===id)?.bilder)||[];const {data:del,error}=await sb.from("feedback").delete().eq("id",id).select("id");if(!error&&del?.length&&pics.length)await sb.storage.from(FBB).remove(pics);b.disabled=false;delete b.dataset.arm;b.textContent=T("Delete");
  if(error){alertMsg(T("Delete failed: ")+error.message);return}
  if(!del?.length){alertMsg(T("Deleting not possible yet: database update 12 (delete feedback) has not been run."));return}
  fbData=fbData.filter(f=>f.id!==id);if(fbKom)fbKom=fbKom.filter(k=>k.feedback_id!==id);if(fbLikes)fbLikes=fbLikes.filter(l=>l.feedback_id!==id);if(fbRx)fbRx=fbRx.filter(r=>r.feedback_id!==id);fbBadge(fbUnread());drawFeedback();alertMsg(T("Ticket deleted."))});
 $("fb-list").querySelectorAll(".fb-k").forEach(d=>d.ontoggle=()=>{const id=+d.dataset.id;d.open?fbKOpen.add(id):fbKOpen.delete(id)});
 $("fb-list").querySelectorAll(".fb-kf").forEach(fm=>{const ta=fm.querySelector("textarea"),bt=fm.querySelector("button"),m=fm.querySelector(".fb-km");
  ta.onkeydown=e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();fm.requestSubmit()}};
  fm.onsubmit=async e=>{e.preventDefault();const t=ta.value.trim();if(!t||bt.disabled)return;bt.disabled=true;m.textContent="";
   const {data,error}=await sb.from("feedback_kommentare").insert({feedback_id:+fm.dataset.id,text:t}).select().single();bt.disabled=false;
   if(error){m.textContent=T("Sending failed: ")+error.message;return}
   fbKom.push(data);drawFeedback();document.querySelector(`.fb-k[data-id="${fm.dataset.id}"] textarea`)?.focus()}});
 $("fb-list").querySelectorAll(".fb-kd").forEach(b=>b.onclick=async()=>{const m=b.closest(".fb-k").querySelector(".fb-km");
  if(!b.dataset.arm){$("fb-list").querySelectorAll(".fb-kd").forEach(y=>{delete y.dataset.arm;y.classList.remove("arm")});b.dataset.arm=1;b.classList.add("arm");m.textContent=T("Click the bin again to delete the comment.");return}
  b.disabled=true;const id=+b.dataset.id;const {data:del,error}=await sb.from("feedback_kommentare").delete().eq("id",id).select("id");
  if(error||!del?.length){b.disabled=false;m.textContent=T("Delete failed: ")+(error?.message||T("not allowed"));return}
  fbKom=fbKom.filter(k=>k.id!==id);drawFeedback();alertMsg(T("Comment deleted."))});
 document.querySelectorAll(".fb-st").forEach(s=>s.onchange=async()=>{const {error}=await sb.from("feedback").update({status:s.value}).eq("id",+s.dataset.id);if(error)alertMsg(error.message);else{const f=fbData.find(x=>x.id===+s.dataset.id);if(f)f.status=s.value;fbBadge(fbUnread());s.className="fb-st st-"+FBST.indexOf(s.value)}});
}
["fb-q","fb-fk","fb-fa","fb-fs","fb-so"].forEach(id=>$(id).addEventListener("input",drawFeedback));
const alertMsg=m=>{$("fb-msg").textContent=m;$("fb-msg2").textContent=m};
// Icons (~600 KB) im Browser zwischenspeichern (localStorage). Mit Zwischenspeicher sofort anzeigen und im Hintergrund nur die Schlüsselliste prüfen:
// neu geladen wird, wenn Schlüssel dazukommen/wegfallen, nach ICO_TTL oder wenn ICO_VER erhöht wird (nach SQL-Updates, die bestehende Icons ersetzen).
const ICO_LS="wwm-icons",ICO_VER=1,ICO_TTL=3*864e5;
const icoSync=()=>{document.querySelectorAll(".isel").forEach(w=>w._sync&&w._sync());if(!$("fb-p-gesucht").classList.contains("hide"))drawGesucht()};
async function icoFetch(){const {data,error}=await sb.from("icons").select("key,data");if(error||!data)return;ICONS=Object.fromEntries(data.map(r=>[r.key,r.data]));icoSync();try{localStorage.setItem(ICO_LS,JSON.stringify({v:ICO_VER,t:Date.now(),d:ICONS}))}catch(e){}}
async function icoCheck(c){const {data,error}=await sb.from("icons").select("key");if(error||!data)return;if(data.length===Object.keys(c.d).length&&data.every(r=>r.key in c.d))return;await icoFetch()}
async function loadIcons(){let c=null;try{c=JSON.parse(localStorage.getItem(ICO_LS)||"null")}catch(e){}
 if(!c||c.v!==ICO_VER||!c.d||Date.now()-c.t>ICO_TTL){await icoFetch();return}
 ICONS=c.d;icoSync();icoCheck(c)}
// Reiter „Gesucht“ (#feedback/gesucht): fehlende deutsche Spielnamen (GAME_DE) und fehlende Icons (DB icons), automatisch aus den Spieldaten berechnet.
// Klick auf einen Eintrag füllt „Neues Feedback“ vor (Kategorie „Daten fehlen/falsch“), Nutzer hängt einen Screenshot aus dem Spiel an.
const gsUniq=a=>[...new Set(a.filter(Boolean))];
const gsGroups=()=>[
 ["Weapons","ma:",ALLW],["Weapon types","",gsUniq(ALLW.map(wTyp))],["Martial Paths","path:",gsUniq([...G.paths.map(p=>p[0]),...ATT_W_FAM])],
 ["Inner Ways","iw:",gsUniq([...G.paths.flatMap(p=>p[2]),...G.iwAll])],["Mystic Skills","ms:",G.mystic],["Gear sets","set:",Object.keys(SETCAT)],
 ["Stats","",gsUniq([...STATGROUPS.filter(g=>!/^Older/.test(g[0])).flatMap(g=>g[1]),...G.stats])]];
function drawGesucht(){const ic=ICONS||{},nm=[],ik=[];
 for(const[g,pre,a]of gsGroups()){const n=a.filter(x=>!GAME_DE[x]);if(n.length)nm.push([g,n]);if(pre){const i=a.filter(x=>!ic[pre+x]);if(i.length)ik.push([g,i])}}
 const sk=ALLW.flatMap(w=>[...SKA].filter(a=>!ic[`wsk:${w}:${a}`]).map(a=>w+" – "+ANm(a)));if(sk.length)ik.push(["Weapon skills",sk]);
 // Kompakt: je Gruppe eine eingeklappte Zeile mit Anzahl und Knopf „Senden“ (ganze Gruppe); aufgeklappt einzelne Einträge
 const row=(k,g,a)=>`<details class="gs-g"><summary><span class="gs-t">${esc(T(g))}</span><span class="gs-n">${T("{0} missing",a.length)}</span><button type="button" class="btn gs-all" data-gk="${k}" data-gg="${esc(g)}" data-gc="${a.length}">${T("Send")}</button></summary><div class="gs-l">${a.map(x=>`<button type="button" class="gs-i" data-gk="${k}" data-gg="${esc(g)}" data-gn="${esc(x)}">${esc(x)}</button>`).join("")}</div></details>`;
 const sec=(k,h,d,l)=>`<h3>${h}</h3><p class="small">${d}</p>${l.length?`<div class="gs-rows">${l.map(([g,a])=>row(k,g,a)).join("")}</div>`:`<p class="small">${T("Nothing missing right now.")}</p>`}`;
 $("fb-gs").innerHTML=`<section class="card gs-sec">${sec("i",T("Icons"),T("Screenshot in which the icon is clearly visible."),ik)}${sec("n",T("German names"),T("One screenshot of the list in the German game is enough, e.g. the weapon list."),nm)}</section>`}
$("fb-gs").addEventListener("click",e=>{const b=e.target.closest(".gs-i,.gs-all");if(!b)return;if(b.classList.contains("gs-all"))e.preventDefault();const g=T(b.dataset.gg),n=b.dataset.gn;
 const line=b.classList.contains("gs-all")?(b.dataset.gk==="n"?T("German names: {0} ({1} missing), screenshot attached",g,b.dataset.gc):T("Icons: {0} ({1} missing), screenshot attached",g,b.dataset.gc)):b.dataset.gk==="n"?T("German name for “{0}” ({1}): ",n,g):T("Icon for “{0}” ({1})",n,g);
 location.hash="#feedback";setTimeout(()=>{$("fb-k").value="Daten fehlen/falsch";$("fb-k").dispatchEvent(new Event("change"));const t=$("fb-t");if(!t.value.includes(line))t.value=(t.value.trim()?t.value.trim()+"\n":"")+line;t.focus();t.setSelectionRange(t.value.length,t.value.length);alertMsg(T("Please attach a screenshot from the game."))},80)});
// Emoji-Reaktionen (SQL-Update 55) auf Einträge („f“) und Kommentare („k“), wie bei Discord: gleiche Emojis gestapelt mit Zähler,
// Tippen schaltet die eigene Reaktion an/aus, „+“ öffnet die Emoji-Auswahl. Wer reagiert hat: Tooltip, auf dem Handy lange drücken.
let fbRx=null;
async function rxLoad(){if(!sb)return;const {data,error}=await sb.from("feedback_reaktionen").select("id,feedback_id,kommentar_id,user_id,autor,emoji").order("id",{ascending:true});fbRx=error?null:data||[]}
const rxOf=(t,id)=>fbRx?fbRx.filter(r=>(t==="f"?r.feedback_id:r.kommentar_id)===id):[];
const rxNames=L=>L.map(r=>r.user_id===user?.id?T("you"):(r.autor||"?")).join(", ");
function rxBar(t,id){if(!fbRx||!user)return "";const L=rxOf(t,id),g=new Map();L.forEach(r=>{if(!g.has(r.emoji))g.set(r.emoji,[]);g.get(r.emoji).push(r)});
 return `<div class="rx-bar">${[...g].map(([e,rs])=>{const on=rs.some(r=>r.user_id===user.id),w=e+" "+rxNames(rs);return `<button type="button" class="rx${on?" on":""}" data-rx="${t}:${id}" data-e="${esc(e)}" aria-pressed="${on}" title="${esc(w)}" aria-label="${esc(w)}">${esc(e)}<span>${rs.length}</span></button>`}).join("")}<span class="emo-w"><button type="button" class="ib emo-b rx-add" data-rx="${t}:${id}" aria-haspopup="true" aria-expanded="false" title="${esc(T("Add reaction"))}" aria-label="${esc(T("Add reaction"))}">${L.length?"+":"🙂+"}</button></span></div>`}
async function rxToggle(key,e){if(!fbRx||!user||!sb)return;const [t,n]=key.split(":"),id=+n,col=t==="f"?"feedback_id":"kommentar_id",mine=fbRx.find(r=>r[col]===id&&r.user_id===user.id&&r.emoji===e),bak=fbRx.slice();
 if(mine){fbRx=fbRx.filter(r=>r!==mine);drawFeedback();const {error}=await sb.from("feedback_reaktionen").delete().eq("id",mine.id);if(error){fbRx=bak;drawFeedback();alertMsg(T("Reaction failed: ")+error.message)}return}
 const tmp={id:-Date.now(),feedback_id:t==="f"?id:null,kommentar_id:t==="k"?id:null,user_id:user.id,autor:"",emoji:e};fbRx=[...fbRx,tmp];drawFeedback();
 const {data,error}=await sb.from("feedback_reaktionen").insert({[col]:id,emoji:e}).select("id,feedback_id,kommentar_id,user_id,autor,emoji").single();
 if(error){fbRx=bak;drawFeedback();alertMsg(T("Reaction failed: ")+error.message);return}fbRx=fbRx.map(r=>r===tmp?data:r);drawFeedback()}
// Auswahl aus dem Emoji-Feld (kern.js ruft rxPick, wenn der Knopf data-rx trägt)
function rxPick(key,e){const [t,n]=key.split(":"),col=t==="f"?"feedback_id":"kommentar_id";if(fbRx&&fbRx.some(r=>r[col]===+n&&r.user_id===user?.id&&r.emoji===e))return;rxToggle(key,e)}
// Lange drücken (Handy): Namen zeigen statt umschalten
let rxLp=null,rxLpDone=false;
function rxTip(b){rxTipClose();const p=document.createElement("div");p.className="rx-tip";p.setAttribute("role","status");p.textContent=b.title;document.body.appendChild(p);emoPlace(p,b)}
function rxTipClose(){document.querySelectorAll(".rx-tip").forEach(x=>x.remove())}
document.addEventListener("pointerdown",e=>{const b=e.target.closest("button.rx");rxTipClose();if(!b||e.pointerType==="mouse")return;rxLpDone=false;clearTimeout(rxLp);rxLp=setTimeout(()=>{rxLpDone=true;rxTip(b)},450)});
["pointerup","pointercancel","scroll"].forEach(ev=>document.addEventListener(ev,()=>clearTimeout(rxLp),true));
document.addEventListener("contextmenu",e=>{if(e.target.closest("button.rx"))e.preventDefault()});
document.addEventListener("click",e=>{const b=e.target.closest("button.rx");if(!b)return;if(rxLpDone){rxLpDone=false;return}rxToggle(b.dataset.rx,b.dataset.e)});
