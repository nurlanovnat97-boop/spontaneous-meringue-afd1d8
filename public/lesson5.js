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
  {id: "nb", ic: "✏️", n: K("Дәптермен жұмыс", "Работа в тетради"), c: "#c2410c"},
  {id: "check", ic: "🏆", n: K("Бекіту", "Закрепление"), c: "#e0a800"},
  {id: "reflect", ic: "🚦", n: K("Рефлексия", "Рефлексия"), c: "#2b9a3e"},
  {id: "home", ic: "🏠", n: K("Үйге / Дереккөздер", "Дома / Источники"), c: "#1d4bb0"},
];
const TEACH = {
  title: [K("Ұйымдастыру кезеңі", "Организационный момент"), 0, K("Сабақты интерактивті тақтаға шығарыңыз. Кезеңдер жоғарғы жолақта. 👩‍🏫 батырмасы осы мұғалім жазбаларын ашады және барлық деңгейлерді ашық етеді.", "Выведите урок на интерактивную доску. Этапы урока на дорожке сверху. Кнопка 👩‍🏫 показывает эти заметки и открывает все уровни.")],
  hello: [K("Сәлемдесу және топқа бөлу", "Приветствие и деление на группы"), 2, K("1) Сынып бірге «Қуат бер!» деп айтады, оқушы батырманы 3 рет басып, Шапшаңды оятады. 2) Сәлемдесудің 4 қадамын көршісімен орындайды (әр сабақта өзгеше). 3) Әр оқушы «🎲 Топқа бөлу» батырмасын басады; сынып 4 топқа тең бөлінеді.", "1) Класс хором говорит «Заряжай!», ученик нажимает кнопку 3 раза и будит Шапшана. 2) 4 шага приветствия с соседом (в каждом уроке свои). 3) Каждый ученик нажимает «🎲 Разделиться на группы»; класс делится поровну на 4 группы.")],
  warm: [K("Ой қозғау", "Разминка ума"), 3, K("1) Ақыл-ой есебін сынып бірге шешеді: әркім 30 секунд ойлайды, сосын қол көтеріп дауыс береміз. 2) Тақырып бойынша тапсырманы тақтада бір оқушы орындайды, қалғандары қол белгісімен бағалайды.", "1) Задачку на смекалку решает весь класс: каждый думает 30 секунд, потом голосуем поднятой рукой. 2) Задание по теме выполняет у доски один ученик, остальные оценивают жестом.")],
  learn: [K("Жаңа білім", "Новый материал"), 7, K("Карточкаларды бірге оқыңыз. Көк сөздерді басса, анықтама ашылады. Мысалды талқылаңыз: қате неден болды, қалай түзетілді?", "Читайте карточки вместе. Синие слова открывают определения. Обсудите пример: в чём была ошибка и как её исправили?")],
  play: [K("Жеке жұмыс (әр оқушы өз компьютерінде)", "Индивидуальная работа (каждый за своим компьютером)"), 7, K("Әр оқушы 8 деңгейді өз қарқынымен өтеді: бәрі 1–4, жылдам оқушылар 5–8. Бағалау: ★ жүйесі (қатесіз шешсе 3 жұлдыз). Мұғалім режимінде барлық деңгейлер ашық.", "Каждый проходит 8 уровней в своём темпе: все 1–4, быстрые 5–8. Оценивание: ★ (без ошибок 3 звезды). В режиме учителя открыты все уровни.")],
  move: [K("Сергіту сәті", "Физминутка"), 2, K("Барлығы орнынан тұрады. «Би-алгоритмін» бірге орындаймыз. Циклдер қызғылт түспен белгіленген.", "Все встают. Вместе выполняем алгоритм «Танец-разминка». Циклы выделены розовым.")],
  group: [K("Топтық жұмыс", "Групповая работа"), 6, K("4 топ (сәлемдесуде бөлінген). Рөлдер: Капитан, Орындаушы, Тексеруші, Спикер. Әр топ өз 3 тапсырмасын шешеді, Спикер шешімді сыныпқа түсіндіреді. Соңында «Топтық бағалау» белгіленеді.", "4 группы (поделены на приветствии). Роли: Капитан, Исполнитель, Проверяющий, Спикер. Каждая группа решает свои 3 задания, Спикер объясняет решение классу. В конце отметьте «Оценку группы».")],
  nb: [K("Дәптермен жұмыс", "Работа в тетради"), 5, K("Әр оқушы дәптердегі 5–6 тапсырманы орындайды: терминдер, кесте, жазбаша жауап, сурет. «Дәптерді тексеру» батырмасы жауапты тексереді, қате тапсырма қызыл жиекпен белгіленеді. Сайтта «Мұғалімге жіберу» дәптердің суретін сізге жібереді. Үлгі жауаптар тек мұғалім режимінде көрінеді.", "Каждый ученик выполняет 5–6 заданий в тетради: термины, таблица, письменный ответ, рисунок. Кнопка «Проверить тетрадь» проверяет ответы, ошибки выделяются красной рамкой. На сайте «Отправить учителю» присылает вам снимок тетради. Образцы ответов видны только в режиме учителя.")],
  check: [K("Бекіту. Командалық сайыс", "Закрепление. Командная игра"), 3, K("Сыныпты «Көк» және «Қызыл» командаға бөліңіз (немесе жеке режим). Кезекпен жауап береді; бірінші реттен дұрыс жауапқа 1 ұпай.", "Разделите класс на «Синих» и «Красных» (или индивидуальный режим). Отвечают по очереди; за верный ответ с первой попытки 1 балл.")],
  reflect: [K("Рефлексия. Бағалау", "Рефлексия. Оценивание"), 3, K("«Бағдаршам» әдісі. Сөйлемді аяқтау. Оқушы атын жазып, сертификатты суретке түсіреді және есепті мұғалімге жібереді.", "Метод «Светофор». Закончить предложение. Ученик вписывает имя, фотографирует сертификат и отправляет отчёт учителю.")],
  home: [K("Үй тапсырмасы", "Домашнее задание"), 2, K("Деңгейлік тапсырма: A — негізгі, B — шығармашылық.", "Задание по уровням: A — базовое, B — творческое.")],
};
/* практикум: повторный урок темы — больше практики */
const PRAC = D.prac || null;
if (PRAC) {
  STAGES.splice(STAGES.findIndex(x => x.id === "learn") + 1, 0, {id: "prac", ic: "🛠️", n: K("Практикалық жұмыс", "Практическая работа"), c: "#e8590c"});
  STAGES.find(x => x.id === "learn").n = K("Еске түсіру", "Вспомним");
  TEACH.learn = [K("Еске түсіру", "Повторение"), 3, K("Өткен сабақтың негізгі ұғымдарын слайдтармен тез қайталаңыз. Бүгін басты уақыт — практикаға.", "Быстро повторите по слайдам главное с прошлого урока. Сегодня основное время — практика.")];
  TEACH.prac = [K("Практикалық жұмыс (жұппен, компьютерде)", "Практическая работа (в парах, за компьютером)"), 8, K("Оқушылар қадамдарды орындап, нәтижесін жазады. Соңында өзін критерийлер бойынша тексеріп, «Жұмысты тапсыру» батырмасын басады. Не тексеру керек: ", "Ученики выполняют шаги и записывают результат. В конце проверяют себя по критериям и нажимают «Сдать работу». Что проверить: ") + PRAC.crit.map(esc).join("; ") + "."];
  TEACH.play[1] = 5; TEACH.group[1] = 4;
}
let CUR = 0;
const RENDER = {}, BIND = {};
const teachBox = id => { const t = TEACH[id]; return `<div class="teach"><b class="h">👩‍🏫 ${U.teacher} · ${t[0]}${t[1] ? " · ⏱ " + t[1] + " " + U.min : ""}</b>${t[2]}</div>`; };
const navBtns = () => `<div class="nav">${CUR > 0 ? `<button class="btn w" data-go="${CUR - 1}">${U.prev}</button>` : "<span></span>"}${CUR < STAGES.length - 1 ? `<button class="btn o" data-go="${CUR + 1}">${U.next}</button>` : ""}</div>`;
function markDone(id){ if (!st.done[id]) { st.done[id] = 1; save(); renderRail(); updBat(); } }
function updBat(){
  const ids = ["hello", "warm", "learn", "play", "move", "group", "nb", "check", "reflect"].concat(PRAC ? ["prac"] : []);
  const p = Math.round(ids.filter(i => st.done[i]).length / ids.length * 70 + Object.keys(st.stars).length / D.missions.length * 30);
  $("#batFill").style.width = p + "%"; $("#batPct").textContent = p + "%";
}
/* ---------- монеты, цели ---------- */
const sumStars = () => Object.values(st.stars).reduce((a, b) => a + b, 0);
const coins = () => sumStars() * 10 + Object.keys(st.tdone).length * 5 + (st.quiz || 0) * 5 + Object.keys(st.bonus).length * 20 + (st.sortOk ? 10 : 0) + (st.pracOk ? 20 : 0) + Object.keys(st.done).length * 2;
const petPoints = () => sumStars() + Object.keys(st.tdone).length + (st.quiz || 0) + Object.keys(st.bonus).length * 2 + (st.sortOk ? 1 : 0) + Object.keys(st.done).length;
function feedPet(){ const P = petPoints(), was = +st.petP || 0; if (P > was) { const s0 = petStage(); st.petP = P; pet.xp += P - was; savePet(); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} if (lastCoins != null) petGrow(P - was, petStage() > s0); refreshPets(); } }
const progress = () => ({pet: petEmoji(), petName: pet.kind ? petName() : "", plv: petLevel(), id: D.id, name: st.name || "", cls: st.cls || "", coins: coins(), stars: sumStars(), levels: Object.keys(st.stars).length, of: D.missions.length, tasks: Object.keys(st.tdone).length, quiz: st.quiz == null ? null : st.quiz, qof: D.quiz.length, bonus: Object.keys(st.bonus).length, stage: CUR, sn: String(STAGES[CUR].n), help: !!st.help});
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
/* своё оформление для каждого урока: палитра, узор, макет, карточки, шрифт */
const PALS = [
  ["#dff1ff", "#f3faff", "#1f6feb", "#ff7a1a"], ["#ddf8ee", "#f2fcf8", "#0c9a77", "#e64980"], ["#ece5ff", "#f8f5ff", "#7c4dff", "#1098ad"],
  ["#ffe6d6", "#fff6f0", "#e8590c", "#2f6be8"], ["#fff3c4", "#fffbea", "#c98a00", "#7c4dff"], ["#ffe1ec", "#fff4f8", "#d63b77", "#0c9a77"],
  ["#d6f4f6", "#f0fbfc", "#0b7285", "#f59f00"], ["#e9f8d4", "#f7fdf0", "#4c8a12", "#d6336c"], ["#ffe3e0", "#fff5f4", "#d9480f", "#1971c2"],
  ["#e3e8ff", "#f4f6ff", "#3b5bdb", "#f76707"], ["#e7f0ff", "#f6f0ff", "#5f3dc4", "#0ca678"], ["#f3ece1", "#fbf8f3", "#343a63", "#e8590c"],
];
const LOOK = (() => {
  const n = parseInt((String(D.nr).match(/\d+/) || ["1"])[0], 10) || 1;
  const h = [...String(D.id).replace(/-\d+$/, "")].reduce((a, c) => a + c.charCodeAt(0), 0);
  const ti = Math.max(0, TOPICS.findIndex(x => x[0] === TOPIC.id));
  return {n, pal: (n * 5 + ti + h) % PALS.length, pat: (n * 3 + h) % 8, lay: (n + h) % 4, card: (n * 2 + h) % 5, font: (n * 3 + 1 + h) % 5, band: (n + 2 * h) % 3};
})();
{ const p = PALS[LOOK.pal]; TOPIC.sky = [p[0], p[1]]; TOPIC.a = p[2]; TOPIC.b = p[3]; }
const ICONS = {inf: TOPIC.ic, dig: TOPIC.ic, rob: TOPIC.ic};
const PAT = [
  [28, c => `<circle cx="3" cy="3" r="2.2" fill="${c}" opacity=".18"/>`],
  [32, c => `<path d="M32 0H0V32" fill="none" stroke="${c}" stroke-width="1.2" opacity=".16"/>`],
  [24, c => `<path d="M0 24L24 0" stroke="${c}" stroke-width="3" opacity=".12"/>`],
  [60, c => `<path d="M0 15 Q15 0 30 15 T60 15" fill="none" stroke="${c}" stroke-width="2" opacity=".16"/>`],
  [36, c => `<path d="M18 10V26M10 18H26" stroke="${c}" stroke-width="2.4" stroke-linecap="round" opacity=".16"/>`],
  [40, c => `<circle cx="20" cy="20" r="9" fill="none" stroke="${c}" stroke-width="2" opacity=".15"/>`],
  [48, c => `<path d="M0 24H16V8H32V40H48" fill="none" stroke="${c}" stroke-width="2" opacity=".14"/><circle cx="16" cy="24" r="3" fill="${c}" opacity=".2"/>`],
  [44, c => `<path d="M22 8L25 19L36 22L25 25L22 36L19 25L8 22L19 19Z" fill="${c}" opacity=".13"/>`],
];
const BLOB = [
  P => `<circle cx="930" cy="220" r="230" fill="${P.a}" opacity=".08"/><circle cx="930" cy="220" r="170" fill="#fff" opacity=".55"/>`,
  P => `<rect x="720" y="20" width="420" height="390" rx="90" fill="${P.b}" opacity=".1" transform="rotate(-6 930 215)"/><rect x="760" y="60" width="340" height="310" rx="70" fill="#fff" opacity=".55"/>`,
  P => `<path d="M930 0 C1150 20 1200 200 1120 330 C1040 450 800 440 730 320 C660 200 720 -10 930 0Z" fill="${P.a}" opacity=".1"/><ellipse cx="930" cy="220" rx="190" ry="160" fill="#fff" opacity=".55"/>`,
  P => `<polygon points="930,0 1150,110 1150,330 930,440 710,330 710,110" fill="${P.b}" opacity=".09"/><polygon points="930,60 1090,140 1090,300 930,380 770,300 770,140" fill="#fff" opacity=".55"/>`,
  P => `<circle cx="1020" cy="120" r="130" fill="${P.b}" opacity=".1"/><circle cx="860" cy="290" r="150" fill="${P.a}" opacity=".09"/><circle cx="930" cy="220" r="160" fill="#fff" opacity=".5"/>`,
];
function heroSVG(){
  const P = TOPIC, ic = P.ic;
  let deco = "";
  ic.forEach((e, i) => { const x = (LOOK.lay === 1 ? 700 : 60) + i * 100, y = 360 + ((i + LOOK.n) % 2) * 30 - (LOOK.lay === 2 ? 40 : 0); deco += `<g opacity=".55">${AN(4 + i * .5, `0 0;0 -14;0 0`)}${ET(x, y, 40, e)}</g>`; });
  return `<svg viewBox="0 0 1200 430" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="tp-${P.id}">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.sky[0]}"/><stop offset="1" stop-color="${P.sky[1]}"/></linearGradient>
  <marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${STROKE}"/></marker>
  <pattern id="dots" width="${PAT[LOOK.pat][0]}" height="${PAT[LOOK.pat][0]}" patternUnits="userSpaceOnUse">${PAT[LOOK.pat][1](P.a)}</pattern></defs>
  <rect width="1200" height="430" fill="url(#sky)"/><rect width="1200" height="430" fill="url(#dots)"/>
  <g transform="translate(${LOOK.lay === 1 ? -640 : 0},0)">${BLOB[LOOK.n % BLOB.length](P)}
  <g class="scene">${(SC[P.id] || SC.hw)(P)}</g></g>
  ${deco}
  ${LOOK.lay === 2 ? `<path d="M0 380 Q150 340 300 380 T600 380 T900 380 T1200 380 V430 H0Z" fill="var(--card,#fff)"/>` : ""}
  ${LOOK.lay === 3 ? `<rect x="10" y="10" width="1180" height="410" rx="30" fill="none" stroke="${P.b}" stroke-width="6" stroke-dasharray="18 12" opacity=".55"/>` : ""}
  </svg>`;
}
/* оформление всей страницы по теме */
(function topicSkin(){
  const r = document.documentElement, P = TOPIC;
  r.dataset.topic = P.id; r.dataset.pat = LOOK.pat; r.dataset.lay = LOOK.lay; r.dataset.card = LOOK.card; r.dataset.font = LOOK.font; r.dataset.band = LOOK.band; r.style.setProperty("--tpa", P.a); r.style.setProperty("--tpb", P.b);
  r.style.setProperty("--tps1", P.sky[0]); r.style.setProperty("--tps2", P.sky[1]);
  const d = document.createElement("div"); d.className = "tdeco"; d.setAttribute("aria-hidden", "true");
  d.innerHTML = [...Array(10)].map((_, i) => `<span style="left:${(i * 37 + 5 + LOOK.n * 13) % 96}%;top:${(i * 53 + 12 + LOOK.n * 7) % 92}%;animation-delay:-${i * 2.3}s;font-size:${28 + (i % 3) * 12}px">${P.ic[i % P.ic.length]}</span>`).join("");
  (document.body || r).appendChild(d);
})();

RENDER.title = () => {
  const p = D.proj;
  return `<div class="hero">${heroSVG()}<div class="htext">
  <span class="badge">${esc(D.subj)} · ${esc(D.grade)} · №${esc(D.nr)}</span>${PRAC ? ` <span class="badge prbadge">🛠️ ${K("Практикум", "Практикум")}</span>` : ""}
  <h1>${esc(D.title)}</h1>${D.sub ? `<p class="hsub">${D.proj && D.proj.parts > 1 ? K(`${D.proj.part}/${D.proj.parts}-сабақ: `, `Урок ${D.proj.part} из ${D.proj.parts}: `) : ""}${esc(D.sub)}</p>` : ""}<p>${esc(D.lead)}</p></div></div>
  ${goalBox()}
  <div class="meta">
   <b>${K("Пән", "Предмет")}</b><span>${esc(D.subj)}, ${esc(D.grade)}</span>
   <b>${K("Тақырып", "Тема")}</b><span>${esc(D.note)}</span>
   <b>${K("Тоқсан", "Четверть")}</b><span>${D.quarter}-${KK ? "тоқсан" : "я четверть"} · 2026–2027</span>
   <b>${K("Уақыты", "Время")}</b><span>40 ${U.min}</span>
  </div>
  ${p ? `<div class="pbox"><b>${K("Тақырып жобасы", "Проект темы")}: «${esc(p.name)}»</b>${KK ? `${p.part}-күн, барлығы ${p.parts}: ${esc(p.sub)}.` : `День ${p.part} из ${p.parts}: ${esc(p.sub)}.`}</div>` : ""}
  ${PRAC ? `<div class="pbox prtitle"><b>🛠️ ${K("Бүгін — практикалық сабақ", "Сегодня практический урок")}</b>${esc(PRAC.task)} <span class="muted">(${esc(PRAC.tool)})</span></div>` : ""}
  <div class="row" style="margin-top:16px"><button class="btn o" data-go="1" style="font-size:19px;padding:14px 26px">▶ <span class="tm-on">${K("Сабақты өткізу", "Провести урок")}</span><span class="tm-off">${K("Сабақты бастау", "Начать урок")}</span></button><span class="muted" style="font-weight:800">${K(`${STAGES.length - 1} кезең · жеке, жұптық және топтық жұмыс`, `${STAGES.length - 1} этапов · индивидуальная, парная и групповая работа`)}</span></div>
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
/* ============ РАЗНООБРАЗИЕ: приветствие, разминка ума, бонус — свои для каждого урока и возраста ============ */
const COURSE = String(D.id).replace(/-\d+$/, "");
const LNUM = +(String(D.id).match(/-(\d+)$/) || [0, 1])[1] || 1;
const GRADE = +(COURSE.match(/\d+/) || [7])[0];
const BAND = GRADE <= 4 ? "y" : GRADE <= 7 ? "m" : "s";
const CH = [...COURSE].reduce((a, c) => a + c.charCodeAt(0), 0);
const TOPICTXT = plain([D, window.L5ALT || {}].map(x => [x.title, x.note, x.sub].join(" ")).join(" "));
const rng = salt => { let a = (SEED + salt * 7919) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const pick = (r, a) => a[Math.floor(r() * a.length)];
/* варианты ответа: правильный + отвлекающие, перемешаны */
function mkOpts(r, ans, wrong, n){ const seen = new Set([String(ans)]), w = []; for (const x of wrong) { const s = String(x); if (!seen.has(s)) { seen.add(s); w.push(x); } if (w.length >= n - 1) break; }
  const all = [ans, ...w]; for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } return {opts: all.map(String), a: all.indexOf(ans)}; }
const near = (r, v, k) => { const s = []; for (let d = 1; s.length < k * 3; d++) { s.push(v + d, v - d); } return s.filter(x => x >= 0 && x !== v).sort(() => r() - .5); };
const NOPT = BAND === "y" ? 3 : 4;
const NAMES = [K("Әли", "Али"), K("Дана", "Дана"), K("Арман", "Арман"), K("Айша", "Айша"), K("Ерлан", "Ерлан"), K("Мира", "Мира"), K("Санжар", "Санжар"), K("Әйгерім", "Айгерим")];

/* ---- приветствие: 4 шага из 4 наборов разной длины → без повторов в течение года ---- */
const GSLOTS = {
 y: [[["👋","Көршіңе қол бұлға","Помаши соседу"],["🐧","Пингвинше сәлемдес: аяқпен топ-топ","Поздоровайся как пингвин: топ-топ ногами"],["🦋","Көбелекше қолыңды қақ","Помаши руками как бабочка"],["🤝","Досыңның қолын ал","Возьми друга за руку"],["🐰","Қоянша екі рет секір","Подпрыгни два раза как зайчик"],["👃","Мұрныңды түрт те күл","Дотронься до носа и улыбнись"],["🙇","Иіліп «Сәлем!» де","Поклонись и скажи «Сәлем!»"]],
     [["😊","«Сен бүгін керемет көрінесің!» де","Скажи: «Ты сегодня отлично выглядишь!»"],["🌞","«Қайырлы таң, күншуақ!» де","Скажи: «Доброе утро, солнышко!»"],["💛","Досыңа бір жақсы сөз айт","Скажи другу одно доброе слово"],["🎈","«Бүгін бәрі жақсы болады!» де","Скажи: «Сегодня всё получится!»"],["🍀","Досыңа сәттілік тіле","Пожелай другу удачи"],["🌈","Көңіл-күйіңді түспен ата","Назови своё настроение цветом"],["⭐","«Сен — жұлдызсың!» де","Скажи: «Ты — звезда!»"],["🤗","Досыңды құшақта","Обними друга"]],
     [["🙌","Қолыңды жоғары созып, күнге жет","Потянись руками к солнцу"],["👏","3 рет қол шап","Хлопни 3 раза"],["🦶","Орныңда 5 рет жүр","Пошагай на месте 5 раз"],["🔢","1-ден 5-ке дейін бірге сана","Посчитайте вместе от 1 до 5"],["🐸","Бақаша отырып-тұр","Присядь и встань как лягушка"],["🌀","Басыңды оңға-солға бұр","Покрути головой вправо-влево"],["✋","Саусақтарыңды бүгіп-жаз","Сожми и разожми пальчики"],["🎵","«Ля-ля-ля» деп ән сал","Пропой «ля-ля-ля»"],["👀","Көзіңді 3 рет жұмып аш","Закрой и открой глаза 3 раза"]],
     [["🙌","«Бесті бер!»","«Дай пять!»"],["🚀","«Сабаққа дайынбыз!» деп бірге айт","Скажите вместе: «Мы готовы к уроку!»"],["🧠","Басыңды түрт: «Мен ақылдымын!»","Дотронься до головы: «Я умный!»"],["💪","Күшіңді көрсет: «Мен мықтымын!»","Покажи силу: «Я сильный!»"],["🔔","«Дзинь!» — сабақ басталды","«Дзинь!» — урок начался"]]],
 m: [[["👋","Көршіңмен сәлемдес","Поздоровайся с соседом"],["✊","Жұдырықпен соғыс","Стукнитесь кулачками"],["🤜","Шынтақпен сәлемдес","Поздоровайтесь локтями"],["🫡","Капитанша сәлем бер","Отдай честь как капитан"],["🖖","Ғарышкерше сәлем бер: 🖖","Поприветствуй по-космически: 🖖"],["🎤","Атыңды рэп стилінде айт","Назови своё имя в стиле рэп"],["👟","Аяқпен сәлемдес","Поздоровайтесь ногами"]],
     [["💬","Көршіңнің бір мықты қасиетін айт","Назови соседу одну его сильную сторону"],["😀","Көңіл-күйіңді саусақпен көрсет: 1-ден 5-ке дейін","Покажи настроение пальцами от 1 до 5"],["🎯","Бүгінгі мақсатыңды бір сөзбен айт","Назови цель на сегодня одним словом"],["🌤️","Көңіл-күйіңді ауа райымен сипатта","Опиши настроение погодой"],["🍕","Сүйікті тағамдарыңды айтыңдар — бірдей ме?","Назовите любимую еду — совпало?"],["🎮","Сүйікті ойыныңды айт","Назови любимую игру"],["📱","Кеше білген бір жаңалықты айт","Расскажи одну новость, которую узнал вчера"],["🦸","Суперкүшің болса, қандай болар еді?","Какая у тебя была бы суперсила?"]],
     [["🔁","3 рет қол шап, 2 рет секір","Хлопни 3 раза, подпрыгни 2 раза"],["🧮","Көршіңмен 7 × 8 есебін тез шығар","Быстро посчитай с соседом 7 × 8"],["🙆","Созылып, иығыңды айналдыр","Потянись и покрути плечами"],["✌️","Тас-қайшы-қағаз: бір раунд","Камень-ножницы-бумага: один раунд"],["🔤","Бүгінгі тақырыптың бірінші әрпін тап","Угадай первую букву темы урока"],["🪞","Көршіңнің қимылын айнадай қайтала","Повтори движение соседа как зеркало"],["⌨️","Атыңды ауада пернетақтамен тер","Напечатай своё имя в воздухе"],["🧘","3 рет терең дем ал","Сделай 3 глубоких вдоха"],["🔢","Саусақпен екілік санауды көрсет: 1, 2, 3","Покажи на пальцах двоичный счёт: 1, 2, 3"]],
     [["🙌","«Бесті бер!»","«Дай пять!»"],["🚀","«Код жазуға дайынмын!»","«Я готов кодить!»"],["⚡","«Қуат толық!» деп айт","Скажи: «Заряд полный!»"],["🧠","«Миым қосылды!» деп айт","Скажи: «Мозг включён!»"],["🏁","«Старт!» — сабақ басталды","«Старт!» — урок начался"]]],
 s: [[["🤝","Көршіңмен қол алыс","Пожмите руки с соседом"],["👊","Жұдырықпен соғыс","Стукнитесь кулаками"],["🙂","Көзге қарап, күліп сәлемдес","Поздоровайтесь, глядя в глаза и улыбаясь"],["🎙️","Бір сөйлеммен баста: «Бүгін мен...»","Начни одной фразой: «Сегодня я...»"],["👋","Сыныпқа «Сәлем, команда!» де","Скажи классу: «Сәлем, команда!»"],["🫱","Жиналыстағы әріптестерше қол алыс","Пожмите руки как коллеги на встрече"],["💼","«Қайырлы күн, әріптес!» де","Скажи: «Добрый день, коллега!»"]],
     [["📊","Көңіл-күйіңді 1–10 шкаласымен бағала","Оцени настроение по шкале 1–10"],["💡","Осы аптада білген бір нәрсені айт","Назови одно, что узнал за неделю"],["🎯","Сабақтан не күтесің — бір сөз","Что ждёшь от урока — одно слово"],["🚀","Армандаған IT-мамандығыңды айт","Назови IT-профессию мечты"],["📰","Технология әлемінен бір жаңалық айт","Назови одну новость из мира технологий"],["🔋","Қуатың неше пайыз? Айт","Сколько у тебя заряда в процентах?"],["🧩","Бүгін не қиын болуы мүмкін — болжа","Предположи, что сегодня может быть трудным"],["🙏","Біреуге алғыс айт","Скажи кому-нибудь «спасибо»"]],
     [["🧘","Тыныс: 4 секунд дем ал, 4 секунд шығар","Дыхание: 4 секунды вдох, 4 секунды выдох"],["🙆","Иық пен мойынды созып жібер","Разомни плечи и шею"],["🧮","Ойша есепте: 2¹⁰ = ?","Посчитай в уме: 2¹⁰ = ?"],["👀","20-20-20 ережесі: 20 секунд алысқа қара","Правило 20-20-20: 20 секунд смотри вдаль"],["🔤","Тақырыпқа қатысты 3 сөз ойла","Придумай 3 слова по теме урока"],["🗣️","Тақырыпты көршіңе 10 секундта түсіндір","Объясни соседу тему за 10 секунд"],["✍️","Мақсатыңды дәптерге бір жолмен жаз","Запиши цель одной строкой"],["🪑","Дұрыс отыр: арқа түзу, иық бос","Сядь правильно: спина ровно, плечи свободно"],["💭","Бір сұрақ ойлап қой — сабақ соңында сұра","Придумай вопрос — задай в конце урока"]],
     [["✅","«Дайынмын!» деп айт","Скажи: «Готов!»"],["🚀","«Жұмысқа кірістік!»","«Приступаем к работе!»"],["🎯","«Фокус қосулы!»","«Фокус включён!»"],["💪","«Бүгін бәрін шешеміз!»","«Сегодня всё решим!»"],["🏁","«Кеттік!» — сабақ басталды","«Поехали!» — урок начался"]]]
};
const GTITLES = [[K("Сәлемдесу алгоритмі", "Алгоритм приветствия")], [K("Сәлемдесу-эстафета", "Приветствие-эстафета")], [K("Көңілді бастама", "Весёлый старт")], [K("Достарға бір минут", "Минутка для друзей")], [K("Сабаққа дайындық", "Настройка на урок")], [K("Сәлемдесу-квест", "Приветствие-квест")]];
const GREET = GSLOTS[BAND].map((s, k) => { const g = s[(LNUM + CH * (k + 1)) % s.length]; return [g[0], K(g[1], g[2])]; });
const GTITLE = GTITLES[(LNUM + CH) % GTITLES.length][0];

/* ---- генераторы задач: {q, opts, a, ex} ---- */
const PZ = {
 seq(r){ let s, f, t;
  if (BAND === "y") { const a = ri(r, 1, 9), d = ri(r, 1, 4); s = [0, 1, 2, 3].map(i => a + i * d); t = a + 4 * d; }
  else if (BAND === "m") { const k = ri(r, 0, 2); if (k === 0) { const a = ri(r, 2, 5); s = [a, a * 2, a * 4, a * 8]; t = a * 16; } else if (k === 1) { const a = ri(r, 1, 6), d = ri(r, 3, 9); s = [a, a + d, a + 2 * d, a + 3 * d]; t = a + 4 * d; } else { const a = ri(r, 1, 4); s = [a, a + 1, a + 3, a + 6]; t = a + 10; } }
  else { const k = ri(r, 0, 3); if (k === 0) { const a = ri(r, 1, 3); s = [a, a + 1, 2 * a + 1, 3 * a + 2]; t = 5 * a + 3; } else if (k === 1) { const o = ri(r, 1, 4); s = [o, o + 1, o + 2, o + 3].map(n => n * n); t = (o + 4) * (o + 4); } else if (k === 2) { s = [1, 3, 7, 15]; t = 31; } else { const a = ri(r, 2, 3); s = [a, a * a, a ** 3, a ** 4]; t = a ** 5; } }
  f = mkOpts(r, t, near(r, t, 3), NOPT); return {q: K(`Қатарды жалғастыр: <b>${s.join(", ")}, ?</b>`, `Продолжи ряд: <b>${s.join(", ")}, ?</b>`), ...f}; },
 pattern(r){ const sets = [["🔴","🟢","🔵","🟡"],["🍎","🍌","🍇","🍐"],["⭐","🌙","☀️","☁️"],["🐱","🐶","🐰","🐻"],["▲","■","●","◆"]]; const S = pick(r, sets), L = BAND === "y" ? ri(r, 2, 3) : ri(r, 3, 4), p = S.slice(0, L); if (r() < .5 && L > 2) p[L - 1] = p[0];
  const show = Array.from({length: 7}, (_, i) => p[i % L]), ans = p[7 % L]; return {q: K(`Келесі қандай? <span class="pzb">${show.join(" ")} ❔</span>`, `Что дальше? <span class="pzb">${show.join(" ")} ❔</span>`), ...mkOpts(r, ans, S, NOPT)}; },
 odd(r){ if (BAND === "y") { const C = [["🍎","🍌","🍐","🍇","🍒"],["🐶","🐱","🐰","🐻","🐸"],["🚗","🚌","🚲","🚂","✈️"],["💻","🖱️","⌨️","🖨️","🖥️"]]; const i = ri(r, 0, 3), j = (i + ri(r, 1, 3)) % 4, A = C[i].slice().sort(() => r() - .5).slice(0, 3), b = pick(r, C[j]);
   const f = mkOpts(r, b, A, 4); return {q: K("Қайсысы артық?", "Что лишнее?"), ...f}; }
  const k = ri(r, 0, 2); let A, b; if (k === 0) { A = [2, 4, 8, 16, 32, 64].sort(() => r() - .5).slice(0, 3); b = pick(r, [12, 24, 48, 6]); } else if (k === 1) { A = [2, 3, 5, 7, 11, 13, 17].sort(() => r() - .5).slice(0, 3); b = pick(r, [9, 15, 21, 25]); } else { A = [ri(r, 1, 9) * 2, ri(r, 10, 20) * 2, ri(r, 21, 40) * 2]; b = ri(r, 5, 40) * 2 + 1; }
  return {q: K("Қай сан артық?", "Какое число лишнее?"), ...mkOpts(r, b, A, 4), ex: k === 0 ? K("Қалғандары — 2-нің дәрежелері.", "Остальные — степени двойки.") : k === 1 ? K("Қалғандары — жай сандар.", "Остальные — простые числа.") : K("Қалғандары — жұп сандар.", "Остальные — чётные числа.")}; },
 tall(r){ const N = NAMES.slice().sort(() => r() - .5).slice(0, BAND === "y" ? 3 : 4); const txt = N.slice(0, -1).map((n, i) => K(`${n} ${N[i + 1]}-дан биік`, `${n} выше, чем ${N[i + 1]}`)).join(", ");
  const low = r() < .5; return {q: K(`${txt}. ${low ? "Ең аласасы кім?" : "Ең биігі кім?"}`, `${txt}. ${low ? "Кто ниже всех?" : "Кто выше всех?"}`), ...mkOpts(r, low ? N[N.length - 1] : N[0], N, NOPT)}; },
 count(r){ if (BAND === "y") { const a = ri(r, 2, 6), b = ri(r, 1, 5), n = pick(r, NAMES); const t = a + b; return {q: K(`${n}да ${a} 🍎 бар еді, тағы ${b} 🍎 берді. Барлығы қанша?`, `У ${n} было ${a} 🍎, дали ещё ${b} 🍎. Сколько стало?`), ...mkOpts(r, t, near(r, t, 3), 3)}; }
  if (BAND === "m") { const h = ri(r, 8, 13), m = pick(r, [10, 20, 30, 40, 50]), d = pick(r, [25, 40, 45]); const e = h * 60 + m + d, T = x => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, "0")}`; return {q: K(`Сабақ ${T(h * 60 + m)}-де басталып, ${d} минутқа созылады. Қашан бітеді?`, `Урок начался в ${T(h * 60 + m)} и длится ${d} минут. Когда он закончится?`), ...mkOpts(r, T(e), [T(e + 10), T(e - 10), T(e + 5), T(e + 60)], 4)}; }
  const p = pick(r, [10, 15, 20, 25]), s = pick(r, [2000, 3000, 4000, 6000]), t = s - s * p / 100; return {q: K(`Ойын ${s} теңге тұрады, жеңілдік ${p}%. Енді бағасы қанша?`, `Игра стоит ${s} тг, скидка ${p}%. Какая теперь цена?`), ...mkOpts(r, t, [s * p / 100, s - p, t + 100, t - 100], 4)}; },
 scale(r){ const a = ri(r, 2, 3), b = ri(r, 2, BAND === "y" ? 3 : 4), t = a * b; return {q: K(`⚖️ 1 🍉 = ${a} 🍍, 1 🍍 = ${b} 🍒. 1 🍉 неше 🍒 болады?`, `⚖️ 1 🍉 = ${a} 🍍, 1 🍍 = ${b} 🍒. Сколько 🍒 весит 1 🍉?`), ...mkOpts(r, t, [a + b, t + 1, t - 1, t + a], NOPT)}; },
 trace(r){ const a = ri(r, 1, 5), n = ri(r, 2, 4), b = ri(r, 2, 5), dbl = BAND === "s" && r() < .5; let x = a; for (let i = 0; i < n; i++) x = dbl ? x * 2 : x + b;
  return {q: K(`<code>x = ${a}</code><br><code>${n} рет қайтала: x = ${dbl ? "x * 2" : "x + " + b}</code><br>Соңында x неге тең?`, `<code>x = ${a}</code><br><code>повтори ${n} раз: x = ${dbl ? "x * 2" : "x + " + b}</code><br>Чему равно x в конце?`), ...mkOpts(r, x, near(r, x, 3).concat([a + n * b, a * n]), NOPT)}; },
 truth(r){ const A = ri(r, 0, 1), B = ri(r, 0, 1), k = ri(r, 0, 3); const E = [[K("A ЖӘНЕ B", "A И B"), A & B], [K("A НЕМЕСЕ B", "A ИЛИ B"), A | B], [K("ЕМЕС A ЖӘНЕ B", "НЕ A И B"), (1 - A) & B], [K("(A НЕМЕСЕ B) ЖӘНЕ ЕМЕС B", "(A ИЛИ B) И НЕ B"), (A | B) & (1 - B)]][k];
  return {q: K(`A = ${A}, B = ${B}. <b>${E[0]}</b> неге тең?`, `A = ${A}, B = ${B}. Чему равно <b>${E[0]}</b>?`), ...mkOpts(r, E[1], [1 - E[1]], 2)}; },
 bin(r){ const n = BAND === "m" ? ri(r, 3, 15) : ri(r, 9, 31), b = n.toString(2); const toB = r() < .5;
  return toB ? {q: K(`<b>${n}</b> санын екілік жүйеде жаз`, `Запиши число <b>${n}</b> в двоичной системе`), ...mkOpts(r, b, [n + 1, n - 1, n + 2, n ^ 1].filter(x => x > 0).map(x => x.toString(2)), 4)} : {q: K(`Екілік <b>${b}</b> ондық жүйеде неге тең?`, `Двоичное <b>${b}</b> — это сколько в десятичной?`), ...mkOpts(r, n, near(r, n, 3), 4)}; },
 bytes(r){ const k = ri(r, 0, 2); if (k === 0) { const n = ri(r, 2, 6); return {q: K(`${n} байт — неше бит?`, `${n} байт — это сколько бит?`), ...mkOpts(r, n * 8, [n * 2, n * 10, n * 4, n * 16], 4)}; }
  if (k === 1) { const n = pick(r, [2, 3, 4]); return {q: K(`${n} Кбайт — неше байт?`, `${n} Кбайт — это сколько байт?`), ...mkOpts(r, n * 1024, [n * 1000, n * 8, n * 100, n * 512], 4)}; }
  const n = ri(r, 2, 5); return {q: K(`Бір символ — 1 байт. «${"А".repeat(n)}» сөзі неше бит?`, `Один символ — 1 байт. Сколько бит занимает слово из ${n} букв?`), ...mkOpts(r, n * 8, [n, n * 2, n * 4, n * 16], 4)}; },
 loop(r){ if (BAND === "y") { const s = ri(r, 2, 3), n = ri(r, 2, 4), t = s * n; return {q: K(`🤖 Робот ${s} қадам жүреді. Мұны ${n} рет қайталайды. Барлығы неше қадам?`, `🤖 Робот делает ${s} шага. Это повторяется ${n} раза. Сколько всего шагов?`), ...mkOpts(r, t, [s + n, t + 1, t - 1, t + s], 3)}; }
  const n = ri(r, 3, 6); let s = 0; for (let i = 0; i < n; i++) s += i; return {q: K(`<code>s = 0</code><br><code>for i in range(${n}):</code><br><code>&nbsp;&nbsp;s = s + i</code><br>s неге тең?`, `<code>s = 0</code><br><code>for i in range(${n}):</code><br><code>&nbsp;&nbsp;s = s + i</code><br>Чему равно s?`), ...mkOpts(r, s, near(r, s, 3).concat([s + n]), 4)}; },
 branch(r){ if (BAND === "y") { const red = r() < .5; return {q: K(`🚦 Егер бағдаршам <b>${red ? "қызыл" : "жасыл"}</b> болса — тұрамыз, әйтпесе — жүреміз. Не істейміз?`, `🚦 Если светофор <b>${red ? "красный" : "зелёный"}</b> — стоим, иначе — идём. Что делаем?`), ...mkOpts(r, red ? K("Тұрамыз", "Стоим") : K("Жүреміз", "Идём"), [red ? K("Жүреміз", "Идём") : K("Тұрамыз", "Стоим"), K("Секіреміз", "Прыгаем")], 3)}; }
  const x = ri(r, 1, 20), t = ri(r, 5, 15), a = x > t ? "A" : "B"; return {q: K(`<code>x = ${x}</code><br><code>if x > ${t}: print("A")</code><br><code>else: print("B")</code><br>Не шығады?`, `<code>x = ${x}</code><br><code>if x > ${t}: print("A")</code><br><code>else: print("B")</code><br>Что выведется?`), ...mkOpts(r, a, ["A", "B", "AB", "x"], 4)}; },
 sort(r){ const a = Array.from({length: 5}, () => ri(r, 1, 9)); const b = a.slice(); for (let i = 0; i < b.length - 1; i++) if (b[i] > b[i + 1]) [b[i], b[i + 1]] = [b[i + 1], b[i]];
  const w = [a.slice().sort((x, y) => x - y), a.slice().reverse(), [b[1], b[0], ...b.slice(2)]].map(x => x.join(", ")); return {q: K(`Көпіршікті сұрыптау: [${a.join(", ")}]. <b>Бірінші өтуден</b> кейін тізім қандай?`, `Сортировка пузырьком: [${a.join(", ")}]. Каким будет список <b>после первого прохода</b>?`), ...mkOpts(r, b.join(", "), w, 4), ex: K("Бір өтуде көршілер салыстырылып, үлкені оңға жылжиды.", "За один проход соседи сравниваются, и большее уходит вправо.")}; },
 rec(r){ const n = ri(r, 3, 5), fac = r() < .5; let v = 1; for (let i = 2; i <= n; i++) v = fac ? v * i : v + i;
  return {q: fac ? K(`<code>def f(n): return 1 if n == 1 else n * f(n-1)</code><br>f(${n}) = ?`, `<code>def f(n): return 1 if n == 1 else n * f(n-1)</code><br>f(${n}) = ?`) : K(`<code>def f(n): return 1 if n == 1 else n + f(n-1)</code><br>f(${n}) = ?`, `<code>def f(n): return 1 if n == 1 else n + f(n-1)</code><br>f(${n}) = ?`), ...mkOpts(r, v, near(r, v, 3).concat([n * n]), 4)}; },
 graph(r){ const V = ["A", "B", "C", "D", "E"]; const E = [["A", "B"], ["A", "C"], ["B", "D"], ["C", "E"]].map(e => r() < .3 ? e.reverse() : e); const adj = {}; V.forEach(v => adj[v] = []); E.forEach(([x, y]) => { adj[x].push(y); adj[y].push(x); }); V.forEach(v => adj[v].sort());
  const bfs = () => { const o = [], q = ["A"], s = {A: 1}; while (q.length) { const v = q.shift(); o.push(v); adj[v].forEach(w => { if (!s[w]) { s[w] = 1; q.push(w); } }); } return o.join(" → "); };
  const dfs = () => { const o = [], s = {}; const go = v => { s[v] = 1; o.push(v); adj[v].forEach(w => { if (!s[w]) go(w); }); }; go("A"); return o.join(" → "); };
  const isB = r() < .5, t = isB ? bfs() : dfs(); return {q: K(`Қырлар: ${E.map(e => e.join("–")).join(", ")}. A-дан бастап, көршілерді әліпби бойынша алып, <b>${isB ? "енінен (BFS)" : "тереңнен (DFS)"}</b> айналып шық.`, `Рёбра: ${E.map(e => e.join("–")).join(", ")}. Обойди граф <b>${isB ? "в ширину (BFS)" : "в глубину (DFS)"}</b> из A, соседей бери по алфавиту.`), ...mkOpts(r, t, [isB ? dfs() : bfs(), "A → B → C → D → E", "A → C → E → B → D"], 4)}; },
 web(r){ const T = [["<a>", K("сілтеме", "ссылку")], ["<img>", K("сурет", "картинку")], ["<ul>", K("маркерлі тізім", "маркированный список")], ["<table>", K("кесте", "таблицу")], ["<h1>", K("басты тақырып", "главный заголовок")], ["<p>", K("абзац", "абзац")]]; const i = ri(r, 0, T.length - 1);
  return {q: K(`Қай тег <b>${T[i][1]}</b> жасайды?`, `Какой тег создаёт <b>${T[i][1]}</b>?`), ...mkOpts(r, T[i][0], T.map(t => t[0]), 4)}; },
 sql(r){ const R = [["Аян", 7, 15], ["Дана", 8, 12], ["Ерлан", 7, 18], ["Мира", 9, 20], ["Санжар", 8, 9]]; const g = pick(r, [7, 8]), m = pick(r, [10, 14]); const t = R.filter(x => x[1] === g && x[2] > m).length;
  return {q: K(`pupils(name, grade, score): ${R.map(x => `(${x.join(", ")})`).join(" ")}<br><code>SELECT COUNT(*) FROM pupils WHERE grade = ${g} AND score > ${m}</code> = ?`, `pupils(name, grade, score): ${R.map(x => `(${x.join(", ")})`).join(" ")}<br><code>SELECT COUNT(*) FROM pupils WHERE grade = ${g} AND score > ${m}</code> = ?`), ...mkOpts(r, t, [0, 1, 2, 3, 4], 4)}; },
 ai(r){ if (BAND === "y") { const c = pick(r, [["🐱", K("мысық", "кошка")], ["🐶", K("ит", "собака")], ["🍎", K("алма", "яблоко")]]); return {q: K(`Компьютер суреттерден үйренді: ${c[0]}${c[0]}${c[0]} — «${c[1]}». Жаңа сурет ${c[0]} — бұл не?`, `Компьютер учился на картинках: ${c[0]}${c[0]}${c[0]} — «${c[1]}». Новая картинка ${c[0]} — что это?`), ...mkOpts(r, c[1], [K("мысық", "кошка"), K("ит", "собака"), K("алма", "яблоко"), K("машина", "машина")], 3)}; }
  const w1 = ri(r, 1, 3), w2 = ri(r, 1, 3), x1 = ri(r, 0, 1), x2 = ri(r, 0, 1), th = ri(r, 2, 4), s = w1 * x1 + w2 * x2, y = s >= th ? 1 : 0;
  return {q: K(`Перцептрон: w₁ = ${w1}, w₂ = ${w2}, шек = ${th}. Кіріс x₁ = ${x1}, x₂ = ${x2}. Шығыс (1 немесе 0)?`, `Перцептрон: w₁ = ${w1}, w₂ = ${w2}, порог = ${th}. Входы x₁ = ${x1}, x₂ = ${x2}. Выход (1 или 0)?`), ...mkOpts(r, y, [1 - y], 2), ex: K(`Қосынды ${s}, шекпен салыстырамыз.`, `Сумма ${s}, сравниваем с порогом.`)}; },
 robot(r){ const n = ri(r, 2, 4), m = ri(r, 1, 3), right = r() < .5; const ans = right ? K("Оңға", "Направо") : K("Солға", "Налево");
  return {q: K(`🤖 Робот солтүстікке қарап тұр. Команда: <b>алға ${n}, ${right ? "оңға бұрыл" : "солға бұрыл"}, алға ${m}</b>. Енді ол бастапқы бағытқа қарағанда қай жаққа қарап тұр?`, `🤖 Робот смотрит на север. Команды: <b>вперёд ${n}, ${right ? "поверни направо" : "поверни налево"}, вперёд ${m}</b>. Куда он теперь смотрит относительно начала?`), ...mkOpts(r, ans, [K("Оңға", "Направо"), K("Солға", "Налево"), K("Артқа", "Назад"), K("Сол бағытқа", "Прямо")], NOPT)}; },
 net(r){ const k = ri(r, 0, 1); if (k === 0) { const f = pick(r, [8, 16, 24]), v = pick(r, [2, 4, 8]); return {q: K(`${f} Мбит файл ${v} Мбит/с жылдамдықпен неше секундта жүктеледі?`, `За сколько секунд скачается файл ${f} Мбит при скорости ${v} Мбит/с?`), ...mkOpts(r, f / v, [f * v, f - v, f / v + 1, f / v * 2], 4)}; }
  const m = pick(r, [24, 25, 26]), h = 2 ** (32 - m) - 2; return {q: K(`/${m} маскасы бар желіде құрылғыларға неше адрес бар?`, `Сколько адресов для устройств в сети с маской /${m}?`), ...mkOpts(r, h, [h + 2, h * 2, h / 2, 2 ** (32 - m) + 1], 4), ex: K("Желі адресі мен таратудың адресі алынып тасталады.", "Адрес сети и широковещательный адрес не выдаются.")}; },
 cipher(r){ const w = pick(r, KK ? ["КОД", "ДЕРЕК", "ЖЕЛІ", "ПАРОЛЬ", "БАЙТ"] : ["КОД", "ДАННЫЕ", "СЕТЬ", "ПАРОЛЬ", "БАЙТ"]), A = KK ? "АӘБВГҒДЕЁЖЗИЙКҚЛМНҢОӨПРСТУҰҮФХҺЦЧШЩЪЫІЬЭЮЯ" : "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ", sh = ri(r, 1, 3);
  const enc = (s, d) => [...s].map(c => { const i = A.indexOf(c); return i < 0 ? c : A[(i + d + A.length) % A.length]; }).join("");
  return {q: K(`Цезарь шифры: әр әріп әліпбиде ${sh} орынға оңға жылжиды. <b>${enc(w, sh)}</b> — бастапқы сөз қандай?`, `Шифр Цезаря: каждая буква сдвинута на ${sh} вправо по алфавиту. <b>${enc(w, sh)}</b> — какое слово зашифровано?`), ...mkOpts(r, w, [enc(w, 1 - sh), enc(w, -1), enc(w, sh * 2), w.split("").reverse().join("")].filter(x => x !== w), 4)}; },
 list(r){ const s = pick(r, ["python", "kazakh", "binary", "school"]), i = ri(r, 0, 3), neg = r() < .5;
  return {q: neg ? `<code>s = "${s}"</code><br><code>print(s[-${i + 1}])</code> ?` : `<code>s = "${s}"</code><br><code>print(s[${i}])</code> ?`, ...mkOpts(r, neg ? s[s.length - 1 - i] : s[i], [...s], 4)}; },
 sheet(r){ const a = ri(r, 2, 9), b = ri(r, 2, 9), k = ri(r, 2, 3), t = a * k + b; return {q: K(`A1 = ${a}, B1 = ${b}. <code>=A1*${k}+B1</code> формуласы нені көрсетеді?`, `A1 = ${a}, B1 = ${b}. Что покажет формула <code>=A1*${k}+B1</code>?`), ...mkOpts(r, t, [a * (k + b), a + k + b, t + 1, a * b], NOPT)}; },
 chart(r){ const L = [K("Дс", "Пн"), K("Сс", "Вт"), K("Ср", "Ср"), K("Бс", "Чт")], v = L.map(() => ri(r, 2, 9)); const mx = v.indexOf(Math.max(...v)); v[mx] = Math.max(...v) + 1;
  return {q: K(`Диаграмма: ${L.map((l, i) => `${l} ${"▇".repeat(v[i])} ${v[i]}`).join("<br>")}<br>Қай күні ең көп?`, `Диаграмма: ${L.map((l, i) => `${l} ${"▇".repeat(v[i])} ${v[i]}`).join("<br>")}<br>В какой день больше всего?`), ...mkOpts(r, L[mx], L, 4)}; },
 cube(r){ if (r() < .5) { const n = ri(r, 2, 3), t = n ** 3; return {q: K(`Үлкен текше кішкентай текшелерден құралған: ${n}×${n}×${n}. Неше кішкентай текше?`, `Большой куб сложен из маленьких: ${n}×${n}×${n}. Сколько маленьких кубиков?`), ...mkOpts(r, t, [n * 3, n * n, t + n, n * 6], NOPT)}; }
  const f = pick(r, [12, 24, 30]), s = ri(r, 2, 4), t = f * s; return {q: K(`Анимация секундына ${f} кадр. ${s} секундтық бейнеде неше кадр?`, `Анимация — ${f} кадров в секунду. Сколько кадров в ролике на ${s} секунды?`), ...mkOpts(r, t, [f + s, t / 2, t + f, f * (s + 1)], NOPT)}; },
 shape(r){ const S = [[K("үшбұрыш", "треугольник"), 3], [K("шаршы", "квадрат"), 4], [K("бесбұрыш", "пятиугольник"), 5], [K("алтыбұрыш", "шестиугольник"), 6]]; const s = pick(r, S);
  return {q: K(`Векторлық редакторда <b>${s[0]}</b> салу үшін неше түйін (нүкте) керек?`, `Сколько узлов (точек) нужно, чтобы нарисовать <b>${s[0]}</b> в векторном редакторе?`), ...mkOpts(r, s[1], [3, 4, 5, 6, 8], NOPT)}; },
 files(r){ const f = pick(r, [["Мектеп", "Сурет", "kot.png"], ["Ойындар", "Scratch", "game.sb3"], ["Құжаттар", "Сабақ", "esse.docx"]]);
  return {q: K(`📁 ${f[0]} → 📁 ${f[1]} → 📄 ${f[2]}. Файлдың толық жолы қандай?`, `📁 ${f[0]} → 📁 ${f[1]} → 📄 ${f[2]}. Какой полный путь к файлу?`), ...mkOpts(r, `${f[0]}/${f[1]}/${f[2]}`, [`${f[1]}/${f[0]}/${f[2]}`, `${f[2]}/${f[1]}/${f[0]}`, `${f[0]}/${f[2]}`], NOPT)}; }
};
/* разминка ума: общие задачи по возрасту, рядом стоящие уроки не повторяются */
const WARMG = {y: ["pattern", "count", "odd", "seq", "scale", "tall"], m: ["seq", "tall", "count", "odd", "scale", "trace", "pattern"], s: ["seq", "count", "tall", "odd", "trace", "truth", "bin"]}[BAND];
const WARMQ = PZ[WARMG[(LNUM + CH) % WARMG.length]](rng(17));
/* бонус: задача по теме урока */
const TOPICG = [
 [/рекурс/i, "rec"], [/сортир|сұрыпта/i, "sort"], [/граф|ширин|глубин|кратчайш|обход|ең қысқа|айналып/i, "graph"], [/логическ|истинност|логика|логикал|ақиқат/i, "truth"],
 [/двоичн|кодирован|единиц.*информ|измерение информ|екілік|кодта|ақпаратты өлше|өлшем бірлік/i, BAND === "y" ? "bytes" : "bin"], [/цикл|повтор|for\b|қайтала/i, "loop"], [/ветвлен|если|егер|\bif\b|условн|шарт|тармақ|шешім қабылда|принятие решен|сравнен|салыстыру/i, "branch"],
 [/html|веб|web|css|flexbox|сайт|макет/i, "web"], [/баз.*данн|sql|деректер қор|запрос|сұраныс/i, "sql"], [/нейрон|перцептрон|машинн|искусствен|ИИ|ЖИ|жасанды|генератив|обуча|үйрен/i, "ai"],
 [/робот|датчик|қозғалтқыш|лабиринт|кегль|светофор|бағдаршам/i, "robot"], [/IP|маск|сеть|сети|протокол|желі|домен|пропускн|интернет/i, "net"], [/шифр|RSA|безопасн|қауіпсіз|пароль|құпия|блокчейн|VPN|виртуальн/i, "cipher"],
 [/строк|список|списк|кортеж|тізім|жолдар|кортеж/i, "list"], [/формул|электрон.*таблиц|кесте|форматирован/i, "sheet"], [/диаграм|инфограф|презентац|график/i, "chart"],
 [/3D|трехмер|үшөлшем|анимац|кадр/i, "cube"], [/вектор/i, "shape"], [/файл|папк|қапшық/i, "files"], [/переменн|айнымал|функци|типы данных|деректер тип|выражен|өрнек|ввод|вывод/i, "trace"]
];
const TG = (TOPICG.find(([re]) => re.test(TOPICTXT)) || [0, ""])[1];
const PIXEL_TOPIC = /растр|пиксел|графи|рисун|сурет|кескін|изображ|түс|цвет|костюм|фон|персонаж|кейіпкер/i.test(TOPICTXT);
const BONUSQ = TG ? PZ[TG](rng(29)) : PZ[WARMG[(LNUM + CH + 3) % WARMG.length]](rng(31));
/* загадка по терминам урока */
function termQ(){ const G = GLOSS.filter(g => g[0] && plain(g[1]).length > 12 && !/def |range\(|&nbsp;|print\(|[=<>{}]{1}.*[=<>{}]/.test(plain(g[1]))); if (G.length < 2) return null; const r = rng(41), g = pick(r, G);
  let def = plain(g[1]); const w = g[0].toLowerCase(); def = def.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "ig"), "▢▢▢"); if (def.length > 220) def = def.slice(0, 217) + "…";
  return {q: K(`Мен кіммін? «${esc(def)}»`, `Кто я? «${esc(def)}»`), ...mkOpts(r, g[0], G.map(x => x[0]), Math.min(NOPT, G.length))}; }
const TERMQ = termQ();
/* общий вид задачи с вариантами */
function pzHTML(id, P, done){ return `<div class="pz" id="pz_${id}"><p class="pzq">${P.q}</p><div class="opts pzo">${P.opts.map((o, i) => `<button data-pz="${id}" data-i="${i}" class="${done && i === P.a ? "ok" : ""}">${esc(o)}</button>`).join("")}</div><div class="fb ${done ? "show ok" : ""}" id="pzf_${id}">${done ? "✅ " + (P.ex ? esc(P.ex) : "") : ""}</div></div>`; }
function pzBind(id, P, onOk){ $$(`[data-pz="${id}"]`).forEach(b => b.onclick = () => { const f = $(`#pzf_${id}`); if (b.classList.contains("ok")) return;
  if (+b.dataset.i === P.a) { b.classList.add("ok"); sfx.ok(); f.className = "fb show ok"; f.textContent = K("Дұрыс! ", "Верно! ") + (P.ex || ""); onOk(); }
  else { b.classList.remove("shake"); void b.offsetWidth; b.classList.add("no", "shake"); sfx.no(); f.className = "fb show hint"; f.textContent = K("Тағы ойлан.", "Подумай ещё.") + (P.ex && BAND === "y" ? " " + P.ex : ""); } }); }

const TEAMS = [["#2f6be8", "🔵", K("Көк", "Синие")], ["#e03131", "🔴", K("Қызыл", "Красные")], ["#2b9a3e", "🟢", K("Жасыл", "Зелёные")], ["#e0a800", "🟡", K("Сары", "Жёлтые")]];
const helloText = () => K(`Сәлем! Мен — ${petName()}. Бүгінгі сабақ: «${D.title}». Бірге үйренеміз!`, `Привет! Я — ${petName()}. Сегодня урок: «${D.title}». Учимся вместе!`);
RENDER.hello = () => teachBox("hello") + `
<div class="wake"><div class="wpet">${petHTML("big")}</div>
 <div>${pet.kind ? `<h2>${K(`Сәлем! Мен — ${esc(petName())}`, `Привет! Я — ${esc(petName())}`)}</h2><p>${esc(helloText())} ${K("Тапсырма орында — мен өсемін!", "Выполняй задания — и я буду расти!")}</p>
  <div class="row"><button class="btn w sm" id="petCh">🔄 ${K("Кейіпкерді ауыстыру", "Сменить персонажа")}</button></div>`
 : `<h2>${K("Әр оқушының өз кейіпкері бар!", "У каждого ученика свой персонаж!")}</h2><p>${K("Кейіпкер таңда және оған ат қой. Тапсырма орындаған сайын ол өседі және жаңа түрге айналады.", "Выбери персонажа и дай ему имя. С каждым заданием он растёт и превращается в новое существо.")}</p>
  <div class="row"><button class="btn o" id="petCh">✨ ${K("Кейіпкер таңдау", "Выбрать персонажа")}</button></div>`}</div></div>
<div id="greetBox">
 <h2>🧩 ${GTITLE}</h2>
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
const WARM_SEQ = !D.match.length || (HOW.length > 1 && LNUM % 2 === 1);
RENDER.warm = () => teachBox("warm") + bot(K("Ойыңды оят! Алдымен жұмбақты шеш, сосын тақырып бойынша тапсырманы орында.", "Разбуди мозг! Сначала реши задачку на смекалку, потом задание по теме."), "D") +
 `<h2>1. 🧠 ${K("Ақыл-ой жаттығуы", "Задачка на смекалку")}</h2>${pzHTML("wq", WARMQ, st.wq)}` +
 (WARM_SEQ ? `<h2 style="margin-top:22px">2. ${K("Ретін тап", "Найди порядок")}</h2><p class="muted">${K("Бұл тақырыпта жұмыс қалай жасалады? Бірінші қадамнан баста.", "Как делается работа по этой теме? Начни с первого шага.")}</p>
 <div class="seq" id="seq"></div><div class="fb" id="seqFb"></div>` :
 `<h2 style="margin-top:22px">2. ${esc(K("Сұрыпта: ", "Разложи: ") + D.warm)}</h2>
 ${bucketMode ? `<p class="muted">${K("Карточканы бас, сосын тиісті себетті бас.", "Нажми карточку, затем нужную корзину.")}</p>
 <div class="chips" id="pool"></div>
 <div class="sortz">${BINS.map((b, j) => `<div class="bucket" data-b="${j}"><h4>${esc(b)}</h4><div class="chips"></div></div>`).join("")}</div>
 <div class="row" style="margin-top:10px"><button class="btn t sm" id="sortCk">${U.check}</button></div>` : `<div class="tasks" id="pairs"></div>`}
 <div class="fb" id="sortFb"></div>`) + navBtns();
BIND.warm = () => {
  pzBind("wq", WARMQ, () => { st.wq = 1; save(); checkWarm(); });
  if (WARM_SEQ) { wPos = 0; const order = shuffle(HOW.map((_, i) => i), SEED + 11);
  $("#seq").innerHTML = order.map(i => `<button data-i="${i}"><span class="n">?</span>${esc(HOW[i])}</button>`).join("");
  $$("#seq button").forEach(b => b.onclick = () => {
    if (b.classList.contains("done")) return; const f = $("#seqFb");
    if (+b.dataset.i === wPos) { wPos++; b.classList.add("done"); b.querySelector(".n").textContent = wPos; sfx.step();
      if (wPos === HOW.length) { sfx.ok(); f.className = "fb show ok"; f.textContent = K("Дұрыс! Қадамдардың реті маңызды.", "Верно! Порядок шагов важен."); checkWarm(); } }
    else { b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); sfx.no(); f.className = "fb show hint"; f.textContent = K("Ойлан: бұл қадамнан бұрын не істейміз?", "Подумай: что делаем перед этим шагом?"); }
  }); return; }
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
function checkWarm(){ if (st.wq && (WARM_SEQ ? wPos === HOW.length : st.sortOk)) { markDone("warm"); confetti(); } }

/* ============ 3. ЖАҢА БІЛІМ ============ */
/* рисунки для слайдов: слово → картинка */
const PICS = [
  ["искусствен|нейрон|нейросет|жасанды интеллект|(?<![а-яё])(ии|жи)(?![а-яё])|перцептрон|машинн.{0,3} обуч", "🧠"], ["генератив|промпт", "✨"], ["регресс|градиент|потер", "📉"], ["обучен|оқыту|үйрен", "🎓"],
  ["процессор|вычисл|есептеу", "⚡"], ["компьютер|ноутбук|дербес", "💻"], ["памят|жад|сохран|сақта", "💾"], ["ж[её]стк|(?<![а-яё])диск", "💽"], ["флеш|usb", "🔌"],
  ["монитор|экран|дисплей", "🖥️"], ["клавиатур|пернетақта|клавиш|ввод|енгіз", "⌨️"], ["мыш[ьи]|тінтуір|курсор", "🖱️"], ["принтер|печат|басып шығар", "🖨️"],
  ["наушник|колонк|динамик", "🎧"], ["микрофон", "🎤"], ["камер|фото|сурет(ке)? түсір", "📸"], ["сканер", "📠"], ["телефон|смартфон|мобильн|планшет|приложени|қосымша", "📱"],
  ["wi-?fi|беспровод|сымсыз", "📶"], ["интернет|ғаламтор|(?<![а-яё])сет[ьиея](?![а-яё])|желі|сайт|(?<![a-z])веб|html|домен", "🌐"], ["браузер", "🧭"], ["сервер|баз.{0,3} данн|дерекқор|sql", "🗄️"],
  ["почт|e-?mail|письм|(?<![а-яё])хат", "📧"], ["css|стил|дизайн|оформлен|безендір", "🎨"], ["пароль|парол|құпиясөз|ключ|кілт", "🔑"], ["защит|безопасн|қауіпсіз|антивирус|vpn", "🛡️"],
  ["вирус", "🦠"], ["шифр|криптограф|rsa", "🔐"], ["блокчейн", "⛓️"], ["папк|қапшық|каталог", "📁"], ["файл|документ|құжат", "📄"], ["архив|сжат", "🗜️"],
  ["(?<![а-яё])бит|байт|двоичн|екілік|числ|(?<![а-яё])сан(?![а-яё])", "🔢"], ["кило|мега|гига|тера|единиц|өлшем|бірлік|размер", "📏"], ["ascii|unicode|символ|таңба|кодиров", "🔣"],
  ["текст|мәтін|редактор", "📝"], ["шрифт|букв|әріп", "🔤"], ["таблиц|кесте|ячейк|ұяшық", "📊"], ["диаграмм|график|инфограф", "📈"], ["формул|калькулятор|вычитан|сложен", "🧮"],
  ["запрос|поиск|іздеу|найти|фильтр", "🔍"], ["алгоритм", "🧩"], ["цикл|повтор|қайтала", "🔁"], ["услов|ветвлен|(?<![а-яё])если|шарт|(?<![a-z])if(?![a-z])", "🔀"],
  ["переменн|айнымалы", "📦"], ["функци", "⚙️"], ["спис|массив|тізім|кортеж", "📋"], ["строк|жол[ы]? |(?<![a-z])str", "🧵"], ["python|питон", "🐍"],
  ["черепах|turtle|тасбақа", "🐢"], ["программ|бағдарлам|(?<![а-яё])код", "🧑‍💻"], ["scratch|спрайт|персонаж|кейіпкер|костюм", "🐱"], ["игр[аыуе]|ойын|pygame", "🎮"],
  ["робот", "🦾"], ["мотор|двигател|қозғалтқыш|шестер|зубчат|тісті|механизм|передач", "⚙️"], ["колес|колёс|дөңгелек", "🛞"], ["датчик|сенсор|гироскоп|ультразвук", "📡"],
  ["светодиод|(?<![а-яё])свет(?![а-яё])|led|лампочк|шам", "💡"], ["светофор|бағдаршам", "🚦"], ["кнопк|батырма", "🔘"], ["батаре|аккумулятор|питан|энерги", "🔋"],
  ["провод|(?<![а-яё])сым(?![а-яё])|цеп[ьи]|схем|arduino|плат[аыу]", "🔌"], ["скорост|жылдамд", "🏎️"], ["расстоян|қашықт|длин|ұзынд", "📏"], ["поворот|бұрыл|бұру", "↪️"],
  ["(?<![а-яё])лини|сызық|траектор", "🛣️"], ["цвет|(?<![а-яё])түс|палитр|радуг", "🌈"], ["пиксел|растр", "🟦"], ["вектор|фигур|геометр", "📐"], ["рисун|рису|сурет|изображ|картин|холст", "🖼️"],
  ["видео|бейне|фильм", "🎬"], ["звук|дыбыс|музык|аудио|мелоди", "🎵"], ["анимац|кадр", "🎞️"], ["презентац|слайд", "📽️"], ["3d|тр[её]хмер|tinkercad|куб|модел", "🧊"],
  ["граф|вершин|узел|төбе", "🕸️"], ["ребр|связ|ссылк|сілтеме|ярлык|жарлық", "🔗"], ["маршрут|карт[аеуы](?![а-яё])|навигац|(?<![а-яё])путь|кратчайш", "🗺️"], ["логик|логикал", "🔣"],
  ["истин|ложь|true|false|ақиқат|жалған", "✅"], ["этик|честн|адал|ответствен|жауапкер", "⚖️"], ["авторск|лицензи|құқық", "©️"], ["проект|жоба|стартап|бизнес|ракет|космос|ғарыш", "🚀"],
  ["иде[яиюй]|идей", "💡"], ["исполнител|команд|бұйрық", "🚩"], ["(?<![а-яё])шаг|қадам|последовательн|реттілік", "👣"], ["лабиринт", "🌀"], ["вывод|шығар|результат|нәтиже", "🏁"],
  ["ошибк|қате|отладк|баг", "🐞"], ["тест|проверк|тексер", "✔️"], ["(?<![а-яё])(сор|соч|тжб|бжб)(?![а-яё])|оценив|бағалау", "🏆"], ["сортиров|упорядоч", "🔃"], ["рекурс", "🪆"],
  ["время|уақыт|таймер|секунд|минут|часы", "⏱️"], ["облак|бұлт", "☁️"], ["спутник", "🛰️"], ["умн.{0,3} дом|ақылды үй", "🏠"], ["окн[оа]|терезе", "🪟"], ["рабоч.{0,3} стол|жұмыс үстел", "🖥️"],
  ["значок|иконк|белгіше", "🔲"], ["меню|мәзір", "📜"], ["слов[оа]|сөз|чат|сообщен|хабарлама|диалог|общени", "💬"], ["соцсет|әлеуметтік", "📱"], ["газет|блог|новост|жаңалық", "📰"],
  ["книг|кітап|библиотек", "📚"], ["информац|ақпарат|данн|дерек", "🗂️"], ["учени|оқушы|ребён|дет[иь]|бала", "🧒"], ["учител|мұғалім", "🧑‍🏫"], ["корзин|себет|удал|жою|мусор", "🗑️"],
  ["копир|көшір|буфер", "📋"], ["вентилятор", "🌀"], ["самол[её]т|ұшақ", "✈️"], ["лодк|парусник|қайық|кораб", "⛵"], ["животн|жануар|зоопарк", "🐾"], ["(?<![а-яё])лев(?![а-яё])|арыстан", "🦁"],
  ["обезьян|маймыл", "🐒"], ["аллигатор|крокодил", "🐊"], ["машин[аыу](?! обуч)|автомоб|көлік", "🚗"], ["футбол|вратар", "⚽"], ["соревнов|жарыс|турнир|wro", "🏆"], ["финиш|мәре", "🏁"],
  ["сумо", "🤼"], ["кегл", "🎳"], ["сказк|ертегі", "🧚"], ["театр|сцен|сахна", "🎭"], ["праздник|мереке", "🎉"], ["здоров|денсаулық|эргоном|осанк|зрени", "🧘"], ["глаз|(?<![а-яё])көз", "👁️"],
  ["(?<![а-яё])ух[оа]|құлақ|слух", "👂"], ["человек|адам|люд", "🧑"], ["деньг|ақша|цен[аы]|бюджет|баға(?![л])", "💰"], ["магазин|дүкен|покуп", "🛒"], ["погод|ауа райы", "🌦️"],
  ["природ|табиғат|дерев|ағаш", "🌳"], ["(?<![а-яё])вод[аыуе](?![а-яё])|полив|суар", "💧"], ["растен|өсімдік", "🌱"], ["температур", "🌡️"], ["рычаг|иінтірек|кран", "🏗️"],
].map(([r, e]) => [new RegExp(r, "i"), e]);
function pics(h, b, n){
  const H = plain(h || "").toLowerCase(), B = plain(String(b || "").replace(/<[^>]+>/g, " ")).toLowerCase(), sc = [];
  PICS.forEach(([r, e], i) => { const s = (r.test(H) ? 3 : 0) + (r.test(B) ? 1 : 0); if (s) sc.push([s, i, e]); });
  const out = [];
  sc.sort((x, y) => y[0] - x[0] || x[1] - y[1]).forEach(x => { if (!out.includes(x[2])) out.push(x[2]); });
  TOPIC.ic.forEach(e => { if (!out.includes(e)) out.push(e); });
  return out.slice(0, n || 4);
}
/* объёмная сцена: подиум, большая картинка, орбита */
function art3d(p, k){
  return `<div class="sl-art" aria-hidden="true"><div class="a3d a3d-${k % 3}"><div class="plat"><i></i></div><div class="shd"></div>
  <div class="ring">${p.slice(1, 4).map((e, i) => `<b style="animation-delay:-${i * 4 + k}s">${e}</b>`).join("")}</div><div class="big">${p[0]}</div></div></div>`;
}
function cube3d(f){ return `<div class="sl-art" aria-hidden="true"><div class="cube">${f.slice(0, 6).map(e => `<i>${e}</i>`).join("")}</div><div class="cshd"></div></div>`; }
function uniq(p, used){ const k = p.findIndex(e => !used.has(e)); const q = k > 0 ? [p[k], ...p.filter((_, j) => j !== k)] : p.slice(); used.add(q[0]); return q; }
function slides(){
  const col = [TOPIC.a, TOPIC.b, "#0c9a77", "#d63b77", "#7c4dff", "#0b7285"], S = [], U1 = new Set(), U2 = new Set();
  S.push({c: "#141838", k: "cover", h: esc(D.title), art: cube3d([...TOPIC.ic, "📘"]), b: `<p class="sl-lead">${terms(D.lead)}</p>${GOALS.length ? `<div class="sl-goal"><b>🎯 ${K("Оқу мақсаты", "Цель обучения")}</b>${GOALS.map(g => `<span>${esc(g[1])}</span>`).join("")}</div>` : ""}`});
  D.theory.forEach(([h, p], i) => S.push({c: col[i % col.length], n: i + 1, h, art: art3d(uniq(pics(h, p, 6), U1), i), b: `<p class="sl-p">${p}</p>`}));
  S.push({c: "#0c9a77", k: "wide", h: `✅ ${K("Қалай жасаймыз", "Как это сделать")}`, b: `<ol class="st3d">${D.how.map((x, i) => `<li style="--i:${i}"><span class="sti">${uniq(pics(x, "", 6), U2)[0]}</span><span class="stn">${i + 1}</span><span class="stt">${x}</span></li>`).join("")}</ol>`});
  S.push({c: "#f0661a", h: `💡 ${K("Мысал", "Пример")}`, art: art3d(uniq(pics(D.ex, D.title, 6), U1), 7), b: `<p class="sl-p">${D.ex}</p>`});
  S.push({c: "#e0a800", k: "wide", h: `⭐ ${K("Есте сақта", "Запомни")}`, b: `<div class="sl-chain">${HOW.map((h, i) => `<span style="--i:${i}"><i>${i + 1}</i>${esc(h)}</span>`).join("")}</div>`});
  return S;
}
let SLI = 0;
RENDER.learn = () => { const S = slides(); SLI = Math.min(st.sli || 0, S.length - 1); return teachBox("learn") + bot(K("Бұл — 3D-презентация. Слайдтарды ▶ батырмасымен немесе саусақпен ауыстыр. Суреттің үстінен жүргізсең, ол бұрылады. Көк сөздерді бас — түсіндіремін!", "Это 3D-презентация. Листай слайды кнопкой ▶ или пальцем. Проведи по картинке — она поворачивается. Нажимай синие слова — объясню!"), "D") +
`<div class="deck" id="deck" tabindex="0" aria-roledescription="${K("презентация", "презентация")}">
 <div class="slides" id="slides">${S.map((x, i) => `<section class="slide ${i === SLI ? "on" : ""} ${x.k || ""}" style="--sc:${x.c}" aria-hidden="${i !== SLI}">
  <div class="sl-bar"><span>${esc(D.subj)} · ${esc(D.grade)} · №${esc(D.nr)}</span><span>${i + 1} / ${S.length}</span></div>
  <div class="sl-in${x.art ? " has-art" : ""}"><div class="sl-tx"><h2 class="sl-h">${x.n ? `<span class="sl-num">${x.n}</span>` : ""}${x.h}</h2><div class="sl-b">${x.b}</div></div>${x.art || ""}</div></section>`).join("")}</div>
 <div class="dctl"><button class="dbtn" id="dPrev" aria-label="${U.prev}">◀</button>
  <div class="dots">${S.map((_, i) => `<button data-d="${i}" class="${i === SLI ? "on" : ""}" aria-label="${i + 1}"></button>`).join("")}</div>
  <span class="dcnt" id="dCnt">${SLI + 1} / ${S.length}</span>
  <button class="dbtn" id="dFull" title="${K("Толық экран", "На весь экран")}">⛶</button><button class="dbtn o" id="dNext" aria-label="${U.next}">▶</button></div>
</div>
<h3 style="margin-top:18px">🃏 ${K("Өзіңді тексер: карточканы аудар", "Проверь себя: переверни карточку")}</h3>
<div class="flips">${GLOSS.map(([h, p], i) => `<button class="flip" data-flip aria-label="${esc(h)}"><span class="in"><span class="fr"><span class="fe">${pics(h, p, 1)[0]}</span>${esc(h)}<small>${K("аудару үшін бас", "нажми, чтобы перевернуть")}</small></span><span class="bk">${p}</span></span></button>`).join("")}</div>
<div class="row" style="margin-top:14px"><button class="btn t" id="gotIt">✅ ${K("Түсіндім!", "Понятно!")}</button></div><div class="fb" id="learnFb"></div>` + navBtns(); };
function showSlide(i){
  const sl = $$("#slides .slide"); if (!sl.length) return; SLI = Math.max(0, Math.min(sl.length - 1, i));
  const box = $("#slides"); if (box && box.offsetWidth) box.style.setProperty("--dz", -Math.round(box.offsetWidth / 2) + "px");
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
addEventListener("resize", () => { const b = $("#slides"); if (b && b.offsetWidth) b.style.setProperty("--dz", -Math.round(b.offsetWidth / 2) + "px"); });
BIND.learn = () => {
  const dk = $("#deck");
  $("#dPrev").onclick = () => { showSlide(SLI - 1); sfx.click(); };
  $("#dNext").onclick = () => { showSlide(SLI + 1); sfx.click(); };
  $$("#deck .dots button").forEach(b => b.onclick = () => { showSlide(+b.dataset.d); sfx.click(); });
  let x0 = null;
  $("#slides").addEventListener("pointerdown", e => { x0 = e.clientX; });
  const sb = $("#slides");
  sb.addEventListener("pointermove", e => { const r = sb.getBoundingClientRect(); if (!r.width) return;
    sb.style.setProperty("--ry", (((e.clientX - r.left) / r.width - .5) * 30).toFixed(1) + "deg"); sb.style.setProperty("--rx", (-((e.clientY - r.top) / r.height - .5) * 18).toFixed(1) + "deg"); });
  sb.addEventListener("pointerleave", () => { sb.style.setProperty("--ry", "0deg"); sb.style.setProperty("--rx", "0deg"); });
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
setInterval(() => { const M = MIS()[LV], m = D.missions[LV]; if (STAGES[CUR].id === "play" && M && m.kind !== "input" && !solvedNow[LV] && STAGE_EL.isConnected) { let ok = false; try { ok = !!M.check(); } catch (e) {} if (ok) won(LV); } }, 300);

/* ============ ⚡ БОНУС: смешай цвет + пиксель-арт ============ */
const MIXC = [[K("Қызғылт сары", "Оранжевый"), 255, 153, 0], [K("Күлгін", "Фиолетовый"), 153, 51, 204], [K("Көгілдір-жасыл", "Бирюзовый"), 0, 153, 153], [K("Қызғылт", "Розовый"), 255, 102, 153], [K("Сары", "Жёлтый"), 255, 204, 0], [K("Аспан көк", "Небесный"), 51, 153, 255], [K("Ашық жасыл", "Салатовый"), 153, 204, 51], [K("Қоңыр", "Коричневый"), 153, 102, 51]];
const PXS = [[K("жүрек", "сердце"), ".#.#.#####.#####.###...#.."], [K("күлкі", "смайлик"), ".#.#..#.#.......#...#.###."], [K("үй", "домик"), "..#...###.#####.#.#..###."], [K("жебе", "стрелка"), "..#...###.#.#.#..#....#.."], [K("робот", "робот"), "#####.#.#.#####.#.#.##.##"], [K("жұлдыз", "звезда"), "..#..#####.###..#.#.#...#"], [K("құсбелгі", "галочка"), "....#...#.#.#...#........"], [K("шырша", "ёлочка"), "..#...###.#####..#...###."]].map(([n, p]) => [n, p.replace(/\s/g, "").padEnd(25, ".").slice(0, 25)]);
const MIXT = MIXC[SEED % MIXC.length], PXT = PXS[(SEED >> 3) % PXS.length];
const ROB = D.part === "rob";
/* бонус: 1) термин урока «Кто я?», 2) задача по теме (для графики — пиксель-арт или смешай цвет) */
const B1 = TERMQ || PZ[WARMG[(LNUM + CH + 5) % WARMG.length]](rng(43));
const B2KIND = PIXEL_TOPIC && !TG ? (/цвет|түс/i.test(TOPICTXT) || SEED % 2 ? "mix" : "px") : "q";
function pxCard(){ return `<div class="bcard ${st.bonus.px ? "won" : ""}"><h3>🟦 ${ROB ? K("Хаб экранына сурет сал", "Нарисуй на экране хаба") : K("Пиксель-арт", "Пиксель-арт")}</h3>
   <p>${K(`Үлгідегі суретті (${esc(PXT[0])}) өз торыңа қайтала: шаршыны бас — ол боялады.`, `Повтори рисунок образца (${esc(PXT[0])}) на своей сетке: нажми на клетку — она закрасится.`)}</p>
   <div class="pxw"><div class="px tgt" aria-hidden="true">${[...PXT[1]].map(c => `<i class="${c === "#" ? "on" : ""}"></i>`).join("")}</div><div class="px me" id="pxMe">${[...(st.px || ".".repeat(25))].map((c, k) => `<button data-px="${k}" class="${c === "#" ? "on" : ""}" aria-label="${Math.floor(k / 5) + 1}:${k % 5 + 1}"></button>`).join("")}</div></div>
   <div class="row"><button class="btn t sm" id="pxGo">${U.check}</button><button class="btn w sm" id="pxClr">↺ ${U.again}</button></div><div class="fb ${st.bonus.px ? "show ok" : ""}" id="pxFb">${st.bonus.px ? "✅ +20 🪙" : ""}</div></div>`; }
function mixCard(){ return `<div class="bcard ${st.bonus.mix ? "won" : ""}"><h3>🎨 ${ROB ? K("Шамның түсін баптау", "Настрой цвет светодиода") : K("Түсті араластыр", "Смешай цвет")}</h3>
   <p>${K("Сырғытпаларды жылжытып, үлгідегідей түс жаса. Экрандағы әр түс — қызыл (R), жасыл (G) және көк (B) жарықтың қоспасы.", "Двигай ползунки и получи цвет как на образце. Каждый цвет на экране — смесь красного (R), зелёного (G) и синего (B) света.")}</p>
   <div class="sw"><div><i style="background:rgb(${MIXT[1]},${MIXT[2]},${MIXT[3]})"></i><small>${K("Үлгі", "Образец")}: ${esc(MIXT[0])}</small></div><div><i id="mxY"></i><small id="mxV">RGB(0, 0, 0)</small></div></div>
   ${["R", "G", "B"].map((c, k) => `<label class="sl sl${c}"><b>${c}</b><input type="range" min="0" max="255" step="51" value="${(st.mix || [0, 0, 0])[k]}" data-ch="${k}" aria-label="${c}"></label>`).join("")}
   <div class="row"><button class="btn t sm" id="mxGo">${U.check}</button></div><div class="fb ${st.bonus.mix ? "show ok" : ""}" id="mxFb">${st.bonus.mix ? "✅ +20 🪙" : ""}</div></div>`; }
function bonusHTML(){
  return `<div class="bonus"><h2>⚡ ${K("Бонус тапсырмалар", "Бонусные задания")} <small>+20 🪙</small></h2><div class="bgrid">
  <div class="bcard ${st.bonus.t ? "won" : ""}"><h3>🔎 ${TERMQ ? K("Сабақтың термині", "Термин урока") : K("Ақыл-ой есебі", "Задача на смекалку")}</h3>${pzHTML("b1", B1, st.bonus.t)}</div>
  ${B2KIND === "px" ? pxCard() : B2KIND === "mix" ? mixCard() : `<div class="bcard ${st.bonus.q ? "won" : ""}"><h3>🧠 ${K("Тақырып бойынша есеп", "Задача по теме")}</h3>${pzHTML("b2", BONUSQ, st.bonus.q)}</div>`}
  </div></div>`;
}
function bindBonus(){
  const win = k => { if (!st.bonus[k]) { st.bonus[k] = 1; confetti(); } save(); };
  pzBind("b1", B1, () => win("t"));
  if (B2KIND === "q") pzBind("b2", BONUSQ, () => win("q"));
  if (B2KIND === "mix") {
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
  }
  if (B2KIND !== "px") return;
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

/* ============ 7½. ДӘПТЕРМЕН ЖҰМЫС: тапсырмалар дәптері ============ */
const NB_SVG = '<svg viewBox="0 0 74 60" aria-hidden="true"><rect x="6" y="6" width="30" height="46" rx="4" fill="#fff"/><rect x="38" y="6" width="30" height="46" rx="4" fill="#fff"/><path d="M12 16h18M12 24h18M12 32h14M44 16h18M44 24h18M44 32h12" stroke="#9fb4e6" stroke-width="2.5" stroke-linecap="round"/><rect x="35" y="4" width="4" height="50" rx="2" fill="#1b1e3a" opacity=".25"/><g transform="rotate(35 58 40)"><rect x="54" y="18" width="8" height="34" rx="2" fill="#ffd43b"/><path d="M54 52l4 8 4-8z" fill="#f4c095"/><rect x="54" y="16" width="8" height="5" rx="1" fill="#ff8787"/></g></svg>';
const nbNorm = v => String(v == null ? "" : v).toLocaleLowerCase(KK ? "kk" : "ru").replace(/ё/g, "е").replace(/[«»"'“”.,;:!?()\[\]]/g, " ").replace(/\s*([+→=×%°/−-])\s*/g, "$1").replace(/\s+/g, " ").trim();
function nbLev(a, b){ if (Math.abs(a.length - b.length) > 3) return 9; const m = Array.from({length: b.length + 1}, (_, j) => j); for (let i = 1; i <= a.length; i++) { let p = m[0]; m[0] = i; for (let j = 1; j <= b.length; j++) { const t = m[j]; m[j] = Math.min(m[j] + 1, m[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return m[b.length]; }
/* нұсқалар: «ОЗУ (жедел жад)» → ОЗУ (жедел жад) | ОЗУ | жедел жад */
const nbAlts = s => { s = String(s || ""); const r = [s], m = s.match(/^([^(]+)\(([^)]+)\)/); if (m) r.push(m[1], m[2]); if (/\s\/\s|\s—\s/.test(s)) r.push(...s.split(/\s\/\s|\s—\s/)); return [...new Set(r.map(nbNorm).filter(Boolean))]; };
const nbHit = (v, alts) => { const n = nbNorm(v); if (!n) return false; const nw = " " + n + " "; return alts.some(a => nw.includes(" " + a + " ") || (/[^\p{L}\d ]/u.test(a) && n.includes(a)) || (a.length >= 5 && nbLev(n, a) <= Math.floor(a.length / 6))); };
const NBI = (() => {
  const it = [], ic = TOPIC.ic && TOPIC.ic.length ? TOPIC.ic : ["✏️"];
  const th = (D.theory || []).filter(t => t && t[0] && t[1] && String(t[0]).length <= 40 && !nbNorm(t[1]).includes(nbNorm(t[0])));
  const bank = [...new Set((D.theory || []).map(t => String(t && t[0] || "")).filter(x => x && x.length <= 40))].sort((x, y) => (x.length * 7 + x.charCodeAt(0)) % 5 - (y.length * 7 + y.charCodeAt(0)) % 5);
  th.slice(0, 2).forEach(t => it.push({kind: "write", t: K("Анықтамаға сәйкес терминді жаз:", "Запиши термин по определению:") + " «" + t[1] + "»", ans: nbAlts(t[0]), sample: t[0], bank}));
  const mt = (D.match || []).filter(m => m && m[0] && m[1] && String(m[1]).length <= 40).slice(0, 4);
  if (mt.length >= 2) it.push({kind: "table", t: K("Кестені толтыр: әр мысалға сәйкес ұғымды жаз.", "Заполни таблицу: к каждому примеру запиши подходящее понятие."), cols: [K("Мысал", "Пример"), K("Ұғым", "Понятие")], rows: mt.map(m => [String(m[0]), String(m[1])]), sample: mt.map(m => m[1]).join(", "), bank: [...new Set(mt.map(m => String(m[1])))].reverse()});
  const qz = (D.quiz || []).filter(q => q && q[1] && q[1][q[2]] != null && String(q[1][q[2]]).length <= 30 && nbNorm(q[1][q[2]]).length > 0 && String(q[0]).length <= 120 && !/^[\d\s+−\-×÷=*\/().,?xх]+$/i.test(String(q[0])));
  const q = qz[qz.length - 1];
  if (q) it.push({kind: "write", t: K("Сұраққа жазбаша жауап бер:", "Ответь письменно:") + " " + q[0], ans: nbAlts(q[1][q[2]]), sample: String(q[1][q[2]])});
  it.push({kind: "draw", t: K("Тақырып бойынша сурет немесе сызба сал:", "Нарисуй рисунок или схему по теме:") + " «" + (D.simtitle || D.title) + "»"});
  it.push({kind: "write", lines: 2, min: 12, t: K("Бүгін сабақта не үйрендің? 1–2 сөйлем жаз.", "Что нового ты узнал(а) на уроке? Напиши 1–2 предложения.")});
  return it.map((x, k) => Object.assign(x, {pic: ic[k % ic.length]}));
})();
const NBD = k => "l5nbd:" + D.id + ":" + k;
const nbDate = () => { const d = new Date(), m = d.getMonth(); return KK ? `${d.getDate()} ${["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"][m]}` : `${d.getDate()} ${["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"][m]}`; };
const NBPENS = ["#1b1e3a", "#e03131", "#1c7ed6", "#2b9a3e", "#f59f00", "#7950f2"];
RENDER.nb = () => {
  const v = st.nbv = st.nbv || {}, s = st.nbst = st.nbst || {};
  const card = (it, k) => {
    const val = v[k]; let a = "";
    if (it.kind === "write") a = (it.lines || 1) > 1 ? `<textarea rows="${it.lines}" data-nk="${k}" placeholder="${K("Осында жаз…", "Пиши здесь…")}" spellcheck="false">${esc(val || "")}</textarea>` : `<input class="ln" data-nk="${k}" placeholder="${K("Осында жаз…", "Пиши здесь…")}" autocomplete="off" spellcheck="false" value="${esc(val || "")}">`;
    else if (it.kind === "table") { const vals = Array.isArray(val) ? val : []; a = `<div class="scroll"><table><thead><tr>${it.cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${it.rows.map((r, i) => `<tr><td><input value="${esc(r[0])}" readonly class="fx"></td><td><input data-nk="${k}" data-r="${i}" value="${esc(vals[i] || "")}" autocomplete="off" spellcheck="false"></td></tr>`).join("")}</tbody></table></div>`; }
    else a = `<div class="pad" data-nk="${k}"><canvas></canvas></div><div class="pens">${NBPENS.map((c, i) => `<button type="button" data-c="${c}" style="background:${c}" class="${i ? "" : "on"}" aria-label="${c}"></button>`).join("")}<button type="button" class="er" data-c="er">🧽 ${K("Өшіргіш", "Ластик")}</button><button type="button" class="er" data-c="clr">✕ ${K("Тазалау", "Очистить")}</button></div>`;
    return `<div class="nbq ${s[k] || ""}" data-k="${k}"><div class="pic"><i>${k + 1}</i>${esc(it.pic)}</div><div class="q">${esc(it.t)}${it.bank && it.bank.length > 1 ? `<span class="wb">${K("Сөздер:", "Слова для ответа:")} ${it.bank.map(w => `<i>${esc(w)}</i>`).join("")}</span>` : ""}</div><div class="a">${a}<p class="hint" hidden></p>${it.sample ? `<p class="smp tonly">${K("Үлгі жауап:", "Образец ответа:")} ${esc(it.sample)}</p>` : ""}</div></div>`;
  };
  return teachBox("nb") + bot(K("Енді дәптермен жұмыс! Жауапты пернетақтамен жаз, суретті тінтуірмен немесе саусақпен сал. Соңында «Дәптерді тексеру» бас.", "Теперь работа в тетради! Пиши ответ на клавиатуре, рисуй мышью или пальцем. В конце нажми «Проверить тетрадь».")) +
  `<div class="nbbar"><b id="nbCnt"></b><div class="bar2"><i id="nbBar"></i></div></div>
  <div class="nbk"><div class="cover">${NB_SVG}<div><b>${K("Электронды дәптер", "Электронная тетрадь")}</b><span>${esc(D.subj)} · ${esc(D.grade)} · №${esc(D.nr)}</span></div></div>
  <div class="pg"><p class="nbh">${nbDate()}. ${K("Сынып жұмысы.", "Классная работа.")}<br>${K("Тақырып:", "Тема:")} «${esc(D.title)}»</p>
  <div id="nbl">${NBI.map(card).join("")}</div>
  <div class="row nbrow"><button class="btn o" id="nbCk">✓ ${K("Дәптерді тексеру", "Проверить тетрадь")}</button>${typeof liveSend() === "function" ? `<button class="btn w" id="nbSend2">📤 ${K("Мұғалімге жіберу", "Отправить учителю")}</button>` : `<button class="btn w" id="nbDl2">💾 ${K("Суретін сақтау", "Сохранить картинкой")}</button>`}<button class="btn w" id="nbFree">📓 ${K("Таза бет", "Чистая страница")}</button></div>
  <p class="fb" id="nbFb" aria-live="polite"></p></div></div>` + navBtns();
};
function nbCheckOne(it, k){
  const v = (st.nbv || {})[k];
  if (it.kind === "write") { const n = nbNorm(v); if (!n) return [false, ""]; if (it.ans) return [nbHit(v, it.ans), n]; return [n.length >= (it.min || 2), n]; }
  if (it.kind === "table") { const vals = Array.isArray(v) ? v : []; const res = it.rows.map((r, i) => nbHit(vals[i], nbAlts(r[1]))); return [res.every(Boolean), vals.join(""), res]; }
  let has = false; try { has = !!localStorage.getItem(NBD(k)); } catch (e) {} return [has, has ? "1" : ""];
}
function nbUpd(){
  const s = st.nbst || {}, done = NBI.filter((_, k) => s[k] === "ok").length;
  const c = $("#nbCnt"); if (!c) return;
  c.textContent = `${K("Дәптердегі тапсырмалар", "Задания в тетради")}: ${done} / ${NBI.length}`; $("#nbBar").style.width = (done / NBI.length * 100) + "%";
}
function nbImage(){
  const W = 1000, pad = 28, cv = document.createElement("canvas"), g = cv.getContext("2d");
  const wrap = (t, w, font) => { g.font = font; const out = []; String(t || "").split("\n").forEach(par => { let line = ""; par.split(" ").forEach(word => { const tryL = line ? line + " " + word : word; if (g.measureText(tryL).width > w && line) { out.push(line); line = word; } else line = tryL; }); out.push(line); }); return out; };
  const Fq = "bold 22px Nunito, Arial, sans-serif", Fa = "24px 'Comic Sans MS', 'Segoe Print', Nunito, sans-serif";
  const blocks = NBI.map((it, k) => {
    const v = (st.nbv || {})[k], q = wrap(`${k + 1}. ${it.t}`, W - pad * 2 - 40, Fq); let h = q.length * 30 + 16, ans = [], img = null;
    if (it.kind === "write") { ans = wrap(v || "—", W - pad * 2 - 20, Fa); h += ans.length * 34; }
    else if (it.kind === "table") { h += it.rows.length * 40 + 44; }
    else { try { img = localStorage.getItem(NBD(k)); } catch (e) {} h += 300; }
    return {it, k, q, ans, img, h: h + 20};
  });
  const head = 120; cv.width = W; cv.height = head + blocks.reduce((a, b) => a + b.h, 0) + 20;
  g.fillStyle = "#fffdf7"; g.fillRect(0, 0, W, cv.height);
  g.strokeStyle = "#d8e6fb"; g.lineWidth = 1; for (let y = 0; y < cv.height; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.strokeStyle = "#f3a6a6"; g.lineWidth = 2; g.beginPath(); g.moveTo(18, 0); g.lineTo(18, cv.height); g.stroke();
  g.fillStyle = "#1b1e3a"; g.font = "bold 26px Nunito, Arial, sans-serif"; g.fillText(`${st.name || ""}${st.cls ? " · " + st.cls : ""}`, pad + 10, 40);
  g.font = "20px Nunito, Arial, sans-serif"; g.fillText(`${nbDate()} · ${D.subj} · №${D.nr}`, pad + 10, 72); g.font = "bold 22px Nunito, Arial, sans-serif"; g.fillText(`«${String(D.title).slice(0, 70)}»`, pad + 10, 102);
  let y = head; const s = st.nbst || {}, loads = [];
  blocks.forEach(b => {
    g.fillStyle = s[b.k] === "ok" ? "#f3fbf5" : s[b.k] === "bad" ? "#fff5f5" : "#ffffff"; g.strokeStyle = s[b.k] === "ok" ? "#2b9a3e" : s[b.k] === "bad" ? "#e03131" : "#e9e4d6"; g.lineWidth = 2;
    g.beginPath(); if (g.roundRect) g.roundRect(pad, y, W - pad * 2, b.h - 10, 12); else g.rect(pad, y, W - pad * 2, b.h - 10); g.fill(); g.stroke();
    let yy = y + 30; g.fillStyle = "#1b1e3a"; g.font = Fq; b.q.forEach(l => { g.fillText(l, pad + 14, yy); yy += 30; });
    if (s[b.k]) { g.font = "bold 26px Nunito, Arial, sans-serif"; g.fillStyle = s[b.k] === "ok" ? "#2b9a3e" : "#e03131"; g.fillText(s[b.k] === "ok" ? "✓" : "✗", W - pad - 36, y + 32); }
    yy += 6;
    if (b.it.kind === "write") { g.fillStyle = "#1c3d8f"; g.font = Fa; b.ans.forEach(l => { g.fillText(l, pad + 20, yy + 4); yy += 34; }); }
    else if (b.it.kind === "table") { const vals = Array.isArray((st.nbv || {})[b.k]) ? st.nbv[b.k] : [], cw = (W - pad * 2 - 40) / 2; g.strokeStyle = "#c9cede"; g.lineWidth = 1.5;
      [b.it.cols].concat(b.it.rows.map((r, i) => [r[0], vals[i] || ""])).forEach((row, i) => { row.forEach((c, j) => { const x = pad + 20 + j * cw; g.strokeRect(x, yy - 4, cw, 40); g.fillStyle = i === 0 || j === 0 ? "#1b1e3a" : "#1c3d8f"; g.font = i === 0 ? "bold 18px Nunito, Arial" : j === 0 ? "bold 19px Nunito, Arial" : "20px 'Comic Sans MS', Nunito"; g.fillText(String(c).slice(0, 38), x + 8, yy + 22); }); yy += 40; }); }
    else if (b.img) { const im = new Image(), x0 = pad + 20, y0 = yy; loads.push(new Promise(r => { im.onload = () => { const sc = Math.min((W - pad * 2 - 40) / im.width, 280 / im.height); g.fillStyle = "#fff"; g.fillRect(x0, y0, im.width * sc, im.height * sc); g.drawImage(im, x0, y0, im.width * sc, im.height * sc); r(); }; im.onerror = r; im.src = b.img; setTimeout(r, 1500); })); }
    else { g.fillStyle = "#8a90b8"; g.font = Fa; g.fillText("—", pad + 20, yy + 4); }
    y += b.h;
  });
  return Promise.all(loads).then(() => { let q = 0.82, sc = 1, out = cv.toDataURL("image/jpeg", q);
    while (out.length > 880000 && q > 0.35) { q -= 0.12; if (q < 0.5 && sc === 1) { sc = 0.7; const c2 = document.createElement("canvas"); c2.width = W * sc; c2.height = cv.height * sc; c2.getContext("2d").drawImage(cv, 0, 0, c2.width, c2.height); out = c2.toDataURL("image/jpeg", q); continue; } out = cv.toDataURL("image/jpeg", q); }
    return out; });
}
function nbText(){ return NBI.map((it, k) => { const v = (st.nbv || {})[k], s = (st.nbst || {})[k]; const a = it.kind === "write" ? (v || "—") : it.kind === "table" ? it.rows.map((r, i) => `${r[0]} — ${(Array.isArray(v) ? v[i] : "") || "…"}`).join("; ") : (v ? K("сурет салынды", "рисунок есть") : "—"); return `${k + 1}) ${s === "ok" ? "✓" : s === "bad" ? "✗" : "·"} ${a}`; }).join("\n"); }
BIND.nb = () => {
  const v = st.nbv = st.nbv || {}, s = st.nbst = st.nbst || {}, box = $("#nbl");
  const card = k => box.querySelector(`.nbq[data-k="${k}"]`);
  const touch = k => { delete s[k]; const c = card(k); c.className = "nbq"; c.querySelector(".hint").hidden = true; save(); nbUpd(); };
  $$("textarea[data-nk],input.ln[data-nk]", box).forEach(x => x.addEventListener("input", () => { v[x.dataset.nk] = x.value; touch(x.dataset.nk); }));
  $$("td input[data-nk]", box).forEach(x => x.addEventListener("input", () => { const k = x.dataset.nk, a = Array.isArray(v[k]) ? v[k] : []; a[+x.dataset.r] = x.value; v[k] = a; x.classList.remove("ok", "bad"); touch(k); }));
  $$(".pad", box).forEach(pd => {
    const k = pd.dataset.nk, cv = pd.querySelector("canvas"); let col = NBPENS[0], er = false, down = false, last = null, ctx = null;
    const fit = () => { const r = pd.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; let old = null; try { old = localStorage.getItem(NBD(k)); } catch (e) {}
      cv.width = Math.max(1, Math.round((r.width || 600) * dpr)); cv.height = Math.max(1, Math.round((r.height || 230) * dpr)); ctx = cv.getContext("2d"); if (ctx.scale) ctx.scale(dpr, dpr); ctx.lineCap = ctx.lineJoin = "round";
      if (old) { const im = new Image(); im.onload = () => ctx.drawImage(im, 0, 0, r.width || 600, r.height || 230); im.src = old; } };
    fit(); if (window.ResizeObserver) new ResizeObserver(() => { if (!down) fit(); }).observe(pd);
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener("pointerdown", e => { down = true; last = pos(e); try { cv.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); });
    cv.addEventListener("pointermove", e => { if (!down) return; const p2 = pos(e); ctx.globalCompositeOperation = er ? "destination-out" : "source-over"; ctx.strokeStyle = col; ctx.lineWidth = er ? 22 : 4; ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke(); last = p2; });
    const end = () => { if (!down) return; down = false; try { localStorage.setItem(NBD(k), cv.toDataURL("image/png")); } catch (e) {} v[k] = 1; touch(k); };
    cv.addEventListener("pointerup", end); cv.addEventListener("pointerleave", end); cv.addEventListener("pointercancel", end);
    $$(".pens button", pd.parentNode).forEach(b => b.addEventListener("click", () => {
      if (b.dataset.c === "clr") { ctx.clearRect(0, 0, cv.width, cv.height); try { localStorage.removeItem(NBD(k)); } catch (e) {} delete v[k]; touch(k); return; }
      er = b.dataset.c === "er"; if (!er) col = b.dataset.c; $$(".pens button", pd.parentNode).forEach(x => x.classList.toggle("on", x === b && b.dataset.c !== "clr")); }));
    pd.__draw = () => { down = true; ctx.strokeStyle = "#e03131"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(30, 40); ctx.lineTo(160, 120); ctx.stroke(); end(); };
  });
  $("#nbCk").onclick = () => {
    let all = true;
    NBI.forEach((it, k) => { const [ok, has, cells] = nbCheckOne(it, k), c = card(k), h = c.querySelector(".hint");
      s[k] = ok ? "ok" : "bad"; c.className = "nbq " + s[k];
      if (cells) $$("td input[data-nk]", c).forEach((x, i) => { x.classList.toggle("ok", !!cells[i]); x.classList.toggle("bad", !cells[i]); });
      let hint = ""; if (!ok) { if (!has) hint = K("Әлі бос.", "Пока пусто."); else if (it.kind === "write" && it.ans) { const f = String(it.sample || ""); hint = K("Тағы ойлан. Кеңес:", "Подумай ещё. Подсказка:") + " " + (f.length > 3 ? f.slice(0, Math.min(3, Math.ceil(f.length / 3))) + "…" : "…"); } else if (it.kind === "table") hint = K("Қызыл ұяшықтарды түзет.", "Исправь красные клетки."); else hint = K("Тағы бір-екі сөз қос.", "Добавь ещё пару слов."); }
      h.hidden = ok; h.textContent = hint; all = all && ok; });
    save(); nbUpd(); const f = $("#nbFb");
    if (all) { f.className = "fb show ok"; f.textContent = K("Дәптердегі жұмыс орындалды! Жарайсың!", "Работа в тетради выполнена! Молодец!"); markDone("nb"); confetti(); sfx.ok(); }
    else { f.className = "fb show no"; f.textContent = K("Кейбір тапсырмаларды түзет: қызыл жиекті қара.", "Исправь некоторые задания: смотри красную рамку."); sfx.no(); }
  };
  const sendB = $("#nbSend2");
  if (sendB) sendB.onclick = () => { const f = $("#nbFb"), m = (t, ok) => { f.className = "fb show " + (ok ? "ok" : "no"); f.textContent = t; };
    m(K("Жіберілуде…", "Отправляю…"), true); sendB.disabled = true;
    nbImage().then(img => { const fn = liveSend(); if (!fn) throw new Error("no"); return fn({img, txt: nbText(), pg: 1}); })
      .then(() => m(K("Дәптер мұғалімге жіберілді ✅", "Тетрадь отправлена учителю ✅"), true), () => m(K("Жіберілмеді. Қайта басып көр.", "Не отправилось. Нажми ещё раз."), false))
      .then(() => { sendB.disabled = false; }); };
  const dl = $("#nbDl2");
  if (dl) dl.onclick = () => nbImage().then(img => { const a = document.createElement("a"); a.href = img; a.download = `${D.id}-${K("dapter", "tetrad")}.jpg`; document.body.appendChild(a); a.click(); a.remove(); });
  $("#nbFree").onclick = openNB;
  box.__solve = () => { NBI.forEach((it, k) => { const c = card(k);
      if (it.kind === "write") { const x = c.querySelector("[data-nk]"); x.value = it.sample || K("Бүгін мен жаңа нәрсе үйрендім, бәрі түсінікті болды.", "Сегодня я узнал(а) много нового, всё понятно."); x.dispatchEvent(new Event("input")); }
      else if (it.kind === "table") $$("td input[data-nk]", c).forEach((x, i) => { x.value = it.rows[i][1]; x.dispatchEvent(new Event("input")); });
      else c.querySelector(".pad").__draw(); }); $("#nbCk").click(); return NBI.every((_, k) => s[k] === "ok"); };
  nbUpd();
};

/* ============ ПРАКТИЧЕСКАЯ РАБОТА (повторный урок темы) ============ */
RENDER.prac = () => {
  const P = PRAC, a = st.pra || {}, ck = st.prc || {};
  return teachBox("prac") + bot(K("Бүгін — практикум! Қадамдарды ретімен орында, нәтижені жаз, соңында өзіңді тексер.", "Сегодня практикум! Выполняй шаги по порядку, записывай результат, а в конце проверь себя.")) + `
<div class="prc">
 <div class="prch"><span class="prci">🛠️</span><div><small>${K("Практикалық жұмыс", "Практическая работа")} · ${K("жұппен", "в парах")}</small><h2>${esc(P.task)}</h2>
 <span class="chip">💻 ${esc(P.tool)}</span> <span class="chip">🎯 ${K("Нәтиже", "Результат")}: ${esc(P.res)}</span></div></div>
 <div class="nbbar prbar"><span id="prCnt">0 / ${P.steps.length}</span><i><b id="prBar"></b></i></div>
 <ol class="prs" id="prs">${P.steps.map((s, i) => `<li class="pst" data-ps="${i}"><span class="pn">${i + 1}</span><div class="pb"><p>${esc(s[0])}</p>${s[1] ? `<label class="pq">${esc(s[1])}<textarea rows="2" data-pa="${i}" placeholder="${K("Осында жаз…", "Напиши здесь…")}">${esc(a[i] || "")}</textarea></label>` : ""}
  <label class="pdone"><input type="checkbox" data-pc="${i}" ${ck["s" + i] ? "checked" : ""}> ${K("Орындадым", "Сделано")}</label></div></li>`).join("")}</ol>
 <div class="prk"><b>✅ ${K("Өзіңді тексер", "Проверь себя")}</b>${P.crit.map((c, i) => `<label><input type="checkbox" data-pkc="${i}" ${ck["k" + i] ? "checked" : ""}> ${esc(c)}</label>`).join("")}</div>
 <div class="prb"><b>⭐ ${K("Бонус тапсырма", "Задание со звёздочкой")}</b><p>${esc(P.bonus)}</p><label><input type="checkbox" data-pb ${ck.b ? "checked" : ""}> ${K("Бонусты орындадым", "Сделал(а) бонус")}</label></div>
 <div class="smp tonly"><b>👩‍🏫 ${K("Тапсыратын нәтиже", "Что сдают")}:</b> ${esc(P.res)}</div>
 <div class="row"><button class="btn o" id="prGo">📤 ${K("Жұмысты тапсыру", "Сдать работу")}</button></div>
 <div class="fb" id="prFb"></div>
</div>` + navBtns();
};
function prUpd(){
  const P = PRAC, ck = st.prc || {}, a = st.pra || {};
  let n = 0;
  P.steps.forEach((s, i) => { const ok = !!ck["s" + i] && (!s[1] || String(a[i] || "").trim().length >= 2); const li = $(`[data-ps="${i}"]`); if (li) li.classList.toggle("ok", ok); if (ok) n++; });
  const c = $("#prCnt"), b = $("#prBar"); if (c) c.textContent = `${n} / ${P.steps.length}`; if (b) b.style.width = (n / P.steps.length * 100) + "%";
  return n;
}
BIND.prac = () => {
  const P = PRAC, box = $(".prc"); st.prc = st.prc || {}; st.pra = st.pra || {};
  $$("[data-pa]").forEach(t => t.oninput = () => { st.pra[t.dataset.pa] = t.value.slice(0, 600); save(); prUpd(); });
  $$("[data-pc]").forEach(x => x.onchange = () => { st.prc["s" + x.dataset.pc] = x.checked ? 1 : 0; save(); if (x.checked) sfx.ok && sfx.ok(); prUpd(); });
  $$("[data-pkc]").forEach(x => x.onchange = () => { st.prc["k" + x.dataset.pkc] = x.checked ? 1 : 0; save(); });
  const pb = $("[data-pb]"); pb.onchange = () => { st.prc.b = pb.checked ? 1 : 0; if (pb.checked) st.bonus.prac = 1; else delete st.bonus.prac; save(); };
  prUpd();
  $("#prGo").onclick = () => {
    const n = prUpd(), fb = $("#prFb");
    const miss = P.steps.map((s, i) => i).filter(i => !$(`[data-ps="${i}"]`).classList.contains("ok"));
    const kc = P.crit.filter((c, i) => !st.prc["k" + i]).length;
    if (miss.length) { fb.className = "fb show no"; fb.innerHTML = K(`Әлі орындалмаған қадамдар: ${miss.map(i => i + 1).join(", ")}. Қадамды орындап, сұраққа жауап жаз да «Орындадым» белгіле.`, `Ещё не готовы шаги: ${miss.map(i => i + 1).join(", ")}. Выполни шаг, ответь на вопрос и отметь «Сделано».`); sfx.no(); const el = $(`[data-ps="${miss[0]}"]`); el && el.scrollIntoView && el.scrollIntoView({behavior: "smooth", block: "center"}); return; }
    if (kc) { fb.className = "fb show no"; fb.innerHTML = K("Енді өзіңді тексер: барлық критерийлерді белгіле. Бірі орындалмаса — түзетіп ал.", "Теперь проверь себя: отметь все критерии. Если что-то не так — исправь."); return; }
    st.pracOk = 1; save(); markDone("prac"); confetti(); sfx.ok && sfx.ok();
    fb.className = "fb show ok"; fb.innerHTML = K(`Тамаша! Жұмыс тапсырылды: ${n} қадам. Нәтижеңді мұғалімге көрсет.`, `Отлично! Работа сдана: ${n} шагов. Покажи результат учителю.`);
  };
  box.__solve = () => { P.steps.forEach((s, i) => { st.prc["s" + i] = 1; if (s[1]) st.pra[i] = "готово"; }); P.crit.forEach((c, i) => st.prc["k" + i] = 1); save(); go(CUR); $("#prGo").click(); return !!st.pracOk; };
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
  const lines = [`${K("Тренажёр", "Тренажёр")}: ${nM}/${D.missions.length} (★ ${Object.values(st.stars).reduce((a, b) => a + b, 0)})`, `${K("Топтық тапсырмалар", "Групповые задания")}: ${nT}/${D.tasks.length}`, ...(PRAC ? [`${K("Практикалық жұмыс", "Практическая работа")}: ${st.pracOk ? K("тапсырылды", "сдана") : "—"}`] : []), `${K("Сұрыптау", "Разминка")}: ${wSort || (st.sortOk ? D.match.length : 0)}/${D.match.length}`, `${K("Тест", "Тест")}: ${st.quiz != null ? st.quiz : "—"}/${D.quiz.length}`, `${K("Бонус", "Бонус")}: ${Object.keys(st.bonus).length}/2`, `${K("Тиындар", "Монеты")}: ${coins()} 🪙`, `${K("Өзін бағалау", "Самооценка")}: ${st.light != null ? LIGHT[st.light][1] : "—"}`, `${K("Уақыты", "Время")}: ${Math.max(1, Math.round((Date.now() - T0) / 60000))} ${U.min}`];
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
 <div id="gamesBox"></div>
 <h2 style="margin-top:22px">📚 ${K("Дереккөздер", "Источники")}</h2>
 <ol class="src">
  <li>${SRC[D.part] || SRC.inf}</li>
  <li>${K(`Мұғалімнің 2026–2027 оқу жылына арналған күнтізбелік-тақырыптық жоспары: ${esc(D.subj)}, ${esc(D.grade)}.`, `Календарно-тематический план учителя на 2026–2027 учебный год: ${esc(D.subj)}, ${esc(D.grade)}.`)}</li>
 </ol>
 <div class="fb show hint">${K("Барлық суреттер мен дыбыстар код арқылы жасалған. Сабақ кез келген браузерде жұмыс істейді.", "Все рисунки и звуки созданы программно. Урок работает в любом браузере.")}</div>` + navBtns();

/* игры учителя по теме урока (games.js рядом с уроком) */
function fillGames(){ const box = $("#gamesBox"); if (!box || !window.gamesFor) return; const G = window.gamesFor(D.id), W = window.blockFor ? window.blockFor(D.id) : null; if (!G.length && !W) { box.innerHTML = ""; return; }
  const wc = W ? `<a class="lcard" style="display:block;text-decoration:none;color:inherit;border:3px solid var(--acc,#ffc21a)" href="${esc(W.url)}" target="_blank" rel="noopener noreferrer"><h3>${W.ic} ${K("Ойын-қайталау", "Игра-повторение")}: ${esc(KK ? W.kk : W.ru)}</h3><p>${K("Бүгінгі тақырыпты блок әлемінде тағы бір рет өт →", "Пройди сегодняшнюю тему ещё раз в блочном мире →")}</p></a>` : "";
  box.innerHTML = `<h2 style="margin-top:22px">🎮 ${K("Тақырып бойынша ойындар", "Игры по теме урока")}</h2><div class="lgrid">${wc}${G.map(g => `<a class="lcard" style="display:block;text-decoration:none;color:inherit" href="${esc(window.gameUrl(g))}" target="_blank" rel="noopener noreferrer"><h3>${g.ic} ${esc(KK ? g.kk : g.ru)}</h3><p>${K("Ойынды жаңа бетте ашу →", "Открыть игру в новой вкладке →")}</p></a>`).join("")}</div>`; }
BIND.home = fillGames;
(() => { if (window.gamesFor) return; const sc = document.createElement("script"); sc.src = "games.js"; sc.onload = fillGames; document.head.appendChild(sc); })();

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
 ${window.L5ALT ? `<button class="ic lgb" id="lgBtn" title="${K("Орысша", "Қазақша")}">🌐 ${K("Рус", "Қаз")}</button>` : ""}
</div><nav class="rail" id="rail"></nav><main id="main"></main>`);
document.body.appendChild(PARK);
document.addEventListener("click", e => {
  const t = e.target.closest(".term"); if (t) { e.stopPropagation(); showPop(t); return; }
  if (!e.target.closest(".pop") && e.target.id !== "gloBtn") hidePop();
  const g = e.target.closest("[data-go]"); if (g) { sfx.click(); go(+g.dataset.go); return; }
  const s = e.target.closest("[data-say]"); if (s) speak(s.parentElement.textContent.replace("🔊", ""));
});
if (window.L5ALT) $("#lgBtn").onclick = () => { const l = window.L5ALT.lang; try { localStorage.setItem("l5:lang", l); } catch (e) {} try { if (parent !== window) parent.postMessage({l5lang: l}, "*"); } catch (e) {} setTimeout(() => location.reload(), 60); };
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
window.__l5 = {go, openLevel, get LV(){ return LV; }, st, won, STAGES};
window.__mis = {get MIS(){ return MIS(); }, get md(){ return st.stars; }, go: i => { const pi = STAGES.findIndex(x => x.id === "play"); if (CUR !== pi) go(pi); openLevel(i); }};
if (liveHook()) { const hb = $("#helpBtn"); hb.hidden = false; hb.classList.toggle("on", !!st.help); hb.onclick = () => { st.help = !st.help; hb.classList.toggle("on", st.help); save(); sfx.click(); }; }
$("#petChip").onclick = petPicker; $("#nbBtn").onclick = () => go(STAGES.findIndex(x => x.id === "nb"));
document.addEventListener("keydown", e => { if (e.key === "Escape") { const o = $(".ov"); if (o) o.remove(); } });
refreshPets(); updBat(); updCoins(); go(st.cur || 0);
})();
