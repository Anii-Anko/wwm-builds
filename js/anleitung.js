// anleitung.js: Anleitung (README.md als Markdown)
// Anleitung: README.md ist die einzige Quelle; kleiner Markdown-Renderer (nur benötigte Syntax, alles escaped)
// Bilder: eigene Zeile ![Bildunterschrift](img/anleitung/de/x.webp), nur lokale Pfade unter img/ (Screenshots mit Beispieldaten)
const HL_GH="https://github.com/anii-anko/wwm-builds/blob/website/"+(LANG==="de"?"README.md":"README.en.md");
let hlSrc=null,hlBusy=null;
const hlSlug=t=>t.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu,"").trim().replace(/\s/g,"-");
function hlInline(t){const keep=[];const k=h=>"\u0000"+(keep.push(h)-1)+"\u0001";
 t=t.replace(/`([^`]+)`/g,(_,c)=>k("<code>"+esc(c)+"</code>"));
 t=t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,(_,x,u)=>{let a;
  if(u.startsWith("#"))a=`<a href="#anleitung" data-hl="${esc(u.slice(1))}">`;
  else if(/^https:\/\//.test(u))a=`<a href="${esc(u)}" target="_blank" rel="noopener">`;
  else a=`<a href="${esc("https://github.com/anii-anko/wwm-builds/blob/website/"+u.replace(/^\.?\//,""))}" target="_blank" rel="noopener">`;
  return k(a+hlInline(x)+"</a>")});
 t=esc(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g,"$1<i>$2</i>")
  .replace(/(^|[\s(])(https:\/\/[^\s<)]+)/g,(_,p,u)=>p+`<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
 return t.replace(/\u0000(\d+)\u0001/g,(_,i)=>keep[i])}
function hlBlocks(lines){let o="",i=0;const n=lines.length;
 while(i<n){const l=lines[i];
  if(!l.trim()){i++;continue}
  let m;
  if(m=l.match(/^(#{2,4})\s+(.*)$/)){o+=`<h3>${hlInline(m[2])}</h3>`;i++;continue}
  if(/^---+\s*$/.test(l)){i++;continue}
  if(m=l.match(/^!\[([^\]]*)\]\(([^)\s]+)\)\s*$/)){i++;const u=m[2].replace(/^\.?\//,"");if(!/^img\/[\w\/.-]+\.(webp|png|jpe?g)$/i.test(u))continue;
   o+=`<figure class="hl-fig"><a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="${esc(m[1])}" loading="lazy" decoding="async"></a>${m[1]?`<figcaption>${hlInline(m[1])}</figcaption>`:""}</figure>`;continue}
  if(/^\s*\|/.test(l)){const rows=[];while(i<n&&/^\s*\|/.test(lines[i]))rows.push(lines[i++].trim().replace(/^\||\|$/g,"").split("|").map(c=>c.trim()));
   const head=rows[0],body=rows.slice(1).filter(r=>!r.every(c=>/^:?-+:?$/.test(c)));
   o+=`<table class="hl-tbl"><thead><tr>${head.map(c=>`<th>${hlInline(c)}</th>`).join("")}</tr></thead><tbody>${body.map(r=>`<tr>${r.map(c=>`<td>${hlInline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;continue}
  if(/^\s*([-*]|\d+\.)\s/.test(l)){const ol=/^\s*\d+\./.test(l),it=[];
   while(i<n&&/^\s*([-*]|\d+\.)\s/.test(lines[i])){let t=lines[i++].replace(/^\s*([-*]|\d+\.)\s+/,"");while(i<n&&/^\s{2,}\S/.test(lines[i])&&!/^\s*([-*]|\d+\.)\s/.test(lines[i]))t+=" "+lines[i++].trim();it.push(t)}
   o+=`<${ol?"ol":"ul"}>${it.map(t=>`<li>${hlInline(t)}</li>`).join("")}</${ol?"ol":"ul"}>`;continue}
  const p=[];while(i<n&&lines[i].trim()&&!/^(#{1,4}\s|\s*\||\s*([-*]|\d+\.)\s|>|---|!\[)/.test(lines[i]))p.push(lines[i++].trim());
  if(p.length)o+=`<p>${hlInline(p.join(" "))}</p>`;else i++}
 return o}
const HL_GO=()=>`<a class="btn pri hl-go" href="#tasten">${T("To key bindings")} →</a>`;
function hlRender(md){
 let L=md.replace(/\r/g,"").split("\n");
 const cut=L.findIndex(l=>/EINRICHTUNG\.md/.test(l));if(cut>=0){L=L.slice(0,cut);while(L.length&&/^(---+)?\s*$/.test(L[L.length-1]))L.pop()}
 let h="",lead=[],secs=[],cur=null,i=0;
 while(i<L.length){const l=L[i];let m;
  if(m=l.match(/^#\s+(.*)$/)){i++;continue}
  if(/^>/.test(l)){const q=[];while(i<L.length&&/^>/.test(L[i]))q.push(L[i++].replace(/^>\s?/,""));
   let tag="";if(m=(q[0]||"").match(/^\[!(\w+)\]/)){tag=m[1].toUpperCase();q.shift()}
   const box=`<aside class="hl-box">${tag==="IMPORTANT"?`<span class="hl-tag">${T("Important")}</span>`:tag?`<span class="hl-tag">${T("Note")}</span>`:""}${hlBlocks(q)}${/Tastaturbelegung|key bindings/i.test(q.join(" "))?HL_GO():""}</aside>`;
   (cur?cur.body:lead).push(box);continue}
  if(m=l.match(/^##\s+(.*)$/)){cur={t:m[1].trim(),lines:[],body:[]};secs.push(cur);i++;continue}
  (cur?cur.lines:lead).push(l);i++;}
 const leadTxt=lead.filter(x=>!x.startsWith("<aside")),leadBox=lead.filter(x=>x.startsWith("<aside"));
 h+=`${user&&member?"":`<p class="small"><a href="#">← ${T("To sign-in")}</a></p>`}<h1>${T("Guide")}</h1><div class="hl-lead">${hlBlocks(leadTxt.filter(l=>!/^(Seite|Page):/.test(l)))}</div>`+leadBox.join("");
 const toc=secs.find(s=>/^(inhalt|contents)$/i.test(s.t));
 const rest=secs.filter(s=>s!==toc);
 h+=`<nav class="set-toc hl-toc" aria-label="${esc(T("Sections"))}">${rest.map(s=>`<a href="#anleitung" data-hl="${esc(hlSlug(s.t))}">${hlInline(s.t)}</a>`).join("")}</nav>`;
 h+=rest.map(s=>{const id=hlSlug(s.t);return `<div class="hl-sec card" id="hl-${esc(id)}"><h2>${hlInline(s.t)}</h2>${s.body.join("")}${hlBlocks(s.lines)}${/tastaturbelegung|key-bindings/.test(id)?HL_GO():""}</div>`}).join("");
 return h}
async function hlLoad(){
 const f=LANG==="de"?"README.md":"README.en.md";
 for(const u of [f,"https://raw.githubusercontent.com/anii-anko/wwm-builds/website/"+f]){
  try{const r=await fetch(u,{cache:"no-cache"});if(!r.ok)continue;const t=await r.text();if(/^\s*</.test(t)||!/^#\s/m.test(t))continue;return t}catch(e){}}
 return null}
async function renderHelp(){const el=$("hl");
 if(hlSrc==null){hlBusy=hlBusy||hlLoad();const t=await hlBusy;hlBusy=null;if(t==null){el.innerHTML=`<h1>${T("Guide")}</h1><div class="card hl-err"><p>${T("The guide could not be loaded right now.")}</p><a class="btn" href="${HL_GH}" target="_blank" rel="noopener">${T("Open guide on GitHub")} ↗</a></div>`;return}hlSrc=t}
 if(location.hash!=="#anleitung")return;
 el.innerHTML=hlRender(hlSrc)}
function hlGo(id){const el=document.getElementById("hl-"+id);if(!el)return;const tc=document.querySelector(".hl-toc");scrollTo({top:el.getBoundingClientRect().top+scrollY-document.querySelector("header").offsetHeight-(tc?tc.offsetHeight:0)-12,behavior:"smooth"})}
$("hl").addEventListener("click",e=>{const a=e.target.closest("a[data-hl]");if(!a)return;e.preventDefault();hlGo(a.dataset.hl)});
