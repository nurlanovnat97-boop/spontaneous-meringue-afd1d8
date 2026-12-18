/* СОР / СОЧ / промежуточное оценивание: показ заданий ученику, проверка, ключ для учителя, отчёт.
   window.AS = { render, grade, keyHtml, sheetHtml, reportHtml, L } */
(function(){
"use strict";
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const UI = {
 ru:{task:"Задание",pt:"б.",pts:"балл.",done:"Отвечено",of:"из",submit:"Сдать работу",sure:"Сдать работу? Потом изменить ответы будет нельзя.",
  pick:"— выбери —",up:"Выше",down:"Ниже",answer:"Ответ",write:"Напиши ответ здесь",sent:"Работа сдана. Можно закрыть страницу.",time:"Время",min:"мин",max:"Максимальный балл",
  subj:"Предмет",grade:"Класс",sec:"Раздел",goals:"Цели обучения",crit:"Критерии оценивания",lv:"Уровень мыслительных навыков",desc:"Дескриптор",goal:"Цель",
  key:"Ответ",total:"Итого",name:"Фамилия, имя",date:"Дата",teacher:"Учитель",hint:"Ориентир ответа",student:"Ученик",pct:"%",
  rep:"Отчёт по результатам",high:"высокий",mid:"средний",low:"низкий",level:"Уровень",cnt:"Количество учеников",avg:"Средний результат",
  hard:"Задания, вызвавшие затруднения (меньше 50% баллов)",none:"нет",notdone:"не сдал",nocheck:"Открытые задания проверены не у всех: вместо баллов стоит «—».",
  lvl:"Уровни: высокий 85–100%, средний 40–84%, низкий 0–39%",ana:"Анализ по заданиям",mx:"Макс.",avgp:"Средний балл",task_pct:"Выполнение заданий классом",sign:"Подпись учителя",school:"Школа",wrote:"Писали"},
 kk:{task:"Тапсырма",pt:"б.",pts:"балл",done:"Жауап берілді",of:"/",submit:"Жұмысты тапсыру",sure:"Жұмысты тапсырасың ба? Кейін жауапты өзгерту мүмкін болмайды.",
  pick:"— таңда —",up:"Жоғары",down:"Төмен",answer:"Жауап",write:"Жауабыңды осында жаз",sent:"Жұмыс тапсырылды. Бетті жабуға болады.",time:"Уақыты",min:"мин",max:"Ең жоғары балл",
  subj:"Пән",grade:"Сынып",sec:"Бөлім",goals:"Оқу мақсаттары",crit:"Бағалау критерийлері",lv:"Ойлау дағдыларының деңгейі",desc:"Дескриптор",goal:"Мақсат",
  key:"Жауабы",total:"Барлығы",name:"Аты-жөні",date:"Күні",teacher:"Мұғалім",hint:"Жауап бағдары",student:"Оқушы",pct:"%",
  rep:"Нәтижелері бойынша есеп",high:"жоғары",mid:"орта",low:"төмен",level:"Деңгей",cnt:"Оқушылар саны",avg:"Орташа нәтиже",
  hard:"Қиындық туғызған тапсырмалар (50%-дан аз балл)",none:"жоқ",notdone:"тапсырмады",nocheck:"Ашық тапсырмалар барлығында тексерілмеген: балл орнында «—».",
  lvl:"Деңгейлер: жоғары 85–100%, орта 40–84%, төмен 0–39%",ana:"Тапсырмалар бойынша талдау",mx:"Макс.",avgp:"Орташа балл",task_pct:"Тапсырмалардың сынып бойынша орындалуы",sign:"Мұғалімнің қолы",school:"Мектеп",wrote:"Жазғандар"}
};
const L = q => UI[(q && q.lang) === "kk" ? "kk" : "ru"];

// детерминированное перемешивание (своё для каждого ученика)
function hash(s){let h=1779033703^s.length;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),3432918353);h=h<<13|h>>>19}return h>>>0}
function rng(seed){let a=hash(String(seed));return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function perm(seed,n){const r=rng(seed),p=[...Array(n).keys()];for(let i=n-1;i>0;i--){const j=Math.floor(r()*(i+1));[p[i],p[j]]=[p[j],p[i]]}return p}

function pointsOf(task){return task.pts}
function norm(s){return String(s==null?"":s).trim().toLowerCase().replace(/ё/g,"е").replace(/,/g,".").replace(/\s+/g," ").replace(/[«»"'.]+$/,"")}

// Проверка. ans: {t1:..., t2:...}. Возвращает баллы по заданиям (null — открытое, ставит учитель)
function grade(Q,K,ans,manual){ans=ans||{};manual=manual||{};const per=[];let auto=0,open=0,max=0,unchecked=0;
 K.tasks.forEach((k,i)=>{const a=ans["t"+k.n];let p=0;max+=k.pts;
  if(k.type==="choice"){p=k.a.reduce((s,x,j)=>s+(a&&a[j]===x?1:0),0)}
  else if(k.type==="match"||k.type==="sort"){const ok=k.a.reduce((s,x,j)=>s+(a&&a[j]===x?1:0),0),n=k.a.length;
   p=k.type==="match"?(ok===n?2:ok*2>=n?1:0):(ok===n?2:ok===n-1?1:0)}
  else if(k.type==="multi"){const s=new Set(a||[]),ks=new Set(k.a);let err=0;for(let j=0;j<(Q.tasks[i].opts||[]).length;j++)if(s.has(j)!==ks.has(j))err++;
   p=a&&a.length?(err===0?2:err===1?1:0):0}
  else if(k.type==="order"){p=a&&a.length===k.a.length&&a.every((x,j)=>x===k.a[j])?1:0}
  else if(k.type==="input"){p=a!=null&&k.a.some(x=>norm(x)===norm(a))?1:0}
  else if(k.type==="open"){const m=manual["t"+k.n];if(m==null||m===""){p=null;unchecked++}else{p=Math.max(0,Math.min(k.pts,+m||0))}}
  if(p!=null){if(k.type==="open")open+=p;else auto+=p}
  per.push(p)});
 return {per,auto,open,total:auto+open,max,unchecked}}

function answered(Q,ans){let n=0,of=0;ans=ans||{};Q.tasks.forEach(t=>{const a=ans["t"+t.n];
 if(t.type==="choice"){of+=t.parts.length;n+=(a||[]).filter(x=>x!=null).length}
 else if(t.type==="match"||t.type==="sort"){const len=(t.left||t.items).length;of+=len;n+=(a||[]).filter(x=>x!=null).length}
 else{of+=1;if(t.type==="order"?(a&&a.moved):(Array.isArray(a)?a.length:(a!=null&&String(a).trim()!=="")))n++}});return {n,of}}

// Ученик пишет работу
function render(el,Q,o){o=o||{};const T=L(Q),seed=(o.seed||"x")+"|"+Q.id;const A=JSON.parse(JSON.stringify(o.ans||{}));let ro=!!o.readonly;
 const fire=()=>{const c=answered(Q,A);const pr=el.querySelector(".as-prog");if(pr){pr.querySelector("b").textContent=c.n+" "+T.of+" "+c.of;pr.querySelector("i").style.width=(c.of?100*c.n/c.of:0)+"%"}if(o.onChange)o.onChange(JSON.parse(JSON.stringify(A)),c)};
 const head=`<div class="as-head"><div><div class="as-kind">${esc(Q.title)}</div><h1>${esc(Q.subj)} · ${esc(Q.grade)}</h1><p class="as-sec">${esc(Q.sec||"")}</p></div>
  <div class="as-meta"><span>⏱ ${T.time}: ${Q.time} ${T.min}</span><span>🏆 ${T.max}: ${Q.max}</span></div></div>
  <div class="as-prog"><span>${T.done}: <b></b></span><div class="as-bar"><i></i></div></div>`;
 const body=Q.tasks.map(t=>{const id="t"+t.n,a=A[id];let h="";
  if(t.type==="choice"){h=t.parts.map((p,j)=>{const pm=perm(seed+"|"+id+"|"+j,p.opts.length);
    return `<div class="as-q"><p class="as-qt"><b>${j+1}.</b> ${esc(p.q)}</p><div class="as-opts">${pm.map(x=>`<label class="as-opt"><input type="radio" name="${id}_${j}" value="${x}" data-t="${id}" data-j="${j}" ${a&&a[j]===x?"checked":""}><span>${esc(p.opts[x])}</span></label>`).join("")}</div></div>`}).join("")}
  else if(t.type==="match"){const pm=perm(seed+"|"+id,t.right.length);
   h=`<div class="as-match">${t.left.map((l,j)=>`<div class="as-mrow"><div class="as-ml"><b>${j+1}.</b> ${esc(l)}</div><select data-t="${id}" data-j="${j}"><option value="">${T.pick}</option>${pm.map(x=>`<option value="${x}" ${a&&a[j]===x?"selected":""}>${esc(t.right[x])}</option>`).join("")}</select></div>`).join("")}</div>`}
  else if(t.type==="sort"){const pm=perm(seed+"|"+id,t.items.length);
   h=`<p class="as-qt">${esc(t.q||"")}</p><div class="as-sort">${pm.map(x=>`<div class="as-srow"><span class="as-si">${esc(t.items[x])}</span><span class="as-bins">${t.bins.map((b,bi)=>`<label class="as-bin"><input type="radio" name="${id}_${x}" value="${bi}" data-t="${id}" data-j="${x}" ${a&&a[x]===bi?"checked":""}><span>${esc(b)}</span></label>`).join("")}</span></div>`).join("")}</div>`}
  else if(t.type==="multi"){const pm=perm(seed+"|"+id,t.opts.length);
   h=`<p class="as-qt">${esc(t.q||"")}</p><div class="as-opts">${pm.map(x=>`<label class="as-opt"><input type="checkbox" value="${x}" data-t="${id}" ${a&&a.includes(x)?"checked":""}><span>${esc(t.opts[x])}</span></label>`).join("")}</div>`}
  else if(t.type==="order"){const ord=a&&Array.isArray(a.o)?a.o:t.items.map((_,j)=>j);
   h=`<p class="as-qt">${esc(t.q||"")}</p><ol class="as-order" data-t="${id}">${ord.map(x=>`<li data-x="${x}"><span>${esc(t.items[x])}</span><button type="button" class="as-mv" data-d="-1" aria-label="${T.up}">▲</button><button type="button" class="as-mv" data-d="1" aria-label="${T.down}">▼</button></li>`).join("")}</ol>`}
  else if(t.type==="input"){h=`<p class="as-qt">${esc(t.q||"")}</p><input class="as-in" data-t="${id}" maxlength="60" placeholder="${T.answer}" value="${esc(a||"")}">`}
  else if(t.type==="open"){h=`<textarea class="as-ta" data-t="${id}" rows="${t.lines||4}" maxlength="1500" placeholder="${T.write}">${esc(a||"")}</textarea>`}
  return `<section class="as-task" data-type="${t.type}"><div class="as-th"><span class="as-n">${T.task} ${t.n}</span><span class="as-pts">${taskMax(t)} ${T.pt}</span></div><p class="as-tt">${esc(t.text)}</p>${h}</section>`}).join("");
 el.innerHTML=`<div class="as">${head}${body}<div class="as-foot">${ro?"":`<button class="as-send" type="button">✅ ${T.submit}</button>`}<p class="as-msg"></p></div></div>`;
 const lock=()=>{ro=true;el.querySelectorAll("input,select,textarea,button.as-mv").forEach(x=>x.disabled=true);const b=el.querySelector(".as-send");if(b)b.remove()};
 if(ro)lock();
 el.addEventListener("change",e=>{if(ro)return;const x=e.target,id=x.dataset.t;if(!id)return;const t=Q.tasks.find(q=>"t"+q.n===id);
  if(t.type==="choice"||t.type==="match"||t.type==="sort"){const len=t.type==="choice"?t.parts.length:(t.left||t.items).length;A[id]=A[id]||Array(len).fill(null);A[id][+x.dataset.j]=x.value===""?null:+x.value}
  else if(t.type==="multi"){A[id]=[...el.querySelectorAll(`input[data-t="${id}"]:checked`)].map(i=>+i.value).sort((p,q)=>p-q)}
  fire()});
 el.addEventListener("input",e=>{if(ro)return;const x=e.target,id=x.dataset.t;if(!id||!(x.matches(".as-in,.as-ta")))return;A[id]=x.value;fire()});
 el.addEventListener("click",e=>{const b=e.target.closest(".as-mv");if(b&&!ro){const li=b.closest("li"),ol=li.parentNode,d=+b.dataset.d;
   if(d<0&&li.previousElementSibling)ol.insertBefore(li,li.previousElementSibling);else if(d>0&&li.nextElementSibling)ol.insertBefore(li.nextElementSibling,li);
   A[ol.dataset.t]={o:[...ol.children].map(c=>+c.dataset.x),moved:true};fire();return}
  if(e.target.closest(".as-send")&&!ro){const c=answered(Q,A);if(!(o.confirm||confirm)(T.sure+(c.n<c.of?` (${T.done}: ${c.n} ${T.of} ${c.of})`:"")))return;
   const m=el.querySelector(".as-msg");Promise.resolve(o.onSubmit&&o.onSubmit(JSON.parse(JSON.stringify(A)))).then(()=>{lock();m.className="as-msg ok";m.textContent=T.sent}).catch(er=>{m.className="as-msg bad";m.textContent=String(er&&er.message||er)})}});
 fire();
 return {lock,get:()=>JSON.parse(JSON.stringify(A))};}
function taskMax(t){if(t.type==="choice")return t.parts.length;if(t.type==="order"||t.type==="input")return 1;if(t.type==="open")return 3;return 2}

// ответ ученика на порядок хранится как {o:[...]}: для проверки берём массив
function flat(Q,ans){const r={};for(const k in (ans||{})){const v=ans[k];r[k]=v&&v.o?v.o:v}return r}

// Бумажный вариант для учеников (без ответов)
function sheetHtml(Q){const T=L(Q);
 return `<div class="as-print"><h2>${esc(Q.title)}. ${esc(Q.subj)}, ${esc(Q.grade)}</h2><p>${esc(Q.sec||"")}</p><p>${T.name}: ________________________ ${T.date}: ________ · ${T.time}: ${Q.time} ${T.min} · ${T.max}: ${Q.max}</p>
 ${Q.tasks.map(t=>`<div class="pt"><p><b>${T.task} ${t.n}</b> (${taskMax(t)} ${T.pt}) ${esc(t.text)}</p>${taskBody(t,null)}</div>`).join("")}</div>`}
function taskBody(t,k){const ok=(c)=>c?' class="ok"':"";
 if(t.type==="choice")return `<ol>${t.parts.map((p,j)=>`<li>${esc(p.q)}<br>${p.opts.map((x,i)=>`<span${ok(k&&k.a[j]===i)}>${"абвгд"[i]}) ${esc(x)}</span>`).join(" &nbsp; ")}</li>`).join("")}</ol>`;
 if(t.type==="match")return `<table class="pm"><tr><td><ol>${t.left.map(x=>`<li>${esc(x)}</li>`).join("")}</ol></td><td><ol type="A">${t.right.map(x=>`<li>${esc(x)}</li>`).join("")}</ol></td></tr></table>${k?`<p class="ok">${k.a.map((x,j)=>`${j+1}–${"ABCDEF"[x]}`).join(", ")}</p>`:""}`;
 if(t.type==="sort")return `<p>${esc(t.q||"")}</p><table class="pm"><tr>${t.bins.map(b=>`<th>${esc(b)}</th>`).join("")}</tr><tr>${t.bins.map((b,bi)=>`<td>${k?t.items.filter((x,j)=>k.a[j]===bi).map(esc).join("<br>"):"&nbsp;<br>&nbsp;"}</td>`).join("")}</tr></table>${k?"":`<p>${t.items.map(esc).join(" · ")}</p>`}`;
 if(t.type==="multi")return `<p>${esc(t.q||"")}</p>${t.opts.map((x,i)=>`<span${ok(k&&k.a.includes(i))}>☐ ${esc(x)}</span>`).join(" &nbsp; ")}`;
 if(t.type==="order")return `<p>${esc(t.q||"")}</p><p>${t.items.map((x,i)=>`${"ABCDEF"[i]}) ${esc(x)}`).join(" &nbsp; ")}</p>${k?`<p class="ok">${k.a.map(i=>"ABCDEF"[i]).join(" → ")}</p>`:"<p>____ → ____ → ____ → ____</p>"}`;
 if(t.type==="input")return `<p>${esc(t.q||"")}</p>${k?`<p class="ok">${k.a.map(esc).join(" / ")}</p>`:"<p>__________________</p>"}`;
 if(t.type==="open")return k?`<p class="mut">${esc(k.hint||"")}</p>`:`<div class="lines">${"<p>&nbsp;</p>".repeat(t.lines||4)}</div>`;return ""}

// Спецификация, ключ и дескрипторы для учителя
function keyHtml(Q,K){const T=L(Q);
 return `<div class="as-print"><h2>${esc(Q.title)}. ${esc(Q.subj)}, ${esc(Q.grade)}</h2>
 <table class="spec"><tr><th>${T.sec}</th><td>${esc(Q.sec||"")}</td></tr><tr><th>${T.goals}</th><td>${K.goals.map(g=>`<b>${esc(g[0])}</b> ${esc(g[1])}`).join("<br>")}</td></tr>
 <tr><th>${T.crit}</th><td>${K.goals.map(g=>`${esc(g[1]?g[1][0].toUpperCase()+g[1].slice(1):g[0])}`).join("<br>")}</td></tr>
 <tr><th>${T.lv}</th><td>${K.levels.join(", ")}</td></tr><tr><th>${T.time}</th><td>${Q.time} ${T.min}</td></tr><tr><th>${T.max}</th><td>${Q.max}</td></tr></table>
 ${Q.tasks.map((t,i)=>{const k=K.tasks[i];return `<div class="pt"><p><b>${T.task} ${t.n}</b> (${k.pts} ${T.pt}) ${esc(t.text)}</p>${taskBody(t,k)}
  <table class="desc"><tr><th>${T.goal}</th><th>${T.lv}</th><th>${T.desc}</th><th>${T.pts}</th></tr>
  ${k.desc?k.desc.map((d,j)=>`<tr>${j===0?`<td rowspan="${k.desc.length}">${esc(k.goals.join(", "))}</td><td rowspan="${k.desc.length}">${esc(K.levels[k.lv])}</td>`:""}<td>${esc(d[0])}</td><td>${d[1]}</td></tr>`).join("")
   :`<tr><td>${esc(k.goals.join(", "))}</td><td>${esc(K.levels[k.lv])}</td><td>${esc(k.d)}</td><td>${k.pts}</td></tr>`}</table></div>`}).join("")}
 <p><b>${T.total}: ${Q.max} ${T.pts}</b></p></div>`}

function levelOf(p){return p>=85?"high":p>=40?"mid":"low"}
// Отчёт по классу. rows: [{name, done, g:{per,total,max,unchecked}}]
function reportHtml(Q,K,rows,info){const T=L(Q);info=info||{};const n=Q.tasks.length;
 const pc=r=>r.g.max?Math.round(100*r.g.total/r.g.max):0;
 const lv={high:0,mid:0,low:0};rows.forEach(r=>lv[levelOf(pc(r))]++);
 const avg=rows.length?Math.round(rows.reduce((s,r)=>s+pc(r),0)/rows.length):0;
 const tp=K.tasks.map((k,i)=>{const got=rows.filter(r=>r.g.per[i]!=null);if(!got.length)return null;return Math.round(100*got.reduce((s,r)=>s+r.g.per[i],0)/(got.length*k.pts))});
 const hard=tp.map((p,i)=>p!=null&&p<50?`${T.task} ${i+1} (${p}%)`:null).filter(Boolean);
 const anyUn=rows.some(r=>r.g.unchecked);
 return `<div class="rep"><h1>${T.rep}: ${esc(Q.title)}</h1>
 <table class="rmeta"><tr><td>${T.school}: <b>${esc(info.school||"")}</b></td><td>${T.subj}: <b>${esc(Q.subj)}</b></td><td>${T.grade}: <b>${esc(info.group||Q.grade)}</b></td></tr>
 <tr><td colspan="2">${T.sec}: ${esc(Q.sec||"")}</td><td>${T.date}: <b>${esc(info.date||"")}</b></td></tr>
 <tr><td>${T.teacher}: <b>${esc(info.teacher||"")}</b></td><td>${T.wrote}: <b>${rows.length}</b></td><td>${T.max}: <b>${Q.max}</b></td></tr></table>
 <div class="rsum"><div><b>${avg}%</b><span>${T.avg}</span></div><div class="h"><b>${lv.high}</b><span>${T.high}</span></div><div class="m"><b>${lv.mid}</b><span>${T.mid}</span></div><div class="l"><b>${lv.low}</b><span>${T.low}</span></div></div>
 <table class="rt"><thead><tr><th>№</th><th>${T.student}</th>${K.tasks.map((k,i)=>`<th>${i+1}<br><small>${k.pts}</small></th>`).join("")}<th>${T.total}</th><th>%</th><th>${T.level}</th></tr></thead><tbody>
 ${rows.map((r,j)=>{const p=pc(r);return `<tr><td>${j+1}</td><td class="nm">${esc(r.name)}${r.done?"":` <small>(${T.notdone})</small>`}</td>${r.g.per.map(x=>`<td>${x==null?"—":x}</td>`).join("")}<td><b>${r.g.total}</b></td><td>${p}</td><td class="lv-${levelOf(p)}">${T[levelOf(p)]}</td></tr>`}).join("")}
 <tr class="tot"><td></td><td>${T.task_pct}</td>${tp.map(p=>`<td>${p==null?"—":p+"%"}</td>`).join("")}<td></td><td>${avg}</td><td></td></tr></tbody></table>
 <p>${T.hard}: <b>${hard.length?hard.join(", "):T.none}</b></p>
 <p class="small">${T.lvl}${anyUn?"<br>"+T.nocheck:""}</p>
 <p class="sign">${T.sign}: ____________________</p></div>`}


// PDF-отчёт (jsPDF + autotable). fonts = {r: base64 TTF, b: base64 TTF}
function reportPdf(jsPDF,fonts,Q,K,rows,info){const T=L(Q);info=info||{};const kk=Q.lang==="kk";
 const wide=K.tasks.length>8;const doc=new jsPDF({orientation:wide?"landscape":"portrait",unit:"mm",format:"a4"});
 doc.addFileToVFS("dj.ttf",fonts.r);doc.addFont("dj.ttf","DJ","normal");doc.addFileToVFS("djb.ttf",fonts.b);doc.addFont("djb.ttf","DJ","bold");doc.setFont("DJ","normal");
 const W=doc.internal.pageSize.getWidth(),M=12;let y=14;
 const pc=r=>r.g.max?Math.round(100*r.g.total/r.g.max):0;
 const lv={high:0,mid:0,low:0};rows.forEach(r=>lv[levelOf(pc(r))]++);
 const avg=rows.length?Math.round(rows.reduce((s,r)=>s+pc(r),0)/rows.length):0;
 const tp=K.tasks.map((k,i)=>{const got=rows.filter(r=>r.g.per[i]!=null);if(!got.length)return null;return Math.round(100*got.reduce((s,r)=>s+r.g.per[i],0)/(got.length*k.pts))});
 doc.setFont("DJ","bold");doc.setFontSize(15);doc.text(T.rep+": "+Q.title,M,y);y+=7;
 doc.setFont("DJ","normal");doc.setFontSize(10);
 const meta=[[T.school,info.school],[T.subj,Q.subj],[T.grade,info.group||Q.grade],[T.date,info.date],[T.teacher,info.teacher],[T.wrote,String(rows.length)],[T.max,String(Q.max)]];
 const line1=meta.slice(0,4).map(m=>m[0]+": "+(m[1]||"")).join("    "),line2=meta.slice(4).map(m=>m[0]+": "+(m[1]||"")).join("    ");
 doc.text(line1,M,y);y+=5;doc.text(doc.splitTextToSize(T.sec+": "+(Q.sec||""),W-2*M),M,y);y+=5*Math.max(1,doc.splitTextToSize(T.sec+": "+(Q.sec||""),W-2*M).length);doc.text(line2,M,y);y+=4;
 // плашки
 const box=[[avg+"%",T.avg,[59,91,219]],[String(lv.high),T.high+" (85–100%)",[47,158,68]],[String(lv.mid),T.mid+" (40–84%)",[240,140,0]],[String(lv.low),T.low+" (0–39%)",[224,49,49]]];
 const bw=(W-2*M-9)/4;box.forEach((b,i)=>{const x=M+i*(bw+3);doc.setDrawColor(...b[2]);doc.setLineWidth(0.6);doc.roundedRect(x,y,bw,14,2,2);doc.setTextColor(...b[2]);doc.setFont("DJ","bold");doc.setFontSize(14);doc.text(b[0],x+3,y+7);doc.setFont("DJ","normal");doc.setFontSize(8.5);doc.setTextColor(60);doc.text(b[1],x+3,y+11.5)});
 doc.setTextColor(0);y+=19;
 const head=[["№",T.student,...K.tasks.map((k,i)=>(i+1)+"\n("+k.pts+")"),T.total,"%",T.level]];
 const body=rows.map((r,j)=>{const p=pc(r);return [j+1,r.name+(r.done?"":" ("+T.notdone+")"),...r.g.per.map(x=>x==null?"—":x),r.g.total,p,T[levelOf(p)]]});
 const foot=[["",T.task_pct,...tp.map(p=>p==null?"—":p+"%"),"",avg,""]];
 const n=K.tasks.length,col={0:{cellWidth:8},1:{cellWidth:wide?52:46,halign:"left"}};
 doc.autoTable({startY:y,head,body,foot,theme:"grid",margin:{left:M,right:M},styles:{font:"DJ",fontSize:n>10?8:9,halign:"center",valign:"middle",cellPadding:1.4,lineColor:[150,150,150],lineWidth:0.2},
  headStyles:{fillColor:[233,238,250],textColor:20,fontStyle:"bold"},footStyles:{fillColor:[241,243,245],textColor:20,fontStyle:"bold"},columnStyles:col,showFoot:"lastPage",
  didParseCell:d=>{if(d.section==="body"&&d.column.index===n+4){const v=String(d.cell.raw);d.cell.styles.fontStyle="bold";d.cell.styles.textColor=v===T.high?[43,138,62]:v===T.mid?[230,119,0]:[201,42,42]}}});
 y=doc.lastAutoTable.finalY+7;
 const hard=tp.map((p,i)=>p!=null&&p<50?`${i+1} (${p}%)`:null).filter(Boolean);
 const addP=(txt,bold,size)=>{doc.setFont("DJ",bold?"bold":"normal");doc.setFontSize(size||10);const ls=doc.splitTextToSize(txt,W-2*M);if(y+ls.length*5>doc.internal.pageSize.getHeight()-12){doc.addPage();y=14}doc.text(ls,M,y);y+=ls.length*5+1.5};
 addP(T.hard+": "+(hard.length?T.task+" "+hard.join(", "):T.none),true);
 if(rows.some(r=>r.g.unchecked))addP(T.nocheck,false,9);
 // анализ по заданиям
 const H=doc.internal.pageSize.getHeight();if(y>H-60){doc.addPage();y=14}else y+=3;
 addP(T.ana,true,12);
 doc.autoTable({startY:y,theme:"grid",margin:{left:M,right:M},head:[[T.task,T.goal,T.lv,T.desc,T.mx,T.avgp,"%"]],
  body:K.tasks.map((k,i)=>{const got=rows.filter(r=>r.g.per[i]!=null);const av=got.length?(got.reduce((s,r)=>s+r.g.per[i],0)/got.length):null;
   return [k.n,k.goals.join(", "),K.levels[k.lv],k.desc?k.desc.map(d=>d[0]).join("; "):k.d,k.pts,av==null?"—":av.toFixed(1),tp[i]==null?"—":tp[i]+"%"]}),
  styles:{font:"DJ",fontSize:8.5,cellPadding:1.4,lineColor:[150,150,150],lineWidth:0.2,valign:"middle"},headStyles:{fillColor:[233,238,250],textColor:20,fontStyle:"bold"},
  columnStyles:{0:{cellWidth:16,halign:"center"},1:{cellWidth:24},2:{cellWidth:wide?36:28},4:{cellWidth:14,halign:"center"},5:{cellWidth:18,halign:"center"},6:{cellWidth:14,halign:"center"}},
  didParseCell:d=>{if(d.section==="body"&&d.column.index===6){const v=parseInt(d.cell.raw);if(!isNaN(v)&&v<50){d.cell.styles.textColor=[201,42,42];d.cell.styles.fontStyle="bold"}}}});
 y=doc.lastAutoTable.finalY+8;
 if(K.goals&&K.goals.length){addP(T.goals,true,10);K.goals.forEach(g=>addP(g[0]+" — "+g[1],false,9))}
 y+=4;addP(T.sign+": ____________________      "+T.date+": "+(info.date||""),false,10);
 const pages=doc.getNumberOfPages();for(let i=1;i<=pages;i++){doc.setPage(i);doc.setFontSize(8);doc.setTextColor(120);doc.text(`${Q.title} · ${Q.subj} · ${info.group||Q.grade} · ${i}/${pages}`,M,doc.internal.pageSize.getHeight()-6)}
 return doc}

window.AS={reportPdf,render,grade:(Q,K,ans,manual)=>grade(Q,K,flat(Q,ans),manual),answered,keyHtml,sheetHtml,reportHtml,L,esc,perm,levelOf};
})();
