// einstellungen.js: Einstellungen: Tastenbelegung, Erfassen, Controller, Gamepad, Belegungen anderer
// Tastenbelegung
let cap=null,capMod=null;
const save=()=>{ls.set("wwm-kbp",KP);kbNote();syncKb()};
let kbSyncT=0,kbLoaded=false;
function syncKb(){if(!sb||!user||!member||!kbLoaded)return;clearTimeout(kbSyncT);kbSyncT=setTimeout(async()=>{const {error}=await sb.from("nutzer_tasten").upsert({user_id:user.id,daten:KP,geaendert_am:new Date().toISOString()});if(error)status(T("Key bindings could not be saved to your account: ")+error.message)},800)}
async function loadKbRemote(){if(!sb||!user)return;const {data,error}=await sb.from("nutzer_tasten").select("daten").eq("user_id",user.id).maybeSingle();
 if(error)return;kbLoaded=true;
 if(data&&okKP(data.daten)){const lp=KP.pad,ld=KP.dev;KP=data.daten;if(!okPad(KP.pad)&&okPad(lp)){KP.pad=lp;KP.dev=ld}padFix();ls.set("wwm-kbp",KP);ov=curP().ov;effKb();effPad();renderKbp();renderKb();renderDev()}else syncKb()}
function renderKbp(){const sel=$("kbp-sel");if(!sel)return;sel.innerHTML=KP.profile.map(p=>`<option value="${esc(p.id)}" ${p.id===curP().id?"selected":""}>${esc(p.name||T("Profile"))}</option>`).join("");$("kbp-name").value=curP().name||"";$("kbp-del").disabled=KP.profile.length<2;$("kbp-del").textContent=T("Delete");delArm=false}
let delArm=false;
function useP(id){KP.aktiv=id;ov=curP().ov;effKb();save();renderKbp();renderKb();if(kbo.length)renderOthers()}
const PAD_ICO='<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 7h9a4.5 4.5 0 0 1 4.4 3.6l.9 4.6a2.6 2.6 0 0 1-4.6 2.1L15.6 15H8.4l-1.6 2.3a2.6 2.6 0 0 1-4.6-2.1l.9-4.6A4.5 4.5 0 0 1 7.5 7z"/><path d="M7.5 10v3M6 11.5h3"/><circle cx="16" cy="10.6" r=".6" fill="currentColor"/><circle cx="17.6" cy="12.4" r=".6" fill="currentColor"/></svg>';
const KBH_ICO='<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
// Dezenter Hinweis auf die eigene Tastaturbelegung (Trainer, Build-Ansicht, Rotations-Editor)
function kbHint(){if(PAD())return PAD_ICO+`<span>${T("Controller: “{0}”",esc(curG().name||T("Profile")))} · <a href="#tasten">${T("change")}</a></span>`;
 const n=ACTS.filter(([a])=>ov[a]&&!NOKB.has(a)).length;
 if(n)return KBH_ICO+`<span>${KP.profile.length>1?T("Own bindings “{0}” active",esc(curP().name||T("Profile"))):T("Own bindings active")} · <a href="#tasten">${T("change")}</a></span>`;
 if(ls.get("wwm-kbh-x",0))return "";
 return KBH_ICO+`<span><span class="kbhq">${T("Keys don’t match?")} </span><a href="#tasten">${T("Set your own key bindings")}</a></span><button type="button" class="kbhx" data-kbhx title="${esc(T("Hide hint"))}" aria-label="${esc(T("Hide hint"))}">×</button>`}
document.addEventListener("click",e=>{if(!e.target.closest("[data-kbhx]"))return;ls.set("wwm-kbh-x",1);document.querySelectorAll(".kbhint").forEach(x=>x.innerHTML=kbHint())});
function kbNote(){document.querySelectorAll(".kbhint").forEach(x=>x.innerHTML=kbHint());const n=ACTS.filter(([a])=>ov[a]&&!NOKB.has(a)).length;const t=T("Profile “{0}”: ",curP().name||T("Profile"))+(n?T(n===1?"own bindings ({0} action changed, rest = default).":"own bindings ({0} actions changed, rest = default).",n):T("game default bindings. Change single actions if you play differently."));document.querySelectorAll(".kbnote").forEach(e=>e.textContent=t);const c=$("kb-n");if(c){c.textContent=n?T("{0} changed",n):T("Default");c.classList.toggle("on",!!n)}const r=$("kb-reset");if(r)r.disabled=!n}
function slotHtml(a,t){const s=kb[a][t];const w=cap&&cap.a===a&&cap.t===t;
 return `<div class="slot"><button class="cap ${w?"wait":""}" data-a="${a}" data-t="${t}">${w?(t==="k"?T("Press key …"):T("Click / scroll …")):(s?inputIcon(s.in,false):"—")}</button>${s?`<button class="x" data-clr="${a}|${t}" aria-label="${esc(T("Clear"))}">×</button>`:""}</div>`}
const MLIST=["Maus links","Maus rechts","Mausrad-Klick","Maus 4","Maus 5","Mausrad hoch","Mausrad runter"];
function renderKb(){
 const nm=Object.fromEntries(ACTS.map(x=>[x[0],GT(x[1])]));
 $("kb").innerHTML=KBG.map(([g,ids])=>`<section class="kbgrp"><div class="kbh"><h3>${esc(T(g))}</h3><span>${T("Keyboard")}</span><span>${T("Mouse")}</span><span></span></div>${ids.map(a=>`<div class="kbr${ov[a]?" own":""}"><div class="kba"${AH[a]?` title="${esc(T(AH[a]))}"`:""}>${esc(nm[a])}${a==="quick_swap"?`<em class="kbo kbn">${T("no effect")}</em>`:""}${ov[a]?`<em class="kbo">${T("changed")}</em>`:""}</div><div class="kbs" data-l="${esc(T("Keyboard"))}">${slotHtml(a,"k")}</div><div class="kbs" data-l="${esc(T("Mouse"))}">${slotHtml(a,"m")}</div><div class="kbx">${ov[a]?`<button class="x rs" data-rs="${a}" title="${esc(T("Reset to default"))}" aria-label="${esc(T("Reset {0} to default",nm[a]))}">↺</button>`:""}</div></div>`).join("")}</section>`).join("");
 document.querySelectorAll(".cap").forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();const n={a:b.dataset.a,t:b.dataset.t};cap=cap&&cap.a===n.a&&cap.t===n.t?null:n;capMod=null;renderKb()}));
 document.querySelectorAll("[data-clr]").forEach(c=>c.addEventListener("click",()=>{const [a,t]=c.dataset.clr.split("|");touch(a);kb[a][t]=null;save();renderKb()}));
 document.querySelectorAll("[data-rs]").forEach(c=>c.addEventListener("click",()=>{delete ov[c.dataset.rs];effKb();save();renderKb()}));
 $("capov").classList.toggle("hide",!(cap&&cap.t==="m"));kbNote();
 if(cap&&cap.t==="m"&&!capGuard){capGuard=true;history.pushState({wwmcap:1},"",location.href)}
}
let capGuard=false;
// Seitentaste „Zurück“ landet wegen pushState auf derselben Adresse: im Erfassungsmodus als Maus 4 werten
window.addEventListener("popstate",()=>{if(cap&&cap.t==="m")setCap("Maus 4");capGuard=false});
function setCap(v){touch(cap.a);kb[cap.a][cap.t]={in:v,hold:false};cap=null;capMod=null;save();renderKb()}
document.addEventListener("keydown",e=>{if(!cap)return;e.preventDefault();if(e.key==="Escape"){cap=null;renderKb();return}
 if(cap.t!=="k")return;if(MODS[e.key]){capMod=MODS[e.key];return}capMod=null;setCap(combo(e))},true);
document.addEventListener("keyup",e=>{if(!cap||cap.t!=="k")return;if(MODS[e.key]&&capMod===MODS[e.key])setCap(capMod)},true);
// Maustasten erfassen: jeder Klick zählt (auch auf den Knopf selbst), Folge-Events werden verschluckt
let swallowUntil=0,swBtn=-1;
const swallow=e=>{if(cap&&cap.t==="m"){e.preventDefault();e.stopPropagation();return}
 if(e.button===swBtn&&performance.now()<swallowUntil){e.preventDefault();e.stopPropagation();if(/click|contextmenu/.test(e.type))swBtn=-1}};
const grab=e=>{const n=performance.now();
 if(!cap||cap.t!=="m"){if(e.button===swBtn&&n<swallowUntil-600){e.preventDefault();e.stopPropagation()}return}
 e.preventDefault();e.stopPropagation();swBtn=e.button;swallowUntil=n+800;setCap(mouseOf(e.button))};
document.addEventListener("pointerdown",grab,true);document.addEventListener("mousedown",grab,true);
["pointerup","mouseup","click","auxclick","contextmenu"].forEach(t=>document.addEventListener(t,swallow,true));
document.addEventListener("wheel",e=>{if(!cap||cap.t!=="m")return;e.preventDefault();e.stopPropagation();setCap(wheelOf(e))},{passive:false,capture:true});
// Seitentasten (Zurück/Vor) im Erfassungsmodus und im Trainer nicht als Browser-Navigation werten
window.addEventListener("mouseup",e=>{if((e.button===3||e.button===4)&&(cap||on||(e.button===swBtn&&performance.now()<swallowUntil)))e.preventDefault()},true);
$("kbp-sel").addEventListener("change",e=>useP(e.target.value));
$("kbp-name").addEventListener("input",e=>{curP().name=e.target.value.slice(0,40);const o=$("kbp-sel").selectedOptions[0];if(o)o.textContent=curP().name||T("Profile");save()});
const newId=()=>"p"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
$("kbp-new").addEventListener("click",()=>{if(KP.profile.length>=12)return;const id=newId();KP.profile.push({id,name:T("Profile")+" "+(KP.profile.length+1),ov:{}});useP(id);$("kb-msg").textContent=T("New profile with default bindings created.")});
$("kbp-dup").addEventListener("click",()=>{if(KP.profile.length>=12)return;const id=newId(),c=curP();KP.profile.push({id,name:(c.name||T("Profile"))+" ("+T("copy")+")",ov:JSON.parse(JSON.stringify(c.ov))});useP(id);$("kb-msg").textContent=T("Profile duplicated.")});
$("kbp-del").addEventListener("click",()=>{if(KP.profile.length<2)return;if(!delArm){delArm=true;$("kbp-del").textContent=T("Really delete?");return}const id=curP().id;KP.profile=KP.profile.filter(p=>p.id!==id);useP(KP.profile[0].id);$("kb-msg").textContent=T("Profile deleted.")});

// Eingabegerät und Controller-Belegung (Einstellungen)
const padRefresh=()=>{kbNote();document.querySelectorAll(".kbhint").forEach(x=>x.innerHTML=kbHint());window.dispatchEvent(new Event("wwm-input"))};
function renderDev(){const pd=PAD();document.querySelectorAll("#dev-sel [data-dev]").forEach(b=>{const o=(b.dataset.dev==="pad")===pd;b.classList.toggle("on",o);b.setAttribute("aria-checked",o)});
 $("kbwrap").classList.toggle("hide",pd);$("padwrap").classList.toggle("hide",!pd);if(pd){renderPkp();renderPkb()}gpWatch()}
$("dev-sel").addEventListener("click",e=>{const b=e.target.closest("[data-dev]");if(!b)return;KP.dev=b.dataset.dev==="pad"?"pad":"kb";cap=null;save();renderDev();padRefresh()});
$("lay-sel").addEventListener("click",e=>{const b=e.target.closest("[data-lay]");if(!b)return;KP.pad.lay=b.dataset.lay==="ps"?"ps":"xbox";save();renderPkp();renderPkb();padRefresh()});
function renderPkp(){$("pkp-sel").innerHTML=KP.pad.profile.map(p=>`<option value="${esc(p.id)}" ${p.id===curG().id?"selected":""}>${esc(p.name||T("Profile"))}</option>`).join("");$("pkp-name").value=curG().name||"";$("pkp-del").disabled=KP.pad.profile.length<2;$("pkp-del").textContent=T("Delete");pdelArm=false;
 document.querySelectorAll("#lay-sel [data-lay]").forEach(b=>{const o=b.dataset.lay===lay();b.classList.toggle("on",o);b.setAttribute("aria-checked",o)})}
let pdelArm=false,pcapA=null;
const pOwn=a=>a in curG().ov&&pnorm(curG().ov[a])!==(PSTDV[a]||"");
function renderPkb(){const nm=Object.fromEntries(ACTS.map(x=>[x[0],GT(x[1])]));
 $("pkb").innerHTML=KBG.map(([g,ids])=>`<section class="kbgrp"><div class="kbh pad"><h3>${esc(T(g))}</h3><span>${T("Controller")}</span><span></span></div>${ids.map(a=>{const v=pkb[a];return `<div class="kbr pad${pOwn(a)?" own":""}"><div class="kba"${AH[a]?` title="${esc(T(AH[a]))}"`:""}>${esc(nm[a])}${a==="quick_swap"?`<em class="kbo kbn">${T("no effect")}</em>`:""}${pOwn(a)?`<em class="kbo">${T("changed")}</em>`:""}</div><div class="kbs" data-l="${esc(T("Controller"))}"><div class="slot"><button class="cap" data-pa="${a}">${v?inputIcon(v.in,false):"—"}</button>${v?`<button class="x" data-pclr="${a}" aria-label="${esc(T("Clear"))}">×</button>`:""}</div></div><div class="kbx">${pOwn(a)?`<button class="x rs" data-prs="${a}" title="${esc(T("Reset to default"))}" aria-label="${esc(T("Reset {0} to default",nm[a]))}">↺</button>`:""}</div></div>`}).join("")}</section>`).join("");
 const n=ACTS.filter(([a])=>pOwn(a)&&!NOKB.has(a)).length;$("pk-n").textContent=n?T("{0} changed",n):T("Suggestion");$("pk-n").classList.toggle("on",!!n);$("pk-reset").disabled=!Object.keys(curG().ov).length;
 $("pk-note").textContent=T("Profile “{0}”: ",curG().name||T("Profile"))+(n?T(n===1?"own bindings ({0} action changed, rest = suggestion).":"own bindings ({0} actions changed, rest = suggestion).",n):T("suggested controller bindings. Change single actions to match your game."));gpStatus()}
const psave=()=>{effPad();save();renderPkb();padRefresh()};
$("pkb").addEventListener("click",e=>{let b=e.target.closest("[data-pa]");if(b){pcapOpen(b.dataset.pa);return}
 b=e.target.closest("[data-pclr]");if(b){curG().ov[b.dataset.pclr]="";psave();return}
 b=e.target.closest("[data-prs]");if(b){delete curG().ov[b.dataset.prs];psave()}});
function usePad(id){KP.pad.aktiv=id;effPad();save();renderPkp();renderPkb();padRefresh()}
$("pkp-sel").addEventListener("change",e=>usePad(e.target.value));
$("pkp-name").addEventListener("input",e=>{curG().name=e.target.value.slice(0,40);const o=$("pkp-sel").selectedOptions[0];if(o)o.textContent=curG().name||T("Profile");save();padRefresh();renderPkb()});
$("pkp-new").addEventListener("click",()=>{if(KP.pad.profile.length>=12)return;const id=newId();KP.pad.profile.push({id,name:T("Controller")+" "+(KP.pad.profile.length+1),ov:{}});usePad(id);$("pk-msg").textContent=T("New profile with suggested bindings created.")});
$("pkp-dup").addEventListener("click",()=>{if(KP.pad.profile.length>=12)return;const id=newId(),c=curG();KP.pad.profile.push({id,name:(c.name||T("Profile"))+" ("+T("copy")+")",ov:JSON.parse(JSON.stringify(c.ov))});usePad(id);$("pk-msg").textContent=T("Profile duplicated.")});
$("pkp-del").addEventListener("click",()=>{if(KP.pad.profile.length<2)return;if(!pdelArm){pdelArm=true;$("pkp-del").textContent=T("Really delete?");return}const id=curG().id;KP.pad.profile=KP.pad.profile.filter(p=>p.id!==id);usePad(KP.pad.profile[0].id);$("pk-msg").textContent=T("Profile deleted.")});
$("pk-reset").addEventListener("click",()=>{curG().ov={};psave();$("pk-msg").textContent=T("All controller bindings of this profile reset to the suggestion.")});

// Erfassen: Controller drücken (Gamepad-API) oder Tasten anklicken. Trigger/Schultertasten = Modifikator, Kombination wird beim Loslassen übernommen.
let pcSel=[],pcDown=new Set(),pcMain="";
const pcVal=()=>pnorm([...pcSel,pcMain].join("+"));
function pcapOpen(a){pcapA=a;pcSel=[];pcMain="";pcDown=new Set();$("pcap-t").textContent=T("{0}: press a button on your controller",GT(AN[a]||a));$("pcap").classList.remove("hide");pcapDraw();gpWatch();setTimeout(()=>$("pcap-x").focus(),0)}
function pcapClose(){pcapA=null;$("pcap").classList.add("hide");gpWatch()}
function pcapDraw(){const v=pcVal();
 $("pcap-g").innerHTML=`<div class="pcap-r">${PMOD.map(t=>`<button type="button" class="pcb${pcSel.includes(t)?" on":""}" data-pb="${t}" aria-pressed="${pcSel.includes(t)}">${padKey(t)}</button>`).join("")}</div><div class="pcap-r">${PADB.filter(t=>!PMOD.includes(t)).map(t=>`<button type="button" class="pcb${pcMain===t?" on":""}" data-pb="${t}" title="${esc(padNm(t))}">${padKey(t)}</button>`).join("")}</div>`;
 $("pcap-v").innerHTML=v?inputIcon("P:"+v,false):`<span class="small">${T("Nothing chosen yet")}</span>`;$("pcap-ok").disabled=!v}
function pcapSet(v){if(!pcapA||!v)return;curG().ov[pcapA]=v;pcapClose();psave()}
$("pcap-g").addEventListener("click",e=>{const b=e.target.closest("[data-pb]");if(!b)return;const t=b.dataset.pb;
 if(PMOD.includes(t)){pcSel=pcSel.includes(t)?pcSel.filter(x=>x!==t):[...pcSel,t];pcMain="";pcapDraw();return}
 pcMain=t;pcapSet(pcVal())});
$("pcap-ok").addEventListener("click",()=>pcapSet(pcVal()));
$("pcap-x").addEventListener("click",pcapClose);
$("pcap").addEventListener("click",e=>{if(e.target.id==="pcap")pcapClose()});
document.addEventListener("keydown",e=>{if(pcapA&&e.key==="Escape"){e.preventDefault();e.stopPropagation();pcapClose()}},true);

// Tastenprofil nur für die Trainer-Sitzung (Anzeige + Erkennung, inkl. Gamepad); das gespeicherte aktive Profil bleibt. null = aktives Profil
let trKP=null;
const kpCur=()=>KP.dev==="pad"?"pad:"+curG().id:"kb:"+curP().id;
const trKPv=()=>csKPok(trKP)?trKP:kpCur();
const trPad=()=>trKPv().startsWith("pad:");
const trW=fn=>(...a)=>{const v=trKPv();return v===kpCur()?fn(...a):kpWith(v,()=>fn(...a))};
function renderTrKp(){const s=$("tr-kp");if(s)s.innerHTML=kpOpts(trKPv(),kpCur())}
// Gamepad-API: ein Abfrage-Takt, nur solange Erfassen offen ist oder der Trainer mit Controller läuft
let gpRaf=0,gpPrev=[],gpSeen=false;
const gpPads=()=>{try{return [...(navigator.getGamepads?navigator.getGamepads():[])].filter(Boolean)}catch(e){return []}};
const gpState=()=>{const st=new Array(16).fill(false);for(const g of gpPads())g.buttons.slice(0,16).forEach((b,i)=>{if(b&&(b.pressed||b.value>.5))st[i]=true});return st};
function gpStatus(){const el=$("gp-st");if(!el)return;const n=gpPads().length;el.textContent=n?T("Controller connected"):T("No controller detected (press a button on it once)");el.classList.toggle("on",!!n)}
function gpWatch(){const need=!!pcapA||(trPad()&&!$("v-trainer").classList.contains("hide"));if(need&&!gpRaf){gpPrev=gpState();gpRaf=requestAnimationFrame(gpTick)}else if(!need&&gpRaf){cancelAnimationFrame(gpRaf);gpRaf=0}}
function gpTick(){gpRaf=0;const st=gpState();
 st.forEach((d,i)=>{if(d===gpPrev[i])return;const t=PADB[i];d?gpDown(t,i):gpUp(t,i)});gpPrev=st;
 const n=gpPads().length>0;if(n!==gpSeen){gpSeen=n;gpStatus()}
 gpWatch();if(!gpRaf&&(pcapA||(trPad()&&!$("v-trainer").classList.contains("hide"))))gpRaf=requestAnimationFrame(gpTick)}
addEventListener("gamepadconnected",()=>{gpStatus();gpWatch()});addEventListener("gamepaddisconnected",gpStatus);
function gpDown(t,i){
 if(pcapA){pcDown.add(t);if(PMOD.includes(t)){if(!pcSel.includes(t))pcSel.push(t)}else pcMain=t;pcapDraw();return}
 trW(trPadDown)(t,i)}
function gpUp(t,i){
 if(pcapA){pcDown.delete(t);if(!pcDown.size&&pcVal())pcapSet(pcVal());return}
 trW(trPadUp)(t,i)}
// Trainer: Modifikator allein zählt sofort, wenn genau das erwartet wird; sonst wartet er auf die zweite Taste (oder zählt beim Loslassen)
let gMods=[],gUsed=new Set();
const expPad=()=>{if(!on||!seq.length)return [];return slots(step(seq[pos]).a).map(z=>z.in)};
function trPadDown(t,i){
 if(!on){if(t==="START"&&!$("v-trainer").classList.contains("hide"))start();return}
 if(PMOD.includes(t)){gMods=PMOD.filter(x=>x===t||gMods.includes(x));const v="P:"+gMods.join("+");if(expPad().includes(v)){gMods.forEach(x=>gUsed.add(x));press(v,"g:"+i)}return}
 gMods.forEach(x=>gUsed.add(x));press("P:"+pnorm([...gMods,t].join("+")),"g:"+i)}
function trPadUp(t,i){
 if(PMOD.includes(t)){if(on&&!gUsed.has(t)){const v="P:"+gMods.join("+");gMods.forEach(x=>gUsed.add(x));press(v,null)}gMods=gMods.filter(x=>x!==t);gUsed.delete(t)}
 release("g:"+i)}
addEventListener("wwm-input",gpWatch);
renderDev();

// Belegungen anderer Mitglieder (RPC tasten_andere; ohne update-9 bleibt der Abschnitt ausgeblendet)
const normOv=o=>{const st=STD(),r={};for(const [a] of ACTS){if(!o||!o[a])continue;const v={k:cleanSlot(o[a].k),m:cleanSlot(o[a].m)};if(JSON.stringify(v)!==JSON.stringify(st[a]))r[a]=v}return r};
const ovKey=o=>JSON.stringify(normOv(o));
let kbo=[],kboOpen=null,kboAsk=null;
const kboAvail=on=>{document.querySelector('#set-tabs [data-st="andere"]').classList.toggle("hide",!on);if(!on&&setTab==="andere")location.replace("#einstellungen/tasten")};
async function loadOthers(){const w=$("kbo-wrap");if(!w)return;if(!sb||!user||!member){kboAvail(false);return}
 const {data,error}=await sb.rpc("tasten_andere");if(error||!Array.isArray(data)){kboAvail(false);return}
 const g=new Map();
 for(const r of data){if(!r||r.user_id===user.id||!okKP(r.daten))continue;const seen=new Set();
  for(const p of r.daten.profile.slice(0,12)){const ovn=normOv(p.ov),key=JSON.stringify(ovn);if(key==="{}"||seen.has(key))continue;seen.add(key);
   const n=String(p.name||T("Profile")).slice(0,40),who=String(r.name||T("Member")).slice(0,60);
   if(!g.has(key))g.set(key,{key,ov:ovn,namen:[],autoren:[]});const e=g.get(key);if(!e.namen.includes(n))e.namen.push(n);if(!e.autoren.includes(who))e.autoren.push(who)}}
 kbo=[...g.values()];kboAvail(true);renderOthers()}
function renderOthers(){const l=$("kbo-list");if(!l)return;const q=$("kbo-q").value.trim().toLowerCase();const nm=Object.fromEntries(ACTS.map(x=>[x[0],GT(x[1])]));
 const L=kbo.filter(e=>!q||(e.namen.join(" ")+" "+e.autoren.join(" ")).toLowerCase().includes(q));
 if(!kbo.length){l.innerHTML=`<p class="small">${T("No saved bindings from other members yet (only profiles that differ from the default bindings are shown).")}</p>`;return}
 if(!L.length){l.innerHTML=`<p class="small">${T("No matches.")}</p>`;return}
 l.innerHTML=L.map(e=>{const own=KP.profile.find(p=>ovKey(p.ov)===e.key);const n=Object.keys(e.ov).filter(a=>!NOKB.has(a)).length;const k=esc(e.key);
  return `<div class="oth"><div class="oth-h"><div><div class="oth-n">${esc(e.namen.join(" / "))}</div><div class="oth-m">${T("by {0}",esc(e.autoren.join(", ")))}${e.autoren.length>1?` (${T("{0} members",e.autoren.length)})`:""} · ${T(n===1?"{0} action changed":"{0} actions changed",n)}${own?` · ${T("yours as “{0}”",esc(own.name||T("Profile")))}`:""}</div></div>
  <div class="oth-b"><button type="button" data-kbov="${k}">${kboOpen===e.key?T("Close preview"):T("Preview")}</button>${own?`<button type="button" data-kbouse="${esc(own.id)}"${own.id===curP().id?" disabled":""}>${own.id===curP().id?T("Active"):T("Use")}</button>`:`<button type="button" class="pri" data-kbot="${k}">${T("Adopt")}</button>`}</div></div>
  ${kboAsk&&kboAsk.key===e.key?`<div class="oth-ask">${T("You already have a profile “{0}” with different bindings.",esc(kboAsk.name))} <button type="button" data-kboa="rep">${T("Replace")}</button><button type="button" data-kboa="new">${T("As new profile")}</button><button type="button" data-kboa="x">${T("Cancel")}</button></div>`:""}
  ${kboOpen===e.key?`<div class="oth-p">${Object.entries(e.ov).map(([a,v])=>`<span>${esc(nm[a]||a)}</span><span>${v.k?inputIcon(v.k.in,false):"—"}</span><span>${v.m?inputIcon(v.m.in,false):"—"}</span>`).join("")}</div>`:""}</div>`}).join("")}
const kboSay=t=>{$("kbo-mt").textContent=t;$("kbo-msg").classList.remove("hide")};
// Fremde Belegung als eigenes Profil „Name (von Autor)“ übernehmen; c = {say, ask(v), redraw} (Einstellungen oder Build-Ansicht)
function takeKb(e,mode,c){const base=`${e.namen[0]} (${T("by {0}",e.autoren[0])})`.slice(0,40);
 const same=KP.profile.find(p=>(p.name||"")===base);
 if(same&&mode==="rep"){same.ov=JSON.parse(JSON.stringify(e.ov));c.ask(null);if(same.id===curP().id){ov=same.ov;effKb();save();renderKb()}else useP(same.id);c.redraw();c.say(T("Profile “{0}” replaced and activated.",base));return}
 if(same&&!mode){c.ask({key:e.key,name:base});c.redraw();return}
 if(KP.profile.length>=12){c.ask(null);c.redraw();c.say(T("Maximum 12 profiles. Delete a profile first."));return}
 let name=base,i=2;while(KP.profile.some(p=>(p.name||"")===name))name=`${base.slice(0,36)} ${i++}`;
 const id=newId();KP.profile.push({id,name,ov:JSON.parse(JSON.stringify(e.ov))});c.ask(null);useP(id);c.redraw();c.say(T("Adopted as your own profile “{0}” and activated.",name))}
const kboTake=(e,mode)=>takeKb(e,mode,{say:kboSay,ask:v=>{kboAsk=v},redraw:renderOthers});
// Empfohlene Belegung in der Build-Ansicht
let dkbPv="me",dkbAsk=null,dkbMsg="",dkbFor=null;
// Tasten-Vorschau an den Rotationen: Meine / Empfohlen (Build) / Standard. Ändert das aktive Profil nicht.
function dkbOpts(b){const me=curP(),pn=p=>p.name||T("Profile"),r=[{k:"me",l:pn(me)+" ("+T("active")+")",ov:me.ov}];
 KP.profile.forEach(p=>{if(p.id!==me.id)r.push({k:"p:"+p.id,l:pn(p),ov:p.ov,pid:p.id})});
 if(b.kb)r.push({k:"rec",l:T("Recommended")+": "+b.kb.name,ov:normOv(b.kb.ov)});
 r.push({k:"std",l:T("Default"),ov:{}});
 const seen={};return r.filter(x=>{const kk=ovKey(x.ov);if(seen[kk]){if(x.k==="rec")seen[kk].rec=1;return false}seen[kk]=x;return true})}
function dkbRots(b){const r=$("d-rots");if(!r)return;const o=dkbOpts(b).find(x=>x.k===dkbPv);
 if(o&&dkbPv!=="me"&&!PAD()){const keep=ov;ov=o.ov;effKb();try{r.innerHTML=rotsHtml(b)}finally{ov=keep;effKb()}}else r.innerHTML=rotsHtml(b);
 r.classList.toggle("kbpv",dkbPv!=="me"&&!PAD());bindTr(r);dkbFill(b)}
// Umschalter steckt im Kopf jeder Rotations-Karte, Hinweise/Meldungen in der ersten.
function dkbFill(b){const r=$("d-rots");if(!r)return;
 const opts=PAD()?[]:dkbOpts(b);if(!opts.some(x=>x.k===dkbPv))dkbPv="me";
 const o=b.kb?normOv(b.kb.ov):null,key=o?JSON.stringify(o):"",own=o&&KP.profile.find(p=>ovKey(p.ov)===key),act=own&&own.id===curP().id,who=b.quelle==="import"?"Import":b.autor||T("Member");
 const pv=dkbPv!=="me",cur=opts.find(x=>x.k===dkbPv);
 const sw=opts.length>1?`<label class="dkb-l">${T("Keys")} <select class="dkb-sel" aria-label="${esc(T("Show keys as"))}">${opts.map(x=>`<option value="${esc(x.k)}"${x.k===dkbPv?" selected":""}>${esc(x.l)}${x.rec?" "+T("= recommended"):""}</option>`).join("")}</select></label>`:"";
 r.querySelectorAll(".dkb-slot").forEach(x=>x.innerHTML=sw);
 const inf=r.querySelector(".dkb-info");
 if(inf)inf.innerHTML=`<p class="kbhint">${pv?`<span>${T("Preview only, your active profile stays unchanged.")}</span>${dkbPv==="rec"&&!act?`<button type="button" class="dkb-a" data-dkb="${own?"use":"take"}">${own?T("Use"):T("Adopt as my profile")}</button>`:""}${cur&&cur.pid?`<button type="button" class="dkb-a" data-dkb="usep">${T("Use")}</button>`:""}`:kbHint()}</p>
 ${dkbAsk?`<div class="oth-ask">${T("You already have a profile “{0}” with different bindings.",esc(dkbAsk.name))} <button type="button" data-dkb="rep">${T("Replace")}</button><button type="button" data-dkb="new">${T("As new profile")}</button><button type="button" data-dkb="x">${T("Cancel")}</button></div>`:""}
 ${dkbMsg?`<div class="oth-m" aria-live="polite">${esc(dkbMsg)}</div>`:""}`;
 const e=o&&{key,ov:o,namen:[b.kb.name],autoren:[who]};
 const c={say:t=>{dkbMsg=t;dkbPv="me";renderDetail(b.id)},ask:v=>{dkbAsk=v},redraw:()=>dkbFill(b)};
 r.querySelectorAll(".dkb-sel").forEach(x=>x.addEventListener("change",()=>{dkbPv=x.value;dkbMsg="";dkbAsk=null;dkbRots(b)}));
 r.querySelectorAll("[data-dkb]").forEach(x=>x.addEventListener("click",()=>{const k=x.dataset.dkb;dkbMsg="";
  if(k==="use"){useP(own.id);c.say(T("You already have these bindings, profile switched."))}
  else if(k==="usep"){const pid=cur.pid;useP(pid);c.say(T("Profile “{0}” activated.",(KP.profile.find(p=>p.id===pid)||{}).name||T("Profile")))}
  else if(k==="take")takeKb(e,null,c);
  else if(k==="x"){dkbAsk=null;dkbFill(b)}
  else takeKb(e,k,c)}))}
function renderDkb(b){if(dkbFor!==b.id){dkbFor=b.id;dkbPv="me";dkbAsk=null;dkbMsg=""}if(dkbPv!=="me")dkbRots(b);else dkbFill(b)}
$("kbo-q").addEventListener("input",renderOthers);
$("kbo-list").addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b)return;const find=k=>kbo.find(e=>e.key===k);
 if(b.dataset.kbov!=null){kboOpen=kboOpen===b.dataset.kbov?null:b.dataset.kbov;renderOthers()}
 else if(b.dataset.kbouse){useP(b.dataset.kbouse);renderOthers();kboSay(T("You already have these bindings, profile switched."))}
 else if(b.dataset.kbot!=null){const e=find(b.dataset.kbot);if(e)kboTake(e)}
 else if(b.dataset.kboa){const e=kboAsk&&find(kboAsk.key);if(b.dataset.kboa==="x"||!e){kboAsk=null;renderOthers();return}kboTake(e,b.dataset.kboa)}});
$("kb-reset").addEventListener("click",()=>{ov=curP().ov={};effKb();save();renderKb();$("kb-msg").textContent=T("Default bindings restored.")});
const cleanSlot=s=>s&&typeof s.in==="string"?{in:s.in.slice(0,24),hold:!!s.hold}:null;
