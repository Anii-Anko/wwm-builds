// wuensche.js: Build-Wünsche auf der Builds-Seite. Wer einen Build für einen Martial Path vermisst, wünscht ihn sich (Pfad + optionaler Kommentar).
// Tabelle build_wuensche (SQL-Update 34). Lesen/Anlegen: Mitglieder. Löschen: eigene Wünsche, Admins alle (auch per RLS erzwungen).
let bwData=null,bwAt=0,bwErr="",bwForm=false;
const BW_LS="wwm-bw-open";
const bwMine=x=>!!(user&&x&&x.user_id===user.id);
async function bwLoad(force){if(!sb||!user||!member)return;if(bwData&&!force&&Date.now()-bwAt<60000)return;
 const {data,error}=await sb.from("build_wuensche").select("*").order("erstellt_am",{ascending:false});
 if(error){bwErr=error.message;bwData=[];return}
 bwErr="";bwData=data||[];bwAt=Date.now()}
async function renderWishes(force){const w=$("bw");if(!w)return;
 if(!sb||!user||!member){w.classList.add("hide");return}
 await bwLoad(force);bwDraw()}
function bwDraw(){const w=$("bw");if(!w||!bwData)return;
 const L=bwData,n=L.length;
 if(!n&&!bwForm&&!bwErr){w.classList.add("hide");w.innerHTML="";return}
 let op=true;try{op=localStorage.getItem(BW_LS)!=="0"}catch(e){}
 if(bwForm)op=true;
 w.classList.remove("hide");
 w.innerHTML=`<details class="card bw-box"${op?" open":""}><summary><b>${T("Build wishes")}</b>${n?` <small>${n}</small>`:""}<span class="small bw-sub">${T("Builds the guild would like to see")}</span></summary>
${bwForm?`<form class="bw-f" id="bw-f" autocomplete="off"><div><label for="bw-p">${T("Martial Path")}</label><select id="bw-p" required><option value="">${T("Choose …")}</option>${PATHS.map(p=>opt(p)).join("")}</select></div>
<div class="bw-fk"><label for="bw-k">${T("Comment (optional)")}</label><textarea id="bw-k" rows="2" maxlength="500" placeholder="${esc(T("e.g. for PvP, with Dear Sword, for beginners …"))}"></textarea></div>
<div class="row"><button type="submit" class="btn pri sm" id="bw-s">${T("Add wish")}</button><button type="button" class="btn sm" id="bw-x">${T("Cancel")}</button><span class="small" id="bw-m" aria-live="polite"></span></div></form>`:""}
${bwErr?`<p class="small">${T("Wishes could not be loaded: ")}${esc(bwErr)}</p>`:""}
${n?`<div class="bw-l">${L.map(x=>`<div class="bw-i${bwMine(x)?" own":""}"><div class="bw-h"><span class="path">${pathB(x.pfad)}</span>${bwMine(x)||isAdmin?`<button type="button" class="vg-kd bw-d" data-id="${x.id}" title="${esc(T(bwMine(x)?"Delete your wish":"Delete wish (admin)"))}" aria-label="${esc(T("Delete wish"))}">${BIN_SVG}</button>`:""}</div>${x.kommentar?`<p>${esc(x.kommentar)}</p>`:""}<span class="small">${esc(x.autor||"?")} · ${new Date(x.erstellt_am).toLocaleDateString(LOC,{dateStyle:"medium"})}</span></div>`).join("")}</div>`:""}
<p class="small" id="bw-m2" aria-live="polite"></p></details>`;
 const d=w.querySelector("details");d.addEventListener("toggle",()=>{try{localStorage.setItem(BW_LS,d.open?"1":"0")}catch(e){}});
 if(bwForm){$("bw-f").addEventListener("submit",bwSend);$("bw-x").onclick=()=>{bwForm=false;bwDraw()};
  $("bw-k").addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();$("bw-f").requestSubmit()}})}
 w.querySelectorAll(".bw-d").forEach(b=>b.onclick=async()=>{
  if(!b.dataset.arm){w.querySelectorAll(".bw-d").forEach(y=>{delete y.dataset.arm;y.classList.remove("arm")});b.dataset.arm=1;b.classList.add("arm");$("bw-m2").textContent=T("Click the bin again to delete the wish.");return}
  b.disabled=true;const id=+b.dataset.id;const {data:del,error}=await sb.from("build_wuensche").delete().eq("id",id).select("id");
  if(error||!del?.length){b.disabled=false;$("bw-m2").textContent=T("Delete failed: ")+(error?.message||T("not allowed"));return}
  bwData=bwData.filter(x=>x.id!==id);bwDraw();const m=$("bw-m2");if(m)m.textContent=T("Wish deleted.")})}
async function bwSend(e){e.preventDefault();const p=$("bw-p").value,k=$("bw-k").value.trim();
 if(!p){$("bw-m").textContent=T("Please choose a Martial Path.");return}
 $("bw-s").disabled=true;$("bw-m").textContent="";
 const {data,error}=await sb.from("build_wuensche").insert({pfad:p,kommentar:k}).select().single();
 if(error){$("bw-s").disabled=false;$("bw-m").textContent=T("Sending failed: ")+error.message;return}
 bwData=[data,...(bwData||[])];bwForm=false;bwDraw();const m=$("bw-m2");if(m)m.textContent=T("Wish added.")}
$("bw-add").addEventListener("click",async()=>{bwForm=true;await bwLoad();if(!bwData)bwData=[];bwDraw();
 $("bw").scrollIntoView({behavior:"smooth",block:"nearest"});$("bw-p")?.focus({preventScroll:true})});
