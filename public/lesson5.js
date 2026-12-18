"use strict";
(function(){
const D = window.L5, KK = D.lang === "kk";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const K = (kk, ru) => KK ? kk : ru;
const fmt = (t, o) => t.replace(/\{(\w+)\}/g, (_, k) => o[k]);
const T0 = Date.now();

/* ---------- состояние ---------- */
const KEY = "l5:" + D.id;
const st = (() => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} setTimeout(updCoins, 0); };
try { const th = localStorage.getItem("bk:theme"); if (th) document.documentElement.dataset.theme = th; } catch (e) {}
st.done = st.done || {}; st.stars = st.stars || {}; st.tdone = st.tdone || {}; st.bonus = st.bonus || {};

/* ---------- звук ---------- */
let AC = null, SOUND = (() => { try { return localStorage.getItem("l5:snd") !== "0"; } catch (e) { return true; } })();
function tone(f, d = .12, type = "sine", v = .15, when = 0){
  if (!SOUND) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + d);
    o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + d + .02);
  } catch (e) {}
}
const sfx = {
  step: () => tone(520, .07, "triangle", .1),
  ok: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .18, "triangle", .14, i * .09)),
  no: () => { tone(180, .22, "sawtooth", .1); tone(140, .25, "sawtooth", .08, .1); },
  click: () => tone(880, .04, "square", .05),
  tick: () => tone(1200, .03, "square", .06),
  coin: () => { tone(988, .08, "square", .07); tone(1319, .16, "square", .07, .08); },
};
function speak(text){
  try {
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = KK ? "kk-KZ" : "ru-RU";
    const vs = speechSynthesis.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith(KK ? "kk" : "ru"));
    if (vs[0]) u.voice = vs[0]; u.rate = .95; speechSynthesis.speak(u);
  } catch (e) {}
}

/* ---------- персонаж ученика (растёт с каждым заданием) ---------- */
const PETS = [
  {id: "dragon", n: K("Айдаһар", "Дракончик"), e: ["🥚", "🦎", "🐍", "🐲", "🐉"]},
  {id: "bird", n: K("Құс", "Птенчик"), e: ["🥚", "🐣", "🐥", "🐦", "🦅"]},
  {id: "cat", n: K("Мысық", "Котик"), e: ["🐱", "🐈", "🐆", "🐯", "🦁"]},
  {id: "fish", n: K("Балық", "Рыбка"), e: ["🐟", "🐠", "🐡", "🐬", "🐳"]},
  {id: "dino", n: K("Динозавр", "Динозаврик"), e: ["🥚", "🦎", "🐊", "🦕", "🦖"]},
  {id: "bear", n: K("Аю", "Мишка"), e: ["🧸", "🐨", "🐼", "🐻‍❄️", "🐻"]},
];
const PET_KEY = "l5:pet", EVO = [0, 15, 50, 120, 250], PETLV = 5, CROWN = 400;
const pet = (() => { let p = null; try { p = JSON.parse(localStorage.getItem(PET_KEY) || "null"); } catch (e) {} p = p && typeof p === "object" ? p : {}; p.xp = +p.xp || 0; return p; })();
const savePet = () => { try { localStorage.setItem(PET_KEY, JSON.stringify(pet)); } catch (e) {} };
const petDef = () => PETS.find(p => p.id === pet.kind);
const petStage = (xp = pet.xp) => { let s = 0; EVO.forEach((t, i) => { if (xp >= t) s = i; }); return s; };
const petLevel = (xp = pet.xp) => 1 + Math.floor(xp / PETLV);
const petEmoji = () => { const d = petDef(); return d ? d.e[petStage()] : "🥚"; };
const petName = () => pet.name || (petDef() ? petDef().n : K("Жұмыртқа", "Яйцо"));
const petScale = () => { const s = petStage(), a = EVO[s], b = EVO[s + 1], f = b ? Math.min(1, (pet.xp - a) / (b - a)) : 1; return (0.72 + s * 0.07 + f * 0.2).toFixed(2); };
const petHTML = (cls = "") => `<span class="pet ${cls}" style="--ps:${petScale()}"><span class="pe">${petEmoji()}</span>${pet.xp >= CROWN ? '<span class="crown">👑</span>' : ""}</span>`;
const bot = (html, dir) => `<div class="bot"><div class="av">${petHTML()}</div><div class="bub">${html} <button class="say" data-say aria-label="🔊">🔊</button></div></div>`;
function refreshPets(){
  $$(".pet").forEach(el => { el.style.setProperty("--ps", petScale()); const e = el.querySelector(".pe"); if (e) e.textContent = petEmoji(); const c = el.querySelector(".crown"); if (pet.xp >= CROWN && !c) el.insertAdjacentHTML("beforeend", '<span class="crown">👑</span>'); });
  const n = $("#petNm"); if (!n) return;
  n.textContent = petName(); $("#petLv").textContent = K("Деңгей ", "Уровень ") + petLevel();
  $("#petBar").style.width = (pet.xp % PETLV) / PETLV * 100 + "%";
}
function petGrow(d, evolved){
  const ch = $("#petChip"); if (!ch) return;
  ch.classList.remove("grow"); void ch.offsetWidth; ch.classList.add("grow");
  const f = document.createElement("span"); f.className = "xpfly"; f.textContent = "+" + d; ch.appendChild(f); setTimeout(() => f.remove(), 1300);
  $$(".pet").forEach(el => { el.classList.remove("hop"); void el.offsetWidth; el.classList.add("hop"); });
  if (evolved) {
    confetti(); tone(660, .15, "triangle", .14); tone(880, .15, "triangle", .14, .12); tone(1320, .3, "triangle", .14, .24);
    const t = document.createElement("div"); t.className = "evo";
    t.innerHTML = `<div>${petHTML("big")}</div><b>${K(`${esc(petName())} өсті!`, `${esc(petName())} вырос!`)}</b><small>${K("Жаңа кезең", "Новая ступень")} ${petStage() + 1} / ${EVO.length}</small>`;
    document.body.appendChild(t); setTimeout(() => t.classList.add("out"), 2300); setTimeout(() => t.remove(), 2900);
  }
}
function petPicker(){
  const o = document.createElement("div"); o.className = "ov";
  let pick = pet.kind || null;
  o.innerHTML = `<div class="ovb petpick"><h2>✨ ${K("Өз кейіпкеріңді таңда", "Выбери своего персонажа")}</h2>
  <p class="muted">${K("Әр орындалған тапсырма кейіпкеріңді өсіреді: жұлдыз, топтық тапсырма, тест сұрағы, бонус.", "Каждое выполненное задание помогает ему расти: звезда, групповое задание, вопрос теста, бонус.")}</p>
  <div class="pgrid">${PETS.map(p => `<button data-pk="${p.id}" class="${pick === p.id ? "on" : ""}"><span class="pbig">${p.e[0]}</span><b>${p.n}</b><small>${p.e.join(" ")}</small></button>`).join("")}</div>
  <label class="pl">${K("Атын қой", "Придумай имя")}<input id="petIn" maxlength="16" value="${esc(pet.name || "")}" placeholder="${K("Мысалы: Ұшқын", "Например: Искорка")}"></label>
  <p class="fb" id="petFb"></p>
  <div class="row"><button class="btn o" id="petOk">${K("Дайын", "Готово")}</button><button class="btn w sm" id="petX">${K("Жабу", "Закрыть")}</button></div></div>`;
  document.body.appendChild(o);
  const close = () => o.remove();
  o.onclick = e => { if (e.target === o) close(); };
  o.querySelectorAll("[data-pk]").forEach(b => b.onclick = () => { pick = b.dataset.pk; o.querySelectorAll("[data-pk]").forEach(x => x.classList.toggle("on", x === b)); sfx.click(); });
  o.querySelector("#petX").onclick = close;
  o.querySelector("#petOk").onclick = () => {
    if (!pick) { const f = o.querySelector("#petFb"); f.className = "fb show hint"; f.textContent = K("Алдымен кейіпкер таңда.", "Сначала выбери персонажа."); return; }
    pet.kind = pick; pet.name = o.querySelector("#petIn").value.trim().slice(0, 16); savePet(); close(); sfx.ok(); refreshPets();
    if (STAGES[CUR].id === "hello") go(CUR); setTimeout(updCoins, 0);
  };
}

/* ---------- словарь (из теории урока) ---------- */
const plain = s => String(s).replace(/<[^>]+>/g, "");
const GLOSS = D.theory.map(([h, p]) => [plain(h), p]);
function terms(text){
  let s = esc(text);
  GLOSS.forEach(([h], i) => {
    if (h.length < 3) return;
    const re = new RegExp("(^|[^\\p{L}])(" + h.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")(?![\\p{L}])", "iu");
    s = s.replace(re, (m, a, w) => `${a}<span class="term" data-k="${i}">${w}</span>`);
  });
  return s;
}
let popEl = null;
const hidePop = () => { if (popEl) { popEl.remove(); popEl = null; } };
function showPop(el){
  hidePop(); const g = GLOSS[+el.dataset.k]; if (!g) return;
  popEl = document.createElement("div"); popEl.className = "pop";
  popEl.innerHTML = `<b>${esc(g[0])}</b> — ${g[1]}`; document.body.appendChild(popEl);
  const r = el.getBoundingClientRect();
  popEl.style.left = Math.max(8, Math.min(innerWidth - 328, r.left)) + "px";
  popEl.style.top = (r.bottom + 8) + "px"; sfx.click();
}

/* ---------- тексты интерфейса ---------- */
const U = {
  next: K("Келесі →", "Дальше →"), prev: K("← Артқа", "← Назад"), check: K("Тексеру", "Проверить"), again: K("Қайта", "Заново"),
  teacher: K("Мұғалімге", "Учителю"), bat: K("Қуат", "Заряд"), min: K("мин", "мин"), gloss: K("Сөздік", "Словарь"),
  lesson: K("сабақ", "урок"), q: K("тоқсан", "четверть"),
};
const STAGES = [
  {id: "title", ic: "🏁", n: K("Титул", "Титул"), c: "#141838"},
  {id: "hello", ic: "👋", n: K("Сәлемдесу", "Приветствие"), c: "#2f6be8"},
  {id: "warm", ic: "💡", n: K("Ой қозғау", "Разминка ума"), c: "#f0661a"},
  {id: "learn", ic: "📘", n: K("Жаңа білім", "Новое знание"), c: "#0c9a77"},
  {id: "play", ic: "🧑‍💻", n: K("Жеке жұмыс", "Индивидуальная работа"), c: "#d63b77"},
  {id: "move", ic: "💃", n: K("Сергіту сәті", "Физминутка"), c: "#7c4dff"},
  {id: "group", ic: "👥", n: K("Топтық жұмыс", "Групповая работа"), c: "#0b7285"},
  {id: "check", ic: "🏆", n: K("Бекіту", "Закрепление"), c: "#e0a800"},
  {id: "reflect", ic: "🚦", n: K("Рефлексия", "Рефлексия"), c: "#2b9a3e"},
  {id: "home", ic: "🏠", n: K("Үйге / Дереккөздер", "Дома / Источники"), c: "#1d4bb0"},
];
const TEACH = {
  title: [K("Ұйымдастыру кезеңі", "Организационный момент"), 0, K("Сабақты интерактивті тақтаға шығарыңыз. Кезеңдер жоғарғы жолақта. 👩‍🏫 батырмасы осы мұғалім жазбаларын ашады және барлық деңгейлерді ашық етеді.", "Выведите урок на интерактивную доску. Этапы урока на дорожке сверху. Кнопка 👩‍🏫 показывает эти заметки и открывает все уровни.")],
  hello: [K("Сәлемдесу және топқа бөлу", "Приветствие и деление на группы"), 2, K("1) Сынып бірге «Қуат бер!» деп айтады, оқушы батырманы 3 рет басып, Шапшаңды оятады. 2) «Сәлемдесу алгоритмі»: 4 қадамды көршісімен орындайды. 3) Әр оқушы «🎲 Топқа бөлу» батырмасын басады; сынып 4 топқа тең бөлінеді.", "1) Класс хором говорит «Заряжай!», ученик нажимает кнопку 3 раза и будит Шапшана. 2) «Алгоритм приветствия»: 4 шага с соседом. 3) Каждый ученик нажимает «🎲 Разделиться на группы»; класс делится поровну на 4 группы.")],
  warm: [K("Ой қозғау", "Разминка ума"), 4, K("1-тапсырманы тақтада бір оқушы орындайды, қалғандары қол белгісімен бағалайды. Сұрақ: «Қадамдардың ретін ауыстырсақ не болады?» 2-тапсырмада карточкаларды себеттерге бірге сұрыптаңыз.", "Первое задание выполняет у доски один ученик, остальные оценивают жестом. Вопрос: «Что будет, если поменять шаги местами?» Во втором задании разложите карточки по корзинам вместе.")],
  learn: [K("Жаңа білім", "Новый материал"), 7, K("Карточкаларды бірге оқыңыз. Көк сөздерді басса, анықтама ашылады. Мысалды талқылаңыз: қате неден болды, қалай түзетілді?", "Читайте карточки вместе. Синие слова открывают определения. Обсудите пример: в чём была ошибка и как её исправили?")],
  play: [K("Жеке жұмыс (әр оқушы өз компьютерінде)", "Индивидуальная работа (каждый за своим компьютером)"), 9, K("Әр оқушы 8 деңгейді өз қарқынымен өтеді: бәрі 1–4, жылдам оқушылар 5–8. Бағалау: ★ жүйесі (қатесіз шешсе 3 жұлдыз). Мұғалім режимінде барлық деңгейлер ашық.", "Каждый проходит 8 уровней в своём темпе: все 1–4, быстрые 5–8. Оценивание: ★ (без ошибок 3 звезды). В режиме учителя открыты все уровни.")],
  move: [K("Сергіту сәті", "Физминутка"), 2, K("Барлығы орнынан тұрады. «Би-алгоритмін» бірге орындаймыз. Циклдер қызғылт түспен белгіленген.", "Все встают. Вместе выполняем алгоритм «Танец-разминка». Циклы выделены розовым.")],
  group: [K("Топтық жұмыс", "Групповая работа"), 7, K("4 топ (сәлемдесуде бөлінген). Рөлдер: Капитан, Орындаушы, Тексеруші, Спикер. Әр топ өз 3 тапсырмасын шешеді, Спикер шешімді сыныпқа түсіндіреді. Соңында «Топтық бағалау» белгіленеді.", "4 группы (поделены на приветствии). Роли: Капитан, Исполнитель, Проверяющий, Спикер. Каждая группа решает свои 3 задания, Спикер объясняет решение классу. В конце отметьте «Оценку группы».")],
  check: [K("Бекіту. Командалық сайыс", "Закрепление. Командная игра"), 4, K("Сыныпты «Көк» және «Қызыл» командаға бөліңіз (немесе жеке режим). Кезекпен жауап береді; бірінші реттен дұрыс жауапқа 1 ұпай.", "Разделите класс на «Синих» и «Красных» (или индивидуальный режим). Отвечают по очереди; за верный ответ с первой попытки 1 балл.")],
  reflect: [K("Рефлексия. Бағалау", "Рефлексия. Оценивание"), 3, K("«Бағдаршам» әдісі. Сөйлемді аяқтау. Оқушы атын жазып, сертификатты суретке түсіреді және есепті мұғалімге жібереді.", "Метод «Светофор». Закончить предложение. Ученик вписывает имя, фотографирует сертификат и отправляет отчёт учителю.")],
  home: [K("Үй тапсырмасы", "Домашнее задание"), 2, K("Деңгейлік тапсырма: A — негізгі, B — шығармашылық.", "Задание по уровням: A — базовое, B — творческое.")],
};
let CUR = 0;
const RENDER = {}, BIND = {};
const teachBox = id => { const t = TEACH[id]; return `<div class="teach"><b class="h">👩‍🏫 ${U.teacher} · ${t[0]}${t[1] ? " · ⏱ " + t[1] + " " + U.min : ""}</b>${t[2]}</div>`; };
const navBtns = () => `<div class="nav">${CUR > 0 ? `<button class="btn w" data-go="${CUR - 1}">${U.prev}</button>` : "<span></span>"}${CUR < STAGES.length - 1 ? `<button class="btn o" data-go="${CUR + 1}">${U.next}</button>` : ""}</div>`;
function markDone(id){ if (!st.done[id]) { st.done[id] = 1; save(); renderRail(); updBat(); } }
function updBat(){
  const ids = ["hello", "warm", "learn", "play", "move", "group", "check", "reflect"];
  const p = Math.round(ids.filter(i => st.done[i]).length / ids.length * 70 + Object.keys(st.stars).length / D.missions.length * 30);
  $("#batFill").style.width = p + "%"; $("#batPct").textContent = p + "%";
}
/* ---------- монеты, цели ---------- */
const sumStars = () => Object.values(st.stars).reduce((a, b) => a + b, 0);
const coins = () => sumStars() * 10 + Object.keys(st.tdone).length * 5 + (st.quiz || 0) * 5 + Object.keys(st.bonus).length * 20 + (st.sortOk ? 10 : 0) + Object.keys(st.done).length * 2;
const petPoints = () => sumStars() + Object.keys(st.tdone).length + (st.quiz || 0) + Object.keys(st.bonus).length * 2 + (st.sortOk ? 1 : 0) + Object.keys(st.done).length;
function feedPet(){ const P = petPoints(), was = +st.petP || 0; if (P > was) { const s0 = petStage(); st.petP = P; pet.xp += P - was; savePet(); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} if (lastCoins != null) petGrow(P - was, petStage() > s0); refreshPets(); } }
const progress = () => ({pet: petEmoji(), petName: pet.kind ? petName() : "", plv: petLevel(), id: D.id, name: st.name || "", cls: st.cls || "", coins: coins(), stars: sumStars(), levels: Object.keys(st.stars).length, of: D.missions.length, tasks: Object.keys(st.tdone).length, quiz: st.quiz == null ? null : st.quiz, qof: D.quiz.length, bonus: Object.keys(st.bonus).length, stage: CUR, help: !!st.help});
let lastCoins = null;
function liveHook(){ try { if (window.parent !== window && typeof window.parent.l5Progress === "function") return window.parent.l5Progress; } catch (e) {} return null; }
function updCoins(){
  const e = $("#coinN"); if (!e) return; const c = coins(); feedPet();
  if (lastCoins != null && c > lastCoins) { const ch = $("#coinChip"); ch.classList.remove("pop"); void ch.offsetWidth; ch.classList.add("pop"); sfx.coin(); }
  lastCoins = c; e.textContent = c;
  const h = liveHook(); if (h) try { h(progress()); } catch (_) {}
}
const GOALS = D.goal || [];
const goalBox = () => GOALS.length ? `<div class="goal"><b>🎯 ${K("Оқу мақсаты", "Цель обучения")}</b>${GOALS.map(g => `<p>${g[0] ? `<span class="gcode">${esc(g[0])}</span>` : ""}${esc(g[1])}</p>`).join("")}</div>` : `<div class="goal"><b>🎯 ${K("Сабақ мақсаты", "Цель занятия")}</b><p>${esc(D.title)}</p></div>`;
function renderRail(){ $("#rail").innerHTML = STAGES.map((s, i) => `<button class="${i === CUR ? "on" : ""} ${st.done[s.id] ? "ok" : ""}" data-go="${i}">${s.ic} ${s.n}</button>`).join(""); }
function confetti(){
  const c = document.createElement("div"); c.className = "confetti";
  const cols = ["#f0661a", "#2f6be8", "#0c9a77", "#d63b77", "#ffd43b"];
  for (let i = 0; i < 50; i++) { const s = document.createElement("i"); s.style.left = Math.random() * 100 + "%"; s.style.background = cols[i % 5]; s.style.animationDelay = Math.random() * .6 + "s"; c.appendChild(s); }
  document.body.appendChild(c); setTimeout(() => c.remove(), 2600);
}
function shuffle(a, seed){ a = a.slice(); let s = seed || 7; for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor(s / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } if (a.length > 1 && a.every((x, k) => x === k)) a.reverse(); return a; }
const seedOf = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 100000, 7);
const SEED = seedOf(D.id);
let danceT = null, greetT = null;
const STAGE_EL = document.getElementById("stage") || (() => { const d = document.createElement("div"); d.className = "stage"; d.id = "stage"; d.setAttribute("aria-live", "polite"); return d; })();
const PARK = document.createElement("div"); PARK.hidden = true; PARK.appendChild(STAGE_EL);

function go(i){
  CUR = Math.max(0, Math.min(STAGES.length - 1, i)); hidePop();
  try { speechSynthesis.cancel(); } catch (e) {}
  if (danceT) { clearTimeout(danceT); danceT = null; }
  if (greetT) { clearTimeout(greetT); greetT = null; }
  PARK.appendChild(STAGE_EL);
  renderRail(); const S = STAGES[CUR], id = S.id;
  const band = id === "title" ? "" : `<div class="band" style="--sc:${S.c}"><span class="bi">${S.ic}</span><b>${S.n}</b><small>${CUR} / ${STAGES.length - 1}</small></div>`;
  $("#main").innerHTML = `<div class="card">${band}${RENDER[id]()}</div>`;
  if (BIND[id]) BIND[id]();
  setTimeout(updCoins, 0);
  try { scrollTo({top: 0, behavior: "smooth"}); } catch (e) {}
  const r = $("#rail .on"); if (r && r.scrollIntoView) r.scrollIntoView({inline: "center", block: "nearest"});
  st.cur = CUR; save();
}

/* ============ 0. ТИТУЛ ============ */
/* ============ ТЕМА УРОКА: анимация и оформление ============ */
const AN = (dur, vals, attr = "transform", type = "translate", extra = "") => `<animateTransform attributeName="${attr}" type="${type}" values="${vals}" dur="${dur}s" repeatCount="indefinite" ${extra}/>`;
const FLOAT = (d = 3, a = 10) => AN(d, `0 0;0 -${a};0 0`);
const SPIN = (cx, cy, d, rev) => `<animateTransform attributeName="transform" type="rotate" from="${rev ? 360 : 0} ${cx} ${cy}" to="${rev ? 0 : 360} ${cx} ${cy}" dur="${d}s" repeatCount="indefinite"/>`;
const BLINK = (d, b = 0, vals = "1;.15;1") => `<animate attributeName="opacity" values="${vals}" dur="${d}s" begin="${b}s" repeatCount="indefinite"/>`;
const GROW = (w, d, b = 0) => `<animate attributeName="width" values="0;${w};${w};0" keyTimes="0;.45;.9;1" dur="${d}s" begin="${b}s" repeatCount="indefinite"/>`;
const ET = (x, y, s, e, ex = "") => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" dominant-baseline="central" ${ex}>${e}</text>`;
const STROKE = "#1b1e3a";
function gear(cx, cy, r, teeth, fill, d, rev){
  let t = "";
  for (let i = 0; i < teeth; i++) { const a = i * 360 / teeth; t += `<rect x="${cx - r * .16}" y="${cy - r - r * .22}" width="${r * .32}" height="${r * .34}" rx="3" fill="${fill}" stroke="${STROKE}" stroke-width="3" transform="rotate(${a} ${cx} ${cy})"/>`; }
  return `<g>${SPIN(cx, cy, d, rev)}${t}<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${STROKE}" stroke-width="4"/><circle cx="${cx}" cy="${cy}" r="${r * .3}" fill="#fff" stroke="${STROKE}" stroke-width="4"/></g>`;
}
function car(x, y, col, extra = ""){
  return `<g transform="translate(${x} ${y})">${extra}<rect x="-70" y="-46" width="140" height="56" rx="16" fill="${col}" stroke="${STROKE}" stroke-width="4"/><rect x="-36" y="-70" width="72" height="30" rx="8" fill="#fff" stroke="${STROKE}" stroke-width="4"/><circle cx="56" cy="-24" r="7" fill="#ffd43b" stroke="${STROKE}" stroke-width="3">${BLINK(1.2)}</circle>
  <g>${SPIN(-42, 14, 1.2)}<circle cx="-42" cy="14" r="22" fill="#30345a" stroke="${STROKE}" stroke-width="4"/><path d="M-42 -4V32M-60 14H-24" stroke="#fff" stroke-width="4"/></g>
  <g>${SPIN(42, 14, 1.2)}<circle cx="42" cy="14" r="22" fill="#30345a" stroke="${STROKE}" stroke-width="4"/><path d="M42 -4V32M24 14H60" stroke="#fff" stroke-width="4"/></g></g>`;
}
const box = (x, y, w, h, f, ex = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${f}" stroke="${STROKE}" stroke-width="4" ${ex}/>`;
const SC = {
  hw: P => `<g>${FLOAT(4, 6)}${box(720, 70, 380, 240, "#fff")}<rect x="742" y="92" width="336" height="196" rx="8" fill="#141838"/>
    ${[0, 1, 2, 3, 4].map(i => `<rect x="762" y="${112 + i * 34}" height="14" rx="7" fill="${[P.a, P.b, "#8ce99a", "#ffd43b", "#a5c3ff"][i]}">${GROW(140 + (i * 53) % 150, 5, i * .6)}</rect>`).join("")}
    <rect x="1040" y="250" width="14" height="24" fill="#fff">${BLINK(1, 0, "1;0;1")}</rect>
    <path d="M880 310 L860 350 H960 L940 310Z" fill="#cfd6ee" stroke="${STROKE}" stroke-width="4"/></g>
    ${box(740, 360, 340, 50, "#e9edfb")}${[...Array(9)].map((_, i) => `<rect x="${756 + i * 36}" y="372" width="28" height="26" rx="6" fill="#fff" stroke="${STROKE}" stroke-width="2"><animate attributeName="fill" values="#fff;${P.a};#fff" dur="2.7s" begin="${i * .3}s" repeatCount="indefinite"/></rect>`).join("")}
    <g>${FLOAT(2.2, 6)}<rect x="1110" y="350" width="44" height="64" rx="22" fill="#fff" stroke="${STROKE}" stroke-width="4"/><path d="M1132 350V376" stroke="${STROKE}" stroke-width="3"/></g>`,
  net: P => `<g>${SPIN(930, 210, 40)}<circle cx="930" cy="210" r="120" fill="${P.a}" stroke="${STROKE}" stroke-width="5"/><ellipse cx="930" cy="210" rx="55" ry="120" fill="none" stroke="#fff" stroke-width="4"/><path d="M810 210H1050M830 150H1030M830 270H1030" stroke="#fff" stroke-width="4"/></g>
    <ellipse id="orb1" cx="930" cy="210" rx="215" ry="70" fill="none" stroke="${STROKE}" stroke-width="3" stroke-dasharray="10 10" transform="rotate(-15 930 210)"/>
    ${[0, 1.5, 3].map(b => `<g><rect x="-14" y="-10" width="28" height="20" rx="5" fill="#ffd43b" stroke="${STROKE}" stroke-width="3"/><animateMotion dur="4.5s" begin="${b}s" repeatCount="indefinite" path="M1145 152 A215 70 -15 1 1 1144.9 152.1"/></g>`).join("")}
    ${ET(700, 340, 60, "💻")}${ET(1150, 350, 54, "📱")}<path d="M730 320 Q930 420 1120 330" fill="none" stroke="${P.b}" stroke-width="5" stroke-dasharray="14 12"><animate attributeName="stroke-dashoffset" from="52" to="0" dur="1s" repeatCount="indefinite"/></path>`,
  sec: P => `<g>${FLOAT(3.5, 8)}<path d="M930 60 L1060 110 V210 C1060 300 990 350 930 380 C870 350 800 300 800 210 V110Z" fill="${P.a}" stroke="${STROKE}" stroke-width="5"/>
    <rect x="885" y="200" width="90" height="74" rx="12" fill="#fff" stroke="${STROKE}" stroke-width="5"/><path d="M900 200 V176 a30 30 0 0 1 60 0 V200" fill="none" stroke="${STROKE}" stroke-width="7"/><circle cx="930" cy="234" r="10" fill="${STROKE}"/>
    <rect x="812" y="100" width="236" height="8" rx="4" fill="#fff" opacity=".8"><animate attributeName="y" values="100;340;100" dur="3s" repeatCount="indefinite"/></rect></g>
    ${[...Array(10)].map((_, i) => ET(700 + (i % 2) * 450 + (i % 5) * 12, 70 + i * 32, 24, i % 3 ? "1" : "0", `font-family="monospace" font-weight="800" fill="${P.b}"`).replace("</text>", `${BLINK(1.6, i * .25)}</text>`)).join("")}`,
  ai: P => { const L = [[760, [110, 210, 310]], [930, [80, 160, 240, 320]], [1100, [150, 270]]]; let e = "", n = "", k = 0;
    for (let l = 0; l < 2; l++) L[l][1].forEach(y1 => L[l + 1][1].forEach(y2 => { e += `<path d="M${L[l][0]} ${y1}L${L[l + 1][0]} ${y2}" stroke="#9aa3c0" stroke-width="3"/>`; if ((k++) % 3 === 0) e += `<circle r="7" fill="${P.b}"><animateMotion dur="1.8s" begin="${(k % 7) * .25}s" repeatCount="indefinite" path="M${L[l][0]} ${y1}L${L[l + 1][0]} ${y2}"/></circle>`; }));
    L.forEach(([x, ys], l) => ys.forEach((y, i) => n += `<circle cx="${x}" cy="${y}" r="26" fill="#fff" stroke="${STROKE}" stroke-width="4"><animate attributeName="fill" values="#fff;${[P.a, "#ffd43b", "#8ce99a"][l]};#fff" dur="2.4s" begin="${l * .6 + i * .2}s" repeatCount="indefinite"/></circle>`));
    return e + n + ET(660, 210, 70, "🧠", `opacity=".9"`); },
  algo: P => `<rect x="860" y="40" width="140" height="50" rx="25" fill="#8ce99a" stroke="${STROKE}" stroke-width="4"/>${ET(930, 65, 22, KK ? "Басы" : "Начало", `font-weight="800"`)}
    <rect x="850" y="130" width="160" height="56" rx="8" fill="#fff" stroke="${STROKE}" stroke-width="4"/>${ET(930, 158, 22, KK ? "Қадам" : "Шаг", `font-weight="800"`)}
    <path d="M930 220 L1010 268 L930 316 L850 268Z" fill="#ffd43b" stroke="${STROKE}" stroke-width="4"/>${ET(930, 268, 26, "?", `font-weight="900"`)}
    <rect x="1060" y="244" width="110" height="48" rx="8" fill="${P.a}" stroke="${STROKE}" stroke-width="4"/>${ET(1115, 268, 20, KK ? "иә" : "да", `font-weight="800" fill="#fff"`)}
    <rect x="680" y="244" width="110" height="48" rx="8" fill="${P.b}" stroke="${STROKE}" stroke-width="4"/>${ET(735, 268, 20, KK ? "жоқ" : "нет", `font-weight="800" fill="#fff"`)}
    <path d="M930 90V130M930 186V220M1010 268H1060M850 268H790M735 244V158H850" fill="none" stroke="${STROKE}" stroke-width="4" marker-end="url(#ar)"/>
    <circle r="13" fill="#e03131" stroke="#fff" stroke-width="4"><animateMotion dur="5s" repeatCount="indefinite" path="M930 65V158V268H1115V340H735V268V158H930"/></circle>
    <rect x="860" y="350" width="140" height="44" rx="22" fill="#a5c3ff" stroke="${STROKE}" stroke-width="4"/>${ET(930, 372, 20, KK ? "Соңы" : "Конец", `font-weight="800"`)}`,
  code: P => `<g>${FLOAT(4, 5)}${box(680, 60, 330, 300, "#141838")}<rect x="680" y="60" width="330" height="36" rx="14" fill="#30345a"/>${["#e03131", "#ffd43b", "#2b9a3e"].map((c, i) => `<circle cx="${704 + i * 22}" cy="78" r="7" fill="${c}"/>`).join("")}
    ${[[0, P.a, 120], [1, "#ffd43b", 200], [1, "#8ce99a", 150], [2, "#a5c3ff", 170], [1, "#f3b5cf", 110], [0, P.a, 90]].map(([ind, c, w], i) => `<rect x="${704 + ind * 28}" y="${118 + i * 36}" height="16" rx="8" fill="${c}">${GROW(w, 6, i * .5)}</rect>`).join("")}</g>
    ${box(1030, 100, 150, 150, "#fff")}<path d="M1060 220 L1060 130 L1150 130 L1150 220 L1080 220 L1080 150 L1130 150 L1130 200 L1100 200" fill="none" stroke="${P.b}" stroke-width="6" stroke-linecap="round" stroke-dasharray="620" stroke-dashoffset="620"><animate attributeName="stroke-dashoffset" values="620;0;0" keyTimes="0;.7;1" dur="5s" repeatCount="indefinite"/></path>
    ${ET(1105, 300, 50, "🐢")}${ET(845, 395, 30, "{ }", `font-family="monospace" font-weight="900" fill="${P.b}"`)}`,
  stage: P => `<rect x="680" y="50" width="500" height="320" rx="10" fill="${P.b}" stroke="${STROKE}" stroke-width="5"><animate attributeName="fill" values="${P.b};#a5c3ff;#ffc9a8;${P.b}" dur="9s" repeatCount="indefinite"/></rect>
    <path d="M680 50 Q720 210 690 370 H680Z M1180 50 Q1140 210 1170 370 H1180Z" fill="#e03131" stroke="${STROKE}" stroke-width="4"/><path d="M680 50 H1180 V90 Q1100 70 930 90 Q760 70 680 90Z" fill="#c92a2a" stroke="${STROKE}" stroke-width="4"/>
    <rect x="680" y="350" width="500" height="34" fill="#b0785a" stroke="${STROKE}" stroke-width="4"/>
    <g>${AN(1.4, "0 0;0 -60;0 0")}<circle cx="850" cy="290" r="46" fill="#ffd43b" stroke="${STROKE}" stroke-width="4"/><circle cx="836" cy="280" r="7" fill="${STROKE}"/><circle cx="866" cy="280" r="7" fill="${STROKE}"/><path d="M834 304 Q850 318 866 304" fill="none" stroke="${STROKE}" stroke-width="4"/></g>
    <g>${FLOAT(2, 8)}<circle cx="1030" cy="296" r="40" fill="#8ce99a" stroke="${STROKE}" stroke-width="4"/><circle cx="1018" cy="288" r="6" fill="${STROKE}"/><circle cx="1044" cy="288" r="6" fill="${STROKE}"/></g>
    <g opacity="0">${BLINK(4, 0, "0;1;1;0")}<rect x="900" y="150" width="150" height="58" rx="18" fill="#fff" stroke="${STROKE}" stroke-width="4"/><path d="M930 208 L920 232 L950 208" fill="#fff" stroke="${STROKE}" stroke-width="4"/>${ET(975, 179, 24, KK ? "Сәлем!" : "Привет!", `font-weight="800"`)}</g>`,
  graph: P => { const N = [[760, 120], [900, 80], [1050, 130], [720, 280], [880, 230], [1010, 290], [1140, 250]], E = [[0, 1], [1, 2], [0, 3], [0, 4], [1, 4], [4, 5], [2, 6], [5, 6], [3, 5]], O = [0, 1, 3, 4, 2, 5, 6];
    return E.map(([a, b]) => `<path d="M${N[a][0]} ${N[a][1]}L${N[b][0]} ${N[b][1]}" stroke="${STROKE}" stroke-width="4"/>`).join("") +
      N.map(([x, y], i) => { const t = O.indexOf(i) / 9; return `<circle cx="${x}" cy="${y}" r="30" fill="#fff" stroke="${STROKE}" stroke-width="4"><animate attributeName="fill" values="#fff;#fff;${P.a};${P.a};#fff" keyTimes="0;${t.toFixed(2)};${(t + .02).toFixed(2)};.92;1" dur="7s" repeatCount="indefinite"/></circle>${ET(x, y, 24, String.fromCharCode(65 + i), `font-weight="900"`)}`; }).join("") +
      `<circle r="10" fill="#e03131"><animateMotion dur="7s" repeatCount="indefinite" path="M760 120L900 80L880 230L720 280L1010 290L1140 250L1050 130"/></circle>`; },
  web: P => `${box(680, 50, 490, 330, "#fff")}<rect x="680" y="50" width="490" height="44" rx="14" fill="#e9edfb" stroke="${STROKE}" stroke-width="4"/><rect x="760" y="62" width="380" height="20" rx="10" fill="#fff"/>${ET(720, 72, 18, "● ● ●", `fill="${P.a}"`)}
    ${[[700, 108, 450, 48, P.a], [700, 168, 140, 190, "#ffd43b"], [856, 168, 140, 90, "#a5c3ff"], [1010, 168, 140, 90, "#8ce99a"], [856, 270, 294, 88, "#f3b5cf"]].map(([x, y, w, h, c], i) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${c}" stroke="${STROKE}" stroke-width="3" opacity="0"><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.15;.9;1" dur="6s" begin="${i * .4}s" repeatCount="indefinite"/></rect>`).join("")}
    ${ET(640, 330, 46, "&lt;/&gt;", `font-family="monospace" font-weight="900" fill="${P.b}"`).replace("</text>", `${AN(3, "0 0;0 -12;0 0")}</text>`)}`,
  db: P => `${[0, 1, 2].map(i => `<g><ellipse cx="800" cy="${120 + i * 80}" rx="90" ry="26" fill="${P.a}" stroke="${STROKE}" stroke-width="4"/><path d="M710 ${120 + i * 80}V${180 + i * 80} A90 26 0 0 0 890 ${180 + i * 80} V${120 + i * 80}" fill="${P.a}" stroke="${STROKE}" stroke-width="4"/></g>`).join("")}<ellipse cx="800" cy="120" rx="90" ry="26" fill="#a5c3ff" stroke="${STROKE}" stroke-width="4"/>
    ${box(960, 100, 210, 230, "#fff")}${[0, 1, 2, 3, 4].map(i => `<rect x="972" y="${116 + i * 42}" width="186" height="30" rx="6" fill="${i ? "#f4f6fb" : "#ffd43b"}" stroke="${STROKE}" stroke-width="2"/>`).join("")}
    ${[0, 1, 2].map(b => `<rect x="0" y="0" width="40" height="16" rx="4" fill="${P.b}"><animateMotion dur="2.4s" begin="${b * .8}s" repeatCount="indefinite" path="M890 200 C930 200 930 ${160 + b * 42} 972 ${160 + b * 42}"/></rect>`).join("")}
    ${ET(1120, 370, 54, "🔍").replace("</text>", `${AN(3, "0 0;-60 -40;0 0")}</text>`)}`,
  sheet: P => { let g = ""; for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) g += `<rect x="${690 + c * 70}" y="${80 + r * 42}" width="70" height="42" fill="${r === 0 || c === 0 ? "#e9edfb" : "#fff"}" stroke="#9aa3c0" stroke-width="2"/>`;
    return `<rect x="690" y="40" width="280" height="34" rx="6" fill="#fff" stroke="${STROKE}" stroke-width="3"/><text x="700" y="57" font-size="20" dominant-baseline="central" font-family="monospace" font-weight="800">fx =${KK ? "СУММ" : "СУММ"}(B2:B6)</text>${g}
    <rect x="760" y="122" width="70" height="42" fill="none" stroke="${P.a}" stroke-width="5">${AN(4, "0 0;0 42;0 84;70 84;0 0")}</rect>
    ${box(1000, 80, 180, 260, "#fff")}${[[1020, 90, P.a], [1060, 150, P.b], [1100, 60, "#ffd43b"], [1140, 120, "#8ce99a"]].map(([x, h, c], i) => `<rect x="${x}" width="30" fill="${c}" stroke="${STROKE}" stroke-width="3"><animate attributeName="height" values="0;${h};${h};0" keyTimes="0;.3;.9;1" dur="5s" begin="${i * .3}s" repeatCount="indefinite"/><animate attributeName="y" values="320;${320 - h};${320 - h};320" keyTimes="0;.3;.9;1" dur="5s" begin="${i * .3}s" repeatCount="indefinite"/></rect>`).join("")}<path d="M1010 320H1170" stroke="${STROKE}" stroke-width="4"/>`; },
  text: P => `<g>${FLOAT(4, 5)}${box(720, 40, 300, 360, "#fff")}${ET(870, 84, 34, "Aa", `font-weight="900" fill="${P.a}"`)}
    ${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${750}" y="${124 + i * 36}" height="12" rx="6" fill="${i === 3 ? P.b : "#9aa3c0"}">${GROW(i === 6 ? 140 : 240, 7, i * .5)}</rect>`).join("")}</g>
    <g>${AN(7, "0 0;0 36;0 72;0 108;0 144;0 180;0 216")}<g transform="translate(1000 120) rotate(35)"><rect x="-10" y="-60" width="20" height="80" rx="4" fill="#ffd43b" stroke="${STROKE}" stroke-width="3"/><path d="M-10 20 L0 40 L10 20Z" fill="#f0661a" stroke="${STROKE}" stroke-width="3"/></g></g>
    ${["B", "I", "U"].map((t, i) => `<rect x="${1060}" y="${90 + i * 70}" width="56" height="56" rx="12" fill="${["#ffd43b", "#a5c3ff", "#8ce99a"][i]}" stroke="${STROKE}" stroke-width="3">${BLINK(3, i, "1;.5;1")}</rect>${ET(1088, 118 + i * 70, 28, t, `font-weight="900" ${i === 1 ? 'font-style="italic"' : ""}${i === 2 ? 'text-decoration="underline"' : ""}`)}`).join("")}`,
  draw: P => { let px = ""; const C = [P.a, "#ffd43b", "#8ce99a", "#a5c3ff", "#f3b5cf", P.b]; for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) px += `<rect x="${1040 + c * 26}" y="${70 + r * 26}" width="26" height="26" fill="${C[(r * 2 + c) % 6]}" stroke="#fff" stroke-width="2"><animate attributeName="fill" values="${C[(r * 2 + c) % 6]};${C[(r + c * 3) % 6]};${C[(r * 2 + c) % 6]}" dur="${3 + (r + c) % 3}s" repeatCount="indefinite"/></rect>`;
    return `<path d="M760 380 L820 120 L880 380 M790 260 H850" stroke="#b0785a" stroke-width="10" fill="none"/>${box(700, 90, 300, 220, "#fff")}
    <path d="M730 250 C780 140 840 300 890 190 S960 160 975 230" fill="none" stroke="${P.a}" stroke-width="12" stroke-linecap="round" stroke-dasharray="500" stroke-dashoffset="500"><animate attributeName="stroke-dashoffset" values="500;0;0" keyTimes="0;.6;1" dur="4s" repeatCount="indefinite"/></path>
    <circle cx="790" cy="160" r="28" fill="#ffd43b" opacity="0">${BLINK(4, 1.5, "0;1;1")}</circle>${px}
    <g transform="translate(1100 330)"><path d="M-70 0 C-70 -50 70 -60 70 0 C70 40 30 30 10 40 C-10 50 -70 50 -70 0Z" fill="#f4e1c1" stroke="${STROKE}" stroke-width="4"/>${C.slice(0, 5).map((c, i) => `<circle cx="${-45 + i * 22}" cy="${-14 + (i % 2) * 18}" r="9" fill="${c}"/>`).join("")}</g>`; },
  present: P => `<path d="M930 50 V70" stroke="${STROKE}" stroke-width="6"/><rect x="700" y="70" width="460" height="270" rx="8" fill="#fff" stroke="${STROKE}" stroke-width="5"/><path d="M930 340 V400 M880 400 H980" stroke="${STROKE}" stroke-width="6"/>
    ${[[P.a, "📊"], ["#ffd43b", "🎬"], ["#8ce99a", "🖼️"]].map(([c, e], i) => `<g opacity="0"><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;.05;.3;.35;1" dur="7.5s" begin="${i * 2.5}s" repeatCount="indefinite"/><rect x="720" y="90" width="420" height="44" rx="6" fill="${c}"/>${ET(930, 230, 100, e)}<rect x="760" y="300" width="340" height="12" rx="6" fill="#cfd6ee"/></g>`).join("")}
    <circle r="9" fill="#e03131"><animateMotion dur="5s" repeatCount="indefinite" path="M800 200 Q930 140 1060 220 T880 280"/></circle>`,
  sound: P => `${box(700, 140, 120, 160, P.a)}<circle cx="760" cy="200" r="34" fill="#fff" stroke="${STROKE}" stroke-width="4"/><circle cx="760" cy="200" r="14" fill="${STROKE}"><animate attributeName="r" values="12;18;12" dur=".5s" repeatCount="indefinite"/></circle><circle cx="760" cy="270" r="16" fill="#fff" stroke="${STROKE}" stroke-width="3"/>
    ${[0, 1, 2].map(i => `<path d="M850 ${160 - i * 30} Q${890 + i * 30} 220 850 ${280 + i * 30}" fill="none" stroke="${P.b}" stroke-width="6" stroke-linecap="round">${BLINK(1.2, i * .3, "0;1;0")}</path>`).join("")}
    ${[...Array(8)].map((_, i) => `<rect x="${960 + i * 26}" width="18" rx="6" fill="${[P.a, "#ffd43b", "#8ce99a", P.b][i % 4]}"><animate attributeName="height" values="20;${60 + (i * 37) % 110};30;${40 + (i * 53) % 120};20" dur="${1 + (i % 3) * .3}s" repeatCount="indefinite"/><animate attributeName="y" values="300;${240 - (i * 37) % 110};270;${260 - (i * 53) % 120};300" dur="${1 + (i % 3) * .3}s" repeatCount="indefinite"/></rect>`).join("")}<path d="M950 320H1170" stroke="${STROKE}" stroke-width="4"/>
    ${["♪", "♫", "♪"].map((n, i) => ET(1000 + i * 60, 120, 40, n, `font-weight="900" fill="${P.a}"`).replace("</text>", `${AN(3, "0 30;0 -40", "transform", "translate", `begin="${i}s"`)}${BLINK(3, i, "0;1;0")}</text>`)).join("")}`,
  drive: P => `<path d="M660 370 H1180" stroke="${STROKE}" stroke-width="4"/><path d="M680 340 H1160" stroke="${P.b}" stroke-width="5" stroke-dasharray="20 14"/>
    <g>${AN(6, "0 0;300 0;300 0;0 0;0 0")}${car(760, 300, P.a)}</g>${gear(1110, 110, 46, 10, "#ffd43b", 6)}${gear(1040, 170, 30, 8, "#a5c3ff", 4, 1)}
    <path d="M700 120 H860 M860 120 L840 104 M860 120 L840 136" stroke="${STROKE}" stroke-width="5" fill="none"/>${ET(780, 95, 24, KK ? "алға" : "вперёд", `font-weight="800"`)}`,
  sensor: P => `${car(780, 300, P.a, `<rect x="66" y="-40" width="22" height="34" rx="6" fill="#ffd43b" stroke="${STROKE}" stroke-width="3"/>`)}
    ${[0, 1, 2].map(i => `<path d="M890 ${262 - 20} Q${910} 262 890 ${262 + 20}" fill="none" stroke="${P.b}" stroke-width="5" stroke-linecap="round"><animateTransform attributeName="transform" type="translate" values="0 0;180 0" dur="1.8s" begin="${i * .6}s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur="1.8s" begin="${i * .6}s" repeatCount="indefinite"/></path>`).join("")}
    <rect x="1100" y="160" width="60" height="200" rx="6" fill="#b0785a" stroke="${STROKE}" stroke-width="4"/>${[0, 1, 2, 3].map(i => `<rect x="1100" y="${170 + i * 46}" width="60" height="6" fill="#8c5a3c"/>`).join("")}
    ${[P.a, "#ffd43b", "#2b9a3e", "#e03131", "#2f6be8"].map((c, i) => `<rect x="${690 + i * 80}" y="372" width="70" height="24" rx="4" fill="${c}" stroke="${STROKE}" stroke-width="2"/>`).join("")}
    ${ET(1000, 110, 54, "📡").replace("</text>", `${BLINK(1.5)}</text>`)}`,
  mech: P => `${gear(800, 170, 70, 12, P.a, 8)}${gear(925, 250, 50, 9, "#ffd43b", 5.7, 1)}${gear(1035, 160, 40, 8, "#8ce99a", 4.6)}
    <path d="M1080 360 L1180 360 L1130 320Z" fill="#b0785a" stroke="${STROKE}" stroke-width="4"/><g>${AN(3, "-12 1130 320;12 1130 320;-12 1130 320", "transform", "rotate")}<rect x="1000" y="308" width="260" height="14" rx="6" fill="${P.b}" stroke="${STROKE}" stroke-width="3" transform="translate(-0 0)"/><rect x="1010" y="270" width="40" height="38" rx="6" fill="#ffd43b" stroke="${STROKE}" stroke-width="3"/></g>`,
  line: P => `<rect x="670" y="60" width="510" height="330" rx="20" fill="#fff" stroke="${STROKE}" stroke-width="4"/><path id="trk" d="M740 300 C740 120 880 100 930 200 S1110 300 1110 160" fill="none" stroke="${STROKE}" stroke-width="22" stroke-linecap="round"/>
    <g><animateMotion dur="5s" repeatCount="indefinite" rotate="auto" path="M740 300 C740 120 880 100 930 200 S1110 300 1110 160"/><g transform="scale(.42) rotate(0)">${car(0, 12, P.a)}</g></g>
    <path d="M700 90 Q730 40 760 90 T820 90 T880 90" fill="none" stroke="${P.b}" stroke-width="4"/>${ET(1120, 350, 22, "P · I · D", `font-weight="900" fill="${P.b}"`)}`,
  compete: P => `<circle cx="920" cy="290" r="110" fill="#fff" stroke="${STROKE}" stroke-width="6"/><circle cx="920" cy="290" r="96" fill="none" stroke="#e03131" stroke-width="6"/>
    <g>${AN(1.2, "0 0;14 0;0 0")}<g transform="translate(860 300) scale(.5)">${car(0, 0, P.a)}</g></g><g>${AN(1.2, "0 0;-14 0;0 0")}<g transform="translate(985 300) scale(-.5 .5)">${car(0, 0, P.b)}</g></g>
    <g>${FLOAT(1.6, 14)}${ET(1100, 120, 86, "🏆")}</g>${[0, 1, 2].map(i => ET(720 + i * 90, 90 + (i % 2) * 40, 36, "⭐").replace("</text>", `${BLINK(1.4, i * .4)}</text>`)).join("")}`,
  arduino: P => `<rect x="690" y="90" width="260" height="190" rx="14" fill="#0b7285" stroke="${STROKE}" stroke-width="5"/>${[...Array(10)].map((_, i) => `<rect x="${708 + i * 22}" y="100" width="12" height="16" fill="#141838"/>`).join("")}<rect x="760" y="170" width="90" height="56" rx="4" fill="#141838"/>${ET(805, 250, 18, "UNO", `font-weight="900" fill="#fff"`)}
    <rect x="980" y="120" width="190" height="150" rx="10" fill="#f4f6fb" stroke="${STROKE}" stroke-width="4"/>${[0, 1, 2].map(i => `<circle cx="${1020 + i * 55}" cy="170" r="16" fill="${["#e03131", "#ffd43b", "#2b9a3e"][i]}" stroke="${STROKE}" stroke-width="3"><animate attributeName="opacity" values=".25;1;.25" dur="1.8s" begin="${i * .6}s" repeatCount="indefinite"/></circle><path d="M${1020 + i * 55} 186 V240" stroke="${STROKE}" stroke-width="3"/>`).join("")}
    <path d="M950 150 C970 150 970 240 1020 240 M950 190 C975 190 980 240 1075 240 M950 230 C980 230 1000 240 1130 240" fill="none" stroke="${P.a}" stroke-width="4"/>
    <rect x="740" y="320" width="120" height="60" rx="8" fill="#30345a" stroke="${STROKE}" stroke-width="4"/><g>${AN(2.4, "-50 800 340;50 800 340;-50 800 340", "transform", "rotate")}<rect x="794" y="270" width="12" height="70" rx="6" fill="#fff" stroke="${STROKE}" stroke-width="3"/></g>`,
  logic: P => `<path d="M780 120 H840 a60 60 0 0 1 0 120 H780Z" fill="${P.a}" stroke="${STROKE}" stroke-width="4"/>${ET(830, 180, 26, KK ? "ЖӘНЕ" : "И", `font-weight="900" fill="#fff"`)}
    <path d="M780 270 Q840 270 880 330 Q840 390 780 390 Q805 330 780 270Z" fill="${P.b}" stroke="${STROKE}" stroke-width="4"/>${ET(825, 330, 24, KK ? "НЕМЕСЕ" : "ИЛИ", `font-weight="900" fill="#fff"`)}
    <path d="M690 150H780M690 210H780M690 300H785M690 360H785M900 180H990 V260 M880 330H990 V280" fill="none" stroke="${STROKE}" stroke-width="4"/>
    ${[[150, 0], [210, .5], [300, 1], [360, 1.5]].map(([y, b]) => `<circle r="9" fill="#ffd43b" stroke="${STROKE}" stroke-width="2"><animateMotion dur="2s" begin="${b}s" repeatCount="indefinite" path="M690 ${y}H780"/></circle>`).join("")}
    <circle cx="1060" cy="270" r="44" fill="#fff" stroke="${STROKE}" stroke-width="4"><animate attributeName="fill" values="#fff;#ffd43b;#fff" dur="2s" repeatCount="indefinite"/></circle><path d="M990 270H1016" stroke="${STROKE}" stroke-width="4"/>
    ${ET(1060, 140, 40, "1 0 1", `font-family="monospace" font-weight="900" fill="${P.b}"`).replace("</text>", `${BLINK(2)}</text>`)}`,
  d3: P => `<g>${SPIN(920, 220, 10)}<polygon points="920,90 1030,150 1030,280 920,340 810,280 810,150" fill="${P.a}" stroke="${STROKE}" stroke-width="5"/><path d="M810 150 L920 210 L1030 150 M920 210 V340" stroke="${STROKE}" stroke-width="5" fill="none"/><polygon points="920,90 1030,150 920,210 810,150" fill="#a5c3ff" stroke="${STROKE}" stroke-width="5"/></g>
    <path d="M700 370 H800 M700 370 V270 M700 370 L640 410" stroke="${STROKE}" stroke-width="4"/>${ET(810, 370, 20, "X", `font-weight="900" fill="#e03131"`)}${ET(700, 258, 20, "Y", `font-weight="900" fill="#2b9a3e"`)}${ET(630, 400, 20, "Z", `font-weight="900" fill="#2f6be8"`)}
    <g>${FLOAT(2.6, 16)}<circle cx="1120" cy="120" r="40" fill="#ffd43b" stroke="${STROKE}" stroke-width="4"/><ellipse cx="1120" cy="120" rx="40" ry="12" fill="none" stroke="${STROKE}" stroke-width="3"/></g>`,
  game: P => `${box(690, 50, 480, 330, "#141838")}<rect x="730" y="300" width="150" height="20" rx="6" fill="#2b9a3e"/><rect x="930" y="230" width="140" height="20" rx="6" fill="#2b9a3e"/><rect x="1080" y="150" width="70" height="20" rx="6" fill="#2b9a3e"/>
    <g>${AN(2.4, "0 0;60 -110;210 -70;210 -70;0 0")}<rect x="770" y="250" width="44" height="50" rx="10" fill="#ffd43b" stroke="#fff" stroke-width="3"/><circle cx="784" cy="268" r="5" fill="${STROKE}"/><circle cx="800" cy="268" r="5" fill="${STROKE}"/></g>
    ${[[1000, 200], [1115, 120], [860, 150]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="14" fill="#ffd43b" stroke="#f0661a" stroke-width="3"><animate attributeName="rx" values="14;3;14" dur="1s" begin="${i * .3}s" repeatCount="indefinite"/></ellipse>`).join("")}
    <text x="712" y="80" font-size="22" dominant-baseline="central" font-family="monospace" font-weight="900" fill="#fff">SCORE 120</text>${ET(1130, 80, 22, "❤❤❤", `fill="#e03131"`)}`,
  file: P => `${[0, 1].map(i => `<g transform="translate(${700 + i * 330} 150)"><path d="M0 20 H50 L66 0 H140 V150 H0Z" fill="${["#ffd43b", "#a5c3ff"][i]}" stroke="${STROKE}" stroke-width="4"/><rect x="0" y="36" width="140" height="114" rx="6" fill="${["#ffe066", "#c5d8ff"][i]}" stroke="${STROKE}" stroke-width="4"/></g>`).join("")}
    ${[0, 1, 2].map(b => `<g><rect x="-22" y="-28" width="44" height="56" rx="6" fill="#fff" stroke="${STROKE}" stroke-width="3"/><path d="M-12 -12H12M-12 0H12M-12 12H6" stroke="${P.a}" stroke-width="3"/><animateMotion dur="3s" begin="${b}s" repeatCount="indefinite" path="M770 190 Q935 40 1100 190"/></g>`).join("")}
    <rect x="740" y="340" width="380" height="24" rx="12" fill="#fff" stroke="${STROKE}" stroke-width="3"/><rect x="742" y="342" height="20" rx="10" fill="${P.b}">${GROW(376, 3)}</rect>
    ${["KB", "MB", "GB"].map((t, i) => ET(800 + i * 130, 400, 22, t, `font-weight="900" fill="${P.b}"`)).join("")}`,
  info: P => `<g>${FLOAT(3, 8)}<circle cx="930" cy="220" r="74" fill="#fff" stroke="${STROKE}" stroke-width="5"/>${ET(930, 220, 80, "🧠")}</g>
    ${[["👁️", 740, 110], ["👂", 1120, 110], ["✋", 740, 330], ["👃", 1120, 330], ["👅", 930, 380]].map(([e, x, y], i) => `<circle cx="${x}" cy="${y}" r="40" fill="${[P.a, "#ffd43b", "#8ce99a", "#a5c3ff", "#f3b5cf"][i]}" stroke="${STROKE}" stroke-width="4"/>${ET(x, y, 40, e)}<circle r="8" fill="${P.b}"><animateMotion dur="2s" begin="${i * .4}s" repeatCount="indefinite" path="M${x} ${y}L930 220"/></circle>`).join("")}`,
  animal: P => { const t = (D.title + " " + D.note).toLowerCase(); const e = /аллигатор/.test(t) ? "🐊" : /лев/.test(t) ? "🦁" : /обезьян/.test(t) ? "🐒" : /парусник/.test(t) ? "⛵" : /самол/.test(t) ? "✈️" : /футбол|вратар/.test(t) ? "⚽" : /вентил/.test(t) ? "🌀" : /карусел/.test(t) ? "🎠" : /дом/.test(t) ? "🏠" : "🦒";
    return `<g>${AN(2, "0 0;0 -18;0 0")}${ET(900, 210, 170, e)}</g>${gear(1100, 140, 46, 10, P.a, 5)}${gear(1060, 270, 32, 8, "#ffd43b", 3.5, 1)}<ellipse cx="900" cy="370" rx="150" ry="18" fill="#0002"/>`; },
  startup: P => `<g>${AN(3, "0 40;0 -30;0 40")}<path d="M930 70 C990 120 990 230 960 290 H900 C870 230 870 120 930 70Z" fill="#fff" stroke="${STROKE}" stroke-width="5"/><circle cx="930" cy="170" r="24" fill="${P.a}" stroke="${STROKE}" stroke-width="4"/><path d="M900 250 L860 300 L900 290Z M960 250 L1000 300 L960 290Z" fill="${P.b}" stroke="${STROKE}" stroke-width="4"/>
    <path d="M905 292 Q930 360 955 292Z" fill="#f0661a"><animate attributeName="d" values="M905 292 Q930 360 955 292Z;M905 292 Q930 390 955 292Z;M905 292 Q930 360 955 292Z" dur=".3s" repeatCount="indefinite"/></path></g>
    <g>${FLOAT(2.5, 8)}${ET(740, 150, 90, "💡")}<circle cx="740" cy="140" r="60" fill="#ffd43b" opacity=".25">${BLINK(1.6, 0, ".1;.5;.1")}</circle></g>
    ${box(1060, 120, 110, 200, "#fff")}${[0, 1, 2, 3].map(i => `<rect x="${1074 + (i % 2) * 44}" y="${144 + Math.floor(i / 2) * 50}" width="38" height="38" rx="10" fill="${[P.a, "#ffd43b", "#8ce99a", "#a5c3ff"][i]}"><animate attributeName="opacity" values="0;1;1" keyTimes="0;.2;1" dur="3s" begin="${i * .3}s" repeatCount="indefinite"/></rect>`).join("")}`,
  assess: P => `<g>${FLOAT(4, 6)}<rect x="720" y="60" width="270" height="340" rx="16" fill="#fff" stroke="${STROKE}" stroke-width="5"/><rect x="800" y="44" width="110" height="34" rx="10" fill="#9aa3c0" stroke="${STROKE}" stroke-width="4"/>
    ${[0, 1, 2, 3].map(i => `<rect x="748" y="${110 + i * 70}" width="36" height="36" rx="8" fill="#fff" stroke="${STROKE}" stroke-width="3"/><path d="M754 ${128 + i * 70} L764 ${138 + i * 70} L780 ${116 + i * 70}" fill="none" stroke="#2b9a3e" stroke-width="6" stroke-linecap="round" stroke-dasharray="40" stroke-dashoffset="40"><animate attributeName="stroke-dashoffset" values="40;40;0;0" keyTimes="0;${(i * .2).toFixed(1)};${(i * .2 + .1).toFixed(2)};1" dur="5s" repeatCount="indefinite"/></path><rect x="800" y="${120 + i * 70}" width="${150 - i * 18}" height="14" rx="7" fill="#cfd6ee"/>`).join("")}</g>
    <g>${FLOAT(1.8, 14)}${ET(1090, 190, 110, "🏆")}</g>${[0, 1, 2].map(i => ET(1030 + i * 60, 340, 40, "⭐").replace("</text>", `${BLINK(1.5, i * .5)}</text>`)).join("")}`,
  ethics: P => `<path d="M930 90 V350 M860 370 H1000" stroke="${STROKE}" stroke-width="8"/><g>${AN(4, "-8 930 110;8 930 110;-8 930 110", "transform", "rotate")}<rect x="760" y="104" width="340" height="12" rx="6" fill="${P.a}" stroke="${STROKE}" stroke-width="3"/>
    <path d="M780 116 L740 220 M780 116 L820 220 M1080 116 L1040 220 M1080 116 L1120 220" stroke="${STROKE}" stroke-width="3"/><path d="M730 220 H830 Q780 270 730 220Z M1030 220 H1130 Q1080 270 1030 220Z" fill="#ffd43b" stroke="${STROKE}" stroke-width="4"/>${ET(780, 200, 40, "✅")}${ET(1080, 200, 40, "💬")}</g>`,
};
const TOPICS = [
  ["assess", /(?<![а-яё])(соч|сор)(?![а-яё])|оценивани|бағалау|тжб|бжб|итоговый тест/, ["#ffe8cc", "#fff7e6"], "#f0661a", "#e0a800", ["🏆", "⭐", "✅", "📝", "🎯"]],
  ["graph", /граф|связност|bfs|dfs|в ширину|в глубину|кратчайш|обход/, ["#e0f2ff", "#f2f9ff"], "#2f6be8", "#7c4dff", ["🕸️", "📍", "🗺️", "🔗", "🧭"]],
  ["logic", /логическ|логика|истинност|логикал/, ["#efe6ff", "#f8f4ff"], "#7c4dff", "#2f6be8", ["💡", "🔌", "⚡", "🔢", "🧮"]],
  ["web", /html|css|веб|web|flexbox|grid|макет|full-stack|сайт/, ["#e6f0ff", "#f4f8ff"], "#2f6be8", "#d63b77", ["🌐", "🧱", "🎨", "🔗", "📄"]],
  ["db", /баз[аы] данн|схем[аы] баз|между таблиц|sql|запрос|дерекқор/, ["#e3f7f1", "#f2fbf8"], "#0c9a77", "#2f6be8", ["🗄️", "🔍", "📋", "🔑", "📈"]],
  ["sheet", /электронн.{0,4} табл|формул|диаграмм|условное формат|инфограф|табличн|ячейк|кесте/, ["#e6f7ea", "#f3fbf5"], "#2b9a3e", "#2f6be8", ["📊", "📈", "🧮", "🔢", "📋"]],
  ["present", /презентац|слайд|переход|видео|анимационн/, ["#fff0e6", "#fff8f2"], "#f0661a", "#d63b77", ["🎞️", "🎬", "🖼️", "📽️", "✨"]],
  ["sound", /звук|музык|аудио|дыбыс/, ["#fbe7f1", "#fdf3f8"], "#d63b77", "#7c4dff", ["🎵", "🔊", "🎧", "🎤", "🥁"]],
  ["d3", /3d|трехмерн|трёхмерн|tinkercad/, ["#eae8ff", "#f6f5ff"], "#7c4dff", "#0b7285", ["🧊", "📐", "🧱", "🌐", "🔷"]],
  ["game", /pygame|спрайт|ловец|стрелками|игр[ауы]|ойын/, ["#e6e8ff", "#f4f5ff"], "#7c4dff", "#2b9a3e", ["🎮", "🕹️", "👾", "🏁", "⭐"]],
  ["arduino", /arduino|светофор|светодиод|кнопк|сервопривод|энкодер/, ["#e0f4f6", "#f1fafb"], "#0b7285", "#e03131", ["🔌", "💡", "🔋", "⚡", "🛠️"]],
  ["compete", /соревнован|турнир|сумо|кегельринг|кегль|wro|футбол|вратар|точный финиш|жарыс/, ["#fff4d6", "#fffaeb"], "#e0a800", "#e03131", ["🏆", "🥇", "🏁", "⚽", "⭐"]],
  ["line", /по линии|на линии|регулятор|перекр[её]ст|калибровк|траектор|линия/, ["#eef1fb", "#f7f8fd"], "#1b1e3a", "#f0661a", ["🛣️", "📈", "🏎️", "🎯", "📏"]],
  ["sensor", /датчик|гироскоп|ультразвук|датчиг/, ["#e6f7ff", "#f3fbff"], "#0b7285", "#f0661a", ["📡", "👁️", "🌈", "📏", "🔦"]],
  ["animal", /аллигатор|(?<![а-яё])лев(?![а-яё])|«рычащий|обезьян|животн|зоопарк|парусник|самол[её]т|вентилятор|карусел|домик|умный дом/, ["#e8f8e0", "#f4fcef"], "#2b9a3e", "#f0661a", ["🐾", "🦁", "🐊", "⛵", "🎠"]],
  ["mech", /рычаг|зубчат|колес|колёс|(?<![а-яё])ось(?![а-яё])|(зубчат|ремен|червяч)\S* передач|механизм|мотор|вращен|детал|конструктор(?! приложени)|(?<!ханойские )башн|соединя|манипулятор|захват|қозғалтқыш|айналым|робот қол|приводн|схем[еу] /, ["#fff3e0", "#fff9f0"], "#f0661a", "#2f6be8", ["⚙️", "🔧", "🔩", "🛞", "🏗️"]],
  ["ethics", /этич|адалдық|честн|ответственност|социальн/, ["#f3eefb", "#f9f7fd"], "#7c4dff", "#0c9a77", ["⚖️", "🤝", "📜", "💬", "🌍"]],
  ["sec", /безопасн|пароль|парол|личн.{0,3} данн|шифр|rsa|блокчейн|vpn|частн.{0,4} сет|қауіпсіз|жеке дерек|защит.{0,3} данн/, ["#e6f7ea", "#f3fbf5"], "#2b9a3e", "#0b7285", ["🛡️", "🔐", "🔑", "🕵️", "✅"]],
  ["ai", /искусствен|(?<![а-яё])(ии|жи)(?![а-яё])|регресс|активаци|градиент|keras|функция потерь|нейрон|машинн.{0,3} обуч|перцептрон|генератив|промпт|обучаются|үйренеді|распознав|тану модел|умн[ыа]|ақылды|нейросет/, ["#efe6ff", "#f8f4ff"], "#7c4dff", "#d63b77", ["🧠", "✨", "💬", "🪄", "🔮"]],
  ["net", /интернет|сет[ьиея]|ip-|ip |домен|протокол|браузер|закладк|пропускн|передача данн|желі/, ["#e0f2ff", "#f0f8ff"], "#2f6be8", "#0c9a77", ["🌐", "📶", "🛰️", "📨", "🔗"]],
  ["file", /файл|папк|ярлык|измерени|единиц.{0,3} измер|байт|кодирован|ascii|unicode|қапшық|жарлық/, ["#fff7d6", "#fffbeb"], "#e0a800", "#2f6be8", ["📁", "📄", "💾", "🗂️", "📦"]],
  ["hw", /устройств|клавиш|клавиатур|эргоном|системн.{0,3} блок|памят|вычислительн|архитектур|x86|(?<![a-z])arm(?![a-z])|құрылғы|пернетақта|компьютер ішкі|программное обеспеч|программалық жабд/, ["#e6ecff", "#f4f6ff"], "#2f6be8", "#f0661a", ["🖥️", "⌨️", "🖱️", "💾", "🔌"]],
  ["text", /текст|редактор|форматирован|документ|мәтін|газет/, ["#eef1fb", "#f7f8fd"], "#2f6be8", "#d63b77", ["📝", "📄", "✏️", "🔤", "📰"]],
  ["draw", /растр|вектор|пиксел|холст|масштаб|группир|изображ|графи|рису|цвет|фото|дизайн|сурет|фон|безенд|ертегі|сказк/, ["#fde8ef", "#fef4f7"], "#d63b77", "#f0661a", ["🎨", "🖌️", "🖼️", "✏️", "🌈"]],
  ["stage", /персонаж|костюм|кейіпкер|диалог|сцен|scratch|тілдесу|өзара әрекет/, ["#fff0e6", "#fff8f2"], "#f0661a", "#7c4dff", ["🎭", "💬", "🌟", "🎬", "🧸"]],
  ["startup", /startup|стартап|мобильн|приложени|реальност|проект|жоба|идея|итоги|праздник/, ["#e6f4ff", "#f3faff"], "#2f6be8", "#f0661a", ["🚀", "💡", "📱", "🌟", "🎯"]],
  ["code", /python|turtle|черепаш|программ|код|синтаксис|тип.{0,3} данн|выражени|ввод|вывод|строк|списк|кортеж|функци|библиотек|массив|переменн|бағдарлама|айнымалы|блок/, ["#e8ecff", "#f4f6ff"], "#141838", "#0c9a77", ["💻", "🐍", "⌨️", "🧩", "🔤"]],
  ["algo", /алгоритм|цикл|повтор|ветвлен|если|услови|рекурс|сортиров|оператор|сравнен|решени|команд|исполнител|шаг|маршрут|лабиринт|қадам|шешім|егер/, ["#e6f7ea", "#f3fbf5"], "#0c9a77", "#f0661a", ["🧩", "🔁", "➡️", "❓", "✅"]],
  ["drive", /робот|движен|поворот|скорост|расстоян|вперёд|вперед|назад|квадрат|қозғал|бұру|стен|платформ/, ["#e6f4ff", "#f3faff"], "#0b7285", "#f0661a", ["🛞", "⚙️", "🔋", "🏎️", "📏"]],
  ["info", /информац|ақпарат|данн/, ["#e6f7ff", "#f3fbff"], "#0b7285", "#7c4dff", ["👁️", "👂", "✋", "🧠", "📚"]],
];
const TOPIC = (() => {
  const by = s => { s = String(s || "").toLowerCase(); return TOPICS.find(t => t[1].test(s)); };
  const t = by(D.title) || by(String(D.note || "").replace(/^[^«]*/, "")) || by(D.simtitle) || by(D.lead) || TOPICS.find(x => x[0] === {inf: "code", dig: "hw", rob: "drive"}[D.part]);
  return {id: t[0], sky: t[2], a: t[3], b: t[4], ic: t[5]};
})();
const ICONS = {inf: TOPIC.ic, dig: TOPIC.ic, rob: TOPIC.ic};
function heroSVG(){
  const P = TOPIC, ic = P.ic;
  let deco = "";
  ic.forEach((e, i) => { const x = 60 + i * 120, y = 360 + (i % 2) * 30; deco += `<g opacity=".55">${AN(4 + i * .5, `0 0;0 -14;0 0`)}${ET(x, y, 40, e)}</g>`; });
  return `<svg viewBox="0 0 1200 430" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="tp-${P.id}">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.sky[0]}"/><stop offset="1" stop-color="${P.sky[1]}"/></linearGradient>
  <marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${STROKE}"/></marker>
  <pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="2.2" fill="${P.a}" opacity=".18"/></pattern></defs>
  <rect width="1200" height="430" fill="url(#sky)"/><rect width="1200" height="430" fill="url(#dots)"/>
  <circle cx="930" cy="220" r="230" fill="${P.a}" opacity=".08"/><circle cx="930" cy="220" r="170" fill="#fff" opacity=".55"/>
  ${deco}
  <g class="scene">${(SC[P.id] || SC.hw)(P)}</g>
  </svg>`;
}
/* оформление всей страницы по теме */
(function topicSkin(){
  const r = document.documentElement, P = TOPIC;
  r.dataset.topic = P.id; r.style.setProperty("--tpa", P.a); r.style.setProperty("--tpb", P.b);
  r.style.setProperty("--tps1", P.sky[0]); r.style.setProperty("--tps2", P.sky[1]);
  const d = document.createElement("div"); d.className = "tdeco"; d.setAttribute("aria-hidden", "true");
  d.innerHTML = [...Array(10)].map((_, i) => `<span style="left:${(i * 37 + 5) % 96}%;top:${(i * 53 + 12) % 92}%;animation-delay:-${i * 2.3}s;font-size:${28 + (i % 3) * 12}px">${P.ic[i % P.ic.length]}</span>`).join("");
  (document.body || r).appendChild(d);
})();

RENDER.title = () => {
  const p = D.proj;
  return `<div class="hero">${heroSVG()}<div class="htext">
  <span class="badge">${esc(D.subj)} · ${esc(D.grade)} · №${esc(D.nr)}</span>
  <h1>${esc(D.title)}</h1><p>${esc(D.lead)}</p></div></div>
  ${goalBox()}
  <div class="meta">
   <b>${K("Пән", "Предмет")}</b><span>${esc(D.subj)}, ${esc(D.grade)}</span>
   <b>${K("Тақырып", "Тема")}</b><span>${esc(D.note)}</span>
   <b>${K("Тоқсан", "Четверть")}</b><span>${D.quarter}-${KK ? "тоқсан" : "я четверть"} · 2026–2027</span>
   <b>${K("Уақыты", "Время")}</b><span>40 ${U.min}</span>
  </div>
  ${p ? `<div class="pbox"><b>${K("Тақырып жобасы", "Проект темы")}: «${esc(p.name)}»</b>${KK ? `${p.part}-күн, барлығы ${p.parts}: ${esc(p.sub)}.` : `День ${p.part} из ${p.parts}: ${esc(p.sub)}.`}</div>` : ""}
  <div class="row" style="margin-top:16px"><button class="btn o" data-go="1" style="font-size:19px;padding:14px 26px">▶ ${K("Сабақты бастау", "Начать урок")}</button><span class="muted" style="font-weight:800">${K("9 кезең · жеке, жұптық және топтық жұмыс", "9 этапов · индивидуальная, парная и групповая работа")}</span></div>
  <div class="teach" style="margin-top:16px"><b class="h">👩‍🏫 ${K("Сабақтың қысқаша жоспары", "Краткий план урока")}</b>
  <table class="tt">
  <tr><th>${K("Сабақ мақсаты", "Цель урока")}</th><td>${GOALS.length ? GOALS.map(g => (g[0] ? "<b>" + esc(g[0]) + "</b> " : "") + esc(g[1])).join("<br>") : esc(D.lead)}</td></tr>
  <tr><th>${K("Марапат", "Награды")}</th><td>${K("Тиындар 🪙: жұлдыз +10, топтық тапсырма +5, тест сұрағы +5, бонус +20, кезең +2.", "Монеты 🪙: звезда +10, групповое задание +5, вопрос теста +5, бонус +20, этап +2.")}</td></tr>
  <tr><th>${K("Бағалау критерийі", "Критерии оценивания")}</th><td>${GLOSS.map(g => "• " + K("түсіндіреді: ", "объясняет: ") + esc(g[0])).join("<br>")}<br>• ${K("тренажёрдағы тапсырмаларды орындайды", "выполняет задания тренажёра")}</td></tr>
  <tr><th>${K("Құндылықтар", "Ценности")}</th><td>${K("ынтымақтастық, жауапкершілік, еңбекқорлық", "сотрудничество, ответственность, трудолюбие")}</td></tr>
  <tr><th>${K("Ресурстар", "Ресурсы")}</th><td>${K("интерактивті тақта, оқушы компьютерлері, осы сабақ, дәптер", "интерактивная доска, компьютеры учеников, этот урок, тетрадь")}</td></tr>
  <tr><th>${K("Кезеңдер", "Этапы")}</th><td>${STAGES.slice(1).map(s => `${s.ic} ${s.n}${TEACH[s.id][1] ? " — " + TEACH[s.id][1] + " " + U.min : ""}`).join("<br>")}</td></tr>
  </table></div>` + navBtns();
};

/* ============ 1. СӘЛЕМДЕСУ ============ */
const GREET = [["👋", K("Көршіңе қолыңды бұлға", "Помаши соседу")], ["😊", K("Күліп: «Сәлем, досым!» де", "Улыбнись: «Привет, друг!»")], ["🤝", K("Қол алыс", "Пожмите руки")], ["🙌", K("«Бесті бер!»", "«Дай пять!»")]];
const TEAMS = [["#2f6be8", "🔵", K("Көк", "Синие")], ["#e03131", "🔴", K("Қызыл", "Красные")], ["#2b9a3e", "🟢", K("Жасыл", "Зелёные")], ["#e0a800", "🟡", K("Сары", "Жёлтые")]];
const helloText = () => K(`Сәлем! Мен — ${petName()}. Бүгінгі сабақ: «${D.title}». Бірге үйренеміз!`, `Привет! Я — ${petName()}. Сегодня урок: «${D.title}». Учимся вместе!`);
RENDER.hello = () => teachBox("hello") + `
<div class="wake"><div class="wpet">${petHTML("big")}</div>
 <div>${pet.kind ? `<h2>${K(`Сәлем! Мен — ${esc(petName())}`, `Привет! Я — ${esc(petName())}`)}</h2><p>${esc(helloText())} ${K("Тапсырма орында — мен өсемін!", "Выполняй задания — и я буду расти!")}</p>
  <div class="row"><button class="btn w sm" id="petCh">🔄 ${K("Кейіпкерді ауыстыру", "Сменить персонажа")}</button></div>`
 : `<h2>${K("Әр оқушының өз кейіпкері бар!", "У каждого ученика свой персонаж!")}</h2><p>${K("Кейіпкер таңда және оған ат қой. Тапсырма орындаған сайын ол өседі және жаңа түрге айналады.", "Выбери персонажа и дай ему имя. С каждым заданием он растёт и превращается в новое существо.")}</p>
  <div class="row"><button class="btn o" id="petCh">✨ ${K("Кейіпкер таңдау", "Выбрать персонажа")}</button></div>`}</div></div>
<div id="greetBox">
 <h2>🧩 ${K("Сәлемдесу алгоритмі", "Алгоритм приветствия")}</h2>
 <p class="muted">${K("Көршіңмен бірге қадамдарды <b>ретімен</b> орында.", "Выполни шаги с соседом <b>по порядку</b>.")}</p>
 <div class="greet">${GREET.map((g, i) => `<div class="gstep" data-g="${i}"><span class="gn">${i + 1}</span><span class="ge">${g[0]}</span><b>${g[1]}</b></div>`).join("")}</div>
 <div class="row" style="margin-top:12px"><button class="btn t" id="greetB">▶ ${K("Бастау", "Начать")}</button></div>
 <div class="fb" id="greetFb"></div>
 <h2 style="margin-top:24px">🎲 ${K("Топқа бөліну", "Деление на группы")}</h2>
 <p class="muted">${K(`Әр оқушы кезекпен батырманы басады — бағдарлама топты өзі таңдайды. Топтар тең болады.`, `Каждый ученик по очереди нажимает кнопку — программа сама выберет группу. Группы будут равными.`)}</p>
 <div class="roul"><div class="rbig" id="rbig">❔</div><div><button class="btn o" id="rollB">🎲 ${K("Топқа бөлу", "Разделиться на группы")}</button> <button class="btn w sm" id="rollR" aria-label="${U.again}">↺</button>
 <div class="tcount" id="tcount"></div></div></div>
</div>` + navBtns();
function drawCounts(){ const c = st.tc || [0, 0, 0, 0]; $("#tcount").innerHTML = TEAMS.map((t, i) => `<span style="--tc:${t[0]}">${t[1]} ${t[2]}: <b>${c[i]}</b></span>`).join(""); }
BIND.hello = () => {
  $("#petCh").onclick = petPicker;
  $("#greetB").onclick = () => {
    if (greetT) clearTimeout(greetT); let k = 0;
    const step = () => {
      $$(".gstep").forEach((x, i) => { x.classList.toggle("on", i === k); x.classList.toggle("dn", i < k); });
      if (k >= GREET.length) { sfx.ok(); const f = $("#greetFb"); f.className = "fb show ok"; f.textContent = K("Керемет! 4 қадамды ретімен орындадыңдар — бұл алгоритм!", "Отлично! Вы выполнили 4 шага по порядку — это алгоритм!"); markDone("hello"); return; }
      sfx.tick(); k++; greetT = setTimeout(step, 2000);
    };
    step();
  };
  $("#rollB").onclick = () => {
    const c = st.tc || [0, 0, 0, 0], min = Math.min(...c), opts = c.map((v, i) => v === min ? i : -1).filter(i => i >= 0);
    const pick = opts[Math.floor(Math.random() * opts.length)], big = $("#rbig"); let k = 0; $("#rollB").disabled = true;
    const spin = () => {
      const t = TEAMS[k % 4]; big.style.background = t[0]; big.textContent = t[1]; tone(400 + (k % 4) * 120, .05, "square", .05); k++;
      if (k < 14 + pick) setTimeout(spin, 60 + k * 8);
      else { const t2 = TEAMS[pick]; big.style.background = t2[0]; big.innerHTML = `${t2[1]}<small>${t2[2]}</small>`; c[pick]++; st.tc = c; save(); drawCounts(); sfx.ok(); $("#rollB").disabled = false; }
    };
    spin();
  };
  $("#rollR").onclick = () => { st.tc = [0, 0, 0, 0]; save(); drawCounts(); $("#rbig").textContent = "❔"; $("#rbig").style.background = ""; };
  drawCounts();
};

/* ============ 2. ОЙ ҚОЗҒАУ ============ */
const HOW = D.how.map(plain);
const bucketMode = D.match.every(m => m.length < 3);
const BINS = bucketMode ? [...new Set(D.opts.concat(D.match.map(m => m[1])))] : [];
let wPos = 0, wSort = 0, sortSel = null;
RENDER.warm = () => teachBox("warm") + bot(K("Ойыңды оят! Алдымен қадамдарды <b>дұрыс ретімен</b> бас, сосын карточкаларды сұрыпта.", "Разбуди мозг! Сначала нажимай шаги <b>в правильном порядке</b>, потом разложи карточки."), "D") +
 `<h2>1. ${K("Ретін тап", "Найди порядок")}</h2><p class="muted">${K("Бұл тақырыпта жұмыс қалай жасалады? Бірінші қадамнан баста.", "Как делается работа по этой теме? Начни с первого шага.")}</p>
 <div class="seq" id="seq"></div><div class="fb" id="seqFb"></div>
 <h2 style="margin-top:22px">2. ${esc(K("Сұрыпта: ", "Разложи: ") + D.warm)}</h2>
 ${bucketMode ? `<p class="muted">${K("Карточканы бас, сосын тиісті себетті бас.", "Нажми карточку, затем нужную корзину.")}</p>
 <div class="chips" id="pool"></div>
 <div class="sortz">${BINS.map((b, j) => `<div class="bucket" data-b="${j}"><h4>${esc(b)}</h4><div class="chips"></div></div>`).join("")}</div>
 <div class="row" style="margin-top:10px"><button class="btn t sm" id="sortCk">${U.check}</button></div>` : `<div class="tasks" id="pairs"></div>`}
 <div class="fb" id="sortFb"></div>` + navBtns();
BIND.warm = () => {
  wPos = 0; const order = shuffle(HOW.map((_, i) => i), SEED + 11);
  $("#seq").innerHTML = order.map(i => `<button data-i="${i}"><span class="n">?</span>${esc(HOW[i])}</button>`).join("");
  $$("#seq button").forEach(b => b.onclick = () => {
    if (b.classList.contains("done")) return; const f = $("#seqFb");
    if (+b.dataset.i === wPos) { wPos++; b.classList.add("done"); b.querySelector(".n").textContent = wPos; sfx.step();
      if (wPos === HOW.length) { sfx.ok(); f.className = "fb show ok"; f.textContent = K("Дұрыс! Қадамдардың реті маңызды.", "Верно! Порядок шагов важен."); checkWarm(); } }
    else { b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); sfx.no(); f.className = "fb show hint"; f.textContent = K("Ойлан: бұл қадамнан бұрын не істейміз?", "Подумай: что делаем перед этим шагом?"); }
  });
  if (bucketMode) {
    sortSel = null;
    $("#pool").innerHTML = shuffle(D.match.map((_, i) => i), SEED + 5).map(i => `<button class="chip" data-i="${i}">${esc(D.match[i][0])}</button>`).join("");
    $$("#pool .chip").forEach(c => c.onclick = () => { $$(".chip.sel").forEach(x => x.classList.remove("sel")); c.classList.add("sel"); sortSel = c; $$(".bucket").forEach(b => b.classList.add("ready")); sfx.click(); });
    $$(".bucket").forEach(bk => bk.onclick = () => { if (!sortSel) return; sortSel.classList.remove("sel", "good", "bad"); sortSel.dataset.b = bk.dataset.b; bk.querySelector(".chips").appendChild(sortSel); sortSel = null; $$(".bucket").forEach(b => b.classList.remove("ready")); sfx.step(); });
    $("#sortCk").onclick = () => {
      const placed = $$(".bucket .chip"), f = $("#sortFb"); let bad = 0;
      placed.forEach(c => { const ok = D.match[+c.dataset.i][1] === BINS[+c.dataset.b]; c.classList.toggle("good", ok); c.classList.toggle("bad", !ok); if (!ok) bad++; });
      wSort = placed.length - bad;
      if (placed.length < D.match.length) { f.className = "fb show hint"; f.textContent = K("Барлық карточканы себетке сал.", "Разложи все карточки."); return; }
      if (bad) { sfx.no(); f.className = "fb show no"; f.textContent = K(`${bad} карточка қате орында. Қызылдарды басып, басқа себетке ауыстыр.`, `Не на месте: ${bad}. Нажми красные карточки и перенеси.`) + (D.hint ? " " + D.hint : ""); }
      else { sfx.ok(); f.className = "fb show ok"; f.textContent = K("Керемет! Бәрі өз орнында.", "Отлично! Всё на своих местах."); st.sortOk = 1; save(); checkWarm(); }
    };
  } else {
    const done = {};
    $("#pairs").innerHTML = D.match.map((m, i) => `<div class="task"><p class="tq">${esc(m[0])}</p><div class="opts">${m[2].map(s => `<button data-i="${i}" data-s="${esc(s)}">${esc(s)}</button>`).join("")}</div></div>`).join("");
    $$("#pairs button").forEach(b => b.onclick = () => { const i = +b.dataset.i; if (done[i]) return;
      if (b.dataset.s === D.match[i][1]) { b.classList.add("ok"); done[i] = 1; sfx.step(); wSort = Object.keys(done).length; if (wSort === D.match.length) { sfx.ok(); st.sortOk = 1; save(); checkWarm(); } }
      else { b.classList.add("no"); sfx.no(); } });
  }
};
function checkWarm(){ if (wPos === HOW.length && st.sortOk) { markDone("warm"); confetti(); } }

/* ============ 3. ЖАҢА БІЛІМ ============ */
function slides(){
  const ic = ICONS[D.part] || ICONS.inf, col = [TOPIC.a, TOPIC.b, "#0c9a77", "#d63b77", "#7c4dff", "#0b7285"], S = [];
  S.push({c: "#141838", ic: "📘", k: "cover", h: esc(D.title), b: `<p class="sl-lead">${terms(D.lead)}</p>${GOALS.length ? `<div class="sl-goal"><b>🎯 ${K("Оқу мақсаты", "Цель обучения")}</b>${GOALS.map(g => `<span>${esc(g[1])}</span>`).join("")}</div>` : ""}`});
  D.theory.forEach(([h, p], i) => S.push({c: col[i % col.length], ic: ic[i % ic.length], n: i + 1, h, b: `<p class="sl-p">${p}</p>`}));
  S.push({c: "#0c9a77", ic: "✅", h: K("Қалай жасаймыз", "Как это сделать"), b: `<ol class="sl-steps">${D.how.map(x => `<li>${x}</li>`).join("")}</ol>`});
  S.push({c: "#f0661a", ic: "💡", h: K("Мысал", "Пример"), b: `<p class="sl-p">${D.ex}</p>`});
  S.push({c: "#e0a800", ic: "⭐", h: K("Есте сақта", "Запомни"), b: `<div class="sl-chain">${HOW.map((h, i) => `<span><i>${i + 1}</i>${esc(h)}</span>`).join("")}</div>`});
  return S;
}
let SLI = 0;
RENDER.learn = () => { const S = slides(); SLI = Math.min(st.sli || 0, S.length - 1); return teachBox("learn") + bot(K("Бұл — презентация. Слайдтарды ▶ батырмасымен немесе тақтадағы саусақпен ауыстыр. Көк сөздерді бас — түсіндіремін!", "Это презентация. Листай слайды кнопкой ▶ или пальцем по доске. Нажимай синие слова — объясню!"), "D") +
`<div class="deck" id="deck" tabindex="0" aria-roledescription="${K("презентация", "презентация")}">
 <div class="slides" id="slides">${S.map((x, i) => `<section class="slide ${i === SLI ? "on" : ""} ${x.k || ""}" style="--sc:${x.c}" aria-hidden="${i !== SLI}">
  <div class="sl-bar"><span>${esc(D.subj)} · ${esc(D.grade)} · №${esc(D.nr)}</span><span>${i + 1} / ${S.length}</span></div>
  <div class="sl-in"><span class="sl-ic" aria-hidden="true">${x.ic}</span><h2 class="sl-h">${x.n ? `<span class="sl-num">${x.n}</span>` : ""}${x.h}</h2><div class="sl-b">${x.b}</div></div></section>`).join("")}</div>
 <div class="dctl"><button class="dbtn" id="dPrev" aria-label="${U.prev}">◀</button>
  <div class="dots">${S.map((_, i) => `<button data-d="${i}" class="${i === SLI ? "on" : ""}" aria-label="${i + 1}"></button>`).join("")}</div>
  <span class="dcnt" id="dCnt">${SLI + 1} / ${S.length}</span>
  <button class="dbtn" id="dFull" title="${K("Толық экран", "На весь экран")}">⛶</button><button class="dbtn o" id="dNext" aria-label="${U.next}">▶</button></div>
</div>
<h3 style="margin-top:18px">🃏 ${K("Өзіңді тексер: карточканы аудар", "Проверь себя: переверни карточку")}</h3>
<div class="flips">${GLOSS.map(([h, p], i) => `<button class="flip" data-flip aria-label="${esc(h)}"><span class="in"><span class="fr">${esc(h)}<small>${K("аудару үшін бас", "нажми, чтобы перевернуть")}</small></span><span class="bk">${p}</span></span></button>`).join("")}</div>
<div class="row" style="margin-top:14px"><button class="btn t" id="gotIt">✅ ${K("Түсіндім!", "Понятно!")}</button></div><div class="fb" id="learnFb"></div>` + navBtns(); };
function showSlide(i){
  const sl = $$("#slides .slide"); if (!sl.length) return; SLI = Math.max(0, Math.min(sl.length - 1, i));
  sl.forEach((x, k) => { x.classList.toggle("on", k === SLI); x.classList.toggle("past", k < SLI); x.setAttribute("aria-hidden", k !== SLI); });
  $$("#deck .dots button").forEach((x, k) => x.classList.toggle("on", k === SLI));
  $("#dCnt").textContent = `${SLI + 1} / ${sl.length}`; $("#dPrev").disabled = SLI === 0; $("#dNext").disabled = SLI === sl.length - 1;
  st.sli = SLI; st.slmax = Math.max(st.slmax || 0, SLI); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
  if (SLI === sl.length - 1) markDone("learn");
}
function deckKey(e){ if (STAGES[CUR].id !== "learn" || $(".ov") || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "")) return;
  if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") { e.preventDefault(); showSlide(SLI + 1); sfx.click(); }
  if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); showSlide(SLI - 1); sfx.click(); } }
document.addEventListener("keydown", deckKey);
BIND.learn = () => {
  const dk = $("#deck");
  $("#dPrev").onclick = () => { showSlide(SLI - 1); sfx.click(); };
  $("#dNext").onclick = () => { showSlide(SLI + 1); sfx.click(); };
  $$("#deck .dots button").forEach(b => b.onclick = () => { showSlide(+b.dataset.d); sfx.click(); });
  let x0 = null;
  $("#slides").addEventListener("pointerdown", e => { x0 = e.clientX; });
  $("#slides").addEventListener("pointerup", e => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 50) { showSlide(SLI + (dx < 0 ? 1 : -1)); sfx.click(); } });
  $("#dFull").onclick = () => {
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (fs) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    if (dk.classList.contains("max")) { dk.classList.remove("max"); return; }
    const rq = dk.requestFullscreen || dk.webkitRequestFullscreen;
    const fb = () => dk.classList.add("max");
    try { const r = rq ? rq.call(dk) : null; if (r && r.catch) r.catch(fb); else if (!rq) fb(); } catch (e) { fb(); }
  };
  showSlide(SLI);
  $$("[data-flip]").forEach(b => b.onclick = () => { b.classList.toggle("on"); sfx.click(); st.flips = st.flips || {}; st.flips[b.getAttribute("aria-label")] = 1; save(); });
  $("#gotIt").onclick = () => { sfx.ok(); const f = $("#learnFb"); f.className = "fb show ok"; f.textContent = K("Жарайсың! Енді тренажёрда өзің байқап көр.", "Молодец! Теперь попробуй сам в тренажёре."); markDone("learn"); };
};

/* ============ ЭЛЕКТРОННАЯ ТЕТРАДЬ ============ */
const NBK = "l5nb:" + D.id, NBW = 1200, NBH = 800;
const NBC = ["#1b1e3a", "#2f6be8", "#e03131", "#2b9a3e", "#f0661a", "#7c4dff"];
function nbLoad(){ let n = null; try { n = JSON.parse(localStorage.getItem(NBK) || "null"); } catch (e) {} n = n && Array.isArray(n.pages) && n.pages.length ? n : {pages: [{img: "", txt: ""}], cur: 0, paper: "grid"}; n.cur = Math.min(n.cur || 0, n.pages.length - 1); return n; }
function openNB(){
  if ($(".nbov")) return;
  const NB = nbLoad(), tool = {c: NBC[0], w: 4, m: "pen"}, undo = [];
  const o = document.createElement("div"); o.className = "ov nbov";
  o.innerHTML = `<div class="nb" role="dialog" aria-label="${K("Электронды дәптер", "Электронная тетрадь")}">
  <div class="nbtop"><b>📓 ${K("Дәптер", "Тетрадь")}</b><span class="nbt">${esc(D.subj)} · №${esc(D.nr)} · ${esc(D.title)}</span><span class="sp"></span>
   <button class="nbb" id="nbP" aria-label="${U.prev}">◀</button><span id="nbPg"></span><button class="nbb" id="nbN" aria-label="${U.next}">▶</button>
   <button class="nbb" id="nbAdd">＋ ${K("Бет", "Страница")}</button><button class="nbb x" id="nbX" aria-label="${K("Жабу", "Закрыть")}">✕</button></div>
  <div class="nbtx"><textarea id="nbTxt" rows="3" placeholder="${K("Осында жаз: тапсырма, жауап, ойың…", "Пиши здесь: задание, ответ, свои мысли…")}"></textarea>
   <button class="nbb" id="nbTask" title="${K("Сабақ пен кезеңнің атын қосу", "Вставить название урока и этапа")}">📋 ${K("Тапсырма", "Задание")}</button></div>
  <div class="nbtools">
   <span class="grp">${NBC.map((c, i) => `<button class="sw ${i ? "" : "on"}" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join("")}</span>
   <span class="grp">${[[2, "S"], [4, "M"], [9, "L"]].map(([w, n]) => `<button class="nbb ${w === 4 ? "on" : ""}" data-w="${w}">${n}</button>`).join("")}</span>
   <span class="grp"><button class="nbb on" data-m="pen">✏️ ${K("Қалам", "Ручка")}</button><button class="nbb" data-m="mark">🖍 ${K("Маркер", "Маркер")}</button><button class="nbb" data-m="erase">🧽 ${K("Өшіргіш", "Ластик")}</button></span>
   <span class="grp"><button class="nbb" id="nbU">↶ ${K("Болдырмау", "Отменить")}</button><button class="nbb" id="nbClr">🗑 ${K("Тазалау", "Очистить")}</button></span>
   <span class="grp"><button class="nbb ${NB.paper === "grid" ? "on" : ""}" data-pp="grid">▦ ${K("Тор көз", "Клетка")}</button><button class="nbb ${NB.paper === "line" ? "on" : ""}" data-pp="line">☰ ${K("Сызық", "Линейка")}</button><button class="nbb ${NB.paper === "blank" ? "on" : ""}" data-pp="blank">▢ ${K("Таза", "Чистый")}</button></span>
   <span class="grp"><button class="nbb" id="nbDl">💾 ${K("Сақтау", "Скачать")}</button>${typeof liveSend() === "function" ? `<button class="nbb o" id="nbSend">📤 ${K("Мұғалімге", "Учителю")}</button>` : ""}</span></div>
  <div class="nbpaper ${NB.paper}" id="nbPaper"><canvas id="nbCv" width="${NBW}" height="${NBH}"></canvas></div>
  <p class="nbmsg" id="nbMsg" aria-live="polite"></p></div>`;
  document.body.appendChild(o);
  const cv = o.querySelector("#nbCv"), cx = cv.getContext("2d"), q = s => o.querySelector(s), qq = s => [...o.querySelectorAll(s)];
  const msg = t => { q("#nbMsg").textContent = t; };
  let saveT = null;
  const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(NBK, JSON.stringify(NB)); } catch (e) { msg(K("Жад толды: ескі беттерді өшір.", "Память заполнена: удали старые страницы.")); } }, 300); };
  const page = () => NB.pages[NB.cur];
  const loadPage = () => {
    cx.clearRect(0, 0, NBW, NBH); undo.length = 0; q("#nbTxt").value = page().txt || "";
    q("#nbPg").textContent = `${NB.cur + 1} / ${NB.pages.length}`; q("#nbP").disabled = NB.cur === 0; q("#nbN").disabled = NB.cur === NB.pages.length - 1;
    if (page().img) { const im = new Image(); im.onload = () => cx.drawImage(im, 0, 0, NBW, NBH); im.src = page().img; }
  };
  const snap = () => { try { undo.push(cx.getImageData(0, 0, NBW, NBH)); if (undo.length > 12) undo.shift(); } catch (e) {} };
  const commit = () => { page().img = cv.toDataURL("image/png"); NB.pages[NB.cur] = page(); persist(); };
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * NBW, (e.clientY - r.top) / r.height * NBH]; };
  let drawing = false, last = null, mid = null;
  cv.addEventListener("pointerdown", e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); snap(); drawing = true; last = pt(e); mid = last;
    cx.globalCompositeOperation = tool.m === "erase" ? "destination-out" : "source-over"; cx.globalAlpha = tool.m === "mark" ? .35 : 1;
    cx.strokeStyle = tool.c; cx.fillStyle = tool.c; cx.lineCap = "round"; cx.lineJoin = "round"; cx.lineWidth = tool.m === "erase" ? tool.w * 5 : tool.m === "mark" ? tool.w * 4 : tool.w;
    cx.beginPath(); cx.arc(last[0], last[1], cx.lineWidth / 2, 0, 7); if (tool.m === "erase") cx.fill(); else cx.fill(); });
  cv.addEventListener("pointermove", e => { if (!drawing) return; const p = pt(e), m = [(last[0] + p[0]) / 2, (last[1] + p[1]) / 2];
    cx.beginPath(); cx.moveTo(mid[0], mid[1]); cx.quadraticCurveTo(last[0], last[1], m[0], m[1]); cx.stroke(); last = p; mid = m; });
  const end = () => { if (!drawing) return; drawing = false; cx.globalAlpha = 1; cx.globalCompositeOperation = "source-over"; commit(); };
  cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end); cv.addEventListener("pointerleave", end);
  qq("[data-c]").forEach(b => b.onclick = () => { tool.c = b.dataset.c; if (tool.m === "erase") { tool.m = "pen"; qq("[data-m]").forEach(x => x.classList.toggle("on", x.dataset.m === "pen")); } qq("[data-c]").forEach(x => x.classList.toggle("on", x === b)); });
  qq("[data-w]").forEach(b => b.onclick = () => { tool.w = +b.dataset.w; qq("[data-w]").forEach(x => x.classList.toggle("on", x === b)); });
  qq("[data-m]").forEach(b => b.onclick = () => { tool.m = b.dataset.m; qq("[data-m]").forEach(x => x.classList.toggle("on", x === b)); });
  qq("[data-pp]").forEach(b => b.onclick = () => { NB.paper = b.dataset.pp; q("#nbPaper").className = "nbpaper " + NB.paper; qq("[data-pp]").forEach(x => x.classList.toggle("on", x === b)); persist(); });
  q("#nbU").onclick = () => { const d = undo.pop(); if (d) { cx.putImageData(d, 0, 0); commit(); } };
  q("#nbClr").onclick = () => { if (!confirm(K("Беттегі суретті өшіру керек пе?", "Стереть рисунок на этой странице?"))) return; snap(); cx.clearRect(0, 0, NBW, NBH); commit(); };
  q("#nbTxt").oninput = e => { page().txt = e.target.value; persist(); };
  q("#nbTask").onclick = () => { const t = q("#nbTxt"); const line = `${K("Сабақ", "Урок")} №${D.nr} «${D.title}» · ${STAGES[CUR].n}\n`; t.value = line + t.value; page().txt = t.value; persist(); t.focus(); t.setSelectionRange(t.value.length, t.value.length); };
  q("#nbP").onclick = () => { if (NB.cur > 0) { NB.cur--; persist(); loadPage(); } };
  q("#nbN").onclick = () => { if (NB.cur < NB.pages.length - 1) { NB.cur++; persist(); loadPage(); } };
  q("#nbAdd").onclick = () => { if (NB.pages.length >= 12) { msg(K("12 беттен көп болмайды.", "Не больше 12 страниц.")); return; } NB.pages.push({img: "", txt: ""}); NB.cur = NB.pages.length - 1; persist(); loadPage(); sfx.click(); };
  const flat = (w, type, qual) => { const c2 = document.createElement("canvas"); c2.width = w; c2.height = Math.round(w * NBH / NBW); const g = c2.getContext("2d"), k = w / NBW;
    g.fillStyle = "#fff"; g.fillRect(0, 0, c2.width, c2.height); g.strokeStyle = "#dfe6f5"; g.lineWidth = 1;
    if (NB.paper !== "blank") { const step = 40 * k; g.beginPath(); for (let y = step; y < c2.height; y += step) { g.moveTo(0, y); g.lineTo(c2.width, y); } if (NB.paper === "grid") for (let x = step; x < c2.width; x += step) { g.moveTo(x, 0); g.lineTo(x, c2.height); } g.stroke(); }
    g.drawImage(cv, 0, 0, c2.width, c2.height); return c2.toDataURL(type, qual); };
  q("#nbDl").onclick = () => { const a = document.createElement("a"); a.href = flat(NBW, "image/png"); a.download = `${D.id}-${K("дәптер", "tetrad")}-${NB.cur + 1}.png`; document.body.appendChild(a); a.click(); a.remove(); msg(K("Сурет сақталды.", "Картинка сохранена.")); };
  if (q("#nbSend")) q("#nbSend").onclick = () => { const bad = () => msg(K("Жіберілмеді.", "Не отправилось.")); try { msg(K("Жіберілуде…", "Отправляю…")); Promise.resolve(liveSend()({img: flat(800, "image/jpeg", .7), txt: page().txt || "", pg: NB.cur + 1})).then(() => { msg(K("Мұғалімге жіберілді ✓", "Отправлено учителю ✓")); sfx.ok(); }, bad); } catch (e) { bad(); } };
  const close = () => { clearTimeout(saveT); try { localStorage.setItem(NBK, JSON.stringify(NB)); } catch (e) {} o.remove(); };
  q("#nbX").onclick = close; o.onclick = e => { if (e.target === o) close(); };
  loadPage(); sfx.click();
}
function liveSend(){ try { if (window.parent !== window && typeof window.parent.l5Notebook === "function") return window.parent.l5Notebook; } catch (e) {} return null; }

/* ============ 4. ЖЕКЕ ЖҰМЫС (тренажёр) ============ */
const MIS = () => window.MIS_ || [];
let LV = 0, BADS = 0, HINTED = false, solvedNow = {}, poll = null;
const starStr = n => "★".repeat(n) + "☆".repeat(3 - n);
const unlocked = i => document.body.classList.contains("tm") || i === 0 || st.stars[i - 1] != null;
RENDER.play = () => teachBox("play") + bot(esc(D.simlead || "") + " " + K("Деңгейлерді ретімен өт. Қатесіз шешсең — 3 жұлдыз!", "Проходи уровни по порядку. Без ошибок — 3 звезды!")) +
 `<h2>${esc(D.simtitle || "")}</h2><div class="levels" id="lvls"></div><div id="lvBox"></div>` + bonusHTML() + navBtns();
function renderLevels(){
  $("#lvls").innerHTML = D.missions.map((m, i) => `<button class="${i === LV ? "on" : ""} ${unlocked(i) ? "" : "lock"} ${st.stars[i] != null ? "won" : ""}" data-lv="${i}" aria-label="${K("Деңгей", "Уровень")} ${i + 1}">${unlocked(i) ? i + 1 : "🔒"}<small>${st.stars[i] != null ? starStr(st.stars[i]) : ""}</small></button>`).join("");
  $$("#lvls button").forEach(b => b.onclick = () => { const i = +b.dataset.lv; if (!unlocked(i)) { sfx.no(); return; } openLevel(i); });
}
function openLevel(i){
  LV = i; BADS = 0; HINTED = false; const m = D.missions[i], M = MIS()[i]; renderLevels();
  $("#lvBox").innerHTML = `<div class="lvhead"><h3>${K("Деңгей", "Уровень")} ${i + 1} · ${"★".repeat(m.lv)}</h3><span class="stars" id="lvStars">${st.stars[i] != null ? starStr(st.stars[i]) : ""}</span></div>
   <div id="stHost"></div>
   <div class="inrow" id="askRow" ${m.kind === "input" ? "" : "hidden"}><input type="text" id="mansw" autocomplete="off" aria-label="${K("Жауап", "Ответ")}"><button class="go" id="mck">${U.check}</button></div>
   <div class="row" style="margin-top:10px">${m.hint ? `<button class="btn w sm" id="hintB">💡 ${K("Кеңес", "Подсказка")}</button>` : ""}<button class="btn w sm" id="reB">↺ ${K("Қайта бастау", "Начать заново")}</button></div>
   <div class="fb" id="lvFb"></div>`;
  $("#stHost").appendChild(STAGE_EL);
  if (M) M.setup(st.stars[i] != null);
  const fb = (c, h) => { const f = $("#lvFb"); f.className = c ? "fb show " + c : "fb"; f.innerHTML = h; };
  if ($("#hintB")) $("#hintB").onclick = () => { HINTED = true; fb("hint", "💡 " + esc(m.hint)); };
  $("#reB").onclick = () => { if (M) M.setup(false); delete solvedNow[i]; fb("", ""); };
  const ck = () => { if (!M || solvedNow[i]) return; let ok = false; try { ok = !!M.check($("#mansw").value.trim().toLowerCase().replace(/ё/g, "е")); } catch (e) {}
    if (ok) won(i); else { BADS++; sfx.no(); fb("no", esc(m.no || K("Әзірге дұрыс емес. Тағы байқап көр.", "Пока неверно. Попробуй ещё раз."))); } };
  $("#mck").onclick = ck; $("#mansw").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); ck(); } };
  if (st.stars[i] != null) { solvedNow[i] = 1; fb("ok", K("Бұл деңгей өтілді. ", "Уровень пройден. ") + esc(m.ex || "")); }
}
function won(i){
  if (solvedNow[i]) return; solvedNow[i] = 1;
  const s = BADS === 0 && !HINTED ? 3 : BADS <= 2 ? 2 : 1;
  st.stars[i] = Math.max(st.stars[i] || 0, s); save(); sfx.ok(); confetti(); updBat();
  if ($("#lvStars")) $("#lvStars").textContent = starStr(st.stars[i]);
  const more = i < D.missions.length - 1, m = D.missions[i];
  const f = $("#lvFb"); if (f) { f.className = "fb show ok"; f.innerHTML = `<span class="stars">${starStr(s)}</span><br>${esc(m.ex || "")}`; }
  const md = document.createElement("div"); md.className = "modal";
  md.innerHTML = `<div class="mbox"><div class="mbot">${petHTML("big")}</div><div class="mst">${[0, 1, 2].map(k => `<span class="${k < s ? "" : "off"}">★</span>`).join("")}</div><h3>${K("Деңгей", "Уровень")} ${i + 1} ✓</h3><p>${esc(m.ex || "")}</p><div class="row" style="justify-content:center;margin-top:12px">${more ? `<button class="btn o" data-mn>${K("Келесі деңгей →", "Следующий уровень →")}</button>` : `<b>👑 ${K("Барлық деңгей өтілді!", "Все уровни пройдены!")}</b>`}<button class="btn w sm" data-mc>${K("Жабу", "Закрыть")}</button></div></div>`;
  document.body.appendChild(md);
  md.onclick = e => { if (e.target === md || e.target.closest("[data-mc]")) md.remove(); else if (e.target.closest("[data-mn]")) { md.remove(); openLevel(i + 1); } };
  renderLevels();
  if (Object.keys(st.stars).length >= Math.min(5, D.missions.length)) markDone("play");
}
BIND.play = () => {
  bindBonus(); renderLevels(); let i = 0; while (i < D.missions.length - 1 && st.stars[i] != null) i++; openLevel(i);
};
/* отслеживаем ошибки и решения в тренажёре */
new MutationObserver(recs => { const o = STAGE_EL.querySelector(".sto"); if (o && o.classList.contains("bad") && recs.some(r => r.target === o || o.contains(r.target))) { BADS++; sfx.no(); } }).observe(STAGE_EL, {subtree: true, attributes: true, attributeFilter: ["class"], childList: true, characterData: true});
setInterval(() => { const M = MIS()[LV], m = D.missions[LV]; if (CUR === 4 && M && m.kind !== "input" && !solvedNow[LV] && STAGE_EL.isConnected) { let ok = false; try { ok = !!M.check(); } catch (e) {} if (ok) won(LV); } }, 300);

/* ============ ⚡ БОНУС: смешай цвет + пиксель-арт ============ */
const MIXC = [[K("Қызғылт сары", "Оранжевый"), 255, 153, 0], [K("Күлгін", "Фиолетовый"), 153, 51, 204], [K("Көгілдір-жасыл", "Бирюзовый"), 0, 153, 153], [K("Қызғылт", "Розовый"), 255, 102, 153], [K("Сары", "Жёлтый"), 255, 204, 0], [K("Аспан көк", "Небесный"), 51, 153, 255], [K("Ашық жасыл", "Салатовый"), 153, 204, 51], [K("Қоңыр", "Коричневый"), 153, 102, 51]];
const PXS = [[K("жүрек", "сердце"), ".#.#.#####.#####.###...#.."], [K("күлкі", "смайлик"), ".#.#..#.#.......#...#.###."], [K("үй", "домик"), "..#...###.#####.#.#..###."], [K("жебе", "стрелка"), "..#...###.#.#.#..#....#.."], [K("робот", "робот"), "#####.#.#.#####.#.#.##.##"], [K("жұлдыз", "звезда"), "..#..#####.###..#.#.#...#"], [K("құсбелгі", "галочка"), "....#...#.#.#...#........"], [K("шырша", "ёлочка"), "..#...###.#####..#...###."]].map(([n, p]) => [n, p.replace(/\s/g, "").padEnd(25, ".").slice(0, 25)]);
const MIXT = MIXC[SEED % MIXC.length], PXT = PXS[(SEED >> 3) % PXS.length];
const ROB = D.part === "rob";
function bonusHTML(){
  return `<div class="bonus"><h2>⚡ ${K("Бонус тапсырмалар", "Бонусные задания")} <small>+20 🪙</small></h2><div class="bgrid">
  <div class="bcard ${st.bonus.mix ? "won" : ""}"><h3>🎨 ${ROB ? K("Шамның түсін баптау", "Настрой цвет светодиода") : K("Түсті араластыр", "Смешай цвет")}</h3>
   <p>${K("Сырғытпаларды жылжытып, үлгідегідей түс жаса. Экрандағы әр түс — қызыл (R), жасыл (G) және көк (B) жарықтың қоспасы.", "Двигай ползунки и получи цвет как на образце. Каждый цвет на экране — смесь красного (R), зелёного (G) и синего (B) света.")}</p>
   <div class="sw"><div><i style="background:rgb(${MIXT[1]},${MIXT[2]},${MIXT[3]})"></i><small>${K("Үлгі", "Образец")}: ${esc(MIXT[0])}</small></div><div><i id="mxY"></i><small id="mxV">RGB(0, 0, 0)</small></div></div>
   ${["R", "G", "B"].map((c, k) => `<label class="sl sl${c}"><b>${c}</b><input type="range" min="0" max="255" step="51" value="${(st.mix || [0, 0, 0])[k]}" data-ch="${k}" aria-label="${c}"></label>`).join("")}
   <div class="row"><button class="btn t sm" id="mxGo">${U.check}</button></div><div class="fb ${st.bonus.mix ? "show ok" : ""}" id="mxFb">${st.bonus.mix ? "✅ +20 🪙" : ""}</div></div>
  <div class="bcard ${st.bonus.px ? "won" : ""}"><h3>🟦 ${ROB ? K("Хаб экранына сурет сал", "Нарисуй на экране хаба") : K("Пиксель-арт", "Пиксель-арт")}</h3>
   <p>${K(`Үлгідегі суретті (${esc(PXT[0])}) өз торыңа қайтала: шаршыны бас — ол боялады.`, `Повтори рисунок образца (${esc(PXT[0])}) на своей сетке: нажми на клетку — она закрасится.`)}</p>
   <div class="pxw"><div class="px tgt" aria-hidden="true">${[...PXT[1]].map(c => `<i class="${c === "#" ? "on" : ""}"></i>`).join("")}</div><div class="px me" id="pxMe">${[...(st.px || ".".repeat(25))].map((c, k) => `<button data-px="${k}" class="${c === "#" ? "on" : ""}" aria-label="${Math.floor(k / 5) + 1}:${k % 5 + 1}"></button>`).join("")}</div></div>
   <div class="row"><button class="btn t sm" id="pxGo">${U.check}</button><button class="btn w sm" id="pxClr">↺ ${U.again}</button></div><div class="fb ${st.bonus.px ? "show ok" : ""}" id="pxFb">${st.bonus.px ? "✅ +20 🪙" : ""}</div></div>
  </div></div>`;
}
function bindBonus(){
  const cur = () => $$(".sl input").map(x => +x.value);
  const paint = () => { const v = cur(); $("#mxY").style.background = `rgb(${v.join(",")})`; $("#mxV").textContent = `RGB(${v.join(", ")})`; };
  $$(".sl input").forEach(x => x.oninput = () => { st.mix = cur(); paint(); });
  paint();
  $("#mxGo").onclick = () => {
    const v = cur(), t = MIXT.slice(1), d = v.map((x, k) => t[k] - x), f = $("#mxFb");
    if (d.every(x => x === 0)) { f.className = "fb show ok"; f.textContent = K("Дәл сондай түс! ", "Точно такой же цвет! ") + "+20 🪙"; if (!st.bonus.mix) { st.bonus.mix = 1; confetti(); } sfx.ok(); save(); return; }
    let k = 0; d.forEach((x, i) => { if (Math.abs(x) > Math.abs(d[k])) k = i; });
    const nm = [K("қызыл", "красного"), K("жасыл", "зелёного"), K("көк", "синего")][k];
    f.className = "fb show no"; f.textContent = d[k] > 0 ? K(`Әлі ${nm} жарық қос.`, `Добавь ещё ${nm} света.`) : K(`${nm[0].toUpperCase() + nm.slice(1)} жарық тым көп.`, `Слишком много ${nm} света.`); sfx.no();
  };
  const pxs = () => $$("#pxMe button").map(b => b.classList.contains("on") ? "#" : ".").join("");
  $$("#pxMe button").forEach(b => b.onclick = () => { b.classList.toggle("on"); st.px = pxs(); save(); sfx.step(); });
  $("#pxClr").onclick = () => { $$("#pxMe button").forEach(b => b.classList.remove("on")); st.px = pxs(); save(); };
  $("#pxGo").onclick = () => {
    const me = pxs(), f = $("#pxFb"), wrong = [...me].filter((c, k) => c !== PXT[1][k]).length;
    if (!wrong) { f.className = "fb show ok"; f.textContent = K("Керемет сурет! ", "Отличный рисунок! ") + "+20 🪙"; if (!st.bonus.px) { st.bonus.px = 1; confetti(); } sfx.ok(); save(); }
    else { f.className = "fb show no"; f.textContent = K(`${wrong} шаршы сәйкес емес. Үлгімен салыстыр.`, `Не совпадает клеток: ${wrong}. Сравни с образцом.`); sfx.no(); }
  };
}

/* ============ 5. СЕРГІТУ ============ */
const DANCE = [["loop", 2], ["🙌", K("Қол жоғары", "Руки вверх")], ["👇", K("Қол төмен", "Руки вниз")], ["end"], ["↻", K("Оңға бұрыл", "Повернись вправо")], ["↺", K("Солға бұрыл", "Повернись влево")], ["loop", 3], ["🦘", K("Секір", "Прыжок")], ["end"], ["🪑", K("Отыр", "Присядь")], ["🧍", K("Тұр", "Встань")], ["👏", K("Қол шап!", "Хлопок!")]];
RENDER.move = () => teachBox("move") + bot(K("Енді орындаушы — сенсің! Мен команда беремін, сен орында. Орныңнан тұр!", "Теперь исполнитель — ты! Я даю команды, ты выполняешь. Встань!")) +
 `<h2>${K("«Би-алгоритм»", "Алгоритм «Танец-разминка»")}</h2>
 <div class="dprog" id="dprog">${DANCE.map((d, i) => d[0] === "loop" ? `<span class="lp">🔁 ${d[1]} [</span>` : d[0] === "end" ? `<span class="lp">]</span>` : `<span data-i="${i}">${d[0]} ${d[1]}</span>`).join("")}</div>
 <div class="dance" style="margin-top:14px"><div class="dcard" id="dcard">🕺<b>${K("Дайынсың ба?", "Готов?")}</b></div>
 <div><p>${K("Қызғылт жақша — цикл: ішіндегі қимылдар бірнеше рет қайталанады. Барлығы неше қимыл болады? Санап көр!", "Розовые скобки — цикл: движения внутри повторяются. Сколько всего будет движений? Посчитай!")}</p>
 <div class="row"><button class="btn o" id="dStart">▶ ${K("Бастау", "Начать")}</button><button class="btn w sm" id="dStop">⏸ ${K("Тоқта", "Стоп")}</button></div>
 <div class="fb" id="dFb"></div></div></div>` + navBtns();
BIND.move = () => {
  const flat = [], stack = [];
  DANCE.forEach((d, i) => { if (d[0] === "loop") stack.push({n: d[1], body: []}); else if (d[0] === "end") { const f = stack.pop(); for (let k = 0; k < f.n; k++) (stack.length ? stack[stack.length - 1].body : flat).push(...f.body); } else (stack.length ? stack[stack.length - 1].body : flat).push(i); });
  $("#dStart").onclick = () => {
    if (danceT) clearTimeout(danceT); let k = 0; const card = $("#dcard");
    const tick = () => {
      $$("#dprog span").forEach(s => s.classList.remove("on"));
      if (k >= flat.length) { card.innerHTML = `🎉<b>${K("Жарайсың!", "Молодец!")}</b>`; sfx.ok(); const f = $("#dFb"); f.className = "fb show ok"; f.textContent = K(`Барлығы ${flat.length} қимыл! Ал программада тек 9 жол бар — цикл орынды үнемдейді.`, `Всего ${flat.length} движений! А в программе только 9 строк — цикл экономит место.`); markDone("move"); return; }
      const d = DANCE[flat[k]], sp = $(`#dprog span[data-i="${flat[k]}"]`); if (sp) sp.classList.add("on");
      card.classList.remove("beat"); void card.offsetWidth; card.classList.add("beat");
      card.innerHTML = `${d[0]}<b>${d[1]}</b><small class="muted">${k + 1} / ${flat.length}</small>`; sfx.tick();
      k++; danceT = setTimeout(tick, 1600);
    };
    tick();
  };
  $("#dStop").onclick = () => { if (danceT) clearTimeout(danceT); danceT = null; };
};

/* ============ 6. ТОПТЫҚ ЖҰМЫС ============ */
const ROLES = [["👑", K("Капитан", "Капитан"), K("жұмысты бастайды, сөз береді", "начинает работу, даёт слово")], ["💻", K("Орындаушы", "Исполнитель"), K("жауапты енгізеді", "вводит ответ")], ["🔎", K("Тексеруші", "Проверяющий"), K("әр жауапты тексереді", "проверяет каждый ответ")], ["📢", K("Спикер", "Спикер"), K("шешімді сыныпқа түсіндіреді", "объясняет решение классу")]];
const GCHECK = [K("Барлығымыз жұмысқа қатыстық", "Все участвовали в работе"), K("Әркім өз рөлін орындады", "Каждый выполнил свою роль"), K("Бір-бірімізді тыңдадық", "Мы слушали друг друга"), K("Шешімді түсіндіре аламыз", "Мы можем объяснить решение")];
const PER = Math.ceil(D.tasks.length / 4);
let TEAM = 0;
const norm = s => String(s).toLowerCase().replace(/ё/g, "е").replace(/[«»"']/g, "").replace(/[\s.,;!?]+/g, " ").trim();
RENDER.group = () => teachBox("group") + bot(K("Енді топпен жұмыс! Рөлдерді бөліңдер, әр топ өз тапсырмаларын шешеді. Спикер шешімді сыныпқа түсіндіреді.", "Теперь работаем в группах! Распределите роли, каждая группа решает свои задания. Спикер объясняет решение классу.")) +
 `<div class="roles">${ROLES.map(r => `<div class="role"><b>${r[0]} ${r[1]}</b><span>${r[2]}</span></div>`).join("")}</div>
 <div class="levels teams" id="tms"></div><div class="tasks" id="tasks"></div>
 <h3 style="margin-top:20px">🏆 ${K("Топтар табысы", "Результаты групп")}</h3><div class="tcount" id="gscore"></div>
 <h3 style="margin-top:18px">✅ ${K("Топтық бағалау", "Оценка группы")}</h3><div class="gcheck">${GCHECK.map((c, i) => `<label><input type="checkbox" data-gc="${i}"> ${c}</label>`).join("")}</div><div class="fb" id="gcFb"></div>` + navBtns();
function teamTasks(t){ const a = []; for (let k = t * PER; k < Math.min(D.tasks.length, (t + 1) * PER); k++) a.push(k); return a; }
function drawScore(){ const g = $("#gscore"); if (!g) return; g.innerHTML = TEAMS.map((t, i) => { const ids = teamTasks(i), n = ids.filter(k => st.tdone[k]).length; return `<span style="--tc:${t[0]}">${t[1]} ${t[2]}: <b>${n}/${ids.length}</b></span>`; }).join(""); }
function drawTeams(){
  $("#tms").innerHTML = TEAMS.map((t, i) => `<button class="${i === TEAM ? "on" : ""}" style="--tc:${t[0]}" data-t="${i}">${t[1]} ${t[2]}</button>`).join("");
  $$("#tms button").forEach(b => b.onclick = () => { TEAM = +b.dataset.t; sfx.click(); drawTeams(); drawTasks(); });
}
function taskHTML(t, k){
  const lv = `<span class="lv">${"★".repeat(t.lv || 1)}</span>`, done = st.tdone[k];
  let body = "";
  if (t.type === "choice" || t.type === "multi") body = `<div class="opts ${t.type === "multi" ? "multi" : ""}">${t.opts.map((o, j) => `<button data-j="${j}" ${t.type === "multi" ? 'aria-pressed="false"' : ""}>${esc(o)}</button>`).join("")}</div>${t.type === "multi" ? `<div class="row" style="margin-top:8px"><button class="go" data-ck>${U.check}</button></div>` : ""}`;
  else if (t.type === "input") body = `<div class="inrow"><input type="text" autocomplete="off" aria-label="${K("Жауап", "Ответ")}"><button class="go" data-ck>${U.check}</button></div>`;
  else if (t.type === "order") body = `<ol class="stseq" data-seq></ol><div class="ord opts" data-pool></div>`;
  return `<div class="task ${done ? "done" : ""}" id="tk${k}"><p class="tq">${lv}${esc(t.q)}</p>${body}<p class="sto" data-o>${done ? "✅ " + esc(t.ex || "") : ""}</p></div>`;
}
function drawTasks(){
  const ids = teamTasks(TEAM); $("#tasks").innerHTML = ids.map(k => taskHTML(D.tasks[k], k)).join("");
  ids.forEach(k => bindTask(k));
}
function bindTask(k){
  const t = D.tasks[k], c = $("#tk" + k), o = c.querySelector("[data-o]");
  const ok = () => { if (st.tdone[k]) return; st.tdone[k] = 1; save(); c.classList.add("done"); o.className = "sto good"; o.textContent = "✅ " + (t.ex || ""); sfx.ok(); drawScore(); checkGroup(); };
  const no = () => { o.className = "sto bad"; o.textContent = K("Әзірге дұрыс емес. Тағы ойланыңдар.", "Пока неверно. Подумайте ещё."); sfx.no(); };
  if (t.type === "choice") c.querySelectorAll("[data-j]").forEach(b => b.onclick = () => { if (st.tdone[k]) return; if (+b.dataset.j === t.a) { b.classList.add("ok"); ok(); } else { b.classList.add("no"); no(); } });
  if (t.type === "multi") { c.querySelectorAll("[data-j]").forEach(b => b.onclick = () => { if (!st.tdone[k]) b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); });
    c.querySelector("[data-ck]").onclick = () => { const sel = [...c.querySelectorAll("[data-j]")].filter(b => b.getAttribute("aria-pressed") === "true").map(b => +b.dataset.j).sort().join(); if (sel === [...t.a].sort().join()) { c.querySelectorAll("[data-j]").forEach(b => { if (t.a.includes(+b.dataset.j)) b.classList.add("ok"); }); ok(); } else no(); }; }
  if (t.type === "input") { const inp = c.querySelector("input"), f = () => { if (t.a.some(x => norm(x) === norm(inp.value))) ok(); else no(); };
    c.querySelector("[data-ck]").onclick = f; inp.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); f(); } }; }
  if (t.type === "order") {
    const pool = shuffle(t.items.map((_, i) => i), SEED + k * 7 + 3); let seq = st.tdone[k] ? t.items.map((_, i) => i) : [];
    const draw = () => {
      c.querySelector("[data-seq]").innerHTML = seq.map((i, p) => `<li><button data-p="${p}">${esc(t.items[i])}</button></li>`).join("") || `<li class="stem">…</li>`;
      c.querySelector("[data-pool]").innerHTML = pool.filter(i => !seq.includes(i)).map(i => `<button data-k="${i}">${esc(t.items[i])}</button>`).join("");
      c.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { if (st.tdone[k]) return; seq.push(+b.dataset.k); sfx.step(); draw(); if (seq.length === t.items.length) { if (seq.every((x, p) => String(t.items[x]).trim() === String(t.items[p]).trim())) ok(); else no(); } });
      c.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { if (st.tdone[k]) return; seq.splice(+b.dataset.p, 1); draw(); });
    };
    draw();
  }
}
function checkGroup(){ if ($$("[data-gc]").length && $$("[data-gc]").every(x => x.checked) && Object.keys(st.tdone).length >= PER) { const f = $("#gcFb"); f.className = "fb show ok"; f.textContent = K("Тамаша топ! Ынтымақтастық — ең мықты күш! 🤝", "Отличная команда! Сотрудничество — главная сила! 🤝"); sfx.ok(); markDone("group"); } }
BIND.group = () => {
  const c = st.tc || [0, 0, 0, 0]; drawTeams(); drawTasks(); drawScore();
  $$("[data-gc]").forEach(x => x.onchange = () => { sfx.click(); checkGroup(); });
  void c;
};

/* ============ 7. БЕКІТУ (сайыс) ============ */
let QI = 0, QSC = [0, 0], QT = 0, QFIRST = 0, QANS = false, QTEAM = st.qteam !== false;
RENDER.check = () => teachBox("check") + bot(K("Командалық сайыс! Кім көп ұпай жинайды? Кезекпен жауап беріңдер.", "Командная игра! Кто наберёт больше баллов? Отвечайте по очереди.")) +
 `<div class="row" style="justify-content:space-between"><h2 style="margin:0">${K("Білімді бекіт", "Закрепи знания")}</h2>
 <div class="tg"><button id="mTeam" class="${QTEAM ? "on" : ""}">👥 ${K("Командамен", "Командами")}</button><button id="mSolo" class="${QTEAM ? "" : "on"}">👤 ${K("Жеке", "Сам")}</button></div></div>
 <div id="quiz" style="margin-top:12px"></div>` + navBtns();
const teamsHTML = () => `<div class="teams"><div class="team ${QT === 0 ? "on" : ""}" style="background:#2f6be8">🔵 ${K("Көк", "Синие")}<b>${QSC[0]}</b></div><div class="team ${QT === 1 ? "on" : ""}" style="background:#e03131">🔴 ${K("Қызыл", "Красные")}<b>${QSC[1]}</b></div></div>`;
function drawQuiz(){
  const box = $("#quiz"), Q = D.quiz;
  if (QI >= Q.length) {
    const w = QTEAM ? (QSC[0] === QSC[1] ? K("Тең түсті! Екі команда да жеңімпаз! 🤝", "Ничья! Обе команды победили! 🤝") : QSC[0] > QSC[1] ? K("«Көк» команда жеңді! 🏆", "Победила команда «Синие»! 🏆") : K("«Қызыл» команда жеңді! 🏆", "Победила команда «Красные»! 🏆")) : K("Жарайсың!", "Молодец!");
    st.quiz = QFIRST; save();
    box.innerHTML = (QTEAM ? teamsHTML() : "") + `<div class="fb show ok" style="font-size:20px">${w}</div><p style="font-size:22px;font-weight:900">${QFIRST} / ${Q.length}</p><button class="btn w sm" id="qAgain">↺ ${U.again}</button>`;
    $("#qAgain").onclick = () => { QI = 0; QSC = [0, 0]; QT = 0; QFIRST = 0; drawQuiz(); };
    confetti(); sfx.ok(); markDone("check"); return;
  }
  const q = Q[QI]; QANS = false;
  box.innerHTML = (QTEAM ? teamsHTML() : "") + `<div class="qbar"><b style="width:${QI / Q.length * 100}%"></b></div>
   <p class="cnt">${QI + 1} / ${Q.length}${QTEAM ? " · " + K("Жауап береді:", "Отвечает:") + " " + (QT === 0 ? K("«Көк»", "«Синие»") : K("«Қызыл»", "«Красные»")) : ""}</p>
   <h3 style="font-size:21px">${esc(q[0])}</h3>
   <div class="qopts">${q[1].map((o, k) => `<button data-o="${k}" data-k="${"ABCD"[k]}" style="--qk:${["#2f6be8", "#f0661a", "#0c9a77", "#d63b77"][k]}">${esc(o)}</button>`).join("")}</div>
   <div class="fb" id="qFb"></div>`;
  let tries = 0;
  $$(".qopts button").forEach(b => b.onclick = () => {
    if (QANS) return; tries++; const f = $("#qFb");
    if (+b.dataset.o === q[2]) {
      QANS = true; b.classList.add("good"); sfx.ok(); if (tries === 1) { if (QTEAM) QSC[QT]++; QFIRST++; }
      f.className = "fb show ok"; f.innerHTML = `✅ ${K("Дұрыс!", "Верно!")}<br><button class="btn o sm" id="qNext" style="margin-top:8px">${U.next}</button>`;
      $("#qNext").onclick = () => { QI++; QT = 1 - QT; drawQuiz(); };
      if (QTEAM) $$(".team b").forEach((s, i) => s.textContent = QSC[i]);
    } else {
      b.classList.add("bad"); b.disabled = true; sfx.no(); f.className = "fb show no";
      f.textContent = QTEAM && tries === 1 ? K("Қате. Енді қарсылас команда көмектессін!", "Неверно. Пусть поможет другая команда!") : K("Қате. Тағы ойланып көр!", "Неверно. Подумай ещё!");
    }
  });
}
BIND.check = () => {
  QI = 0; QSC = [0, 0]; QT = 0; QFIRST = 0; drawQuiz();
  $("#mTeam").onclick = () => { QTEAM = true; st.qteam = true; save(); go(CUR); };
  $("#mSolo").onclick = () => { QTEAM = false; st.qteam = false; save(); go(CUR); };
};

/* ============ 8. РЕФЛЕКСИЯ + отчёт учителю ============ */
const LIGHT = [["#2b9a3e", K("Бәрін түсіндім, досыма да түсіндіре аламын!", "Всё понял(а), могу объяснить другу!")], ["#ffd43b", K("Түсіндім, бірақ сұрағым бар.", "Понял(а), но есть вопросы.")], ["#e03131", K("Қиын болды, көмек керек.", "Было трудно, нужна помощь.")]];
RENDER.reflect = () => teachBox("reflect") + bot(K("Сабақ қалай өтті? Бағдаршамнан түсіңді таңда.", "Как прошёл урок? Выбери цвет светофора."), "D") +
 `<h2>🚦 ${K("Бағдаршам", "Светофор")}</h2>
 <div class="light">${LIGHT.map((l, i) => `<button data-l="${i}" class="${st.light === i ? "on" : ""}"><i style="background:${l[0]}"></i>${l[1]}</button>`).join("")}</div>
 <h3>${K("Сөйлемді аяқта", "Закончи предложение")}</h3>
 <div class="chips">${[K("Бүгін мен ... үйрендім", "Сегодня я узнал(а) ..."), K("Маған ... қиын болды", "Мне было трудно ..."), K("Енді мен ... жасай аламын", "Теперь я умею ...")].map(c => `<button class="chip" data-st>${c}</button>`).join("")}</div>
 <textarea id="refl" rows="2" placeholder="${K("Осында жаз...", "Напиши здесь...")}">${esc(st.refl || "")}</textarea>
 <h3>🎓 ${K("Сертификат", "Сертификат")}</h3>
 <input type="text" id="nm" placeholder="${K("Атың мен тегің", "Имя и фамилия")}" value="${esc(st.name || "")}">
 <div id="cert"></div>
 <div class="rep"><h3>📨 ${K("Мұғалімге есеп жіберу", "Отправить отчёт учителю")}</h3>
 <p>${K("Аты-жөніңді жоғарыда жаз, сыныбыңды таңда да, есепті жібер. Мұғалім нәтижеңді көреді.", "Впиши имя выше, выбери класс и отправь отчёт. Учитель увидит твой результат.")}</p>
 <div class="rf"><label>${K("Сыныбың", "Класс")}<select id="rcls">${D.groups.map(g => `<option ${st.cls === g ? "selected" : ""}>${esc(g)}</option>`).join("")}</select></label></div>
 <div class="rb"><button class="btn o" id="rmake">${K("Есепті дайындау", "Собрать отчёт")}</button></div><p id="rmsg" aria-live="polite"></p><div id="rout"></div></div>` + navBtns();
function drawCert(){
  const stars = Object.values(st.stars).reduce((a, b) => a + b, 0);
  $("#cert").innerHTML = `<div class="cert"><div style="margin:auto">${petHTML("big")}</div><p class="muted" style="margin:0">${esc(petName())} · ${K("деңгей", "уровень")} ${petLevel()}</p>
  <h2>${K("Жарайсың!", "Молодец!")}</h2><p>${K("Бұл сертификат беріледі:", "Настоящий сертификат вручается:")}</p>
  <div class="nm">${esc(st.name || "......")}</div>
  <p>${K(`«${esc(D.title)}» сабағын сәтті өткені үшін`, `за успешное прохождение урока «${esc(D.title)}»`)}</p>
  <p style="font-size:24px;color:#e0a800">★ ${stars} / ${D.missions.length * 3}</p>
  <p class="muted">${esc(D.subj)} · ${esc(D.grade)}</p>
  <p class="muted" style="font-size:13px">📸 ${K("Сертификатты суретке түсіріп ал!", "Сфотографируй сертификат!")}</p></div>`;
}
function report(){
  const name = (st.name || "").trim(), cls = $("#rcls").value, m = $("#rmsg"), out = $("#rout");
  if (!name) { m.textContent = K("Алдымен аты-жөніңді жаз.", "Сначала впиши имя и фамилию."); $("#nm").focus(); return; }
  st.cls = cls; save();
  const nM = Object.keys(st.stars).length, nT = Object.keys(st.tdone).length;
  const lines = [`${K("Тренажёр", "Тренажёр")}: ${nM}/${D.missions.length} (★ ${Object.values(st.stars).reduce((a, b) => a + b, 0)})`, `${K("Топтық тапсырмалар", "Групповые задания")}: ${nT}/${D.tasks.length}`, `${K("Сұрыптау", "Разминка")}: ${wSort || (st.sortOk ? D.match.length : 0)}/${D.match.length}`, `${K("Тест", "Тест")}: ${st.quiz != null ? st.quiz : "—"}/${D.quiz.length}`, `${K("Бонус", "Бонус")}: ${Object.keys(st.bonus).length}/2`, `${K("Тиындар", "Монеты")}: ${coins()} 🪙`, `${K("Өзін бағалау", "Самооценка")}: ${st.light != null ? LIGHT[st.light][1] : "—"}`, `${K("Уақыты", "Время")}: ${Math.max(1, Math.round((Date.now() - T0) / 60000))} ${U.min}`];
  const lesson = `${D.subj} ${D.grade}, №${D.nr}: ${D.title}`;
  const text = `${name}, ${cls}\n${K("Сабақ", "Урок")}: ${lesson}\n${lines.join("\n")}`;
  out.innerHTML = ""; const pre = document.createElement("pre"); pre.textContent = text; out.appendChild(pre);
  const rb = document.createElement("div"); rb.className = "rb"; out.appendChild(rb);
  const C = window.BOOK_CFG && window.BOOK_CFG.form;
  if (C && /^https:\/\/docs\.google\.com\/forms\//.test(C.url)) {
    const p = new URLSearchParams({usp: "pp_url"}); p.set(C.name, name); p.set(C.cls, cls); p.set(C.lesson, lesson); p.set(C.result, lines.join("; "));
    const url = C.url + "?" + p.toString(); let top = null; try { if (window.parent !== window && typeof window.parent.bookSend === "function") top = window.parent.bookSend; } catch (e) {}
    const a = document.createElement("a"); a.className = "btn t"; a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = K("Мұғалімге жіберу", "Отправить учителю"); rb.appendChild(a);
    if (top) a.addEventListener("click", e => { e.preventDefault(); top(url, KK); });
    m.textContent = K("Батырма форманы ашады. Сол жерде «Жіберу» батырмасын міндетті түрде бас.", "Кнопка откроет форму. Там обязательно нажми «Отправить».");
  } else m.textContent = K("Есепті көшіріп, мұғаліміңе жібер.", "Скопируй отчёт и отправь учителю.");
  const b = document.createElement("button"); b.className = "btn w sm"; b.textContent = K("Есепті көшіру", "Скопировать отчёт");
  b.onclick = async () => { try { await navigator.clipboard.writeText(text); m.textContent = K("Көшірілді.", "Скопировано."); } catch (e) { const r = document.createRange(); r.selectNodeContents(pre); getSelection().removeAllRanges(); getSelection().addRange(r); } };
  rb.appendChild(b);
}
BIND.reflect = () => {
  $$(".light button").forEach(b => b.onclick = () => { st.light = +b.dataset.l; save(); $$(".light button").forEach(x => x.classList.toggle("on", x === b)); sfx.ok(); markDone("reflect"); });
  $$("[data-st]").forEach(c => c.onclick = () => { const t = $("#refl"); t.value = c.textContent.replace(/\s*\.\.\.\s*/, " "); t.focus(); });
  $("#refl").oninput = e => { st.refl = e.target.value; save(); };
  $("#nm").oninput = e => { st.name = e.target.value; save(); drawCert(); };
  $("#rmake").onclick = report;
  drawCert();
};

/* ============ 9. ҮЙГЕ / ДЕРЕККӨЗДЕР ============ */
const SRC = {
  inf: K("Негізгі орта білім беру деңгейінің «Информатика» пәнінен үлгілік оқу бағдарламасы. ҚР Оқу-ағарту министрлігі.", "Типовая учебная программа по предмету «Информатика» для уровня основного среднего образования. Министерство просвещения РК."),
  dig: K("Бастауыш білім беру деңгейінің «Цифрлық сауаттылық» пәнінен үлгілік оқу бағдарламасы. ҚР Оқу-ағарту министрлігі.", "Типовая учебная программа по предмету «Цифровая грамотность» для начального образования. Министерство просвещения РК."),
  rob: K("Робототехника үйірмесінің жұмыс жоспары (мұғалім құрастырған).", "Рабочий план кружка по робототехнике (составлен учителем)."),
};
RENDER.home = () => teachBox("home") + bot(K("Рақмет, көмекшім! Үйде де жалғастыр.", "Спасибо, помощник! Продолжи дома."), "D") +
 `<h2>🏠 ${K("Үй тапсырмасы (таңдау бойынша)", "Домашнее задание (на выбор)")}</h2>
 <div class="lgrid">
  <div class="lcard"><h3>🅰 ${K("Деңгей А", "Уровень А")}</h3><p>${esc(D.hw.charAt(0).toUpperCase() + D.hw.slice(1))}</p></div>
  <div class="lcard"><h3>🅱 ${K("Деңгей B (шығармашылық)", "Уровень B (творческий)")}</h3><p>${K(`«${esc(D.title)}» тақырыбы бойынша досыңа өз тапсырмаңды ойлап тап: сұрақ және дұрыс жауап. Келесі сабақта алмасыңдар.`, `Придумай своё задание по теме «${esc(D.title)}» для друга: вопрос и правильный ответ. На следующем уроке обменяйтесь.`)}</p></div>
 </div>
 <h2 style="margin-top:22px">📚 ${K("Дереккөздер", "Источники")}</h2>
 <ol class="src">
  <li>${SRC[D.part] || SRC.inf}</li>
  <li>${K(`Мұғалімнің 2026–2027 оқу жылына арналған күнтізбелік-тақырыптық жоспары: ${esc(D.subj)}, ${esc(D.grade)}.`, `Календарно-тематический план учителя на 2026–2027 учебный год: ${esc(D.subj)}, ${esc(D.grade)}.`)}</li>
 </ol>
 <div class="fb show hint">${K("Барлық суреттер мен дыбыстар код арқылы жасалған. Сабақ кез келген браузерде жұмыс істейді.", "Все рисунки и звуки созданы программно. Урок работает в любом браузере.")}</div>` + navBtns();

/* ============ запуск ============ */
document.body.insertAdjacentHTML("afterbegin", `<div class="top">
 <div class="logo"><span class="lb">${(ICONS[D.part] || ICONS.inf)[0]}</span><span class="lt">${esc(D.subj)} · ${esc(D.grade)} · №${esc(D.nr)}</span></div>
 <button class="petchip" id="petChip" title="${K("Менің кейіпкерім", "Мой персонаж")}">${petHTML("mini")}<span class="pt"><b id="petNm"></b><small id="petLv"></small><i><b id="petBar"></b></i></span></button>
 <div class="bat"><span>${U.bat}</span><i><b id="batFill" style="width:0"></b></i><span id="batPct">0%</span></div>
 <span class="coin" id="coinChip" title="${K("Тиындар", "Монеты")}"><b id="coinN">0</b> 🪙</span>
 <button class="ic" id="helpBtn" hidden title="${K("Көмек керек", "Нужна помощь")}">✋ ${K("Көмек", "Помощь")}</button>
 <button class="ic" id="nbBtn" title="${K("Электронды дәптер", "Электронная тетрадь")}">📓 ${K("Дәптер", "Тетрадь")}</button>
 <button class="ic" id="gloBtn" title="${U.gloss}" aria-label="${U.gloss}">📖</button>
 <button class="ic" id="sndBtn" aria-label="🔊">${SOUND ? "🔊" : "🔇"}</button>
 <button class="ic" id="tmBtn" title="${U.teacher}" aria-label="${U.teacher}">👩‍🏫</button>
</div><nav class="rail" id="rail"></nav><main id="main"></main>`);
document.body.appendChild(PARK);
document.addEventListener("click", e => {
  const t = e.target.closest(".term"); if (t) { e.stopPropagation(); showPop(t); return; }
  if (!e.target.closest(".pop") && e.target.id !== "gloBtn") hidePop();
  const g = e.target.closest("[data-go]"); if (g) { sfx.click(); go(+g.dataset.go); return; }
  const s = e.target.closest("[data-say]"); if (s) speak(s.parentElement.textContent.replace("🔊", ""));
});
$("#sndBtn").onclick = () => { SOUND = !SOUND; try { localStorage.setItem("l5:snd", SOUND ? "1" : "0"); } catch (e) {} $("#sndBtn").textContent = SOUND ? "🔊" : "🔇"; };
const setTM = on => { document.body.classList.toggle("tm", on); $("#tmBtn").classList.toggle("on", on); try { localStorage.setItem("l5:tm", on ? "1" : "0"); } catch (e) {} };
$("#tmBtn").onclick = () => { setTM(!document.body.classList.contains("tm")); if (STAGES[CUR].id === "play") renderLevels(); };
try { if (localStorage.getItem("l5:tm") === "1") setTM(true); } catch (e) {}
$("#gloBtn").onclick = e => {
  e.stopPropagation(); if (popEl) { hidePop(); return; }
  popEl = document.createElement("div"); popEl.className = "pop"; popEl.style.right = "12px"; popEl.style.top = "60px";
  popEl.innerHTML = `<b style="font-size:16px">📖 ${U.gloss}</b>` + GLOSS.map(g => `<p style="margin:6px 0"><b>${esc(g[0])}</b> — ${g[1]}</p>`).join("");
  document.body.appendChild(popEl);
};
window.__l5 = {go, openLevel, get LV(){ return LV; }, st, won};
window.__mis = {get MIS(){ return MIS(); }, get md(){ return st.stars; }, go: i => { if (CUR !== 4) go(4); openLevel(i); }};
if (liveHook()) { const hb = $("#helpBtn"); hb.hidden = false; hb.classList.toggle("on", !!st.help); hb.onclick = () => { st.help = !st.help; hb.classList.toggle("on", st.help); save(); sfx.click(); }; }
$("#petChip").onclick = petPicker; $("#nbBtn").onclick = openNB;
document.addEventListener("keydown", e => { if (e.key === "Escape") { const o = $(".ov"); if (o) o.remove(); } });
refreshPets(); updBat(); updCoins(); go(st.cur || 0);
})();
