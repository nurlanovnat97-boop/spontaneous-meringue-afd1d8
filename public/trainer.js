{
const TR=window.TRAIN,L=window.LESSON,U=L.ui,V=TR.ui,st=document.getElementById('stage');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s).toLowerCase().replace(/ё/g,'е').replace(/[«»"']/g,'').replace(/[\s.,;!?]+/g,' ').trim();
const solved={};
const shuf=(a,seed)=>{a=a.map((x,i)=>[x,i]);for(let i=a.length-1;i>0;i--){seed=(seed*9301+49297)%233280;const j=Math.floor(seed/233280*(i+1));[a[i],a[j]]=[a[j],a[i]]}if(a.length>1&&a.every((x,k)=>x[1]===k))a.reverse();return a};
const say=(t,cls)=>{const o=st.querySelector('.sto');if(o){o.textContent=t;o.className='sto'+(cls?' '+cls:'')}};
const head=m=>`<p class="stt">${esc(m.t)}</p>${m.pre?`<pre class="tpre stpre">${esc(m.pre)}</pre>`:''}`;
const win=(i,t)=>{solved[i]=1;say(t||V.done,'good')};
const R={
 pick(m,i,done){
  const multi=Array.isArray(m.a);
  st.innerHTML=head(m)+`<div class="opts stopts${multi?' multi':''}">${m.opts.map((o,j)=>`<button data-j="${j}"${multi?' aria-pressed="false"':''}>${esc(o)}</button>`).join('')}</div>${multi?`<button class="go" id="stck">${U.check}</button>`:''}<p class="sto" aria-live="polite"></p>`;
  const bs=[...st.querySelectorAll('.stopts button')];
  if(done){(multi?m.a:[m.a]).forEach(j=>bs[j].classList.add('ok'));say(V.done,'good');return}
  if(!multi){bs.forEach(b=>b.addEventListener('click',()=>{if(solved[i])return;const j=+b.dataset.j;if(j===m.a){b.classList.add('ok');win(i)}else{b.classList.add('no');say(m.no||V.wrongpick,'bad')}}));return}
  bs.forEach(b=>b.addEventListener('click',()=>{if(!solved[i])b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true')}));
  st.querySelector('#stck').addEventListener('click',()=>{if(solved[i])return;const sel=bs.filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>+b.dataset.j).sort().join();
   if(sel===[...m.a].sort().join()){bs.forEach(b=>{b.setAttribute('aria-pressed','false');if(m.a.includes(+b.dataset.j))b.classList.add('ok')});win(i)}else say(m.no||V.pickmore,'bad')})},
 order(m,i,done){
  const pool=shuf(m.items,i*11+5);let seq=[];
  const draw=()=>{st.innerHTML=head(m)+`<p class="stl">${V.seq}</p><ol class="stseq">${seq.map((k,p)=>`<li><button data-p="${p}">${esc(m.items[k])}</button></li>`).join('')||`<li class="stem">…</li>`}</ol><div class="opts stopts">${pool.filter(([,k])=>!seq.includes(k)).map(([x,k])=>`<button data-k="${k}">${esc(x)}</button>`).join('')}</div><p class="sto" aria-live="polite"></p>`;
   st.querySelectorAll('[data-k]').forEach(b=>b.addEventListener('click',()=>{if(solved[i])return;seq.push(+b.dataset.k);draw();test()}));
   st.querySelectorAll('[data-p]').forEach(b=>b.addEventListener('click',()=>{if(solved[i])return;seq.splice(+b.dataset.p,1);draw()}))};
  const test=()=>{if(seq.length<m.items.length)return;if(seq.every((k,p)=>String(m.items[k]).trim()===String(m.items[p]).trim()))win(i);else say(m.no||V.badord,'bad')};
  if(done){seq=m.items.map((_,k)=>k);draw();say(V.done,'good');return}
  draw()},
 sort(m,i,done){
  const its=shuf(m.items,i*13+7),got={};
  st.innerHTML=head(m)+`<div class="stsort">${its.map(([[txt,bin],k])=>`<div class="strow"><span>${esc(txt)}</span><div class="opts">${m.bins.map((b,j)=>`<button data-k="${k}" data-b="${j}">${esc(b)}</button>`).join('')}</div></div>`).join('')}</div><p class="sto" aria-live="polite"></p>`;
  const bs=[...st.querySelectorAll('[data-k]')];
  if(done){bs.forEach(b=>{if(m.items[+b.dataset.k][1]===+b.dataset.b)b.classList.add('ok')});say(V.done,'good');return}
  bs.forEach(b=>b.addEventListener('click',()=>{const k=+b.dataset.k;if(solved[i]||got[k])return;
   if(m.items[k][1]===+b.dataset.b){b.classList.add('ok');got[k]=1;bs.filter(x=>+x.dataset.k===k&&x!==b).forEach(x=>x.classList.remove('no'));
    if(Object.keys(got).length===m.items.length)win(i);else say(V.sortok.replace('{n}',Object.keys(got).length).replace('{t}',m.items.length))}
   else{b.classList.add('no');say(m.no||V.wrongpick,'bad')}}))},
 input(m,i,done){st.innerHTML=head(m)+`<p class="sto" aria-live="polite">${done?esc(V.done):esc(V.inputhint)}</p>`},
 robot(m,i,done){
  const W=m.w,H=m.h,walls=new Set((m.walls||[]).map(p=>p.join())),stars=(m.stars||[]).map(p=>p.join());
  const AR=['▲','▶','▼','◀'],DX=[0,1,0,-1],DY=[-1,0,1,0];
  let prog=[],pos=null,got=new Set(),timer=null,run=false;
  const reset=()=>{clearTimeout(timer);run=false;pos={x:m.start[0],y:m.start[1],d:m.start[2]||0};got=new Set()};
  const grid=()=>{let h='';for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=x+','+y;let c='',t='';
    if(walls.has(k)){c=' wall';t=''}else if(pos.x===x&&pos.y===y){c=' bot';t=AR[pos.d]}else if(stars.includes(k)&&!got.has(k)){t='★';c=' star'}else if(m.goal&&m.goal[0]===x&&m.goal[1]===y){t='⚑';c=' goal'}
    h+=`<div class="cell${c}">${t}</div>`}return h};
  const CM={F:V.fwd,L:V.left,R:V.right,N:V.up,E:V.rgt,S:V.down,W:V.lft},SY={F:'↑',L:'↶',R:'↷',N:'↑',E:'→',S:'↓',W:'←'};
  const BT=m.abs?['N','S','W','E']:['F','L','R'];
  const draw=()=>{st.innerHTML=head(m)+`<div class="rbw"><div class="rgrid" style="grid-template-columns:repeat(${W},1fr);aspect-ratio:${W}/${H}" role="img" aria-label="${esc(V.field)}">${grid()}</div>
   <div class="rctl"><div class="rbtn">${BT.map(c=>`<button class="ghost" data-c="${c}">${SY[c]} ${esc(CM[c])}</button>`).join('')}</div>
   <p class="stl">${esc(V.prog)}${m.limit?' ('+esc(V.max.replace('{n}',m.limit))+')':''}</p><ol class="rprog">${prog.map((c,p)=>`<li><button data-p="${p}" aria-label="${esc(CM[c])}">${SY[c]}</button></li>`).join('')||'<li class="stem">…</li>'}</ol>
   <div class="rbtn"><button class="go" id="rrun">▶ ${esc(V.run)}</button><button class="ghost" id="rclr">${esc(V.clear)}</button></div></div></div><p class="sto" aria-live="polite"></p>`;
   st.querySelectorAll('[data-c]').forEach(b=>b.addEventListener('click',()=>{if(run||solved[i])return;if(m.limit&&prog.length>=m.limit){say(V.long.replace('{n}',m.limit),'bad');return}prog.push(b.dataset.c);reset();draw()}));
   st.querySelectorAll('[data-p]').forEach(b=>b.addEventListener('click',()=>{if(run||solved[i])return;prog.splice(+b.dataset.p,1);reset();draw()}));
   st.querySelector('#rclr').addEventListener('click',()=>{if(solved[i])return;prog=[];reset();draw()});
   st.querySelector('#rrun').addEventListener('click',go)};
  const go=()=>{if(run||solved[i]||!prog.length)return;reset();run=true;draw();run=true;let p=0;
   const step=()=>{if(p>=prog.length){run=false;finish();return}const c=prog[p++];
    const ad='NESW'.indexOf(c);if(ad>=0)pos.d=ad;if(c==='L')pos.d=(pos.d+3)%4;else if(c==='R')pos.d=(pos.d+1)%4;else{const nx=pos.x+DX[pos.d],ny=pos.y+DY[pos.d];
     if(nx<0||ny<0||nx>=W||ny>=H){run=false;upd();say(V.out,'bad');return}
     if(walls.has(nx+','+ny)){run=false;upd();say(V.bump,'bad');return}
     pos.x=nx;pos.y=ny;const k=nx+','+ny;if(stars.includes(k))got.add(k)}
    upd();timer=setTimeout(step,320)};
   timer=setTimeout(step,250)};
  const upd=()=>{const g=st.querySelector('.rgrid');if(g)g.innerHTML=grid()};
  const finish=()=>{if(got.size<stars.length){say(V.stars,'bad');return}if(m.goal&&(pos.x!==m.goal[0]||pos.y!==m.goal[1])){say(V.notgoal,'bad');return}win(i)};
  reset();
  if(done&&m.sol){prog=m.sol.split('');draw();say(V.done,'good');return}
  draw()}
};
const render=(i,done)=>{const m=TR.missions[i];R[m.kind](m,i,done)};
window.MIS_=TR.missions.map((m,i)=>({lv:m.lv,t:m.t,hint:m.hint,ex:m.ex,no:m.no,ask:m.kind==='input',setup:d=>render(i,d),
 check:m.kind==='input'?v=>m.a.some(x=>norm(x)===norm(v)):()=>solved[i]}));
}
