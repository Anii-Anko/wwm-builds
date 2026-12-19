// datenbank.js: Builds laden, Favoriten, Gesehen-Markierung
// Datenbank
// entOk: Spalte builds.entwurf vorhanden (SQL-Update 43), erst dann gibt es private Entwürfe
let entOk=false;
const entB=b=>b.entwurf?`<b class="bc-ent" title="${esc(T("Draft: only you can see this build"))}">${T("Draft")}</b>`:"";
async function loadBuilds(){
 if(!sb){status(T("Database not reachable."));return}
 const {data,error}=await sb.from("builds").select("*").order("geaendert_am",{ascending:false});
 if(error){status(T("Builds could not be loaded: ")+error.message);return}
 if(data.length)entOk="entwurf" in data[0];
 $("fs-ent").hidden=!entOk;if(!entOk&&$("fs").value==="entwurf")$("fs").value="";
 builds=data.map(fromRow);
 status("");
 await Promise.all([loadSeen(),loadFavs()]);
}
// Favoriten-Sterne pro Person (Tabelle build_sterne aus update-21; fehlt sie, bleibt alles ausgeblendet)
let favs=null,favTab=sessionStorage.getItem("wwm-fav-tab")==="1",wishTab=sessionStorage.getItem("wwm-fav-tab")==="w";if(wishTab)favTab=false;
const STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>';
async function loadFavs(){
 if(!sb||!user||!member){favs=null;favUi();return}
 const {data,error}=await sb.from("build_sterne").select("build_id");
 favs=error?null:new Set(data.map(r=>r.build_id));
 favUi();if(!$("v-builds").classList.contains("hide"))renderList();
}
const favT=on=>on?T("Remove from favorites"):T("Mark as favorite");
const favBtn=(b,cls="")=>{if(!favs)return "";const on=favs.has(b.id);return `<span class="fav${on?" on":""}${cls?" "+cls:""}" role="button" tabindex="0" data-fav="${esc(b.id)}" aria-pressed="${on}" aria-label="${favT(on)}" title="${favT(on)}">${STAR}</span>`};
function favUi(){
 $("b-tabs").classList.remove("hide");$("b-tabs").querySelector('[data-fv="1"]').classList.toggle("hide",!favs);if(!favs)favTab=false;
 const n=favs?builds.filter(b=>favs.has(b.id)).length:0;$("fav-n").textContent=n?String(n):"";
 document.querySelectorAll("#b-tabs button").forEach(x=>{const on=x.dataset.fv===(wishTab?"w":favTab?"1":"0");x.classList.toggle("on",on);x.setAttribute("aria-selected",on)});
 document.querySelectorAll("[data-fav]").forEach(el=>{const on=!!favs?.has(el.dataset.fav);el.classList.toggle("on",on);el.setAttribute("aria-pressed",on);el.title=favT(on);el.setAttribute("aria-label",favT(on))});
}
async function toggleFav(id){
 if(!favs||!user)return;const on=!favs.has(id);
 on?favs.add(id):favs.delete(id);favUi();
 const {error}=on?await sb.from("build_sterne").insert({build_id:id}):await sb.from("build_sterne").delete().eq("build_id",id).eq("user_id",user.id);
 if(error&&error.code!=="23505"){on?favs.delete(id):favs.add(id);favUi();status(T("Favorite could not be saved: ")+error.message);return}
 if(favTab&&!$("v-builds").classList.contains("hide"))renderList();
}
document.addEventListener("click",e=>{const el=e.target.closest("[data-fav]");if(!el)return;e.preventDefault();e.stopPropagation();toggleFav(el.dataset.fav)},true);
document.addEventListener("keydown",e=>{if(e.key!=="Enter"&&e.key!==" ")return;const el=e.target.closest?.("[data-fav]");if(!el)return;e.preventDefault();e.stopPropagation();toggleFav(el.dataset.fav)},true);
document.querySelectorAll("#b-tabs button").forEach(x=>x.onclick=()=>{favTab=x.dataset.fv==="1";wishTab=x.dataset.fv==="w";sessionStorage.setItem("wwm-fav-tab",x.dataset.fv);favUi();renderList()});
// Gesehen-Markierung pro Person (Tabellen aus update-11; fehlen sie, bleibt alles ausgeblendet)
// gsAb = Stichtag (davor gilt alles als gelesen), gsMap = build_id -> letztes Ansehen. Eigene Builds zählen nie.
let gsAb=null,gsMap={};
const tms=s=>s?Date.parse(String(s).replace(/(\.\d{3})\d+/,"$1"))||0:0;
async function loadSeen(){
 if(!sb||!user||!member){gsAb=null;gsBadge();return}
 const st=await sb.rpc("gesehen_start");
 if(st.error||!st.data){gsAb=null;gsBadge();return}
 const {data,error}=await sb.from("builds_gesehen").select("build_id,gesehen_am");
 gsAb=tms(st.data);gsMap=error?{}:Object.fromEntries(data.map(r=>[r.build_id,tms(r.gesehen_am)]));
 gsBadge();if(!$("v-builds").classList.contains("hide"))renderList();
}
function seenState(b){
 if(!gsAb||!user||!b||b.owner===user.id)return "";
 const g=gsMap[b.id]||0;
 if(!g&&tms(b.erstellt)>gsAb)return "neu";
 return tms(b.geaendert)>Math.max(g,gsAb)?"geaendert":"";
}
function gsBadge(){const el=$("b-n");if(!el)return;
 const L=builds.map(seenState),nN=L.filter(x=>x==="neu").length,nG=L.filter(x=>x==="geaendert").length,n=nN+nG;
 el.textContent=n>99?"99+":String(n);el.classList.toggle("hide",!n);
 el.title=[nN?T("{0} new",nN):"",nG?T("{0} changed",nG):""].filter(Boolean).join(", ")+" "+T("since your last visit");
 $("gs-all")?.classList.toggle("hide",!n)}
const seenMark=b=>{const s=seenState(b);return s==="neu"?`<span class="gs neu" title="${esc(T("New build, not viewed yet"))}"><i></i>${T("New")}</span>`:s==="geaendert"?`<span class="gs chg" title="${esc(T("Changed since your last visit"))}"><i></i>${T("Changed")}</span>`:""};
function markSeen(b){
 if(!gsAb||!user||!b||b.owner===user.id)return;
 gsMap[b.id]=Math.max(Date.now(),tms(b.geaendert),tms(b.erstellt));gsBadge();
 sb.rpc("build_gesehen",{bid:b.id}).then(({error})=>{if(error)console.warn("build_gesehen:",error.message)});
}
$("gs-all").onclick=async()=>{const bt=$("gs-all");bt.disabled=true;
 const {error}=await sb.rpc("alle_builds_gesehen");bt.disabled=false;
 if(error){status(T("Marking failed: ")+error.message);return}
 await loadSeen();renderList()};
