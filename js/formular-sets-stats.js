// formular-sets-stats.js: Build-Formular: Attunement, Sets, Stats, Breakpoints/Special, empfohlene Belegung, Speichern
function updAttune(keep){const ws=[$("n-w1").value,$("n-w2").value];
 [["n-rw","w"],["n-ra","a"]].forEach(([id,side])=>{const el=$(id),h=$(id+"-h"),cur=keep!==undefined?keep[side]||"":el.value;const gr=attGroups(side,ws),ok=gr.some(g=>g[1].includes(cur));
  let extra="",msg=ws.some(Boolean)?"":T("Tip: choose weapons first, then the list only shows matching values.");h.classList.remove("warn");
  if(cur&&!ok){if(keep!==undefined){extra=`<optgroup label="${esc(T("Saved"))}" data-saved>${opt(cur,GT(cur)+" ("+T("doesn’t fit the weapon")+")",true)}</optgroup>`;msg=T("The saved value doesn’t fit the chosen weapons.");h.classList.add("warn")}else{msg=T("“{0}” doesn’t fit the chosen weapon and was reset.",GT(cur));h.classList.add("warn")}}
  el.innerHTML=opt("",T("Not specified"),!cur||(!ok&&keep===undefined))+extra+gr.map(([l,v])=>`<optgroup label="${esc(l)}">${v.map(n=>opt(n,n,n===cur)).join("")}</optgroup>`).join("");h.textContent=msg})}
["n-rw","n-ra"].forEach(i=>$(i).addEventListener("change",()=>{const h=$(i+"-h");if(h.classList.contains("warn")&&!$(i).querySelector("optgroup[data-saved] option:checked")){h.textContent="";h.classList.remove("warn")}}));
["n-w1","n-w2"].forEach(i=>$(i).addEventListener("change",()=>{updPath();updAttune();drawStats();drawWerte();drawSpecial();fAusr=readAusr();drawAusr();drawAffixe();drawRots()}));
let fSets=[],fStats={};
const SIDE=n=>SETCAT[n]==="Armor"?"a":SETCAT[n]==="Bow/Ring"?"b":"w";
const setOpts=(sel,side)=>opt("",T("Choose set"),!sel)+Object.entries(SETS).filter(([c])=>side==="b"?c==="Bow/Ring":c!=="Bow/Ring"&&(c==="Armor")===(side==="a")).map(([c,o])=>`<optgroup label="${esc(GT(c))}">${Object.keys(o).map(n=>opt(n,n,n===sel)).join("")}</optgroup>`).join("");
function drawSets(){
 fSets.forEach(x=>{if(x.name)x.side=SIDE(x.name);else x.side=x.side||"w"});
 for(const side of ["w","a","b"]){
  $("n-sets-"+side).innerHTML=fSets.map((x,i)=>[x,i]).filter(([x])=>x.side===side).map(([x,i])=>{const bow=side==="b";return `<div class="setrow" data-i="${i}"><select class="z-name" aria-label="Set">${setOpts(x.name,side)}</select><div class="seg">${(bow?[2]:[2,4]).map(t=>`<button type="button" data-t="${t}" class="${x.teile==t?"on":""}">${T(t==2?"2-pc":"4-pc")}</button>`).join("")}</div><button type="button" class="x z-del" aria-label="${esc(T("Remove set"))}">×</button>${x.name?`<p class="setinfo">${ico("set:"+x.name)}<span class="sbw">${setInfo(x.name,x.teile)}</span></p>`:""}</div>`}).join("")||`<p class="meta">${T("No set chosen.")}</p>`;
 }
 document.querySelectorAll(".setrow").forEach(r=>{const x=fSets[+r.dataset.i];
  r.querySelector(".z-name").onchange=e=>{x.name=e.target.value;if(SETCAT[x.name]==="Bow/Ring")x.teile=2;drawSets()};
  r.querySelectorAll(".seg button").forEach(b=>b.onclick=()=>{x.teile=+b.dataset.t;drawSets()});
  r.querySelector(".z-del").onclick=()=>{fSets.splice(+r.dataset.i,1);drawSets()};
 });
}
document.querySelectorAll(".set-add").forEach(b=>b.addEventListener("click",()=>{fSets.push({name:"",teile:b.dataset.side==="b"?2:4,side:b.dataset.side});drawSets()}));
let stDrag=null;
const stRowBad=(v,ws)=>v&&STATPOOL.includes(v)&&!statOk(v,ws)?" st-bad":"";
// Reihenfolge für Breakpoints/Special: Nummer zum Ziehen + ↑/↓ (Anzeige und Cheatsheet folgen der Reihenfolge)
const swGrip=i=>`<span class="num st-grip sw-grip" draggable="true" title="${esc(T("Drag to sort"))}">${i+1}</span>`;
const swMv=(i,n)=>`<button type="button" class="x st-mv sw-mv" data-d="-1" aria-label="${esc(T("Move up"))}" ${i?"":"disabled"}>↑</button><button type="button" class="x st-mv sw-mv" data-d="1" aria-label="${esc(T("Move down"))}" ${i<n-1?"":"disabled"}>↓</button>`;
let swDrag=null;
function swOrd(box,l,draw){box.querySelectorAll(".sw-row").forEach(r=>{const i=+r.dataset.i;
 r.querySelectorAll(".sw-mv").forEach(b=>b.onclick=()=>{const d=+b.dataset.d,j=i+d;if(j<0||j>=l.length)return;[l[i],l[j]]=[l[j],l[i]];draw();const f=box.querySelector(`.sw-row[data-i="${j}"] .sw-mv[data-d="${d}"]:not([disabled])`)||box.querySelector(`.sw-row[data-i="${j}"] .sw-n`);f&&f.focus()});
 const g=r.querySelector(".sw-grip");
 g.ondragstart=e=>{swDrag={box,i};e.dataTransfer.setData("text/plain","sw");e.dataTransfer.effectAllowed="move";e.dataTransfer.setDragImage&&e.dataTransfer.setDragImage(r,20,20);r.classList.add("dragging")};
 g.ondragend=()=>{r.classList.remove("dragging");swDrag=null};
 r.ondragover=e=>{if(!swDrag||swDrag.box!==box)return;e.preventDefault();r.classList.add("over")};
 r.ondragleave=()=>r.classList.remove("over");
 r.ondrop=e=>{r.classList.remove("over");if(!swDrag||swDrag.box!==box)return;e.preventDefault();const [x]=l.splice(swDrag.i,1);l.splice(i,0,x);swDrag=null;draw()};
});}
function drawSpecial(){const l=fStats.special=fStats.special||[],ws=statWs();
 $("n-special").innerHTML=l.map((t,i)=>`<div class="row sw-row${stRowBad(t.n,ws)}" data-i="${i}">${swGrip(i)}<select class="sw-n" aria-label="Substat ${i+1}">${statOpts(t.n,T("Choose stat"),ws,SPECIALSTATS)}</select>${swMv(i,l.length)}<button type="button" class="x sw-del" aria-label="${esc(T("Remove entry"))}">×</button></div>`).join("")+'<button type="button" class="st-add sw-add">+ Special</button>';
 $("n-special").querySelectorAll(".sw-row").forEach(r=>{const t=l[+r.dataset.i];
  r.querySelector(".sw-n").onchange=e=>{t.n=e.target.value;drawSpecial()};
  r.querySelector(".sw-del").onclick=()=>{l.splice(+r.dataset.i,1);drawSpecial()};
 });
 swOrd($("n-special"),l,drawSpecial);
 $("n-special").querySelector(".sw-add").onclick=()=>{l.push({n:"",t:""});drawSpecial();const x=[...$("n-special").querySelectorAll(".sw-n")].pop();x&&x.focus()};
}
function drawAffixe(){const l=fStats.affixe=fStats.affixe||[],ws=statWs(),sum=l.reduce((s,t)=>s+(+t.x>0?+t.x:0),0);

 $("n-affixe").innerHTML=l.map((t,i)=>`<div class="row sw-row${stRowBad(t.n,ws)}" data-i="${i}">${swGrip(i)}<select class="sw-n" aria-label="Affix ${i+1}">${statOpts(t.n,T("Choose stat"),ws)}</select><span class="sw-dash">×</span><input class="sw-x" type="number" min="1" max="99" step="1" value="${esc(t.x??"")}" aria-label="${esc(T("Count"))} ${i+1}">${swMv(i,l.length)}<button type="button" class="x sw-del" aria-label="${esc(T("Remove entry"))}">×</button></div>`).join("")+`${l.length?`<p class="small af-sum">${T("{0} total",sum)}</p>`:""}<button type="button" class="st-add sw-add">+ Affix</button>`;
 $("n-affixe").querySelectorAll(".sw-row").forEach(r=>{const t=l[+r.dataset.i];
  r.querySelector(".sw-n").onchange=e=>{t.n=e.target.value;drawAffixe()};
  r.querySelector(".sw-x").oninput=e=>{t.x=e.target.value===""?"":Math.round(+e.target.value);const s=$("n-affixe").querySelector(".af-sum");if(s)s.textContent=T("{0} total",l.reduce((s,t)=>s+(+t.x>0?+t.x:0),0))};
  r.querySelector(".sw-del").onclick=()=>{l.splice(+r.dataset.i,1);drawAffixe()};
 });
 swOrd($("n-affixe"),l,drawAffixe);
 $("n-affixe").querySelector(".sw-add").onclick=()=>{l.push({n:"",x:1});drawAffixe();const x=[...$("n-affixe").querySelectorAll(".sw-n")].pop();x&&x.focus()};
}
let fAusr=[];
// Affix-Varianten im Formular: Affixe + Ausrüstung je Variante; neue Variante startet als Kopie der aktuellen
let fVar=[{name:"",affixe:[],ausr:[]}],fVi=0;
function varSync(){fVar[fVi].affixe=fStats.affixe||[];fVar[fVi].ausr=readAusr()}
function varShow(i){fVi=i;fStats.affixe=fVar[i].affixe;fAusr=fVar[i].ausr;drawAusr();drawAffixe();drawVar()}
function drawVar(){const mv=fVar.length>1,h=`<div class="vbar-r"><div class="seg vbar-s">${fVar.map((v,i)=>`<button type="button" data-vi="${i}"${i===fVi?' class="on"':""}>${esc(varNm(v,i))}${varStar(v)}</button>`).join("")}</div>${fVar.length<VARMAX?`<button type="button" class="st-add v-add" title="${esc(T("New variant as a copy of the current one"))}">+ ${T("Variant")}</button>`:""}</div>${mv?`<div class="row vbar-n"><input class="v-name" type="text" maxlength="30" value="${esc(fVar[fVi].name)}" placeholder="${esc(T("Name, e.g. Min or Max"))}" aria-label="${esc(T("Variant name"))}"><label class="v-empf" title="${esc(T("This variant is preselected for readers and marked with ★."))}"><input type="checkbox" class="v-emp"${fVar[fVi].empf?" checked":""}> ${T("Recommended")}</label><button type="button" class="x v-del" aria-label="${esc(T("Remove variant"))}" title="${esc(T("Remove variant"))}">×</button></div>`:""}`;
 ["n-var","n-var-g"].forEach(id=>{const el=$(id);if(!el)return;el.innerHTML=h;
  el.querySelectorAll("[data-vi]").forEach(b=>b.onclick=()=>{if(+b.dataset.vi===fVi)return;varSync();varShow(+b.dataset.vi)});
  const a=el.querySelector(".v-add");if(a)a.onclick=()=>{varSync();{const c=JSON.parse(JSON.stringify(fVar[fVi]));delete c.empf;fVar.push({...c,name:""})}varShow(fVar.length-1);const n=$(id).querySelector(".v-name");n&&n.focus()};
  const n=el.querySelector(".v-name");if(n)n.oninput=e=>{fVar[fVi].name=e.target.value;document.querySelectorAll(".vbar-s [data-vi=\""+fVi+"\"]").forEach(b=>b.innerHTML=esc(varNm(fVar[fVi],fVi))+varStar(fVar[fVi]));document.querySelectorAll(".v-name").forEach(x=>{if(x!==e.target)x.value=e.target.value})};
  const m=el.querySelector(".v-emp");if(m)m.onchange=e=>{const on=e.target.checked;fVar.forEach((v,i)=>{if(on&&i===fVi)v.empf=true;else delete v.empf});drawVar()};
  const d=el.querySelector(".v-del");if(d)d.onclick=()=>{fVar.splice(fVi,1);varShow(Math.max(0,fVi-1))};
 })}
function drawAusr(){if(!$("n-ausr"))return;const ws=statWs(),get=k=>fAusr.find(t=>t.s===k)||null;
 $("n-ausr").innerHTML=GSLOTS.map(([k,n])=>{const t=get(k)||{sub:[]},sub=Array.from({length:GSUBN},(_,i)=>t.sub[i]||{n:"",w:""});return `<section class="svcol ausr-p" data-s="${k}"><h4>${esc(T(n))}</h4>${sub.map((x,i)=>`<div class="row ausr-r"><select class="au-n" data-i="${i}" aria-label="${esc(T(n))} ${i+1}">${statOpts(x.n,T("Choose stat"),ws)}</select><input class="au-w" data-i="${i}" type="text" maxlength="16" value="${esc(x.w)}" placeholder="${esc(T("Value"))}" aria-label="${esc(T("Value"))} ${i+1}"></div>`).join("")}<p class="meta ausr-at">Attunement</p><div class="row ausr-r"><input class="au-an" type="text" maxlength="80" value="${esc(t.att?.n||"")}" placeholder="Attunement" aria-label="${esc(T(n))} Attunement"><input class="au-aw" type="text" maxlength="16" value="${esc(t.att?.w||"")}" placeholder="${esc(T("Value"))}" aria-label="${esc(T(n))} Attunement ${esc(T("Value"))}"></div></section>`}).join("");
}
// Ausrüstungs-Bereich ist ausgeblendet: gespeicherte Ausrüstung bleibt unverändert erhalten
const readAusr=()=>!$("n-ausr")?fAusr:normAusr([...$("n-ausr").querySelectorAll(".ausr-p")].map(c=>({s:c.dataset.s,sub:[...c.querySelectorAll(".au-n")].map(x=>({n:x.value,w:c.querySelector(`.au-w[data-i="${x.dataset.i}"]`).value})),att:{n:c.querySelector(".au-an").value,w:c.querySelector(".au-aw").value}})));
function drawWerte(){const l=fStats.werte=fStats.werte||[];
 const ws=statWs();$("n-werte").innerHTML=l.map((t,i)=>`<div class="row sw-row${stRowBad(t.n,ws)}" data-i="${i}">${swGrip(i)}<select class="sw-n" aria-label="Substat ${i+1}">${statOpts(t.n,T("Choose stat"),ws)}</select><input class="sw-w${t.w!==""&&isNaN(+String(t.w).replace(",","."))?" bad":""}" type="text" inputmode="decimal" maxlength="12" placeholder="${esc(T("e.g. {0}",t.e?"75":"1200"))}" value="${esc(LANG==="de"?String(t.w||"").replace(".",","):String(t.w||""))}" aria-label="${esc(T("Value"))} ${i+1}">${t.m==="bis"?`<span class="sw-dash">–</span><input class="sw-b${t.b!==undefined&&t.b!==""&&(isNaN(+String(t.b).replace(",","."))||+String(t.b).replace(",",".")<+String(t.w).replace(",","."))?" bad":""}" type="text" inputmode="decimal" maxlength="12" placeholder="${esc(T("e.g. {0}",t.e?"80":"1500"))}" value="${esc(LANG==="de"?String(t.b||"").replace(".",","):String(t.b||""))}" aria-label="${esc(T("Value to"))} ${i+1}" title="${esc(T("Value to"))}">`:""}<select class="sw-e" aria-label="${esc(T("Unit"))} ${i+1}"><option value="%" ${t.e?"selected":""}>%</option><option value="" ${t.e?"":"selected"}>${T("Number")}</option></select><select class="sw-m" aria-label="${esc(T("Min, Max or range"))} ${i+1}"><option value="">–</option><option value="min" ${t.m==="min"?"selected":""}>Min</option><option value="max" ${t.m==="max"?"selected":""}>Max</option><option value="bis" ${t.m==="bis"?"selected":""}>${T("Min–Max")}</option></select>${swMv(i,l.length)}<button type="button" class="x sw-del" aria-label="${esc(T("Remove value"))}">×</button></div>`).join("")+'<button type="button" class="st-add sw-add">+ Breakpoint</button>';
 $("n-werte").querySelectorAll(".sw-row").forEach(r=>{const t=l[+r.dataset.i];
  r.querySelector(".sw-n").onchange=e=>{t.n=e.target.value;if(t.w==="")t.e=PCTSTAT(t.n)?"%":"";drawWerte()};
  const chkB=()=>{const b=r.querySelector(".sw-b");if(!b)return;const bad=t.b!==""&&t.b!==undefined&&(isNaN(+t.b)||(t.w!==""&&!isNaN(+t.w)&&+t.b<+t.w));b.classList.toggle("bad",bad);b.title=bad&&!isNaN(+t.b)?T("“To” is smaller than “from”, it will be swapped when saving."):T("Value to")};
  r.querySelector(".sw-w").oninput=e=>{t.w=e.target.value.trim().replace(",",".");e.target.classList.toggle("bad",t.w!==""&&isNaN(+t.w));chkB()};
  const bi=r.querySelector(".sw-b");if(bi)bi.oninput=e=>{t.b=e.target.value.trim().replace(",",".");chkB()};chkB();
  r.querySelector(".sw-e").onchange=e=>{t.e=e.target.value};
  r.querySelector(".sw-m").onchange=e=>{const was=t.m==="bis";t.m=e.target.value;if(was!==(t.m==="bis")){drawWerte();const b=$("n-werte").querySelector(`.sw-row[data-i="${r.dataset.i}"] .sw-b`);b&&b.focus()}};
  r.querySelector(".sw-del").onclick=()=>{l.splice(+r.dataset.i,1);drawWerte()};
 });
 swOrd($("n-werte"),l,drawWerte);
 $("n-werte").querySelector(".sw-add").onclick=()=>{l.push({n:"",w:"",e:"",m:""});drawWerte();const x=[...$("n-werte").querySelectorAll(".sw-n")].pop();x&&x.focus()};
}
function drawStats(){const ws=statWs();
 $("n-stats").innerHTML=STATCATS.map(([k,n,pool])=>{const l=fStats[k]||[],ord=k==="liste",nb=l.filter(v=>v&&STATPOOL.includes(v)&&!statOk(v,ws)).length;n=T(n);return `<div class="statcol" data-k="${k}"><h4>${n}</h4>${l.map((v,i)=>`<div class="row st-row${v&&STATPOOL.includes(v)&&!statOk(v,ws)?" st-bad":""}" ${ord?`draggable="true"`:""} data-i="${i}">${ord?`<span class="num st-grip" title="${esc(T("Drag to sort"))}" aria-hidden="true">⠿</span>`:""}<select class="st" data-i="${i}" aria-label="${n}: ${i+1}" style="flex:1">${statOpts(v,T("Choose stat"),ws)}</select>${ord?`<button type="button" class="x st-mv" data-i="${i}" data-d="-1" aria-label="${esc(T("Move up"))}" ${i?"":"disabled"}>↑</button><button type="button" class="x st-mv" data-i="${i}" data-d="1" aria-label="${esc(T("Move down"))}" ${i<l.length-1?"":"disabled"}>↓</button>`:""}<button type="button" class="x st-del" data-i="${i}" aria-label="${esc(T("Remove stat"))}">×</button></div>`).join("")}${nb?`<p class="small st-warn">${T(nb===1?"One stat doesn’t fit the chosen weapons (cannot roll there or has no effect). Please check.":"{0} stats don’t fit the chosen weapons (cannot roll there or have no effect). Please check.",nb)}</p>`:""}<button type="button" class="st-add">+ Stat</button></div>`}).join("")+(ws.length?"":`<p class="small st-tip">${T("Tip: choose weapons first, then the list only shows substats that fit.")}</p>`);
 $("n-stats").querySelectorAll(".statcol").forEach(c=>{const k=c.dataset.k;
  c.querySelectorAll(".st").forEach(s=>s.onchange=()=>{fStats[k][+s.dataset.i]=s.value});
  c.querySelectorAll(".st-del").forEach(b=>b.onclick=()=>{fStats[k].splice(+b.dataset.i,1);drawStats()});
  c.querySelectorAll(".st-mv").forEach(b=>b.onclick=()=>{const i=+b.dataset.i,j=i+ +b.dataset.d,l=fStats[k];if(j<0||j>=l.length)return;[l[i],l[j]]=[l[j],l[i]];drawStats();const f=document.querySelector(`.statcol[data-k="${k}"] .st-mv[data-i="${j}"][data-d="${b.dataset.d}"]:not([disabled])`)||document.querySelector(`.statcol[data-k="${k}"] .st[data-i="${j}"]`);f&&f.focus()});
  c.querySelector(".st-add").onclick=()=>{(fStats[k]=fStats[k]||[]).push("");drawStats();const l=[...document.querySelectorAll(`.statcol[data-k="${k}"] .st`)].pop();l&&l.focus()};
  if(k==="liste")c.querySelectorAll(".st-row").forEach(r=>{
   r.ondragstart=e=>{if(e.target.closest("select,button,input"))return;stDrag=+r.dataset.i;e.dataTransfer.setData("text/plain","st");e.dataTransfer.effectAllowed="move";r.classList.add("dragging")};
   r.ondragend=()=>{r.classList.remove("dragging");stDrag=null};
   r.ondragover=e=>{if(stDrag===null)return;e.preventDefault();r.classList.add("over")};
   r.ondragleave=()=>r.classList.remove("over");
   r.ondrop=e=>{e.preventDefault();r.classList.remove("over");if(stDrag===null)return;const l=fStats.liste,to=+r.dataset.i;const [x]=l.splice(stDrag,1);l.splice(to,0,x);stDrag=null;drawStats()};
  });
 });
}
let formKb=null;
const kbChanged=o=>Object.keys(o).filter(a=>!NOKB.has(a)).length;
const kbDesc=o=>{const n=kbChanged(o);return n?T(n===1?"{0} action changed, rest = default":"{0} actions changed, rest = default",n):T("Game default bindings")};
function fillKbSel(){const sel=$("n-kb");if(!sel)return;const fk=formKb?ovKey(formKb.ov):null;const hit=fk!=null&&KP.profile.find(p=>ovKey(p.ov)===fk);
 sel.innerHTML=`<option value="">${T("No recommendation")}</option>`+(formKb&&!hit?`<option value="__keep" selected>“${esc(formKb.name)}” (${T("saved so far")})</option>`:"")+KP.profile.map(p=>`<option value="${esc(p.id)}"${hit&&hit.id===p.id?" selected":""}>${esc(p.name||T("Profile"))}${p.id===curP().id?" ("+T("active")+")":""}</option>`).join("");kbSelHint()}
function kbSelHint(){const v=$("n-kb").value,h=$("n-kb-h");if(!v){h.textContent="";return}const o=v==="__keep"?normOv(formKb.ov):normOv((KP.profile.find(p=>p.id===v)||{}).ov);h.textContent=kbDesc(o)+"."}
function readKbSel(){const v=$("n-kb").value;if(!v)return null;if(v==="__keep")return {name:formKb.name,ov:normOv(formKb.ov)};const p=KP.profile.find(x=>x.id===v);return p?{name:String(p.name||T("Profile")).slice(0,40),ov:normOv(p.ov)}:null}
$("n-kb").addEventListener("change",kbSelHint);
// Titel wird immer aus dem Use case erzeugt: „Rolle - Group/Solo build“ (nicht frei tippbar, Tags „Group“/„Solo“)
function genTitle(){const tg=[...document.querySelectorAll("#n-tags input:checked")].map(x=>x.value),r=["DPS","Heal","Tank","Support"].filter(t=>tg.includes(t)).join("/"),
 m=["Group","Solo"].filter(t=>tg.includes(t)),k=m.length?m.join("/")+" build":"";return [r,k].filter(Boolean).join(" - ")}
$("n-tags").addEventListener("change",()=>{$("n-t").value=genTitle()});
function fillForm(b){
 $("n-t").value=b?.titel||"";$("n-a").value=b?.autor||dname||"";formAutor=b?b.autor:null;$("n-d").value=b?.tipp||"";if(typeof ndPrev==="function")ndPrev();$("n-vid").value=b?.video||"";vidForm();formLink=b?.link||"";formKb=b?.kb||null;fillKbSel();
 $("n-v").innerHTML=PATCHES.map(p=>opt(p,p,p===(b?.patch||PATCHES[0]))).join("");
 $("n-tags").innerHTML=TAGS.map(t=>`<label class="chk"><input type="checkbox" value="${t}" ${b?.tags.includes(t)?"checked":""}><span>${esc(GT(t))}</span></label>`).join("");$("n-t").value=genTitle();
 $("n-w1").innerHTML=weaponOpts(b?.waffen[0]);$("n-w2").innerHTML=weaponOpts(b?.waffen[1]);updPath();updAttune({w:b?.roll?.waffe||"",a:b?.roll?.ruestung||""});
 $("n-iw").innerHTML=[0,1,2,3].map(i=>slotRow("iw",i,b?.iw[i])).join("");
 $("n-ms").innerHTML=[0,1,2,3,4,5,6,7].map(i=>slotRow("ms",i,b?.ms[i])).join("");bindSlots();msSet(1+Math.max(3,...[0,1,2,3,4,5,6,7].filter(i=>b?.ms?.[i]?.name||b?.ms?.[i]?.alt)));
 fSets=b?JSON.parse(JSON.stringify(b.sets)):[{name:"",teile:4,side:"w"},{name:"",teile:4,side:"a"}];drawSets();
 fStats=b?normStats(b.stats):{liste:[],nicht:[],werte:[],special:[],affixe:[]};drawStats();drawWerte();drawSpecial();fVar=b&&b.var?JSON.parse(JSON.stringify(b.var)):[{name:"",affixe:[],ausr:[]}];fVar.forEach(v=>{if(!(v.affixe||[]).length&&v.ausr.length)v.affixe=ausrAffixe(v.ausr)});fVi=0;fStats.affixe=fVar[0].affixe;fAusr=fVar[0].ausr;drawAusr();drawAffixe();drawVar();$("n-werte").closest(".fs").querySelector('.sv-tabs [data-sv="bp"]').click();
 rots=b?JSON.parse(JSON.stringify(b.rot)):[NEWROT()];drawRots();
}
function renderForm(){
 const ok=user&&member;
 $("nf").classList.toggle("hide",!ok);
 $("n-gate").classList.toggle("hide",ok);
 if(!ok)return;
 const b=editId&&builds.find(x=>x.id===editId)||null;
 if(editId&&!canEdit(b)){$("nf").classList.add("hide");$("n-gate").classList.remove("hide");$("n-gate").innerHTML=`<h3>${T("This is not your build")}</h3><p class="meta">${T("Only the creator and admins can edit it.")}</p><p><a class="btn" href="#build-${esc(editId)}">${T("Back to the build")}</a></p>`;editId=null;formFor=undefined;return}
 $("n-h").textContent=b?T("Edit build"):T("Add build");
 $("n-x").classList.toggle("hide",!b);
 $("n-msg").textContent="";
 if(editId)lockStart(editId);
 if(formFor!==editId||!$("n-w1").options.length){fillForm(b);formFor=editId}
 entUi(b);
 bwPrefill();
}
// Entwurf (SQL-Update 43): „Save draft“ neben „Save build“; bei einem Entwurf veröffentlicht „Save build“ ihn
let formDraft=false;
function entUi(b){formDraft=!!(entOk&&b?.entwurf);
 $("n-sd").classList.toggle("hide",!entOk);$("fsave-d").classList.toggle("hide",!entOk);
 const l=formDraft?T("Publish build"):T("Save build");$("n-s").textContent=l;$("fsave-b").querySelector("span").textContent=l;$("fsave-b").setAttribute("aria-label",l);
 $("fsave-b").title=formDraft?T("Publish build: all members can see it"):T("Save build (Ctrl+S)")}
$("n-x").addEventListener("click",()=>{const id=editId;lockEnd();editId=null;formFor=undefined;location.hash=id?"build-"+id:"builds"});
$("nf").addEventListener("submit",async e=>{
 e.preventDefault();
 const w1=$("n-w1").value,w2=$("n-w2").value;
 if(!$("n-t").value.trim()){$("n-msg").textContent=T("Please choose a role or Group/Solo under Use case.");return}
 if(!w1||!w2){$("n-msg").textContent=T("Please choose both weapons.");return}
 const vRaw=$("n-vid").value.trim();if(vRaw&&!parseVid(vRaw)){$("n-msg").textContent=T("The video link is invalid. Please fix or clear it.");$("n-vid").focus();return}
 const rot=rots.map((r,i)=>({name:r.name.trim()||"Rotation "+(i+1),...(rlvOf(r)?{lv:r.lv}:{}),s:cleanRot(r.s)})).filter(r=>r.s.length);
 varSync();const vv=fVar.map(v=>({name:String(v.name||"").trim().slice(0,30),affixe:normAffixe(v.affixe),ausr:normAusr(v.ausr),...(v.empf&&fVar.length>1?{empf:true}:{})}));
 const row={titel:$("n-t").value.trim(),autor:formAutor||dname||T("Member"),martial_path:W2P[w1],tags:[...document.querySelectorAll("#n-tags input:checked")].map(x=>x.value),patch:$("n-v").value,
  daten:{waffen:[w1,w2],iw:readSlots("iw"),ms:readSlots("ms"),sets:fSets.filter(x=>x.name).map(({name,teile})=>({name,teile})),stats:normStats({...fStats,affixe:vv[0].affixe}),ausr:vv[0].ausr,...(vv.length>1?{varianten:vv}:{}),roll:{waffe:$("n-rw").value,ruestung:$("n-ra").value},rot,tipp:$("n-d").value.trim(),video:vRaw,link:formLink,kb:readKbSel()}};
 {const ob=editId&&builds.find(x=>x.id===editId);if(ob?.quelle_url)row.daten.quelle_url=ob.quelle_url}
 if(editId&&!canEdit(builds.find(x=>x.id===editId))){$("n-msg").textContent=T("This is not your build.");return}
 if(entOk)row.entwurf=e.submitter?.dataset.draft==="1";
 $("n-s").disabled=$("n-sd").disabled=true;$("n-msg").textContent=T("Saving …");
 const q=editId?sb.from("builds").update(row).eq("id",editId).select().single():sb.from("builds").insert(row).select().single();
 const {data,error}=await q;
 $("n-s").disabled=$("n-sd").disabled=false;
 if(error){const g=/^build_gesperrt:(.*)$/.exec(error.message||"");$("n-msg").textContent=g?lockMsg(g[1]):T("Saving failed: ")+error.message;return}
 if(editId)lockEnd();
 const wasDraft=!!editId&&!!builds.find(x=>x.id===editId)?.entwurf;
 if(!editId&&bwFor)await(data.entwurf?bwDraft(data.id):bwFulfill(data.id));else if(wasDraft&&!data.entwurf)await bwPublished(data.id);
 editId=null;formFor=undefined;await loadBuilds();location.hash="build-"+data.id;
});

