{
const kk=(document.documentElement.lang||'').startsWith('kk');
const T=kk?{h:'Мұғалімге есеп жіберу',lead:'Сабақ біткенде аты-жөніңді жазып, есепті жібер. Мұғалім сенің нәтижеңді көреді.',name:'Аты-жөнің',cls:'Сыныбың',make:'Есепті дайындау',need:'Аты-жөніңді жаз.',send:'Мұғалімге жіберу',copy:'Есепті көшіру',copied:'Көшірілді. Мұғалімге жібер.',wa:'WhatsApp арқылы жіберу',after:'Батырма форманы ашады. Сол жерде «Жіберу» батырмасын міндетті түрде бас. Форма ашылмаса, сілтемені көшіріп, браузерге қой.',copyl:'Форма сілтемесін көшіру',lcopied:'Сілтеме көшірілді. Браузердің мекенжай жолына қойып, ашып, «Жіберу» бас.',nof:'Есепті көшіріп, мұғаліміңе жібер немесе экранды көрсет.',les:'Сабақ',tk:'Тапсырмалар',sim:'Тренажёр',war:'Сергіту',qz:'Тест',me:'Өзін бағалау',tm:'Уақыты',min:'мин',none:'таңдалмады'}
:{h:'Отправить отчёт учителю',lead:'Когда закончишь урок, напиши имя и отправь отчёт. Учитель увидит твой результат.',name:'Имя и фамилия',cls:'Класс',make:'Собрать отчёт',need:'Напиши имя и фамилию.',send:'Отправить учителю',copy:'Скопировать отчёт',copied:'Скопировано. Отправь учителю.',wa:'Отправить в WhatsApp',after:'Кнопка откроет форму. Там обязательно нажми «Отправить». Если форма не открылась, скопируй ссылку и вставь её в браузер.',copyl:'Скопировать ссылку на форму',lcopied:'Ссылка скопирована. Вставь её в адресную строку браузера, открой и нажми «Отправить».',nof:'Скопируй отчёт и отправь учителю или покажи ему экран.',les:'Урок',tk:'Задания',sim:'Тренажёр',war:'Разминка',qz:'Тест',me:'Самооценка',tm:'Время',min:'мин',none:'не выбрано'};
const t0=Date.now(),$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const groups=$$('header .tag').map(x=>x.textContent.trim()).filter(x=>/^\d{1,2}\s?[А-ЯӘA-ZІҢҒҮҰҚӨҺ]$/.test(x));
const css=`.rep{padding:clamp(28px,4vw,56px) max(5vw,16px);background:var(--blue,#0b3d91);color:#fff;background-image:linear-gradient(#ffffff14 1px,transparent 1px),linear-gradient(90deg,#ffffff14 1px,transparent 1px);background-size:28px 28px}
.rep .rw{max-width:1100px;margin:0 auto}.rep h2{color:#fff}.rep .rf{display:flex;flex-wrap:wrap;gap:12px;margin:14px 0}
.rep label{display:grid;gap:4px;font-weight:800;flex:1 1 220px}.rep input,.rep select{font:inherit;font-size:16px;min-height:44px;padding:8px 12px;border-radius:10px;border:2px solid var(--y,#ffc21a);background:#fff;color:#0b1e3f}
.rep .rb{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}.rep .rb a,.rep .rb button{font:inherit;font-weight:800;min-height:44px;padding:8px 18px;border-radius:10px;border:2px solid var(--y,#ffc21a);background:var(--y,#ffc21a);color:#0b1e3f;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
.rep .rb .gh{background:transparent;color:#fff}.rep pre{white-space:pre-wrap;background:#ffffff14;border:1px solid #ffffff40;border-radius:12px;padding:12px 14px;font:15px/1.5 Nunito,system-ui,sans-serif;margin:12px 0 0}.rep .rm{margin:8px 0 0;opacity:.9}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const sec=document.createElement('section');sec.className='rep';sec.setAttribute('aria-labelledby','reph');
sec.innerHTML=`<div class="rw"><div class="step"><span class="num">✓</span><h2 id="reph">${T.h}</h2></div><p style="margin:0;opacity:.92">${T.lead}</p>
<div class="rf"><label>${T.name}<input id="rep-name" autocomplete="name"></label><label>${T.cls}${groups.length?`<select id="rep-cls">${groups.map(g=>`<option>${g}</option>`).join('')}</select>`:'<input id="rep-cls">'}</label></div>
<div class="rb"><button id="rep-make">${T.make}</button></div><p class="rm" id="rep-msg" aria-live="polite"></p><div id="rep-out"></div></div>`;
const ft=$('footer');ft?ft.before(sec):document.body.appendChild(sec);
const cnt=(sel,good)=>{const a=$$(sel);return [a.filter(good).length,a.length]};
function stats(){
 const tk=cnt('#tasks .task',x=>x.classList.contains('done'));
 let sim=[0,0];if(window.__mis){sim=[Object.keys(window.__mis.md).length,window.__mis.MIS.length]}else{sim=cnt('#todo li',x=>x.classList.contains('done'))}
 const war=cnt('#match .card',x=>!!x.querySelector('button.ok'));
 const all=$$('#quiz .card'),qz=[all.filter(x=>x.querySelector('button.ok')&&!x.querySelector('button.no')).length,all.length];
 const me=(($('#self button[aria-pressed="true"]')||{}).textContent||T.none).trim();
 return {tk,sim,war,qz,me,min:Math.max(1,Math.round((Date.now()-t0)/60000))}}
const lesson=(($('h1')||{}).textContent||document.title).trim();
$('#rep-make').addEventListener('click',()=>{
 const name=$('#rep-name').value.trim(),cls=$('#rep-cls').value.trim(),m=$('#rep-msg'),out=$('#rep-out');
 if(!name){m.textContent=T.need;$('#rep-name').focus();return}
 const s=stats(),f=a=>a[1]?`${a[0]}/${a[1]}`:'—';
 const lines=[`${T.tk}: ${f(s.tk)}`,`${T.sim}: ${f(s.sim)}`,`${T.war}: ${f(s.war)}`,`${T.qz}: ${f(s.qz)}`,`${T.me}: ${s.me}`,`${T.tm}: ${s.min} ${T.min}`];
 const text=`${name}, ${cls}\n${T.les}: ${lesson}\n${lines.join('\n')}`;
 out.innerHTML='';const pre=document.createElement('pre');pre.textContent=text;out.appendChild(pre);
 const rb=document.createElement('div');rb.className='rb';out.appendChild(rb);
 const C=window.BOOK_CFG&&window.BOOK_CFG.form;
 if(C&&/^https:\/\/docs\.google\.com\/forms\//.test(C.url)){
  const p=new URLSearchParams({usp:'pp_url'});p.set(C.name,name);p.set(C.cls,cls);p.set(C.lesson,lesson);p.set(C.result,lines.join('; '));
  const url=C.url+'?'+p.toString();let top=null;try{if(window.parent!==window&&typeof window.parent.bookSend==='function')top=window.parent.bookSend}catch(e){}
  const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=T.send;rb.appendChild(a);
  if(top)a.addEventListener('click',e=>{e.preventDefault();top(url,kk)});
  m.textContent=T.after;
  const lk=document.createElement('button');lk.className='gh';lk.textContent=T.copyl;
  lk.onclick=async()=>{try{await navigator.clipboard.writeText(url);m.textContent=T.lcopied}catch(e){m.textContent=url}};rb.appendChild(lk);
 }else m.textContent=T.nof;
 const b=document.createElement('button');if(C)b.className='gh';b.textContent=T.copy;
 b.onclick=async()=>{try{await navigator.clipboard.writeText(text);m.textContent=T.copied}catch(e){const r=document.createRange();r.selectNodeContents(pre);getSelection().removeAllRanges();getSelection().addRange(r)}};rb.appendChild(b);
 if(!C){const w=document.createElement('a');w.className='gh';w.href='https://wa.me/?text='+encodeURIComponent(text);w.target='_blank';w.rel='noopener';w.textContent=T.wa;rb.appendChild(w)}
});
}
