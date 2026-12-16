// basis.js: Supabase-Zugang, Sprache (LANG, T, GT)
// Supabase (öffentliche Werte, Schutz über Datenbankregeln)
const SB_URL="https://fshmxedxfzbtusfyvbze.supabase.co";
const SB_KEY="sb_publishable_a0akNBy-Feu_Y3Xa_vWwlg_Fo5mDntg";
const sb=window.supabase?window.supabase.createClient(SB_URL,SB_KEY):null;

// ===== Sprache (i18n) =====
// Standard: Browsersprache (Deutsch bei de-*, sonst Englisch); Wahl in den Einstellungen gewinnt (localStorage wwm-lang). Schlüssel im Code = englischer Text.
// T(text,...werte): Bedienoberfläche ({0},{1} … werden ersetzt). GT(begriff): Spielbegriffe (Namen, Stats, Beschreibungen),
// Englisch wie im Spiel, Deutsch nur mit belegter Original-Übersetzung aus dem deutschen Spiel (GAME_DE), sonst englisch.
// Gespeicherte Daten (DB, Builds, Profile) bleiben immer englische Schlüssel; übersetzt wird nur die Anzeige.
const LANG=(()=>{let v=null;try{v=localStorage.getItem("wwm-lang")}catch(e){}if(v==="de"||v==="en")return v;const l=(navigator.languages&&navigator.languages[0])||navigator.language||"";return /^de\b/i.test(l)?"de":"en"})();
const LOC=LANG==="de"?"de-DE":"en-GB";
const T=(s,...a)=>{const r=LANG==="de"&&I18N_DE[s]!=null?I18N_DE[s]:s;return a.length?r.replace(/\{(\d)\}/g,(m,i)=>a[i]??m):r};
const GT=s=>LANG==="de"&&s&&GAME_DE[s]||s;
