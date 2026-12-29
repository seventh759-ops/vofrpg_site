// 日本語・英語の切り替えと、お知らせ・最新の版（ゲームと同じ Supabase の表を、読むだけの公開用の鍵で読む）。
const SUPABASE_URL = "https://tgosemvsfdukbptounnl.supabase.co";
const SUPABASE_KEY = "sb_publishable_s4jqzye2zqxlVo00lfdrVQ_-huuTyRn";

// ---- 言語：はじめはブラウザの言語（日本語なら日本語、それ以外は英語）。選んだ方を覚えておく ----
function initialLang() {
  try {
    const saved = localStorage.getItem("vof_lang");
    if (saved === "ja" || saved === "en") return saved;
  } catch (e) { /* 使えなければ、ブラウザの言語で */ }
  return (navigator.language || "").toLowerCase().startsWith("ja") ? "ja" : "en";
}
let lang = initialLang();
const T = (ja, en) => (lang === "en" ? en : ja);

function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-en]").forEach(el => {
    if (el.dataset.ja === undefined) el.dataset.ja = el.innerHTML; // 日本語（もとの中身）を覚えておく
    el.innerHTML = lang === "en" ? el.dataset.en : el.dataset.ja;
  });
  document.querySelectorAll(".lang").forEach(b => (b.innerHTML = lang === "en" ? "JA / <b>EN</b>" : "<b>JA</b> / EN"));
  renderVersion();
  renderNews();
}

document.querySelectorAll(".lang").forEach(b => b.addEventListener("click", () => {
  lang = lang === "en" ? "ja" : "en";
  try { localStorage.setItem("vof_lang", lang); } catch (e) { /* 覚えられなくても切り替えはできる */ }
  applyLang();
}));

// ---- Supabase ----
async function get(path) {
  const res = await fetch(SUPABASE_URL + path, { headers: { apikey: SUPABASE_KEY } });
  if (!res.ok) throw new Error(res.status);
  return res.json();
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

let version = null;    // { version, url }
let news = null;       // お知らせの行（読めなければ "error"）

function renderVersion() {
  document.querySelectorAll(".js-version").forEach(e => (e.textContent = version ? T("最新 ", "Latest ") + version.version : T("最新版", "Latest")));
  if (version && version.url && /^https?:\/\//.test(version.url)) document.querySelectorAll(".js-download").forEach(a => (a.href = version.url));
}

function renderNews() {
  const box = document.getElementById("news-list");
  if (!box) return;
  if (news === null) { box.innerHTML = `<p class="note">${T("読み込み中…", "Loading…")}</p>`; return; }
  if (news === "error") { box.innerHTML = `<p class="note">${T("お知らせを読めませんでした。", "Could not load the news.")}</p>`; return; }
  if (!news.length) { box.innerHTML = `<p class="note">${T("まだありません。", "Nothing yet.")}</p>`; return; }
  box.innerHTML = news.map((n, i) => {
    // 英語のときは英語の欄（title_en・body_en）。空なら日本語のまま
    const title = lang === "en" && n.title_en ? n.title_en : n.title;
    const body = lang === "en" && n.body_en ? n.body_en : n.body;
    const head = n.kind === "update" && n.version ? T("バージョン ", "Version ") + n.version : title;
    const lines = String(body || "").split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    // 折りたたみ：一番新しいものだけ開く。見出しを押すと開け閉め（ゲームのお知らせと同じ）
    return `<details class="card news-item"${i === 0 ? " open" : ""}>
      <summary>
        <h3><span>${esc(head)}</span><span class="date">${esc(n.published_at || "")}<span class="fold"></span></span></h3>
        ${n.kind === "update" && title ? `<p class="title">${esc(title)}</p>` : ""}
      </summary>
      <ul>${lines.map(l => `<li>${esc(l)}</li>`).join("")}</ul>
    </details>`;
  }).join("") + (lang === "en" && news.some(n => !n.body_en) ? `<p class="note">Some news is only available in Japanese.</p>` : "");
}

async function load() {
  try {
    const rows = await get("/rest/v1/vof_app_version?select=version,url&id=eq.1");
    version = rows.length ? rows[0] : null;
  } catch (e) { version = null; }
  renderVersion();
  try {
    news = await get("/rest/v1/vof_notices?select=*&visible=eq.true&order=published_at.desc,id.desc&limit=20");
  } catch (e) { news = "error"; }
  renderNews();
}

// ---- スクリーンショット：この中から、開くたびにランダムで3枚。増やすときは img/ に置いて、ここに足す ----
const SHOTS = ["img/shot_town.png", "img/shot_house.png", "img/shot_smith.png", "img/shot_skills.png", "img/shot_stats.png", "img/shot_abyss_boss.png", "img/shot_town2.png", "img/shot_bag.png", "img/shot_storage.png", "img/shot_shop.png", "img/shot_smith2.png", "img/shot_skills2.png", "img/shot_boons.png"]; // 開発中で見た目が変わるので、明らかに古くなった画面は新しいものと入れかえていく
const SHOTS_SHOWN = 3;

function renderShots() {
  const box = document.getElementById("shot-list");
  if (!box) return;
  const pool = SHOTS.slice();
  for (let i = pool.length - 1; i > 0; i--) { // 混ぜる
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  box.innerHTML = pool.slice(0, SHOTS_SHOWN).map(src => `<a class="shot" href="${src}"><img src="${src}" alt=""></a>`).join("");
}

renderShots();
applyLang();
load();
