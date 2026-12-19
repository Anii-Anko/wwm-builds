// videos.js: Videogalerie. Videos liegen woanders (YouTube, Vimeo, Twitch, Streamable oder Videodatei auf eigenem Webspace), gespeichert wird nur der Link.
// Tabellen videos und video_kommentare (SQL-Update 30). Löschen: eigene Einträge, Admins alle (auch per RLS erzwungen). Optional an einen Build gehängt (build_id).
// Ansichten: #videos (Galerie), #videos/neu bzw. #videos/neu/<build-id> (Formular), #videos/<id> (große Ansicht mit Kommentaren als Dialog)
let vgData=null,vgSeen=null,vgCnt={},vgAt=0,vgErr="",vgEdit=null,vgCur=null,vgRet=null,vgKom=[];
const VG_PV="wwm-vg-pv";
let vgPv=(()=>{try{return localStorage.getItem(VG_PV)!=="0"}catch(e){return true}})();
const vgThumb=v=>v&&v.t==="yt"?`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`:"";
const vgMine=x=>!!(user&&x&&x.user_id===user.id);
const vgDate=d=>new Date(d).toLocaleDateString(LOC,{dateStyle:"medium"});
const vgTime=d=>new Date(d).toLocaleString(LOC,{dateStyle:"short",timeStyle:"short"});
const vgBuild=id=>id?all().find(b=>b.id===id):null;
const PLAY_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l14 8-14 8z"/></svg>';
const TALK_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>';
async function vgLoad(force){if(!sb||!user||!member)return;if(vgData&&!force&&Date.now()-vgAt<60000)return;
 const [adm,v,k,g]=await Promise.all([sb.rpc("ist_admin"),sb.from("videos").select("*").order("erstellt_am",{ascending:false}),sb.from("video_kommentare").select("video_id"),sb.from("video_gesehen").select("video_id")]);
 vgSeen=g.error?null:new Set(g.data.map(r=>r.video_id));
 isAdmin=!!adm.data;
 if(v.error){vgErr=v.error.message;vgData=[];return}
 vgErr="";vgData=v.data||[];vgCnt={};(k.data||[]).forEach(r=>{vgCnt[r.video_id]=(vgCnt[r.video_id]||0)+1});vgAt=Date.now();vgBadge()}
// Gesehen-Markierung (Tabelle video_gesehen, SQL-Update 32): ungesehen = keine Zeile. Eigene Videos trägt der Server beim Anlegen als gesehen ein.
const vgNew=x=>!!(vgSeen&&x&&!vgSeen.has(x.id));
function vgBadge(){const el=$("vg-n");if(!el)return;const n=vgData?vgData.filter(vgNew).length:0;
 el.textContent=n>99?"99+":String(n);el.classList.toggle("hide",!n);el.title=T(n===1?"{0} new video":"{0} new videos",n);
 $("vg-all")?.classList.toggle("hide",!n)}
function vgMarkSeen(x){if(!vgNew(x))return;vgSeen.add(x.id);vgBadge();
 sb.from("video_gesehen").insert({video_id:x.id}).then(({error})=>{if(error&&error.code!=="23505")console.warn("video_gesehen:",error.message)})}
setInterval(()=>{if(!document.hidden&&user&&member)vgLoad(true)},180000);
// Kachel: eigenes Vorschaubild (Link) oder automatisch (YouTube-Bild, Einzelbild der Videodatei). Abschaltbar, dann ruhige Fläche mit Plattform-Name
const vgImgOk=u=>/^https:\/\/\S+$/i.test(u||"")&&u.length<=500;
function vgThumbHtml(x,v){const th=vgPv?(vgImgOk(x.bild)?x.bild:vgThumb(v)):"";
 const pic=th?`<img src="${esc(th)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:vgPv&&v&&v.t==="file"?`<video preload="metadata" muted playsinline src="${esc(v.url)}#t=1" tabindex="-1"></video>`:"";
 return `<span class="vg-th${pic?" pic":""}">${pic}<span class="vg-pl">${PLAY_SVG}</span><span class="vg-src">${esc(v?vidName(v):T("Link"))}</span></span>`}
function vgTile(x,small){const v=parseVid(x.url),b=vgBuild(x.build_id),n=vgCnt[x.id]||0;
 const nw=vgNew(x);return `<div class="vg-w"><a class="card vg-t${small?" sm":""}${nw?" nw":""}" href="#videos/${x.id}" data-vg="${x.id}">${nw?`<span class="gs neu vg-nw" title="${esc(T("New video, not viewed yet"))}"><i></i>${T("New")}</span>`:""}${vgThumbHtml(x,v)}<b class="vg-tt">${esc(x.titel)}</b><span class="vg-m"><span>${esc(x.autor||"?")}</span><i>·</i><span>${vgDate(x.erstellt_am)}</span><span class="vg-kc" title="${esc(T(n===1?"{0} comment":"{0} comments",n))}">${TALK_SVG}${n}</span></span>${b&&!small?`<span class="vg-b">${esc(b.titel)}</span>`:""}</a>${v?vgPreBtn(x.id):""}</div>`}
function renderVideos(sub){const w=$("v-videos");
 if(!w.dataset.ok){w.dataset.ok=1;w.innerHTML=`<div class="pghead"><h1>${T("Videos")}<small id="vg-cnt"></small></h1><div class="row"><button type="button" id="vg-all" class="hide">${T("Mark all as seen")}</button><a class="btn pri" href="#videos/neu">${T("+ Add video")}</a></div></div>
<p class="meta vg-intro">${T("Clips and guides from the guild. Videos are only linked (YouTube, Vimeo, Twitch, Streamable or a video file on your own webspace), the site stores nothing but the link. A video only loads when you open it.")}</p>
<form class="card vg-form hide" id="vg-f" autocomplete="off"><h3 id="vg-fh"></h3>
<div><label for="vg-url">${T("Video link")}</label><input id="vg-url" type="url" inputmode="url" spellcheck="false" maxlength="500" required placeholder="https://youtu.be/… · https://clips.twitch.tv/… · https://…/video.mp4" aria-describedby="vg-url-h"><p class="small" id="vg-url-h" aria-live="polite"></p></div>
<div class="two"><div><label for="vg-ti">${T("Title")}</label><input id="vg-ti" maxlength="100" required placeholder="${esc(T("e.g. Umbrella burst rotation in the raid"))}"></div>
<div><label for="vg-bd">${T("Build (optional)")}</label><select id="vg-bd"></select></div></div>
<div><label for="vg-im">${T("Preview image (optional)")}</label><input id="vg-im" type="url" inputmode="url" spellcheck="false" maxlength="500" placeholder="https://…/bild.jpg" aria-describedby="vg-im-h"><p class="small" id="vg-im-h">${T("Link to an image (https), e.g. a screenshot. Without it YouTube videos and video files get a preview automatically, Twitch, Vimeo and Streamable show a placeholder.")}</p><div id="vg-im-p" class="vg-im-p"></div></div>
<div><label for="vg-ds">${T("Description (optional)")}</label><textarea id="vg-ds" rows="3" maxlength="1000" placeholder="${esc(T("What does the video show?"))}"></textarea></div>
<div class="row"><button class="pri" type="submit" id="vg-s"></button><button type="button" id="vg-x">${T("Cancel")}</button><span class="small" id="vg-msg" aria-live="polite"></span></div></form>
<div class="lxbar bbar vg-bar"><div class="filters"><div class="lxq"><label for="vg-q" class="vh">${T("Search")}</label><input id="vg-q" type="search" placeholder="${esc(T("Title, author, build …"))}"></div><div><label for="vg-fb" class="vh">Build</label><select id="vg-fb"></select></div><div><label for="vg-fa" class="vh">${T("From")}</label><select id="vg-fa"><option value="">${T("Everyone")}</option><option value="me">${T("Only mine")}</option></select></div></div>
<button type="button" class="btn sm vg-pvb" id="vg-pv" aria-pressed="false" title="${esc(T("Thumbnails are loaded from the video sites (e.g. YouTube) or from the linked image."))}"></button></div>
<p class="small" id="vg-msg2" aria-live="polite"></p>
<div class="vg-grid" id="vg-list"></div>`;
  $("vg-q").addEventListener("input",vgDraw);$("vg-fb").addEventListener("input",vgDraw);$("vg-fa").addEventListener("input",vgDraw);
  $("vg-pv").onclick=()=>{vgPv=!vgPv;try{localStorage.setItem(VG_PV,vgPv?"1":"0")}catch(e){}vgDraw()};
  $("vg-all").onclick=async()=>{const bt=$("vg-all");bt.disabled=true;const {error}=await sb.rpc("alle_videos_gesehen");bt.disabled=false;
   if(error){$("vg-msg2").textContent=T("Marking failed: ")+error.message;return}vgData.forEach(x=>vgSeen?.add(x.id));vgBadge();vgDraw()};
  $("vg-url").addEventListener("input",vgUrlHint);$("vg-im").addEventListener("input",vgImHint);
  $("vg-x").onclick=()=>{location.hash="#videos"};
  $("vg-f").addEventListener("submit",vgSave);
  $("vg-list").addEventListener("click",vgTileClick)}
 const nf=/^neu(?:\/([\w-]+))?$/.exec(sub||""),ed=/^bearbeiten\/(\d+)$/.exec(sub||""),op=/^(\d+)$/.exec(sub||"");
 if(!nf&&!ed)vgFormOn(false);
 if(!op)vgClose(true);
 const go=()=>{if(nf)vgForm(null,nf[1]);if(ed)vgForm(+ed[1]);vgDraw();if(op)vgOpen(+op[1],false)};
 if(vgData){go();vgLoad().then(()=>{if(!$("v-videos").classList.contains("hide"))vgDraw()})}else{$("vg-list").innerHTML=`<p class="meta">${T("Loading videos …")}</p>`;vgLoad().then(go)}}
function vgDraw(){if(!vgData)return;vgBadge();const q=$("vg-q").value.trim().toLowerCase(),fb=$("vg-fb").value,fa=$("vg-fa").value;
 const withB=[...new Set(vgData.map(x=>x.build_id).filter(Boolean))].map(vgBuild).filter(Boolean).sort((a,b)=>a.titel.localeCompare(b.titel));
 $("vg-fb").innerHTML=`<option value="">${T("All builds")}</option>`+withB.map(b=>`<option value="${esc(b.id)}"${b.id===fb?" selected":""}>${esc(b.titel)}</option>`).join("");
 $("vg-fb").closest("div").classList.toggle("hide",!withB.length);
 const L=vgData.filter(x=>(!fb||x.build_id===fb)&&(!fa||vgMine(x))&&(!q||(x.titel+" "+x.autor+" "+x.beschreibung+" "+(vgBuild(x.build_id)?.titel||"")).toLowerCase().includes(q)));
 const n=vgData.length;$("vg-cnt").textContent=n?(L.length<n?T("{0} of {1} videos",L.length,n):T(n===1?"{0} video":"{0} videos",n)):"";
 const pv=$("vg-pv");pv.setAttribute("aria-pressed",vgPv);pv.classList.toggle("on",vgPv);pv.textContent=vgPv?T("Hide thumbnails"):T("Show thumbnails");
 $("vg-list").innerHTML=vgErr?`<p class="meta">${T("Videos could not be loaded: ")}${esc(vgErr)}</p>`:L.length?L.map(x=>vgTile(x)).join(""):`<div class="card empty"><p class="meta">${n?T("No videos for this filter."):T("No videos yet. Add the first one!")}</p>${n?"":`<a class="btn pri" href="#videos/neu">${T("+ Add video")}</a>`}</div>`}
function vgTileClick(e){const a=e.target.closest("[data-vg]");if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;e.preventDefault();vgOpen(+a.dataset.vg,true)}
// Formular offen: nur das Formular zeigen, Suche/Filter/Liste und Kopf-Buttons ausblenden (CSS .vg-fo)
function vgFormOn(on){$("vg-f").classList.toggle("hide",!on);$("v-videos").classList.toggle("vg-fo",on)}
// Formular: neu (optional mit Build vorbelegt) oder eigenes Video bearbeiten
function vgForm(id,bid){const x=id?vgData.find(v=>v.id===id):null;
 if(id&&(!x||!vgMine(x))){$("vg-msg2").textContent=T("You can only edit your own videos.");return}
 vgEdit=x?x.id:null;const f=$("vg-f");vgFormOn(true);$("vg-msg2").textContent="";
 $("vg-fh").textContent=x?T("Edit video"):T("Add video");$("vg-s").textContent=x?T("Save"):T("Add video");$("vg-msg").textContent="";
 $("vg-url").value=x?.url||"";$("vg-ti").value=x?.titel||"";$("vg-ds").value=x?.beschreibung||"";$("vg-im").value=x?.bild||"";vgImHint();
 const sel=x?x.build_id:(bid&&vgBuild(bid)?bid:"");
 $("vg-bd").innerHTML=`<option value="">${T("No build")}</option>`+all().filter(b=>!b.entwurf).sort((a,b)=>a.titel.localeCompare(b.titel)).map(b=>`<option value="${esc(b.id)}"${b.id===sel?" selected":""}>${esc(b.titel)}${b.quelle==="import"?"":" · "+esc(b.autor)}</option>`).join("");
 vgUrlHint();setTimeout(()=>{f.scrollIntoView({block:"nearest"});$(x?"vg-ti":"vg-url").focus()},0)}
function vgImHint(){const el=$("vg-im"),raw=el.value.trim(),ok=!raw||vgImgOk(raw);el.classList.toggle("bad",!ok);$("vg-im-h").classList.toggle("err",!ok);
 const p=$("vg-im-p");if(p.dataset.k!==raw){p.dataset.k=raw;p.innerHTML=raw&&ok?`<img src="${esc(raw)}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.textContent=T('Image could not be loaded. Check the link.')">`:""}}
function vgUrlHint(){const el=$("vg-url"),h=$("vg-url-h"),raw=el.value.trim(),v=parseVid(raw),bad=!!raw&&!v;
 el.classList.toggle("bad",bad);h.classList.toggle("err",bad);
 h.textContent=!raw?T("YouTube (also unlisted), Vimeo, Twitch clip or video, Streamable, or a video file (.mp4, .webm, .ogg) on your own webspace. Only https links."):bad?T("Invalid link: only https links to YouTube, Vimeo, Twitch, Streamable or video files (.mp4, .webm, .ogg)."):T("Detected: {0}",vidName(v))+(v.t==="file"?" · "+T("Some webhosts block playback on other sites. Test the video after adding it."):"")}
async function vgSave(e){e.preventDefault();const url=$("vg-url").value.trim(),titel=$("vg-ti").value.trim(),beschreibung=$("vg-ds").value.trim(),build_id=$("vg-bd").value||null,bild=$("vg-im").value.trim();
 if(!parseVid(url)){$("vg-msg").textContent=T("The video link is invalid. Please fix it.");$("vg-url").focus();return}
 if(!titel){$("vg-ti").focus();return}
 if(bild&&!vgImgOk(bild)){$("vg-msg").textContent=T("The preview image link is invalid. Please fix or clear it.");$("vg-im").focus();return}
 $("vg-s").disabled=true;$("vg-msg").textContent=T("Saving …");
 const row={url,titel,beschreibung,build_id,bild};
 const {data,error}=vgEdit?await sb.from("videos").update(row).eq("id",vgEdit).select().maybeSingle():await sb.from("videos").insert(row).select().single();
 $("vg-s").disabled=false;
 if(error||!data){$("vg-msg").textContent=T("Saving failed: ")+(error?.message||T("not allowed"));return}
 const i=vgData.findIndex(v=>v.id===data.id);if(i>=0)vgData[i]=data;else vgData.unshift(data);
 vgEdit=null;vgFormOn(false);$("vg-msg").textContent="";
 history.replaceState(null,"","#videos");vgDraw();$("vg-msg2").textContent=T("Video saved.");vgOpen(data.id,true)}
// Vorladen und Weiterschauen: Player liegen in einem festen Bereich des Dialogs (#vg-pool) und bleiben dort, auch wenn der Dialog zu ist.
// Ein Iframe darf nie umgehängt werden (sonst lädt er neu), daher wird nur ein- und ausgeblendet. Max. VG_POOL Player gleichzeitig.
// Videodatei: preload="auto", der Browser puffert sie. YouTube/Vimeo: Player lädt vor, beim Schließen wird pausiert (Weiterschauen an der Stelle).
// Twitch/Streamable lassen sich von außen nicht pausieren: angesehen = beim Schließen entfernt, nur vorgeladen = bleibt.
const vgPool=new Map(),VG_POOL=4;
const VG_SPIN_SVG='<svg class="vg-spin" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 0 1 8 8"/></svg>',VG_OK_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const vgCtl=v=>v.t==="yt"||v.t==="vimeo"||v.t==="file";
function vgPreBtn(id){const p=vgPool.get(id),st=p?(p.ok?"ok":"ld"):"";
 const t=st==="ok"?T("Preloaded, opens right away. Click to discard."):st==="ld"?T("Preloading …"):T("Preload video so it opens right away");
 const lab=st==="ok"?T("Ready"):st==="ld"?(p.pct!=null?p.pct+"%":T("Loading")):T("Preload");
 return `<button type="button" class="vg-pre${st?" "+st:""}" data-pre="${id}" title="${esc(t)}" aria-label="${esc(t)}">${st==="ok"?VG_OK_SVG:st==="ld"?VG_SPIN_SVG:""}<span>${esc(lab)}</span></button>`}
function vgPreUpd(id){document.querySelectorAll(`[data-pre="${id}"]`).forEach(b=>{b.outerHTML=vgPreBtn(id)})}
function vgBoxInit(){const d=$("vgdlg");if($("vg-pool"))return;
 d.innerHTML=`<div class="vg-box"><button type="button" class="vg-x" id="vg-close" aria-label="${esc(T("Close"))}" title="${esc(T("Close (Esc)"))}">×</button><div class="vg-main" id="vg-pool"><div class="vid vg-pp vg-nolink"></div></div><div class="vg-side" id="vg-side"></div></div>`;
 $("vg-close").onclick=()=>vgClose();d.onclick=e=>{if(e.target===d)vgClose()}}
function vgSrcFor(v,auto){let u=vidSrc(v);if(!auto)u=u.replace(/autoplay=(1|true)/,v.t==="twc"||v.t==="twv"?"autoplay=false":"autoplay=0");
 if(v.t==="yt")u+="&enablejsapi=1&origin="+encodeURIComponent(location.origin);if(v.t==="vimeo")u+="&api=1";return u}
function vgPlayer(x,auto){let p=vgPool.get(x.id);if(p)return p;const v=parseVid(x.url);if(!v)return null;vgBoxInit();
 const w=document.createElement("div");w.className="vid vg-pp";p={id:x.id,v,w,ok:false,pct:null,seen:false,at:Date.now()};
 if(v.t==="file"){const el=document.createElement("video");el.controls=true;el.playsInline=true;el.preload=auto?"auto":"metadata";
  // Browser puffern pausierte Videos nur ein Stück (Chrome z. B. ein paar MB). Fürs Vorladen daher die ganze Datei holen (braucht CORS beim Webhost), sonst preload="auto" als Notlösung
  const upd=()=>{if(p.blob!=null||p.cors||!el.duration||!isFinite(el.duration))return;let e=0;for(let i=0;i<el.buffered.length;i++)e=Math.max(e,el.buffered.end(i));const pct=Math.min(100,Math.round(e/el.duration*100));if(pct!==p.pct){p.pct=pct;if(pct>=99)p.ok=true;vgPreUpd(x.id)}};
  el.addEventListener("progress",upd);el.addEventListener("error",()=>{if(p.blob==null){p.ok=true;vgPreUpd(x.id)}});
  el.src=v.url;if(auto)el.autoplay=true;w.append(el);
  if(!auto)vgFetchFile(p,el)}
 else{const f=document.createElement("iframe");f.title=vidName(v)+" "+T("Video");
  f.setAttribute("allow","autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write; web-share");f.allowFullscreen=true;
  f.setAttribute("referrerpolicy","strict-origin-when-cross-origin");f.setAttribute("sandbox","allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox");
  f.addEventListener("load",()=>{p.ok=true;vgPreUpd(x.id);if(v.t==="yt")vgCmd(p,"listening")});f.src=vgSrcFor(v,auto);w.append(f)}
 $("vg-pool").append(w);vgPool.set(x.id,p);
 // Älteste nicht sichtbare Player entfernen
 const L=[...vgPool.values()].filter(q=>q.id!==vgCur?.id&&q.id!==x.id).sort((a,b)=>a.at-b.at);while(vgPool.size>VG_POOL&&L.length)vgDrop(L.shift().id);
 return p}
async function vgFetchFile(p,el){const ac=new AbortController();p.ac=ac;p.blob="";
 try{const r=await fetch(p.v.url,{mode:"cors",signal:ac.signal});if(!r.ok||!r.body)throw new Error("HTTP "+r.status);
  const len=+r.headers.get("content-length")||0,rd=r.body.getReader(),parts=[];let got=0;
  for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;if(len){const pct=Math.min(99,Math.floor(got/len*100));if(pct!==p.pct){p.pct=pct;vgPreUpd(p.id)}}}
  const url=URL.createObjectURL(new Blob(parts,{type:r.headers.get("content-type")||"video/mp4"}));p.blob=url;
  const t=el.currentTime,pl=!el.paused;el.preload="auto";el.src=url;if(t)el.currentTime=t;if(pl)el.play().catch(()=>{});
  p.ok=true;p.pct=100;vgPreUpd(p.id)}
 catch(e){if(ac.signal.aborted)return;p.blob=null;p.cors=true;vgWarm(p,el)}}
// Ohne CORS: ein zweites, unsichtbares und stummes Video spielt die Datei im Schnelldurchlauf (16x) einmal durch.
// Der Browser legt die geladenen Stücke in seinen HTTP-Cache, das sichtbare Video holt sie danach von dort. Klappt bei Hostern, die Caching erlauben (fast alle statischen Dateien).
function vgWarm(p,el){const wv=document.createElement("video");wv.muted=true;wv.playsInline=true;wv.preload="auto";wv.setAttribute("aria-hidden","true");wv.className="vg-warm";p.warm=wv;
 const fin=()=>{if(p.ok)return;p.ok=true;p.pct=100;wv.pause();wv.removeAttribute("src");wv.load();wv.remove();p.warm=null;el.preload="auto";vgPreUpd(p.id)};
 const upd=()=>{if(!wv.duration||!isFinite(wv.duration))return;let e=wv.currentTime;for(let i=0;i<wv.buffered.length;i++)e=Math.max(e,wv.buffered.end(i));const pct=Math.min(99,Math.floor(e/wv.duration*100));if(pct!==p.pct){p.pct=pct;vgPreUpd(p.id)}if(e>=wv.duration-.3)fin()};
 wv.addEventListener("loadedmetadata",()=>{wv.playbackRate=16;wv.play().catch(()=>{el.preload="auto";el.load()})});
 ["progress","timeupdate"].forEach(t=>wv.addEventListener(t,upd));wv.addEventListener("ended",fin);
 wv.addEventListener("error",()=>{if(!p.ok){p.ok=true;wv.remove();p.warm=null;el.preload="auto";el.load();vgPreUpd(p.id)}});
 wv.src=p.v.url;document.body.append(wv)}
function vgDrop(id){const p=vgPool.get(id);if(!p)return;p.ac?.abort();if(p.warm){p.warm.pause();p.warm.remove()}if(p.blob)URL.revokeObjectURL(p.blob);p.w.remove();vgPool.delete(id);vgPreUpd(id)}
// Steuerung per postMessage (YouTube IFrame API, Vimeo Player API)
function vgCmd(p,c){const f=p.w.querySelector("iframe"),el=p.w.querySelector("video");
 if(el){if(c==="play")el.play().catch(()=>{});if(c==="pause")el.pause();return}
 if(!f||!f.contentWindow)return;
 if(p.v.t==="yt")f.contentWindow.postMessage(JSON.stringify(c==="listening"?{event:"listening",id:p.id}:{event:"command",func:c==="play"?"playVideo":"pauseVideo",args:[]}),"https://www.youtube-nocookie.com");
 if(p.v.t==="vimeo"&&c!=="listening")f.contentWindow.postMessage(JSON.stringify({method:c}),"https://player.vimeo.com")}
function vgPreload(id){const x=vgData&&vgData.find(v=>v.id===id);if(!x)return;const p=vgPool.get(id);
 if(p){if(!p.ok)return;if(vgCur?.id!==id){vgDrop(id)}return}
 vgPlayer(x,false);vgPreUpd(id)}
document.addEventListener("click",e=>{const b=e.target.closest("[data-pre]");if(!b)return;e.preventDefault();e.stopPropagation();vgPreload(+b.dataset.pre)},true);
// Große Ansicht als Dialog: Video links, rechts Infos und Kommentare (schmal: untereinander)
function vgOpen(id,push){const x=vgData&&vgData.find(v=>v.id===id);
 if(!x){$("vg-msg2").textContent=T("Video not found. It may have been deleted.");history.replaceState(null,"","#videos");return}
 if(push){vgRet=null;history.pushState(null,"","#videos/"+id)}
 vgCur=x;vgMarkSeen(x);const v=parseVid(x.url),b=vgBuild(x.build_id),d=$("vgdlg");vgBoxInit();
 const old=vgPool.get(x.id),p=v?vgPlayer(x,true):null;if(p)p.at=Date.now();
 vgPool.forEach(q=>q.w.classList.toggle("on",q===p));
 const nl=$("vg-pool").querySelector(".vg-nolink");nl.classList.toggle("on",!p);nl.innerHTML=p?"":`<a class="vid-load" href="${esc(/^https:\/\//.test(x.url)?x.url:"#videos")}" target="_blank" rel="noopener"><b>${T("Open video")} ↗</b></a>`;
 if(old&&p){if(vgCtl(p.v))vgCmd(p,"play")}
 if(p)p.seen=true;
 $("vg-side").innerHTML=`<h2 id="vgdlg-h">${esc(x.titel)}</h2>
<p class="meta vg-by">${T("by {0}",mpN(x.user_id,x.autor))} · ${vgDate(x.erstellt_am)}${v?` · <a href="${esc(x.url)}" target="_blank" rel="noopener">${T("Open on {0}",esc(vidName(v)))} ↗</a>`:""}</p>
${b?`<a class="tag vg-bl" href="#build-${esc(b.id)}">Build: ${esc(b.titel)}</a>`:""}
${x.beschreibung?`<p class="vg-ds">${esc(x.beschreibung)}</p>`:""}
${vgMine(x)||isAdmin?`<div class="row vg-act">${vgMine(x)?`<a class="btn sm" href="#videos/bearbeiten/${x.id}">${T("Edit")}</a>`:""}<button type="button" class="btn sm dng" id="vg-del" title="${esc(T(vgMine(x)?"Delete your video":"Delete video (admin)"))}">${T("Delete")}</button><span class="small" id="vg-dm" aria-live="polite"></span></div>`:""}
<h3 class="vg-kh">${T("Comments")} <span id="vg-kn"></span></h3>
<div id="vg-kl" class="vg-kl"><p class="small">${T("Loading comments …")}</p></div>
<form id="vg-kf" class="vg-kf"><label for="vg-kt" class="vh">${T("Write a comment")}</label><textarea id="vg-kt" rows="2" maxlength="1000" required placeholder="${esc(T("Write a comment …"))}"></textarea><div class="row"><button type="submit" class="btn pri sm" id="vg-ks">${T("Send")}</button>${EMO_BTN()}<span class="small" id="vg-km" aria-live="polite"></span></div></form></div>`;
 d.classList.remove("hide");document.body.classList.add("vg-open");
 $("vg-close").focus();
 $("vg-kf").addEventListener("submit",vgKSend);
 $("vg-kt").addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();$("vg-kf").requestSubmit()}});
 let armed=false;$("vg-del")?.addEventListener("click",async()=>{const bt=$("vg-del");
  if(!armed){armed=true;bt.textContent=T("Really delete?");$("vg-dm").textContent=T("Click again to delete permanently.");return}
  bt.disabled=true;const {data:del,error}=await sb.from("videos").delete().eq("id",x.id).select("id");bt.disabled=false;
  if(error||!del?.length){$("vg-dm").textContent=T("Delete failed: ")+(error?.message||T("not allowed"));return}
  vgData=vgData.filter(y=>y.id!==x.id);delete vgCnt[x.id];vgClose();vgDrop(x.id);$("vg-msg2").textContent=T("Video deleted.")});
 vgKLoad(x.id)}
function vgClose(silent){const d=$("vgdlg");if(!d||d.classList.contains("hide"))return;
 const id=vgCur?.id,p=vgPool.get(id);
 if(p){if(vgCtl(p.v))vgCmd(p,"pause");else if(p.seen)vgDrop(id);p&&p.w.classList.remove("on")}
 d.classList.add("hide");$("vg-side").innerHTML="";document.body.classList.remove("vg-open");vgCur=null;if(id)vgPreUpd(id);
 if(silent)return;
 if(vgRet){const r=vgRet;vgRet=null;location.hash=r;return}
 history.replaceState(null,"","#videos");
 if(!$("v-videos").classList.contains("hide")){vgDraw();const t=document.querySelector(`[data-vg="${id}"]`);if(t)t.focus({preventScroll:true})}}
addEventListener("keydown",e=>{if(e.key==="Escape"&&vgCur&&!iselCur){e.preventDefault();vgClose()}});
// Woher kam man? Wer aus einem Build heraus ein Video öffnet, landet beim Schließen wieder dort
addEventListener("hashchange",e=>{const o=new URL(e.oldURL).hash;if(/^#videos\/\d+$/.test(location.hash))vgRet=o&&!o.startsWith("#videos")?o:null});
async function vgKLoad(id){const {data,error}=await sb.from("video_kommentare").select("*").eq("video_id",id).order("erstellt_am",{ascending:true});
 if(vgCur?.id!==id)return;
 if(error){$("vg-kl").innerHTML=`<p class="small">${T("Comments could not be loaded: ")}${esc(error.message)}</p>`;return}
 vgKom=data||[];vgCnt[id]=vgKom.length;vgKDraw()}
function vgKDraw(){$("vg-kn").textContent=vgKom.length?`(${vgKom.length})`:"";
 $("vg-kl").innerHTML=vgKom.length?vgKom.map(k=>`<div class="vg-k${vgMine(k)?" own":""}"><div class="vg-kt"><b>${mpN(k.user_id,k.autor)}</b><span class="small">${vgTime(k.erstellt_am)}</span>${vgMine(k)||isAdmin?`<button type="button" class="vg-kd" data-id="${k.id}" title="${esc(T(vgMine(k)?"Delete your comment":"Delete comment (admin)"))}" aria-label="${esc(T("Delete comment"))}">${BIN_SVG}</button>`:""}</div><p>${esc(k.text)}</p></div>`).join(""):`<p class="small">${T("No comments yet.")}</p>`;
 $("vg-kl").querySelectorAll(".vg-kd").forEach(b=>b.onclick=async()=>{
  if(!b.dataset.arm){$("vg-kl").querySelectorAll(".vg-kd").forEach(y=>{delete y.dataset.arm;y.classList.remove("arm")});b.dataset.arm=1;b.classList.add("arm");$("vg-km").textContent=T("Click the bin again to delete the comment.");return}
  b.disabled=true;const id=+b.dataset.id;const {data:del,error}=await sb.from("video_kommentare").delete().eq("id",id).select("id");
  if(error||!del?.length){b.disabled=false;$("vg-km").textContent=T("Delete failed: ")+(error?.message||T("not allowed"));return}
  vgKom=vgKom.filter(k=>k.id!==id);if(vgCur)vgCnt[vgCur.id]=vgKom.length;$("vg-km").textContent=T("Comment deleted.");vgKDraw()})}
async function vgKSend(e){e.preventDefault();const t=$("vg-kt").value.trim();if(!t||!vgCur)return;const id=vgCur.id;
 $("vg-ks").disabled=true;$("vg-km").textContent="";
 const {data,error}=await sb.from("video_kommentare").insert({video_id:id,text:t}).select().single();
 $("vg-ks").disabled=false;
 if(error){$("vg-km").textContent=T("Sending failed: ")+error.message;return}
 if(vgCur?.id!==id)return;
 $("vg-kt").value="";vgKom.push(data);vgCnt[id]=vgKom.length;vgKDraw();const l=$("vg-kl");l.scrollTop=l.scrollHeight}
// Build-Ansicht: Videos aus der Galerie, die an diesem Build hängen, plus Link zum Hinzufügen
async function vgBuildBox(b){const slot=$("d-vg");if(!slot)return;await vgLoad();
 if($("d-vg")!==slot||!vgData)return;
 const L=vgData.filter(x=>x.build_id===b.id);
 slot.innerHTML=`<div class="vg-bh"><h2 class="dsec" id="ds-vg">${T("Videos")}${L.length?` <small>${L.length}</small>`:""}</h2><a class="btn sm" href="#videos/neu/${esc(b.id)}">${T("+ Add video")}</a></div>${L.length?`<div class="vg-grid sm">${L.map(x=>vgTile(x,true)).join("")}</div>`:`<p class="small">${T("No videos for this build yet. Clips of the rotation in action help others a lot.")}</p>`}`}
