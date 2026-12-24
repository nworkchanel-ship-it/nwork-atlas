(() => {
"use strict";
const prints = {"topics":"atlas-media/book/art/topics.webp?v=b869d1515564","youtube":"atlas-media/book/art/youtube.webp?v=d29421d42ad5","boosty":"atlas-media/book/art/boosty.webp?v=e3df69f365eb","news":"atlas-media/book/art/news.webp?v=955ca8ba1604","coding_mid":"atlas-media/book/art/coding_mid.webp?v=a1e5b0084a70","coding_hard":"atlas-media/book/art/coding_hard.webp?v=199eb2ee7627","coding_xl":"atlas-media/book/art/coding_xl.webp?v=84a90e8cac61"};
// A spread is generated from one live route, including order, phases and conditions.
const {data}=Atlas, {routes, people}=data;
const $=id=>document.getElementById(id), reader=$('reader'), pages=$('pages'), lift=$('lift');
const directory=$('directory'), leaflet=$('leaflet'), noteBody=$('note-body');
const sheetSize=matchMedia('(max-aspect-ratio: 11/10), (max-width: 760px) and (min-height: 520px)');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const pad=n=>String(n).padStart(2,'0');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const svg=(id,cl='')=>`<svg aria-hidden="true" class="${cl}"><use href="#i-${id}"/></svg>`;
const el=(tag,cls,html='')=>{const node=document.createElement(tag);node.className=cls;node.innerHTML=html;return node};
const numWord=(count,one,two,many)=>`${count} ${count%100>=11&&count%100<=14?many:count%10===1?one:[2,3,4].includes(count%10)?two:many}`;
const blank='&nbsp;';
const backMatter=[
  {id:'benchmark',title:'Тесты моделей',intro:'Выбери задачу, чтобы сравнить результаты. Нажми на название модели в таблице, чтобы увидеть её замеры.',group:'Лаборатория'},
  {id:'limits',title:'Расход и лимиты',intro:'Сколько уходит на одну связку и на неделю работы. Внутри каждого расчёта есть этапы запуска и доли подписок.',group:'Лаборатория'},
  {id:'canon',title:'Правила выпуска',intro:'От работы с исходниками до проверки готового выпуска. Открой нужное правило, чтобы прочитать его целиком.',group:'Редакция'},
  {id:'team',title:'Команда и запуск',intro:'Кто ведёт связку, кто собирает материал и из какого чата начать работу.',group:'Редакция'}
];
const chapters=[{id:'top',title:'Обложка'},...routes,...backMatter];
const scheme=['bw','ww','wb','bb','ww','bw','bb','wb','ww','bw','wb'];
const level={coding_mid:'M',coding_hard:'L',coding_xl:'XL'};
const titleOf=r=>level[r.id]?'Кодинг '+level[r.id]:r.title;
const human=r=>r.nav||r.title;
const chapterGroup=r=>r.group||(r.id.startsWith('coding_')?'Разработка':'Сценарии');
const chargeId=r=>r.id==='youtube'?'yt':r.id;
const year=data.date.slice(-4);
let current=0, labData, quiet=false;
try{quiet=localStorage.getItem('atlas:quiet')==='1';}catch{}
const stopMotion=()=>reduce.matches||quiet;
function jacket(){
  return el('button','page right jacket',`
    <span class="jacket-top"><span>${svg('mark')}NWORK</span><span>Атлас</span></span>
    <img class="jacket-art" alt="" src="atlas-media/book/art/loop.webp?v=9aa2a639764d" width="690" height="690" draggable="false" fetchpriority="high">
    <span class="jacket-imprint">Сценарии и код<small>${esc(year)}</small></span>`);
}
function head(a,b){return `<div class="running"><span>${a}</span><span>${b}</span></div>`;}
function foot(n,label){
  const dir=n%2?-1:1;
  return `<div class="page-foot"><span>${label}</span><button data-turn="${dir}" aria-label="${dir<0?'Предыдущий разворот':'Следующий разворот'}"><span class="folio-label">${pad(n)}</span></button></div>`;
}
function engraving(idx){
  // Original guilloché plates replace photos in the reference section.
  const groups=[[48,12,5,4],[36,25,7,2],[32,8,7,7],[26,27,9,5]][idx%4];
  let shapes='';const [count,rx,ry,angles]=groups;
  for(let i=0;i<count;i++){
    const a=i/count*Math.PI*2;
    const x=96+rx*Math.cos(a*angles), y=83+ry*Math.sin(a*angles);
    shapes+=`<ellipse cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" rx="59" ry="${Math.round(18+rx/2)}" transform="rotate(${(360*i/count).toFixed(2)} 96 83)"/>`;
  }
  return `<svg class="guilloche" viewBox="0 0 192 166" aria-hidden="true">${shapes}</svg>`;
}
function leftSide(route,index){
  const standard=!!route.stages;
  const photo=prints[route.id];
  let lead=route.intro;
  if(lead.length>174){
    const end=lead.search(/\.\s+[А-ЯA-Z]/u);
    if(end>=0)lead=lead.slice(0,end+1);
    if(lead.length>167)lead=lead.split(/\s*\((?:v\d|\d+[-–])|,\s*визуал\/графика/)[0].replace(/[.,;\s]+$/u,'')+'.';
  }
  const action=standard?`<button class="result" data-about><span>На выходе</span><strong>${esc(route.output)}</strong></button>`:
    `<div class="reference-date">Данные на ${esc(route.id==='team'?data.date:labData.date)}</div>`;
  const art=photo?`<img class="plate" alt="" src="${photo}" width="510" height="510" decoding="async">`:engraving(Math.max(0,index-routes.length-1));
  const opener=`data-unfold aria-label="Открыть блок-схему: ${esc(titleOf(route))}" aria-haspopup="dialog" aria-controls="insert"`;
  const title=standard?`<button ${opener}>${esc(titleOf(route))}</button>`:esc(titleOf(route));
  const image=standard?`<button class="plate-bay" ${opener} tabindex="-1">${art}</button>`:`<div class="plate-bay">${art}</div>`;
  return `${head(`${svg('mark')} NWORK`,`${standard?'Связка':'Раздел'} / ${pad(index)}`)}
    <div class="frontis">
      <h2 class="chapter-title ${titleOf(route).length>13?'long':''}">${title}</h2>
      ${image}
      <p class="abstract">${esc(lead)}</p>
      ${action}
    </div>
    ${foot(index*2-1,esc(chapterGroup(route)))}`;
}
function names(s){
  const sorted=[...s.people].sort((a,b)=>(a.phase||1)-(b.phase||1));
  return sorted.map((p,i)=>{
    const join=i?(p.phase||1)===(sorted[i-1].phase||1)?' · ':' / ':'';
    return join+`<span class="actor">${esc(people[p.person].name)}${p.optional?'<sup>*</sup>':''}</span>`;
  }).join('');
}
function workflow(route,index){
  const optional=route.stages.some(s=>s.people.some(p=>p.optional));
  const rows=route.stages.map((s,i)=>`<li><button data-stage="${i}" aria-description="${esc(s.title)}" aria-haspopup="dialog">
    <span class="ordinal">${pad(i+1)}</span>
    <span class="stage-copy"><strong>${esc(s.name)}</strong><span class="actors">${names(s)}</span></span>
  </button></li>`).join('');
  return `${head(`<button class="mini-title" data-unfold aria-label="Открыть блок-схему: ${esc(titleOf(route))}" aria-haspopup="dialog" aria-controls="insert">${esc(titleOf(route))}</button><span class="route-caption">Порядок работы</span>`,numWord(route.stages.length,'этап','этапа','этапов'))}
    <div class="route-map" data-count="${route.stages.length}">
      <ol class="steps">${rows}</ol>
      <svg class="thread" aria-hidden="true" preserveAspectRatio="none"><path></path></svg>
    </div>
    ${foot(index*2,`<span class="legend">${optional?'* При необходимости':'Нажми на этап'}</span>`)}`;
}
function appendix(r,index){
  let items=[];
  if(r.id==='benchmark')items=labData.tests.map((t,i)=>['test',i,t.title,numWord(t.rows.length,'замер','замера','замеров')]);
  if(r.id==='limits')items=[...labData.costs.cases.map((c,i)=>['price',i,c.title,'']),['rates',0,'Ставки и подписки','']];
  if(r.id==='canon')items=labData.rules.map((v,i)=>['rule',i,v.title,'']);
  if(r.id==='team')items=[...data.leads.map((v,i)=>['lead',i,v.role,people[v.person].name]),...data.launch.map((v,i)=>['launch',i,v.title,'']),['cast',0,'Все модели',String(Object.keys(people).length)]];
  const list=items.map(([type,i,title,sub],j)=>`<li><button data-entry="${type}" data-index="${i}"><span class="ordinal">${pad(j+1)}</span><span>${esc(title)}</span>${sub?`<small>${esc(sub)}</small>`:''}</button></li>`).join('');
  return `${head(esc(r.title),pad(items.length))}<ol class="reference-list ${r.id}">${list}</ol>${foot(index*2,index===chapters.length-1?'На обложку':'Справочник')}`;
}
function compose(index){
  if(!index){const c=jacket();c.dataset.open='';c.setAttribute('aria-label','Открыть книгу «Связки»');return {left:null,right:c};}
  const route=chapters[index], colors=scheme[(index-1)%scheme.length];
  const page=(side,html,dark)=>el('section',`page paper ${side} ${dark==='b'?'night':'day'}`,html);
  const left=page('left',leftSide(route,index),colors[0]);
  const right=page('right',route.stages?workflow(route,index):appendix(route,index),colors[1]);
  left.dataset.id=right.dataset.id=route.id;
  if(index===chapters.length-1)right.querySelector('[data-turn]').setAttribute('aria-label','Закрыть книгу');
  return {left,right};
}
function buildContents(){
  const rows=chapters.map((r,i)=>`<button data-jump="${i}" ${i===routes.length+1?'class="new-part"':''}><span class="toc-no">${i?pad(i):svg('book')}</span><span>${esc(human(r))}</span></button>`);
  const size=Math.ceil(rows.length/4);
  indexList.replaceChildren();
  for(let i=0;i<rows.length;i+=size)indexList.append(el('div','toc-panel',rows.slice(i,i+size).join('')));
}
// Insert leaves: uncropped details, assignments, transfers and conditional loops.
const noteNav=$('note-nav'), noteBack=$('note-back');
let activeStage=-1, returnFromNote=null, noteSource=null;
const h2=text=>`<h2 id="note-title">${esc(text)}</h2>`;
const facts=(label,value)=>`<div class="fact"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;
const goLink=(label,action)=>`<button class="paper-link" ${action}>${esc(label)}</button>`;
function displayNote(context,contents,opts={}){
  cancelPageRequest();noteSource?.settle();
  finishTurn();closeDirectory();
  $('note-context').textContent=context;
  noteBody.innerHTML=contents;noteNav.innerHTML=opts.nav||'';
  noteNav.hidden=!opts.nav;noteBack.hidden=!opts.back;returnFromNote=opts.back||null;
  leaflet.classList.toggle('wide',!!opts.wide);
  if(!leaflet.open)leaflet.showModal();
  leaflet.querySelector('[data-dismiss]').focus({preventScroll:true});noteBody.scrollTop=0;
}
function closeNote(){
  cancelPageRequest();
  if(leaflet.open){
    const source=noteSource?.fold();noteSource=null;
    leaflet.close();leaflet.classList.remove('ink-note');source?.focus({preventScroll:true});
  }
  if(activeStage>=0){activeStage=-1;address();}
  returnFromNote=null;
}
function describe(route){
  activeStage=-1;address();
  displayNote(`Связка ${pad(current)} / ${chapterGroup(route)}`,
    `${h2(route.title)}<p>${esc(route.intro)}</p><h3>Результат</h3><p>${esc(route.result)}</p>`,
    {nav:goLink('Блок-схема','data-unfold')+goLink('К первому этапу','data-stage="0"')});
}
function stageNote(i,personId='',source=null){
  const route=chapters[current], stage=route.stages?.[i];if(!stage)return;
  activeStage=i;address();
  // Set the stock before showModal, including in motion-free mode. The
  // physical sheet keeps its colour while reading the neighbouring steps.
  if(source)leaflet.classList.toggle('ink-note',source.ink);
  const actors=[...stage.people].sort((a,b)=>(a.phase||1)-(b.phase||1));
  const multiple=actors.some(p=>p.phase>1);
  if(personId&&!actors.some(p=>p.person===personId))personId='';
  const roles=actors.map((p,j)=>`<details class="assignment" data-assignee="${esc(p.person)}" ${(personId?p.person===personId:!j)?'open':''}>
    <summary><span><b>${esc(people[p.person].name)}</b> ${p.optional?'<small>По необходимости</small>':''}${multiple?`<small>Шаг ${p.phase||1}</small>`:''}<span class="task">${esc(p.role)}</span></span></summary>
    <p>${esc(p.detail)}</p>
  </details>`).join('');
  const links=(stage.branches||[]).map(b=>{
    const j=route.stages.findIndex(s=>s.id===b.to);
    return goLink(`${b.label} · ${pad(j+1)}`,`data-stage="${j}"`);
  }).join('');
  const inOrder=route.stages[i+1];
  displayNote(`${human(route)} / ${pad(i+1)} из ${pad(route.stages.length)}`,
    `${h2(stage.title)}<div class="note-grid"><section class="narrative"><p>${esc(stage.text)}</p>
      <h3>Передача</h3><p><b>${esc(stage.packet)}</b></p><p>${esc(stage.handoff)}</p>
      ${links?`<div class="branch-links">${links}</div>`:''}
      ${stage.rule?`<details class="rule"><summary>Правило этапа</summary><p>${esc(stage.rule)}</p></details>`:''}
    </section><section class="assignments"><h3>Кто за что отвечает</h3>${roles}</section></div>`,
    {wide:true,nav:(i?`<button class="paper-link" data-stage="${i-1}">${esc(route.stages[i-1].name)}</button>`:`<button class="paper-link" data-about>О связке</button>`)+
     (inOrder?goLink(inOrder.name,`data-stage="${i+1}"`):goLink(insert.open?'К схеме':'К развороту','data-dismiss'))});
  if(personId){
    // On a phone a long explanation can leave half of the title hidden.
    // Keep the opening at the top when the selected role is already visible.
    const target=noteBody.querySelector('.assignment[open] summary');
    if(target&&target.getBoundingClientRect().bottom>noteBody.getBoundingClientRect().bottom)
      target.scrollIntoView({block:'center',behavior:'instant'});
  }
  if(source){noteSource=source;source.unfold();}
}
function table(columns,rows){
  return `<div class="table-box" tabindex="0"><table><thead><tr>${columns.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(s=>`<td>${esc(s)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function testNote(t){
  const summary=t.summaryTable;
  const rows=t.rows.map((r,i)=>`<details class="test-result"><summary><span class="row-index">${pad(i+1)}</span><strong>${esc(r.name)}</strong><span class="score">${esc(r.value)}</span></summary>
    <p>${esc(r.note)}</p><dl>${r.facts.map(f=>facts(f.label,f.value)).join('')}</dl></details>`).join('');
  displayNote(`Тесты моделей / ${labData.date}`,`${h2(t.title)}<details class="rule"><summary>Как проверяли</summary><p>${esc(t.protocol)}</p></details>
    ${summary?`<details class="rule"><summary>Сводные результаты</summary>${table(summary.columns,summary.rows)}</details>`:''}
    <h3>${esc(t.metric)}</h3>${rows}`,{wide:true});
}
function priceNote(item,fromRoute=false,mount){
  previousPrice=()=>priceNote(item,fromRoute,mount);
  const budget=labData?.costs||tariff;
  const pools=budget.pools, tokens=item.tokens?facts('Объём',item.tokens):'';
  const values=item.shares.map(s=>{
    const p=pools.find(p=>p.id===s.pool);
    const cash=s.display.includes('$');
    const bar=cash?'':`<meter min="0" max="100" value="${Number(s.percent)}" aria-label="${esc(p.title)}" aria-valuetext="${esc(s.display)}"></meter>`;
    return `<div class="share"><div><b>${cash?'Доплата OpenRouter':esc(p.title)}</b><span>${esc(s.display)}</span></div>${bar}</div>`;
  }).join('');
  const commands=item.phases.map(p=>`<p>${esc(p.title)}</p><code>${esc(p.cmd)}</code>`).join('');
  displayNote(`Расход / ${budget.date}`,`${h2(item.title)}<p>${esc(item.note)}</p><dl>${item.apiCost?facts('По ставкам API',item.apiCost):''}${tokens}</dl>
    <h3>${item.shares.some(s=>s.display.includes('$'))?'Доли лимитов и доплаты':'Доли лимитов'}</h3>${values}${commands?`<details class="rule"><summary>Запуск по этапам</summary>${commands}</details>`:''}`,
    {nav:goLink('Ставки и подписки','data-entry="rates" data-index="0"')+(fromRoute?goLink('Все расчёты',`data-jump="${chapters.findIndex(c=>c.id==='limits')}"`):'')});
  mount?.(noteBody);
}
function ratesNote(){
  const costs=labData?.costs||tariff;
  const pool=costs.pools.map(p=>`<details class="rule"><summary>${esc(p.title)} · ${esc(p.period)}</summary><p>${esc(p.detail)}</p></details>`).join('');
  displayNote(`Расход / ${costs.date}`,`${h2('Ставки и подписки')}${pool}<h3>Ставки API</h3>${table(['Модель','Вход','Кэш','Выход'],(costs.rates||[]).map(p=>[p.name,p.input,p.cache,p.output]))}`,{wide:true,back:previousPrice});
}
let previousPrice=null;
function openEntry(type,i){
  const tag=chapters[current].title;
  if(type==='test')testNote(labData.tests[i]);
  else if(type==='price')priceNote(labData.costs.cases[i]);
  else if(type==='rates'){if(!leaflet.open)previousPrice=null;ratesNote();}
  else if(type==='rule'){
    const entry=labData.rules[i];displayNote(tag,h2(entry.title)+`<p>${esc(entry.body)}</p>`);
  }else if(type==='lead'){
    const entry=data.leads[i];displayNote(tag,h2(entry.role)+`<h3>${esc(people[entry.person].name)}</h3><p>${esc(entry.detail)}</p>`);
  }else if(type==='launch'){
    const entry=data.launch[i];displayNote(tag,h2(entry.title)+`<p>${esc(entry.text)}</p>`);
  }else if(type==='cast'){
    displayNote(tag,h2('Все модели')+Object.entries(people).map(([id,p])=>{
      const jobs=routes.map((r,i)=>[i+1,r.stages.filter(s=>s.people.some(a=>a.person===id))]).filter(pair=>pair[1].length);
      return `<details class="rule"><summary>${esc(p.name)} · ${esc(p.family)}</summary>${jobs.length?jobs.map(([i,stages])=>goLink(human(chapters[i])+': '+stages.map(s=>s.name).join(', '),`data-jump="${i}"`)).join(''):'<p>Нет текущих назначений.</p>'}</details>`;
    }).join(''));
  }
}
function offlineNote(action,err){
  console.warn('Приложение к атласу:',err);
  displayNote('Приложение',h2('Нет связи')+'<p>Таблицы не загрузились. Проверь соединение и попробуй ещё раз.</p>',{nav:goLink('Повторить',action)});
}
// Write the typeset DOM, not a second bitmap of the page. One pen owns one
// score. A page flip can freeze it at any point, including part of a glyph.
const nib=$('nib');
let penWork=null;
const penOrigin=()=>getComputedStyle(nib).transform;
const easeInk=v=>v*v*(3-2*v);
const clampInk=x=>Math.max(0,Math.min(1,x));
const penPose=(x,y,a,s=1)=>`translate3d(${(x-.4).toFixed(2)}px,${(y-nibHalf).toFixed(2)}px,0) rotate(${a.toFixed(2)}deg) scale(${s.toFixed(3)})`;
let nibHalf=0;
function uncoverInk(){
  const page=pages.querySelector(':scope>.right');
  if(!page)return;
  page.classList.remove('unprinted','in-progress');
  for(const item of page.querySelectorAll('[data-ink]')){
    item.style.removeProperty('clip-path');delete item.dataset.ink;
  }
  for(const row of page.querySelectorAll('.ruled-in')){
    row.classList.remove('ruled-in');row.style.removeProperty('--ruled');
  }
  for(const stroke of page.querySelectorAll('.ink-loop'))stroke.remove();
  for(const print of page.querySelectorAll('.full-thread'))print.classList.remove('full-thread');
}
function parkPen(){
  nib.classList.remove('writing');nib.style.removeProperty('transform');
}
function stopInk(departing=false){
  const run=penWork;
  if(run){
    penWork=null;
    cancelAnimationFrame(run.frame);
    // Commit the *current* transform before dropping the flight. The next
    // arc takes off from this very tip, not from the pen rest on the desk.
    if(departing)nib.style.transform=penOrigin();
    run.air?.cancel();
  }
  if(!departing){
    parkPen();
    if(run||pages.querySelector('.unprinted,.in-progress'))uncoverInk();
  }
}
function flyPen(origin,duration,single,right){
  const run=penWork={frame:0,air:null,started:performance.now()};
  nibHalf=nib.offsetHeight*.5;
  const deskBox=$('stand').getBoundingClientRect();
  // Measure in the plane of the book, not the tilted face in #lift.
  const head=right.querySelector('.running>span');
  const x=deskBox.left+deskBox.width*(single?.25:.5)+head.offsetLeft-3;
  const line=single&&head.querySelector('.mini-title')||head;
  const y=deskBox.top+head.offsetTop+parseFloat(getComputedStyle(line).lineHeight)*.67;
  const m=new DOMMatrix(origin),sx=m.e,sy=m.f+nibHalf;
  const dx=x-sx,height=Math.max(22,Math.min(114,innerHeight*.117));
  const approach=Math.min(90,Math.abs(dx)*.21+14);
  nib.classList.add('writing');nib.style.removeProperty('transform');
  // Lift, arc above the turning edge, rotate the wrist, settle on the new stock.
  run.air=nib.animate([
    {transform:origin,offset:0,easing:'cubic-bezier(.19,.46,.33,1)'},
    {transform:penPose(sx+dx*.055+Math.min(27,innerWidth*.048),Math.max(42,sy-height*.74),-55,1.075),offset:.16,easing:'cubic-bezier(.34,.02,.34,.98)'},
    {transform:penPose(x+approach,Math.max(36,y-29),-25,1.055),offset:.82,easing:'cubic-bezier(.23,.22,.51,1)'},
    {transform:penPose(x,y-5,-18,.96),offset:1}
  ],{duration,fill:'both'});
}
// Group the actual glyph boxes, including a balanced two-line title or a short
// last line. Fixed-width sweeps leave the nib tracing a blank margin instead.
function typeLines(node,box){
  const walk=document.createTreeWalker(node,NodeFilter.SHOW_TEXT),range=document.createRange(),lines=[];
  while(walk.nextNode()){
    const text=walk.currentNode;if(!text.nodeValue.trim())continue;
    range.selectNodeContents(text);
    for(const r of range.getClientRects()){
      if(r.width<.1||r.height<.1)continue;
      const y=(r.top+r.bottom)/2, line=lines.find(a=>Math.abs((a.top+a.bottom)/2-y)<r.height*.55);
      if(line){line.left=Math.min(line.left,r.left);line.right=Math.max(line.right,r.right);line.top=Math.min(line.top,r.top);line.bottom=Math.max(line.bottom,r.bottom);}
      else lines.push({left:r.left,right:r.right,top:r.top,bottom:r.bottom});
    }
  }
  return lines.length?lines.sort((a,b)=>a.top-b.top):[box];
}
function inkScore(right){
  const list=[],markers=[],rulers=[],fragments=[];
  const pos=(x,y,tilt=0)=>({x,y,tilt});
  const width=right.getBoundingClientRect().width;
  const clear=node=>{node.style.removeProperty('clip-path');delete node.dataset.ink;};
  function ruleIn(row){
    rulers.push(row);
    return t=>{
      if(t<1)row.style.setProperty('--ruled',t);
      else {row.classList.remove('ruled-in');row.style.removeProperty('--ruled');}
    };
  }
  // One pass per physical line, without splitting or reflowing the type. Keep
  // all earlier lines inside the clip when the wrist returns to the margin.
  function text(node,kind,rule,done){
    const b=node.getBoundingClientRect();if(b.width<1||b.height<1)return;
    markers.push(node);
    const lines=typeLines(node,b),w=node.offsetWidth,h=node.offsetHeight;
    for(const [i,l] of lines.entries()){
      const top=i?((lines[i-1].bottom+l.top)*.5-b.top)*h/b.height:-6;
      const bottom=i<lines.length-1?((l.bottom+lines[i+1].top)*.5-b.top)*h/b.height:h+6;
      const size=l.bottom-l.top,slant=Math.min(size*.15,5),sway=Math.min(size*.14,3.4);
      const x0=l.left-slant-1,x1=l.right+slant+1,y=l.top+size*.67;
      const span=x1-x0,cycles=Math.min(6,span/size*.68);
      const pose=t=>{
        const beat=t*cycles*Math.PI*2;
        return pos(x0+span*t,y+sway*(.8*Math.sin(beat)+.25*Math.sin(beat*2.4)),2.1*Math.sin(t*Math.PI*2));
      };
      const paint=t=>{
        const x=(x0+span*t-b.left)*w/b.width;
        const edge=(u,j)=>`${(x+(1-u*2)*slant+j*sway).toFixed(2)}px ${(top+(bottom-top)*u).toFixed(2)}px`;
        node.style.clipPath=`polygon(-6px -6px,calc(100% + 6px) -6px,calc(100% + 6px) ${top}px,${edge(0,0)},${edge(.22,-.45)},${edge(.42,.24)},${edge(.67,-.24)},${edge(.85,.36)},${edge(1,0)},-6px ${bottom}px)`;
        if(!i&&rule)rule(t);
      };
      const finish=()=>{
        if(i===lines.length-1){clear(node);if(!i)rule?.(1);done?.();}
        else paint(1);
      };
      const weight=kind==='number'?38:49+118*Math.sqrt(span/width);
      list.push({node,kind,weight,pose,paint,finish});
    }
  }
  // The two ends of a running head/folio are separate pieces of type. Lift
  // between them instead of slowly writing through the empty space.
  function margin(node){
    const line=ruleIn(node);
    markers.push(node);
    text(node.firstElementChild,'margin',t=>{node.dataset.ink='margin';line(t);});
    // Only clip the number itself. The page corner must still accept a
    // click while the pen is busy with the first lines of this page.
    text(node.querySelector('.folio-label')||node.lastElementChild,'margin',null,()=>clear(node));
  }
  const map=right.querySelector('.route-map'),full=map&&pathThrough(map);
  const matrix=full?.getScreenCTM();
  // A fresh path for each continuous stroke: the link, then the ring. The
  // digit between them has its own contact. Do not reveal it under the loop.
  function stroke(d,kind){
    const node=full.cloneNode(false);node.setAttribute('d',d);node.classList.add('ink-loop');
    const length=node.getTotalLength();
    node.style.strokeDasharray=String(length);node.style.strokeDashoffset=String(length);
    fragments.push(node);markers.push(node);
    const pose=t=>{
      const p=node.getPointAtLength(t*length).matrixTransform(matrix);
      return pos(p.x,p.y,Math.sin(t*Math.PI*2)*3);
    };
    const paint=t=>{node.style.strokeDashoffset=String(length*(1-t));};
    const finish=()=>{node.style.strokeDasharray='';node.style.strokeDashoffset='';delete node.dataset.ink;};
    list.push({node,kind,weight:kind==='loop'?109:53,pose,paint,finish});
  }
  margin(right.querySelector('.running'));
  for(const [i,row] of [...right.querySelectorAll('li')].entries()){
    const lap=matrix&&full.laps[i];
    if(lap?.link)stroke(lap.link,'link');
    text(row.querySelector('.ordinal'),'number');
    if(lap)stroke(lap.loop,'loop');
    text(row.querySelector('.stage-copy,button>span:nth-child(2)'),'row',i?ruleIn(row):null);
    const sub=row.querySelector('small');if(sub)text(sub,'detail');
  }
  margin(right.querySelector('.page-foot'));
  // Switch guards only after every clip is in place, in the same frame.
  for(const target of markers)target.dataset.ink='waiting';
  for(const row of rulers)row.classList.add('ruled-in');
  if(fragments.length){full.classList.add('full-thread');full.parentNode.append(...fragments);}
  right.classList.add('in-progress');right.classList.remove('unprinted');
  return list;
}
function writePage(right){
  const run=penWork;
  if(!run||stopMotion()||document.hidden){trace();return;}
  try{
    const matrix=new DOMMatrix(penOrigin());
    const score=inkScore(right);
    if(!score.length){trace();return;}
    const first={x:matrix.e+.4,y:matrix.f+nibHalf,tilt:0},width=right.offsetWidth;
    let cursor=0,previous=first,index=0;
    for(const [i,mark] of score.entries()){
      mark.start=cursor;mark.from=previous;mark.to=mark.pose(0);
      const span=Math.hypot(previous.x-mark.to.x,previous.y-mark.to.y);
      // Long returns follow an arc; small lifts between number and ring
      // must not take as long as drawing the ring itself.
      const travel=10+Math.min(95,104*span/width);
      cursor+=i?travel:42;mark.contact=cursor;
      cursor+=mark.weight;mark.end=cursor;previous=mark.pose(1);
    }
    const time=performance.now();
    // Include the actual flight time. Avoid racing the pen after a delayed frame.
    const pace=cursor/Math.max(1980,(sheetSize.matches?2930:3040)-(time-run.started));
    nib.style.transform=penOrigin();run.air.cancel();run.air=null;
    function tick(now){
      if(penWork!==run)return;
      const at=Math.max(0,now-time)*pace;
      while(index<score.length&&score[index].end<=at){score[index++].finish();}
      if(index===score.length){stopInk();return;}
      const part=score[index];let p,pressure=0;
      if(at<part.contact){
        const t=clampInk((at-part.start)/(part.contact-part.start)),s=easeInk(t);
        const a=part.from,b=part.to,hop=Math.sin(t*Math.PI);
        pressure=hop;
        const dx=b.x-a.x,dy=b.y-a.y;
        p={x:a.x+dx*s+hop*Math.min(86,Math.abs(dy)*.174),y:a.y+dy*s-hop*Math.min(32,Math.abs(dx)*.078),tilt:-hop*3};
      }else{
        const t=clampInk((at-part.contact)/(part.end-part.contact));
        if(part.node.dataset.ink!==part.kind)part.node.dataset.ink=part.kind;
        const touch=t-.055*Math.sin(2*Math.PI*t);
        part.paint(touch);p=part.pose(touch);
      }
      const angle=-16-31*clampInk((p.y-80)/Math.max(170,innerHeight*.35))+2.25*Math.sin((now-time)*.009)+p.tilt;
      nib.style.transform=penPose(p.x,p.y,angle,.959+pressure*.041);
      run.frame=requestAnimationFrame(advance);
    }
    function advance(now){
      try{tick(now);}catch(err){if(penWork===run)trace();console.warn('Перо:',err.message);}
    }
    tick(time);
  }catch(err){trace();console.warn('Перо:',err.message);}
}

// One path in the coordinates of the actual step buttons. The compositor
// bends only paper: the pen and the ink score live in ink.js.
const binding=$('binding');
let moving=null, resizeFrame=0;
function pathThrough(map){
  const thread=map.querySelector('.thread');
  const w=map.clientWidth,h=map.clientHeight;
  if(!w||!h)return;
  const spots=[...map.querySelectorAll('.ordinal')].map(o=>{
    let a=o,x=0,y=0;
    while(a&&a!==map){x+=a.offsetLeft;y+=a.offsetTop;a=a.offsetParent;}
    return [x+o.offsetWidth/2,y+o.offsetHeight/2,o.offsetWidth*.53];
  });
  if(!spots.length)return;
  const f=n=>+n.toFixed(2);
  let d=''; const laps=[];
  for(const [i,[x,y,r]] of spots.entries()){
    const offset=i%2?1:-1;
    const px=x+offset*.045*r;
    let link='';
    if(i){
      const top=spots[i-1][1]+spots[i-1][2], end=y-r-3,mid=(top+end)/2;
      link=`M${f(x)} ${f(top+1)}Q${f(px-1.6)} ${f(mid)} ${f(px)} ${f(end)}`;
    }
    let loop=`M${f(px-r*(i?.14:.21))} ${f(y-r)}`;
    loop+=`C${f(x+1.19*r)} ${f(y-1.15*r)} ${f(x+1.44*r)} ${f(y+.62*r)} ${f(px+.34*r)} ${f(y+.946*r)}`;
    loop+=`C${f(x-.52*r)} ${f(y+1.22*r)} ${f(x-1.11*r)} ${f(y+.48*r)} ${f(x-r)} ${f(y-.15*r)}`;
    loop+=`C${f(x-.81*r)} ${f(y-1.02*r)} ${f(x-.1*r)} ${f(y-1.16*r)} ${f(px+.32*r)} ${f(y-.91*r)}`;
    laps.push({link,loop});d+=link+loop;
  }
  thread.setAttribute('viewBox',`0 0 ${w} ${h}`);
  const path=thread.querySelector('path');path.setAttribute('d',d);path.laps=laps;
  return path;
}
function trace(){
  stopInk();
  const map=pages.querySelector('.route-map');
  if(map)pathThrough(map);
}
function seat(pair){
  const order=[pair.left,pair.right].filter(Boolean);
  for(const face of order){face.classList.remove('reverse-face');face.querySelector('.flex-light')?.remove();}
  pages.replaceChildren(...order);lift.replaceChildren();
  reader.classList.remove('opening','turning');pages.inert=false;
}
function finishTurn(departing=false){
  if(moving)moving(false,departing);
  stopInk(departing);
}
// A cone with its (virtual) point below the spine. Each band shares a whole
// generator with the previous one. Fit the tangent in the plane normal to
// that generator, so neither edge can stretch or separate from its neighbour.
function curlFrames(count,aspect,sign,single){
  const frames=Array.from({length:count},()=>({poses:[],facing:1,edge:1})),pi=Math.PI;
  const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
  for(let step=0;step<=32;step++){
    const t=step/32;
    // Coordinates relative to the apex: outward from spine, up, toward eye.
    let x=0,y=1,z=0;
    for(let i=0;i<count;i++){
      const u=(i+.5)/count, slope=aspect*i/count;
      const c=1/Math.hypot(1,slope), s=slope*c;
      // Pick up the free corner first. A small overbend on the far side
      // levels the rim while the last ridge is still up at the binding.
      const phase=ease((t-.29*(1-u))/(.71-.14*u));
      const angle=pi*(single ? .5*phase+.19*u*4*t*(1-t)*phase :
        phase+.14*u*u*ease((t-.49)/.19)*ease((.84-t)/.19));
      const a=Math.cos(angle),b=Math.sin(angle),dot=a*x+b*z;
      const k=c/Math.sqrt(1-dot*dot),m=s-k*dot;
      const dx=k*a+m*x,dy=m*y,dz=k*b+m*z;
      const vx=(x-s*dx)/c,vy=(y-s*dy)/c,vz=(z-s*dz)/c;
      const basis=[dx,-sign*dy,sign*dz,0,-sign*vx,vy,-vz,0,
        sign*(dy*vz-dz*vy),dx*vz-dz*vx,dx*vy-dy*vx,0,0,0,0,1];
      const band=frames[i],normal=basis[10];
      if(normal<=0&&band.facing>0)band.edge=(step-1+band.facing/(band.facing-normal))/32;
      band.facing=normal;
      band.poses.push({transform:`matrix3d(${basis.map(n=>+n.toFixed(7))})`});
      const next=aspect*(i+1)/count,h=Math.hypot(1,next);
      x=(vx+next*dx)/h;y=(vy+next*dy)/h;z=(vz+next*dz)/h;
    }
  }
  return frames;
}
// Switch the print edge-on. Masking and backface culling together can
// expose mirrored text in WebKit. Each facet only composites one surface.
function revealAt(node,edge,play,from=0){
  play(node,[{opacity:from,offset:0,easing:'steps(1,end)'},{opacity:1-from,offset:edge},{opacity:1-from,offset:1}]);
}
function curlLeaf(front,reverse,back,single,play){
  const leaf=el('div','leaf fold'+(back?' backward':''));
  // The appendix prints dozens of vector rings per face. Bound the
  // number of temporary copies independently of screen resolution.
  const engraved=(back?front:reverse).querySelector('.guilloche');
  const count=engraved?4:single?5:6,apex=3.5,sign=back?-1:1;
  const frames=curlFrames(count,binding.clientWidth/(2*binding.clientHeight*(apex-1)),sign,single);
  const rake=apex/(apex-1);
  leaf.style.setProperty('--apex',`${apex*100}%`);
  let clock;
  for(let i=0;i<count;i++){
    const panel=el('div','facet');
    const lo=100*i/count,hi=100*(i+1)/count;
    // Overprint beyond both cuts to cover subpixel antialiasing. The print
    // itself is always registered to the complete, unscaled sheet.
    const cut=(n,d)=>`calc(${back?100-n:n}% + ${sign*d}px)`;
    panel.style.clipPath=`polygon(${cut(lo*rake,-1.5)} 0,${cut(hi*rake,1.5)} 0,${cut(hi,1.5)} 100%,${cut(lo,-1.5)} 100%)`;
    // A clean incoming sheet has no print to duplicate across the facets.
    // The departing sheet keeps its exact partial stroke, even in the curl.
    const recto=i===count-1?front:front.cloneNode(!front.classList.contains('unprinted'));
    const verso=i===count-1?reverse:reverse.cloneNode(!reverse.classList.contains('unprinted'));
    verso.classList.add('reverse-face');
    revealAt(recto,frames[i].edge,play,1);
    revealAt(verso,frames[i].edge,play);
    const glint=el('div','flex-light');
    const light=(x,opacity,offset)=>({transform:`translateX(${sign*x}%) scaleX(${sign})`,opacity,offset});
    play(glint,[light(17,0,0),light(10,.74,.22),light(0,1,.47),light(-9,.78,.7),light(-19,0,1)]);
    panel.append(recto,verso,glint);leaf.append(panel);
    const motion=play(panel,frames[i].poses);
    if(!i)clock=motion;
  }
  return {leaf,clock};
}
function hardCover(front,reverse,back,single,play){
  const leaf=el('div','leaf cover-turn'+(back?' backward':''));
  const edge=single ? .72 : .467;
  if(!single){
    // Carry the overhang of the front board with the cover, not the desk.
    const lining=el('div','lining','<div class="board back-left"></div>');
    leaf.append(lining);
    revealAt(lining,edge,play,back?1:0);
    reverse.classList.add('reverse-face');
    revealAt(reverse,edge,play);
  }
  revealAt(front,edge,play,1);
  leaf.append(front);
  if(reverse)leaf.append(reverse);
  const shine=el('div','flex-light');leaf.append(shine);
  play(shine,[{opacity:0},{opacity:.63,offset:.45},{opacity:0,offset:single ? .7 : .95},{opacity:0}]);
  const frames=[0,.035,.14,.33,.56,.765,.91,.982,1].map(v=>({
    transform:`rotateY(${(back?1:-1)*(single?103:180)*v}deg)`}));
  return {leaf,clock:play(leaf,frames)};
}
function flip(pair,before,after,animate){
  releaseTouch(true);
  const previous={left:pages.querySelector(':scope>.left'),right:pages.querySelector(':scope>.right')};
  const single=sheetSize.matches, back=after<before, closing=after===0;
  const plate=pair.left?.querySelector('img.plate');
  if(plate)plate.decoding='sync';
  if(!animate||stopMotion()||!previous.right||!Element.prototype.animate||document.hidden||before===after){
    reader.classList.toggle('shut',closing);seat(pair);trace();return;
  }
  const opening=before===0,hard=opening||closing,left=back&&!single;
  const duration=hard?830:single?560:760;
  const departure=penOrigin();
  if(!closing)pair.right.classList.add('unprinted');
  reader.classList.add('turning');
  if(opening)reader.classList.add('opening');
  let front,reverse,under;
  if(single){
    front=back?pair.right:previous.right;under=[back?previous.right:pair.right];
    // In one-page mode only the stock, never a desktop frontispiece, can
    // peek around the edge of the rolled sheet.
    if(!hard)reverse=el('div','page paper '+(front.classList.contains('night')?'night':'day'));
  }else if(back){
    front=previous.left;reverse=pair.right;under=[pair.left,previous.right];
  }else{
    front=previous.right;reverse=pair.left;under=[previous.left,pair.right];
  }
  pages.inert=true;pages.replaceChildren(...under.filter(Boolean));
  reader.classList.toggle('shut',closing);
  const timing={duration,easing:'linear',fill:'both',direction:single&&back?'reverse':'normal'};
  const effects=[];
  function play(node,frames){const effect=node.animate(frames,timing);effects.push(effect);return effect;}
  const {leaf,clock}=(hard?hardCover:curlLeaf)(front,reverse,left,single,play);
  if(single&&!hard){
    play(leaf,[{opacity:1},{opacity:1,offset:.84},{opacity:0}]);
  }
  const shadow=(behind,landing)=>{
    const cast=el('div','cast-light'+(behind?' behind':'')+(hard&&behind?' on-desk':''));
    const pose=(offset,scale,opacity,skew)=>({offset,opacity,
      transform:`scaleX(${scale}) skewX(${(behind!==landing?1:-1)*skew}deg)`});
    play(cast,landing?[pose(0,.02,0,0),pose(.31,.19,.15,0),pose(.50,.46,.5,4),pose(.61,.92,.77,7),pose(.74,1.14,.78,3),pose(.89,1.05,.31,1),pose(1,1,0,0)]:
      [pose(0,1,0,0),pose(.25,1.14,.62,4),pose(.41,.99,.77,7),pose(.55,.55,.62,6),pose(.72,.25,.31,2),pose(1,.03,0,0)]);
    return cast;
  };
  lift.replaceChildren(shadow(left,false));
  if(!single)lift.append(shadow(!left,true));
  lift.append(leaf);
  if(!closing)flyPen(departure,duration,single,pair.right);
  else parkPen(); // Keep the last stroke on the departing page under the board.
  let finished=false;
  moving=(write,departing=false)=>{
    if(finished)return;finished=true;moving=null;clock.onfinish=null;clock.oncancel=null;
    for(const a of effects)a.cancel();seat(pair);
    if(write&&!closing)writePage(pair.right);
    else if(!departing)trace();
  };
  const complete=moving;
  clock.onfinish=()=>complete(true);clock.oncancel=()=>complete(false);
  // A cold print under a backward flip can be exposed on the very first
  // frame. Hold the closed edge until it is drawable. A second flick owns
  // its own animations and must never restart this one.
  if(!single&&!closing&&((plate&&!plate.complete)||document.fonts.status==='loading')){
    const flights=[...effects,penWork.air];
    for(const animation of flights)animation.pause();
    Promise.allSettled([plate?.decode(),document.fonts.ready]).then(()=>{
      if(moving!==complete)return;
      for(const animation of flights)animation.play();
    });
  }
}
function remeasure(){
  if(resizeFrame)return;
  resizeFrame=requestAnimationFrame(()=>{
    resizeFrame=0;finishTurn();trace();
  });
}
window.addEventListener('resize',remeasure,{passive:true});
sheetSize.addEventListener('change',remeasure);
document.addEventListener('visibilitychange',()=>{if(document.hidden)finishTurn();});
window.addEventListener('pagehide',()=>finishTurn());

// One stable hit box, one moving line of type. All motion settles in CSS;
// pointer events only schedule work when the pointer actually moved.
const fineHand=matchMedia('(any-hover: hover) and (any-pointer: fine)');
const touchSelector=[
  '#pages .paper button','#pages .abstract','#pages .reference-date','#pages .running > span',
  '#pages .page-foot > span','#pages .chapter-title:not(:has(button))','#pages div.plate-bay',
  '#reader .mast button','#reader .dock button','#reader .colophon > span',
  '#directory button','#directory-heading','#leaflet button','#leaflet summary',
  '#leaflet h2','#leaflet h3','#leaflet p','#leaflet .fact','#leaflet .share',
  '#insert-foot button','#insert-foot .sheet-guide > span','.insert-titlebar > *',
  '#insert .lg-row','#insert .lg-stat','#insert .lg-sum','#insert .lg-payment > span:not(.lg-dots)',
  '#insert .lg-mode','#insert .lg-limits > span','#insert .lg-label'
].join(',');
let touchItem=null,touchFrame=0,handX=0,handY=0;
function releaseTouch(immediate=false){
  if(touchFrame)cancelAnimationFrame(touchFrame);touchFrame=0;
  if(!touchItem)return;
  const {element}=touchItem;touchItem=null;
  if(immediate||!element.style.getPropertyValue('--quill-x'))element.classList.remove('quill-touch');
  element.style.removeProperty('--quill-x');element.style.removeProperty('--quill-y');
  element.style.removeProperty('--quill-r');element.style.removeProperty('--quill-s');
  delete element.dataset.touch;
}
function moveType(){
  touchFrame=0;if(!touchItem)return;
  const {element,box,type}=touchItem;
  if(!element.isConnected){releaseTouch(true);return;}
  const clamp=x=>Math.max(-1,Math.min(1,x));
  const x=clamp((handX-box.left)/box.width*2-1),y=clamp((handY-box.top)/box.height*2-1);
  const plate=type==='plate', row=type==='row',title=type==='title',link=type==='link';
  const dx=x*(plate?5.5:row?3.45:title?3.1:link?1.9:1.25)+(row?2.25:0);
  const dy=(plate?-4.8:row?-2.5:title?-2.9:link?-1.95:-1.45)+y*(plate?3.7:1.12);
  const rot=(plate?-.95:0)+x*(plate?1.55:title?.44:row?.32:link?.48:.18);
  element.style.setProperty('--quill-x',dx.toFixed(2)+'px');
  element.style.setProperty('--quill-y',dy.toFixed(2)+'px');
  element.style.setProperty('--quill-r',rot.toFixed(3)+'deg');
  element.style.setProperty('--quill-s',plate?'1.024':row?'1.012':title?'1.015':link?'1.022':'1.005');
}
function touchPrint(event){
  if(event.pointerType==='touch'||event.buttons||!fineHand.matches||stopMotion()||document.hidden){releaseTouch();return;}
  const host=event.target.closest?.(touchSelector);
  if(!host||host.closest('#lift,.unprinted,[data-flight],.stripped')||host.closest('[data-ink]')||host.querySelector('[data-ink]')){releaseTouch();return;}
  if(touchItem?.host!==host){
    releaseTouch();
    const box=host.getBoundingClientRect();if(!box.width||!box.height)return;
    const plate=host.matches('.plate-bay'),row=host.matches('.steps button,.reference-list button,#directory-list button');
    const title=host.matches('h2,.chapter-title button,.mini-title');
    const element=plate?host.firstElementChild:row?host.querySelector('.stage-copy,span:nth-child(2)'):host.querySelector(':scope>.folio-label')||host;
    if(!element)return;
    const type=plate?'plate':row?'row':title?'title':host.matches('button,summary')?'link':'text';
    touchItem={host,element,box,type};
    element.classList.add('quill-touch');
    element.dataset.touch=type;
  }
  handX=event.clientX;handY=event.clientY;
  if(!touchFrame)touchFrame=requestAnimationFrame(moveType);
}
for(const name of ['pointerover','pointermove'])document.addEventListener(name,touchPrint,{passive:true});
// Remove transition metadata only after the line has physically settled.
function forgetType(e){
  const it=e.target;
  if(e.propertyName==='translate'&&it.classList.contains('quill-touch')&&!it.hasAttribute('data-touch')){
    it.classList.remove('quill-touch');
  }
}
document.addEventListener('transitionend',forgetType);
document.addEventListener('pointerout',e=>{if(touchItem&&!touchItem.host.contains(e.relatedTarget))releaseTouch();},{passive:true});
document.addEventListener('pointercancel',()=>releaseTouch(),{passive:true});
document.addEventListener('pointerdown',()=>releaseTouch(),{capture:true,passive:true});
for(const event of ['blur','pagehide','resize'])window.addEventListener(event,()=>releaseTouch(true));
document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseTouch(true);});

// A pleated paper index. The actual rows move along the hinges: the hit
// areas, keyboard navigation and reading order never depend on a screenshot.
const indexButton=$('directory-button'),indexList=$('directory-list');
const indexChoices=()=>[...indexList.querySelectorAll('button[data-jump]')];
let indexFlight=null;
function flattenIndex(){
  const position=indexFlight?.motion.effect.getComputedTiming().progress;
  indexFlight?.remove();
  return position;
}
function moveIndex(back,progress){
  if(stopMotion()||document.hidden||!directory.animate||(!back&&progress===1)||(back&&progress===0))return;
  const box=directory.getBoundingClientRect(),button=indexButton.getBoundingClientRect();
  if(!box.height)return;
  const anchor=button.left+button.width/2-box.left;
  // When the list is scrollable, fold the entire viewport as one panel.
  // This keeps its scroll offset and its clipped first/last rows intact.
  const short=indexList.scrollHeight>indexList.clientHeight+1;
  const parts=[directory.querySelector('.dialog-mast'),...(short?[indexList]:indexList.children)];
  const heights=parts.map(p=>p.getBoundingClientRect().height);
  const duration=back?205:465,animations=[],fx=[],frames=parts.map(()=>[]),lights=parts.map(()=>[]);
  const shade=el('i','index-shadow'),veil=back?el('i','index-wash'):null;
  const remove=()=>{
    for(const a of animations){a.oncancel=a.onfinish=null;a.cancel();}
    for(const it of fx)it.remove();
    shade.remove();veil?.remove();
    directory.classList.remove('refolding');directory.inert=false;
    delete directory.dataset.pleat;directory.style.removeProperty('--hinge');
    indexFlight=null;
  };
  function animate(node,keys){
    const a=node.animate(keys,{duration,fill:'both',direction:back?'reverse':'normal'});
    animations.push(a);if(progress!=null)a.currentTime=duration*(back?1-progress:progress);
    return a;
  }
  try{
    directory.style.setProperty('--hinge',anchor+'px');directory.dataset.pleat=short?'short':'full';
    directory.prepend(shade);
    if(back){
      // Close the dialog immediately. Only a non-interactive tail remains,
      // so another swipe or a fresh open never waits for the return.
      directory.inert=true;directory.classList.add('refolding');
      document.body.append(veil);animate(veil,[{opacity:0},{offset:.25,opacity:.29},{opacity:1}]);
    }
    const shadow=[],lift=[],ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
    // Each fold starts at the projected bottom edge of its predecessor.
    // Alternate the normals and let the lower creases release a beat later.
    for(let i=0;i<=32;i++){
      const t=i/32,appear=ease(t/.33),wave=ease(t/.82),swing=Math.sin(Math.PI*t);
      let y=0,z=0,rest=0;
      for(const [k,h] of heights.entries()){
        const delay=k*(short?.18:.075),u=ease((t-delay)/(.64-delay*.12));
        const a=(k%2?-1:1)*((short?1.31:1.43)*(1-u)-.055*Math.sin(Math.PI*ease((t-delay-.47)/.23)));
        frames[k].push({transform:`translate3d(0,${y-rest}px,${z}px) rotateX(${a}rad)`});
        lights[k].push({opacity:Math.min(1,Math.abs(Math.sin(a)))});
        rest+=h;y+=Math.cos(a)*h;z+=Math.sin(a)*h;
      }
      shadow.push({transform:`translateY(${6*swing}px) scaleY(${y/box.height})`,opacity:.38+.62*wave});
      const dy=(button.bottom-box.top-8)*(1-appear)+4*swing*(1-wave);
      lift.push({transform:`translateY(${dy}px) rotateZ(${-2.6*(1-wave)+.55*swing}deg) scale(${.45+.51*appear+.04*wave})`,opacity:ease(t/.14)});
    }
    for(const [k,pane] of parts.entries()){
      const highlight=el('i',k%2?'index-fold valley':'index-fold ridge');
      fx.push(highlight);pane.append(highlight);
      animate(pane,frames[k]);animate(highlight,lights[k]);
    }
    animate(shade,shadow);
    const motion=animate(directory,lift);
    indexFlight={motion,remove};motion.onfinish=motion.oncancel=()=>{if(indexFlight?.motion===motion)remove();};
  }catch(error){remove();console.warn('Оглавление:',error.message);}
}
function closeDirectory(){
  if(!directory.open)return;
  releaseTouch(true);
  const progress=flattenIndex();
  moveIndex(true,progress);directory.close();indexButton.setAttribute('aria-expanded','false');
}
function openDirectory(){
  if(directory.open)return;
  const progress=flattenIndex();
  dropSheet();finishTurn();closeNote();releaseTouch(true);
  directory.showModal();indexButton.setAttribute('aria-expanded','true');
  const active=indexList.querySelector('[aria-current]');
  active?.focus({preventScroll:true});active?.scrollIntoView({block:'nearest'});
  moveIndex(false,progress);
}
indexButton.addEventListener('click',openDirectory);
for(const type of ['resize','pagehide'])window.addEventListener(type,flattenIndex,{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)flattenIndex();});

// Inputs, URL and accessibility. The current spread is part of its shareable URL.
const insert=$('insert');
let loose=null, sheetRequest=0, tariff;
function dropSheet(){
  sheetRequest++;reader.classList.remove('fetching');
  if(loose?.open)loose.close(true);
}
async function unfold(view='scheme',instant=false,step=''){
  const route=chapters[current];if(!route?.stages)return;
  const ticket=++sheetRequest;
  closeNote();closeDirectory();finishTurn();
  if(loose?.open){loose.close(true);}
  reader.classList.add('fetching');
  try{
    const factory=await Atlas.getInsert();
    if(sheetRequest!==ticket||route!==chapters[current])return;
    if(!loose)loose=factory({$,el,esc,svg,pad,reader,pages,insert,people,chargeId,titleOf,stopMotion,stageNote,priceNote,closeNote,leaflet,address,
      costs:async()=>tariff||=await Atlas.costs()});
    await loose.show(route,current,view,instant);
    if(step&&sheetRequest===ticket){const ix=route.stages.findIndex(s=>s.id===step);if(ix>=0)stageNote(ix);}
  }catch(err){
    if(sheetRequest===ticket){dropSheet();offlineNote('data-unfold',err);}
  }finally{if(sheetRequest===ticket)reader.classList.remove('fetching');}
}
function warmInsert(e){if(e.target.closest('[data-unfold]')&&!navigator.connection?.saveData)Atlas.getInsert().catch(()=>{});}
pages.addEventListener('pointerover',warmInsert,{passive:true});
pages.addEventListener('focusin',e=>{
  if(penWork&&e.target.matches(':focus-visible')&&e.target.closest('.in-progress'))trace();
  warmInsert(e);
});
const titleAt=i=>i?human(chapters[i]):'Обложка';
let pendingRef='',baseHash='',addressQueued=false,addressClock=0;
function commitAddress(){
  addressQueued=false;
  if(!pendingRef||location.hash!==baseHash||location.hash===pendingRef)return;
  // Allow 50 immediate writes, then refill one per 750 ms (under 100 in 30 s).
  const now=performance.now(),interval=750,wait=addressClock-now-49*interval;
  if(wait<=0){
    addressClock=Math.max(addressClock,now)+interval;
    try{history.replaceState(null,'',pendingRef);return;}
    catch(e){if(e.name!=='SecurityError')throw e;}
  }
  // Retry only the latest view; location.replace would fire a stale hashchange.
  addressQueued=true;
  setTimeout(commitAddress,wait>0?Math.ceil(wait):interval);
}
function address(){
  const part=chapters[current], stage=part.stages?.[activeStage];
  const extra=loose?.open?'/'+loose.view:'';
  const ref=current?'#book/'+part.id+extra+(stage?'/'+stage.id:''):'#top';
  pendingRef=ref;baseHash=location.hash;
  if(!addressQueued){addressQueued=true;queueMicrotask(commitAddress);}
  document.title=(stage?stage.name+' · ':'')+(current?titleAt(current)+' · ':'')+'Связки · NWORK';
}
function updateBar(){
  $('edition').textContent=current?'Данные на '+data.date:'Сценарии и код';
  $('volume').textContent=current?titleAt(current):numWord(routes.length,'связка','связки','связок')+' NWORK';
  $('open-book').hidden=!!current;
  $('spoken').textContent=current?`${titleAt(current)}, разворот ${current} из ${chapters.length-1}`:'Обложка книги «Связки»';
  for(const button of indexChoices()){
    if(Number(button.dataset.jump)===current)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
  }
}
function syncQuiet(){
  const q=stopMotion();$('motion').hidden=reduce.matches;
  $('motion').querySelector('span').textContent=q?'С движением':'Без движения';
  $('motion').setAttribute('aria-pressed',String(q));$('motion').setAttribute('aria-label',q?'Включить анимацию':'Без движения');
  $('motion').title=q?'Включить анимацию':'Отключить анимацию';
  $('motion').querySelector('use').setAttribute('href',q?'#i-play':'#i-pause');reader.classList.toggle('quiet',q);
  if(q){flattenIndex();releaseTouch(true);finishTurn();trace();loose?.finish();}
}
// A fetch may outlive several flicks. Count from the last requested spread,
// not from the one still visible, and commit only the latest destination.
let waitingPage=null;
function cancelPageRequest(){
  if(!waitingPage)return;
  waitingPage=null;reader.removeAttribute('aria-busy');
}
async function jump(to,options={}){
  if(!Number.isInteger(to)||to<0||to>=chapters.length)return;
  dropSheet();closeDirectory();closeNote();finishTurn(to!==current&&!options.instant&&!stopMotion());
  const before=current;
  const target=chapters[to];
  const needsLab=to>routes.length && target.id!=='team';
  if(needsLab&&!labData){
    // Retreat while the appendix loads without filling in the abandoned side.
    const request=waitingPage={to};
    parkPen();reader.setAttribute('aria-busy','true');
    try{
      const archive=await Atlas.lab();
      if(request!==waitingPage)return;
      labData=archive;
    }catch(err){
      if(request===waitingPage){trace();offlineNote(`data-jump="${to}"`,err);}
      return;
    }finally{if(request===waitingPage)cancelPageRequest();}
  }
  if(current!==to||!pages.firstElementChild){
    const focused=document.activeElement;
    const focusLost=$('open-book')===focused||pages.contains(focused)||(!to&&(focused===desk||focused===$('to-cover')));
    const next=compose(to);
    current=to;activeStage=-1;
    flip(next,before,to,!options.instant);updateBar();
    if(focusLost)(to?desk:$('open-book')).focus({preventScroll:true});
  }
  if(options.view&&target.stages){unfold(options.view,true,options.stage);return;}
  const si=target.stages?.findIndex(s=>s.id===options.stage)??-1;
  if(si>=0)stageNote(si);else if(!options.initial||location.hash)address();
  if(options.initial&&current)document.fonts.ready.then(()=>{if(!moving&&current===to&&!penWork)trace();});
}
function fromURL(){
  pendingRef='';
  const bits=location.hash.slice(1).split('/');
  const idx=bits[0]==='book'?chapters.findIndex(c=>c.id===bits[1]):0;
  const view=['scheme','expenses'].includes(bits[2])?bits[2]:null;
  jump(Math.max(0,idx),{instant:true,stage:bits[view?3:2],view,initial:true});
}
function turn(d){
  const from=waitingPage?.to??current;
  return jump(d>0&&from===chapters.length-1?0:Math.max(0,from+d));
}
$('motion').addEventListener('click',()=>{
  quiet=!quiet;try{localStorage.setItem('atlas:quiet',quiet?'1':'0');}catch{}syncQuiet();
});
$('switch').addEventListener('click',()=>{
  const id=chapters[current].id;
  Atlas.switchTo('classic',id==='team'?'top':id);
});
$('open-book').addEventListener('click',()=>jump(1));
noteBack.addEventListener('click',()=>returnFromNote?.());
for(const dialog of [directory,leaflet]){
  const dismiss=dialog===directory?closeDirectory:closeNote;
  dialog.addEventListener('cancel',ev=>{ev.preventDefault();dismiss();});
  dialog.addEventListener('click',ev=>{
    if(ev.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(ev.clientX<rect.left||ev.clientX>rect.right||ev.clientY<rect.top||ev.clientY>rect.bottom)dismiss();
  });
}
let cancelClick=0;
document.addEventListener('click',e=>{
  if(cancelClick&&e.detail>0&&performance.now()<cancelClick&&$('desk').contains(e.target)){e.preventDefault();e.stopImmediatePropagation();}
},true);
document.addEventListener('click',e=>{
  const btn=e.target.closest('button');if(!btn||btn.disabled)return;
  const d=btn.dataset;
  if('home' in d)jump(0);
  else if('open' in d)jump(1);
  else if('jump' in d)jump(Number(d.jump));
  else if('turn' in d)turn(Number(d.turn));
  else if('dismiss' in d)btn.closest('dialog')===directory?closeDirectory():closeNote();
  else if('unfold' in d)unfold();
  else if('about' in d&&chapters[current].stages)describe(chapters[current]);
  else if('stage' in d)stageNote(Number(d.stage));
  else if('entry' in d)openEntry(d.entry,Number(d.index));
});
document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
  if(directory.open){
    const choices=indexChoices(), pos=choices.indexOf(document.activeElement);
    const go={ArrowDown:(pos+1)%choices.length,ArrowUp:pos<1?choices.length-1:pos-1,Home:0,End:choices.length-1}[e.key];
    if(go!==undefined){e.preventDefault();choices[go].focus();}return;
  }
  if(leaflet.open){
    if(activeStage<0)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();stageNote(activeStage+(e.key==='ArrowLeft'?-1:1));}return;
  }
  if(insert.open)return;
  if(e.key===' '&&e.target.closest('button,a,summary'))return;
  if(e.repeat&&moving)return;
  if(['ArrowRight','PageDown',' '].includes(e.key)||(!current&&e.key==='Enter'&&!e.target.closest('button,a')))turn(1);
  else if(['ArrowLeft','PageUp'].includes(e.key))turn(-1);
  else if(e.key==='Home'||e.key==='Escape')jump(0);
  else if(e.key==='End')jump(chapters.length-1);
  else if(e.key.toLowerCase()==='o'||e.key.toLowerCase()==='щ')openDirectory();
  else return;
  e.preventDefault();
});
let touch;
const desk=$('desk');
desk.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0){touch=null;return;}
  touch={id:e.pointerId,x:e.clientX,y:e.clientY};
},{passive:true});
window.addEventListener('pointerup',e=>{
  if(!touch||touch.id!==e.pointerId)return;
  const dx=e.clientX-touch.x,dy=e.clientY-touch.y;touch=null;
  if(Math.abs(dx)<Math.max(36,Math.min(84,innerWidth*.085))||Math.abs(dx)<Math.abs(dy)*1.38)return;
  cancelClick=performance.now()+340;turn(dx<0?1:-1);
},{passive:true});
window.addEventListener('pointercancel',()=>{touch=null;});
// Separate an actual second flick from the decaying tail of a Mac trackpad.
// Navigation never depends on the pen, and a new gesture can catch a turn.
let wheel=0,lastWheel=-Infinity,raised=false,peak=0,lastDelta=0,tail=0,swell=0;
window.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey||leaflet.open||directory.open||insert.open)return;
  // Measure the gesture on the input clock, not after a slow paint or layout.
  const now=e.timeStamp||performance.now(), diff=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
  if(!diff)return;
  e.preventDefault();
  const delta=diff*(e.deltaMode===1?26:e.deltaMode===2?innerHeight:1), amt=Math.abs(delta), gap=now-lastWheel;
  const reversal=Math.sign(delta)!==Math.sign(wheel);
  const coarse=(e.deltaMode!==0||amt>=80&&Number.isInteger(delta))&&gap>62;
  if(raised&&amt<=Math.max(5,.49*peak))tail++;
  if(raised&&tail>=2&&amt>lastDelta*1.25&&amt>3)swell++;else if(amt<lastDelta)swell=0;
  const restart=raised&&tail>=2&&(swell>=2||amt>Math.max(12,2.1*lastDelta));
  if(gap>105||reversal||restart||coarse){wheel=0;peak=0;raised=false;tail=swell=0;}
  lastDelta=amt;lastWheel=now;peak=Math.max(peak,amt);wheel+=delta;
  if(!raised&&Math.abs(wheel)>=35){raised=true;turn(wheel>0?1:-1);}
},{passive:false});
reduce.addEventListener('change',syncQuiet);window.addEventListener('hashchange',fromURL);
buildContents();syncQuiet();fromURL();
})();