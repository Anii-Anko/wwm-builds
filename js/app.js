// app.js: Sprungleiste, Nach-oben, Speichern-Button, route(), Tabs, Icon-Dropdowns, Start (muss zuletzt laden)
// Build-Ansicht: Sprungleiste (aktiver Abschnitt hervorgehoben) und „Nach oben“-Button
let dnavPin="";["wheel","touchstart","keydown"].forEach(t=>addEventListener(t,()=>{dnavPin=""},{passive:true}));
function dnavUpd(){for(const id of ["dnav","fnav"]){const n=$(id);if(!n||!n.offsetParent)continue;const off=n.getBoundingClientRect().bottom+24,secs=[...(n.closest(".dbar")||n).parentElement.querySelectorAll(".dsec")];let cur="",ct=-1e9;
 secs.forEach((x,i)=>{const t=x.getBoundingClientRect().top;if(!i||(t<=off&&t>ct+4)){cur=x.id.slice(3);ct=t}});
 if(dnavPin)cur=dnavPin;else if(innerHeight+scrollY>=document.documentElement.scrollHeight-4){const l=secs.pop();if(l)cur=l.id.slice(3)}
 n.querySelectorAll("[data-ds]").forEach(x=>{const on=x.dataset.ds===cur;if(on&&!x.classList.contains("on")&&n.scrollWidth>n.clientWidth)n.scrollTo({left:x.offsetLeft-n.offsetLeft-16});x.classList.toggle("on",on)})}}
$("fnav").onclick=e=>{const k=e.target.closest("[data-ds]")?.dataset.ds;if(!k)return;dnavPin=k;$("fs-"+k)?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});dnavUpd()};
function totopUpd(){$("totop").classList.toggle("show",scrollY>500)}
addEventListener("scroll",()=>{totopUpd();dnavUpd()},{passive:true});
// Schwebender Speichern-Button im Build-Formular: nutzt den echten Submit (#n-s), spiegelt Status/Meldung
function fsaveOn(){return !$("v-neu").classList.contains("hide")&&!$("nf").classList.contains("hide")}
function fsaveUpd(){const on=fsaveOn();let off=false;if(on){const r=$("n-s").getBoundingClientRect();off=r.top>innerHeight-8||r.bottom<0}
 $("fsave-b").disabled=$("fsave-d").disabled=$("n-s").disabled;$("fsave-msg").textContent=off?$("n-msg").textContent:""}
function fsaveGo(d){if(!fsaveOn()||$("n-s").disabled)return;$("nf").requestSubmit(d&&entOk?$("n-sd"):$("n-s"))}
$("fsave-b").onclick=()=>fsaveGo(false);$("fsave-d").onclick=()=>fsaveGo(true);
new MutationObserver(fsaveUpd).observe($("n-msg"),{childList:true,characterData:true,subtree:true});
new MutationObserver(fsaveUpd).observe($("n-s"),{attributes:true,attributeFilter:["disabled"]});
new MutationObserver(fsaveUpd).observe($("v-neu"),{attributes:true,attributeFilter:["class"]});
new MutationObserver(fsaveUpd).observe($("nf"),{attributes:true,attributeFilter:["class"]});
if(window.ResizeObserver)new ResizeObserver(fsaveUpd).observe($("nf"));
addEventListener("scroll",fsaveUpd,{passive:true});addEventListener("resize",fsaveUpd,{passive:true});
addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==="s"&&fsaveOn()){e.preventDefault();fsaveGo(formDraft)}});
$("totop").onclick=()=>{scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});$("totop").blur()};
function route(){setTimeout(gpWatch,0);
 const ok=user&&member;
 const shm=/^#s\/([0-9a-f]{32})$/.exec(location.hash);
 $("v-share").classList.toggle("hide",!(shm&&ok));
 {document.body.classList.remove("csp");if(document.title!=="Moonflower Builds · WWM")document.title="Moonflower Builds · WWM"}
 if(shm&&ok){$("nav").classList.remove("hide");$("v-gate").classList.add("hide");$("v-anleitung").classList.add("hide");["builds","detail","neu","einstellungen","trainer","lexikon","feedback","rotationen","videos","news","raids"].forEach(x=>$("v-"+x).classList.add("hide"));document.querySelectorAll("#nav a").forEach(a=>a.classList.remove("on"));cap=null;on=false;held=null;$("capov").classList.add("hide");vgClose(true);renderShare(shm[1]);return}
 $("nav").classList.toggle("hide",!ok);
 $("v-gate").classList.toggle("hide",ok);
 $("v-anleitung").classList.toggle("hide",location.hash!=="#anleitung");
 $("help-b0").classList.toggle("on",location.hash==="#anleitung");$("help-b")?.classList.toggle("on",location.hash==="#anleitung");
 if(location.hash==="#anleitung"){if(!ok)$("v-gate").classList.add("hide");["builds","detail","neu","einstellungen","trainer","lexikon","feedback","rotationen","videos","news","raids"].forEach(x=>$("v-"+x).classList.add("hide"));document.querySelectorAll("#nav a").forEach(a=>a.classList.remove("on"));$("set-b")?.classList.remove("on");cap=null;on=false;held=null;$("capov").classList.add("hide");vgClose(true);renderHelp();return}
 if(!ok){vgClose(true);["builds","detail","neu","einstellungen","trainer","lexikon","feedback","rotationen","videos","news","raids"].forEach(x=>$("v-"+x).classList.add("hide"));renderGate();return}
 if(location.hash==="#rotationen"){location.replace("#trainer/rotationen");return}
 const h=location.hash==="#trainer/rotationen"?"rotationen":location.hash.slice(1)||"builds";
 document.querySelector('#nav a[href="#raids"]')?.classList.toggle("hide",!rdOn());document.querySelector('#set-tabs [data-st="raids"]')?.classList.toggle("hide",!rdOn());
 if(!rdReady){const p=rdInit();if(p&&!rdAsk.routed){rdAsk.routed=1;p.then(()=>route())}}
 if(!rdOn()&&(h==="raids"||h.startsWith("raids/")||h==="einstellungen/raids")){if(!rdReady)return;history.replaceState(null,"","#builds");return route()}
 const v=h.startsWith("build-")?"detail":h==="videos"||h.startsWith("videos/")?"videos":h==="tasten"||h.startsWith("einstellungen/")?"einstellungen":h.startsWith("feedback/")?"feedback":h==="raids"||h.startsWith("raids/")?"raids":["builds","neu","einstellungen","trainer","lexikon","feedback","rotationen","videos","news","raids"].includes(h)?h:"builds";
 ["builds","detail","neu","einstellungen","trainer","lexikon","feedback","rotationen","videos","news","raids"].forEach(x=>$("v-"+x).classList.toggle("hide",x!==v));
 document.querySelectorAll("#nav a").forEach(a=>a.classList.toggle("on",a.getAttribute("href")==="#"+(v==="detail"||v==="neu"?"builds":v==="rotationen"?"trainer":v)));
 $("set-b")?.classList.toggle("on",v==="einstellungen");
 cap=null;on=false;held=null;goBtn();$("capov").classList.add("hide");
 if(v!=="neu"){lockEnd();if(v!=="detail")editId=null}
 if(v!=="neu")bwFor=null;
 if(v!=="videos")vgClose(true);
 if(v==="videos")renderVideos(h.slice(7));
 if(v==="builds"){renderList();renderWishes()}
 if(v==="detail")renderDetail(h.slice(6));
 if(v==="neu"){renderForm();dnavPin="";setTimeout(dnavUpd,0)}
 if(v==="einstellungen"){showSetTab(h.startsWith("einstellungen/")?h.slice(14):"tasten");rdRolesDraw();renderKbp();renderKb();loadOthers()}
 if(v==="rotationen")drawPRots();
 if(v==="trainer"){renderTrKp();trW(fillSel)();gpWatch()}
 if(v==="lexikon"){lexFilters();renderLex()}
 if(v==="feedback"){showFbTab(h.slice(9));alertMsg("");loadFeedback()}else fbCount()
 if(v!=="videos")vgLoad()
 if(v==="news")renderNews();else nwLoad()
 if(v==="raids")renderRaids(h.slice(6));
}
// Einstellungen: Untertabs (#einstellungen/<tab>; #einstellungen und #tasten = eigene Belegung). Neuer Tab = Button in #set-tabs + Panel #set-<tab>
let setTab="tasten";
function showSetTab(t){if(!$("set-"+t))t="tasten";setTab=t;document.querySelectorAll("#set-tabs [data-st]").forEach(b=>{const on=b.dataset.st===t;b.classList.toggle("on",on);b.setAttribute("aria-selected",on)});document.querySelectorAll("#v-einstellungen > .set-sec").forEach(p=>p.classList.toggle("hide",p.id!=="set-"+t));if(t!=="andere")$("kbo-msg").classList.add("hide")}
// Feedback: Reiter „Neues Feedback“ (#feedback) und „Eingereicht“ (#feedback/liste)
function showFbTab(t){t=["liste","gesucht"].includes(t)?t:"neu";if(t==="gesucht")drawGesucht();document.querySelectorAll("#fb-tabs [data-ft]").forEach(b=>{const on=b.dataset.ft===t;b.classList.toggle("on",on);b.setAttribute("aria-selected",on)});$("fb-p-neu").classList.toggle("hide",t!=="neu");$("fb-p-liste").classList.toggle("hide",t!=="liste");$("fb-p-gesucht").classList.toggle("hide",t!=="gesucht")}
$("fb-tabs").addEventListener("click",e=>{const b=e.target.closest("[data-ft]");if(b)location.hash=b.dataset.ft==="neu"?"#feedback":"#feedback/"+b.dataset.ft});
// Trainer: Reiter „Üben“ (#trainer) und „Meine Rotationen“ (#trainer/rotationen, alt: #rotationen)
document.querySelectorAll(".trtabs").forEach(t=>t.addEventListener("click",e=>{const b=e.target.closest("[data-tt]");if(b)location.hash=b.dataset.tt==="rotationen"?"#trainer/rotationen":"#trainer"}));
$("set-tabs").addEventListener("click",e=>{const b=e.target.closest("[data-st]");if(b)location.hash="#einstellungen/"+b.dataset.st});
$("fb-form").addEventListener("submit",async e=>{e.preventDefault();const t=$("fb-t").value.trim();if(t.length<3){alertMsg(T("Please write a bit more."));return}
 $("fb-s").disabled=true;const paths=[];
 for(const x of fbFiles){if(paths.length===0)alertMsg(T("Uploading images …"));const ext={"image/png":"png","image/jpeg":"jpg","image/webp":"webp"}[x.file.type]||"png",p=`${user.id}/${crypto.randomUUID()}.${ext}`;
  const {error:ue}=await sb.storage.from(FBB).upload(p,x.file,{contentType:x.file.type});
  if(ue){if(paths.length)await sb.storage.from(FBB).remove(paths);$("fb-s").disabled=false;alertMsg(T("Image upload failed: ")+ue.message);return}paths.push(p)}
 const row={kategorie:$("fb-k").value,text:t};if(paths.length)row.bilder=paths;
 const {error}=await sb.from("feedback").insert(row);$("fb-s").disabled=false;
 if(error){if(paths.length)await sb.storage.from(FBB).remove(paths);alertMsg(T("Sending failed: ")+error.message);return}$("fb-t").value="";fbClearFiles();location.hash="#feedback/liste";setTimeout(()=>alertMsg(T("Thanks, received. Your entry is now in the list.")),60)});
window.addEventListener("hashchange",()=>{route();window.scrollTo(0,0)});
document.querySelector("a.brand")?.addEventListener("click",e=>{const h=location.hash;if(h===""||h==="#"||h==="#builds"){e.preventDefault();if(h!=="#builds")location.hash="#builds";else window.scrollTo({top:0,behavior:"smooth"})}});
// Icon-Dropdowns: eigene Auswahlliste über dem nativen <select> (Wert, Events und Validierung bleiben am <select>). Auf Touch-Geräten bleibt die native Auswahl.
const ISEL="#n-w1,#n-w2,.p-w,.p-ms,.slotrow .s-name,.slotrow .s-alt,.z-name";
const iselIco=(s,v)=>{if(!v)return "";if(s.matches("#n-w1,#n-w2,.p-w"))return maI(v)||wSvg(wTyp(v));if(s.matches(".z-name"))return ico("set:"+v);if(s.matches(".p-ms"))return ico("ms:"+v);return ico((s.closest(".slotrow")?.dataset.k==="ms"?"ms:":"iw:")+v)};
const SELV=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value"),SELI=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"selectedIndex");
let iselCur=null,iselN=0;
function iselMake(s){if(s._isel)return;s._isel=1;
 const w=document.createElement("div");w.className="isel"+(s.classList.contains("sm")?" sm":"");s.before(w);w.append(s);
 const b=document.createElement("button");b.type="button";b.className="isel-b";b.setAttribute("aria-haspopup","listbox");b.setAttribute("aria-expanded","false");w.append(b);
 s.tabIndex=-1;s.setAttribute("aria-hidden","true");
 const lab=()=>s.getAttribute("aria-label")||(s.id&&document.querySelector(`label[for="${s.id}"]`)?.textContent)||T("Selection");
 const sync=()=>{const o=s.selectedOptions[0],v=s.value,t=o?o.textContent:"";b.innerHTML=`<span class="isi">${iselIco(s,v)}</span><span class="it${v?"":" ph"}">${esc(t)}</span>`;b.setAttribute("aria-label",lab()+": "+t);b.disabled=s.disabled;w.classList.toggle("hide",s.classList.contains("hide"));if(v){w.classList.remove("bad");w.querySelector(".isel-err")?.remove()}};
 w._sync=sync;
 Object.defineProperty(s,"value",{configurable:true,get(){return SELV.get.call(this)},set(x){SELV.set.call(this,x);sync()}});
 Object.defineProperty(s,"selectedIndex",{configurable:true,get(){return SELI.get.call(this)},set(x){SELI.set.call(this,x);sync()}});
 new MutationObserver(sync).observe(s,{attributes:true,attributeFilter:["class","disabled"],childList:true,subtree:true});
 s.addEventListener("change",sync);s.addEventListener("focus",()=>b.focus());
 s.addEventListener("invalid",e=>{e.preventDefault();w.classList.add("bad");if(!w.querySelector(".isel-err"))w.insertAdjacentHTML("beforeend",`<span class="isel-err">${esc(s.validationMessage||T("Please select."))}</span>`);b.focus()});
 b.addEventListener("click",()=>iselCur&&iselCur.s===s?iselClose(true):iselOpen(s,b,""));
 b.addEventListener("keydown",e=>{if(["ArrowDown","ArrowUp","Enter"," "].includes(e.key)||(e.altKey&&e.key==="ArrowDown")){e.preventDefault();iselOpen(s,b,"")}else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();iselOpen(s,b,e.key)}});
 sync()}
function iselOpen(s,b,q){iselClose(false);const id="isel"+(++iselN);
 const p=document.createElement("div");p.className="isel-p";
 p.innerHTML=`<input type="text" role="combobox" aria-expanded="true" aria-controls="${id}" aria-autocomplete="list" placeholder="${esc(T("Search …"))}" aria-label="${esc(T("Search {0}",b.getAttribute("aria-label").split(":")[0]))}"><div class="isel-l" role="listbox" id="${id}"></div>`;
 document.body.append(p);const inp=p.querySelector("input"),L=p.querySelector(".isel-l");let items=[],act=-1;
 const place=()=>{if(!s.isConnected)return iselClose(false);const r=b.getBoundingClientRect(),vh=innerHeight,below=vh-r.bottom-8,above=r.top-8,up=below<260&&above>below;
  p.style.left=Math.max(8,Math.min(r.left,innerWidth-Math.max(r.width,260)-8))+"px";p.style.width=Math.max(r.width,260)+"px";
  const mh=Math.min(380,Math.max(160,up?above:below));p.style.maxHeight=mh+"px";if(up){p.style.top="";p.style.bottom=(vh-r.top+4)+"px"}else{p.style.bottom="";p.style.top=(r.bottom+4)+"px"}};
 const setAct=i=>{items[act]?.classList.remove("act");act=i;const el=items[i];if(el){el.classList.add("act");inp.setAttribute("aria-activedescendant",el.id);el.scrollIntoView({block:"nearest"})}else inp.removeAttribute("aria-activedescendant")};
 const render=()=>{const f=inp.value.trim().toLowerCase();let h="",n=0;
  const row=o=>{if(f&&!(o.textContent+" "+o.value).toLowerCase().includes(f))return "";const v=o.value;return `<div class="isel-o${v?"":" ph"}" role="option" id="${id}-${n++}" data-v="${esc(v)}" aria-selected="${o.selected&&!!v}"><span class="isi">${iselIco(s,v)}</span><span>${esc(o.textContent)}</span></div>`};
  for(const c of s.children){if(c.tagName==="OPTGROUP"){const r=[...c.children].map(row).join("");if(r)h+=`<div role="group" aria-label="${esc(c.label)}"><div class="isel-g" aria-hidden="true">${esc(c.label)}</div>${r}</div>`}else if(c.tagName==="OPTION"&&!(f&&!c.value))h+=row(c)}
  L.innerHTML=h||`<div class="isel-none">${T("Nothing found.")}</div>`;p.classList.toggle("noi",!L.querySelector(".isi:not(:empty)"));items=[...L.querySelectorAll(".isel-o")];act=-1;
  const cur=f?0:Math.max(0,items.findIndex(x=>x.dataset.v===s.value));setAct(items.length?cur:-1)};
 const pick=v=>{const ch=s.value!==v;s.value=v;iselClose(true);if(ch){s.dispatchEvent(new Event("input",{bubbles:true}));s.dispatchEvent(new Event("change",{bubbles:true}))}};
 inp.addEventListener("input",render);
 inp.addEventListener("keydown",e=>{const k=e.key,m=items.length;
  if(k==="ArrowDown"){e.preventDefault();if(m)setAct((act+1)%m)}else if(k==="ArrowUp"){e.preventDefault();if(m)setAct((act-1+m)%m)}
  else if(k==="PageDown"){e.preventDefault();if(m)setAct(Math.min(m-1,act+8))}else if(k==="PageUp"){e.preventDefault();if(m)setAct(Math.max(0,act-8))}
  else if(k==="Home"&&!inp.value){e.preventDefault();if(m)setAct(0)}else if(k==="End"&&!inp.value){e.preventDefault();if(m)setAct(m-1)}
  else if(k==="Enter"){e.preventDefault();if(items[act])pick(items[act].dataset.v)}else if(k==="Escape"){e.preventDefault();iselClose(true)}else if(k==="Tab")iselClose(false)});
 L.addEventListener("mousedown",e=>e.preventDefault());L.addEventListener("click",e=>{const o=e.target.closest(".isel-o");if(o)pick(o.dataset.v)});
 L.addEventListener("mousemove",e=>{const o=e.target.closest(".isel-o");if(o&&o!==items[act])setAct(items.indexOf(o))});
 b.setAttribute("aria-expanded","true");iselCur={s,b,p,place};inp.value=q;render();place();inp.focus()}
function iselClose(focus){if(!iselCur)return;const {b,p}=iselCur;iselCur=null;p.remove();b.setAttribute("aria-expanded","false");if(focus&&b.isConnected)b.focus()}
document.addEventListener("pointerdown",e=>{if(iselCur&&!iselCur.p.contains(e.target)&&!iselCur.b.contains(e.target))iselClose(false)});
addEventListener("scroll",e=>{if(iselCur&&!iselCur.p.contains(e.target))iselCur.place()},true);addEventListener("resize",()=>iselCur&&iselCur.place());
const iselAll=()=>document.querySelectorAll(ISEL).forEach(iselMake);
if(!matchMedia("(pointer: coarse)").matches){document.documentElement.classList.add("isel-on");iselAll();new MutationObserver(ms=>{if(ms.some(m=>m.addedNodes.length))iselAll()}).observe(document.body,{childList:true,subtree:true})}
// Supabase meldet SIGNED_IN auch beim Zurückkehren in den Tab: gleicher Nutzer = nichts neu laden (sonst gehen ungespeicherte Eingaben verloren)
if(sb)sb.auth.onAuthStateChange((ev,session)=>{if(ev==="SIGNED_IN"&&authReady&&user&&session?.user?.id===user.id)return;if(["INITIAL_SESSION","SIGNED_IN","SIGNED_OUT"].includes(ev))setTimeout(()=>checkMember(session),0)});
renderAuth();
route();
if(!sb){authReady=true;route()}
