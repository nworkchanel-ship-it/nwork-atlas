(() => {
"use strict";
const prints = {"topics":"atlas-media/book/art/topics.webp?v=b869d1515564","youtube":"atlas-media/book/art/youtube.webp?v=7394b7dc6ff9","boosty":"atlas-media/book/art/boosty.webp?v=b25a258289ec","news":"atlas-media/book/art/news.webp?v=955ca8ba1604","coding_mid":"atlas-media/book/art/coding_mid.webp?v=12f87ef3d465","coding_hard":"atlas-media/book/art/coding_hard.webp?v=199eb2ee7627","coding_xl":"atlas-media/book/art/coding_xl.webp?v=84a90e8cac61"};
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
  {id:'benchmark',title:'Тесты моделей',group:'Лаборатория'},
  {id:'limits',title:'Расход и лимиты',group:'Лаборатория'},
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
    <img class="jacket-art" alt="" src="atlas-media/book/art/loop.webp?v=7d32095685f4" width="690" height="690" draggable="false" fetchpriority="high">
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
  const passes=['',''],[count,rx,ry,angles]=groups;
  for(let i=0;i<count;i++){
    const a=i/count*Math.PI*2;
    const x=96+rx*Math.cos(a*angles), y=83+ry*Math.sin(a*angles);
    passes[i%2]+=`<ellipse cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" rx="59" ry="${Math.round(18+rx/2)}" transform="rotate(${(360*i/count).toFixed(2)} 96 83)"/>`;
  }
  return `<svg class="guilloche" viewBox="0 0 192 166" aria-hidden="true"><g>${passes[0]}</g><g>${passes[1]}</g></svg>`;
}
const hasFolio=route=>route?.id==='benchmark'||route?.id==='limits';
const folioOpener=route=>`data-unfold="folio" aria-label="Открыть: ${esc(route.title)}" aria-haspopup="dialog" aria-controls="insert"`;
function leftSide(route,index){
  const standard=!!route.stages,folio=hasFolio(route);
  const photo=prints[route.id];
  let lead=route.intro||'';
  if(lead.length>174){
    const end=lead.search(/\.\s+[А-ЯA-Z]/u);
    if(end>=0)lead=lead.slice(0,end+1);
    if(lead.length>167)lead=lead.split(/\s*\((?:v\d|\d+[-–])|,\s*визуал\/графика/)[0].replace(/[.,;\s]+$/u,'')+'.';
  }
  const action=standard?`<button class="result" data-about><span>На выходе</span><strong>${esc(route.output)}</strong></button>`:'';
  const art=photo?`<img class="plate" alt="" src="${photo}" width="510" height="510" decoding="async">`:engraving(Math.max(0,index-routes.length-1));
  const opener=folio?folioOpener(route):`data-unfold aria-label="Открыть блок-схему: ${esc(titleOf(route))}" aria-haspopup="dialog" aria-controls="insert"`;
  const title=standard||folio?`<button ${opener}>${esc(titleOf(route))}</button>`:esc(titleOf(route));
  const image=standard?`<button class="plate-bay" ${opener} tabindex="-1">${art}</button>`:`<div class="plate-bay">${art}</div>`;
  return `${head(`${svg('mark')} NWORK`,`${standard?'Связка':'Раздел'} / ${pad(index)}`)}
    <div class="frontis">
      <h2 class="chapter-title ${titleOf(route).length>13?'long':''}">${title}</h2>
      ${image}
      ${lead?`<p class="abstract">${esc(lead)}</p>`:''}
      ${action}
    </div>
    ${foot(index*2-1,esc(chapterGroup(route)))}`;
}
// One rail per phase. A long parallel bank (or a crowded multi-phase stage)
// folds onto two banks on the same rail so nothing ever runs off the page;
// only a change of phase gets a horizontal hand-off between the groups.
function names(s){
  const phases=[...new Set(s.people.map(p=>p.phase||1))].sort((a,b)=>a-b)
    .map(phase=>({phase,group:s.people.filter(p=>(p.phase||1)===phase)}));
  const rowChars=list=>list.reduce((sum,p)=>sum+people[p.person].name.length+(p.optional?1:0)+3,0);
  const layout=phases.map(({phase,group})=>({
    phase,group,split:group.length>3?Math.ceil(group.length/2):group.length
  }));
  if(layout.length>1){
    const widthOf=item=>Math.max(rowChars(item.group.slice(0,item.split)),rowChars(item.group.slice(item.split)));
    const colsOf=item=>Math.max(item.split,item.group.length-item.split);
    while(true){
      const totalCols=layout.reduce((sum,x)=>sum+colsOf(x),0);
      const totalChars=layout.reduce((sum,x)=>sum+widthOf(x),0)+(layout.length-1)*4;
      if(totalCols<=3&&totalChars<=47)break;
      const pick=layout.filter(x=>x.group.length>1&&x.split===x.group.length)
        .sort((a,b)=>widthOf(b)-widthOf(a))[0];
      if(!pick)break;
      pick.split=Math.ceil(pick.group.length/2);
    }
  }
  function bank(group){
    const blocks=group.map(p=>`<span class="actor${p.optional?' optional':''}" data-person="${esc(p.person)}"><span class="actor-name">${esc(people[p.person].name)}${p.optional?'<sup>*</sup>':''}</span></span>`);
    return `<span class="mini-bank">${blocks.join('')}</span>`;
  }
  return layout.map(({phase,group,split},i)=>{
    const rows=bank(group.slice(0,split))+(split<group.length?bank(group.slice(split)):'');
    return `<span class="mini-phase" data-phase="${esc(phase)}" style="--beat:${i}">${rows}</span>`;
  }).join('');
}
function workflow(route,index){
  const optional=route.stages.some(s=>s.people.some(p=>p.optional));
  const key=`<span class="mini-key">Вместе</span><span class="mini-key">Затем</span>${optional?'<span>* При необходимости</span>':''}`;
  const rows=route.stages.map((s,i)=>`<li><button data-stage="${i}" aria-description="${esc(s.title)}" aria-haspopup="dialog">
    <span class="ordinal">${pad(i+1)}</span>
    <span class="stage-copy"><strong>${esc(s.name)}</strong><span class="actors" data-size="${s.people.length}">${names(s)}</span></span>
  </button></li>`).join('');
  return `${head(`<button class="mini-title" data-unfold aria-label="Открыть блок-схему: ${esc(titleOf(route))}" aria-haspopup="dialog" aria-controls="insert">${esc(titleOf(route))}</button><span class="route-caption">Порядок работы</span>`,numWord(route.stages.length,'этап','этапа','этапов'))}
    <div class="route-map" data-count="${route.stages.length}">
      <ol class="steps">${rows}</ol>
      <svg class="thread" aria-hidden="true" preserveAspectRatio="none"><path></path></svg>
    </div>
    ${foot(index*2,`<span class="legend mini-legend">${key}</span>`)}`;
}
function appendix(r,index){
  let items=[];
  if(r.id==='benchmark')items=labData.sections.map((t,i)=>['test',i,t.title,testCount(t)]);
  if(r.id==='limits')items=[...labData.costs.cases.map((c,i)=>['price',i,c.title,'']),['rates',0,'Ставки и подписки','']];
  if(r.id==='canon')items=labData.rules.map((v,i)=>['rule',i,v.title,'']);
  if(r.id==='team')items=[...data.leads.map((v,i)=>['lead',i,v.role,people[v.person].name]),...data.launch.map((v,i)=>['launch',i,v.title,'']),['cast',0,'Все модели',String(Object.keys(people).length)]];
  const list=items.map(([type,i,title,sub],j)=>`<li><button data-entry="${type}" data-index="${i}"><span class="ordinal">${pad(j+1)}</span><span>${esc(title)}</span>${sub?`<small>${esc(sub)}</small>`:''}</button></li>`).join('');
  const label=hasFolio(r)?`<button class="mini-title" ${folioOpener(r)}>${esc(r.title)}</button><span class="route-caption">${esc(r.title)}</span>`:esc(r.title);
  return `${head(label,pad(items.length))}<ol class="reference-list ${r.id}">${list}</ol>${foot(index*2,index===chapters.length-1?'На обложку':'Справочник')}`;
}
function compose(index){
  if(!index){const c=jacket();c.dataset.open='';c.setAttribute('aria-label','Открыть книгу «Связки»');return {left:null,right:c};}
  const route=chapters[index], colors=scheme[(index-1)%scheme.length];
  const page=(side,html,dark)=>el('section',`page paper ${side} ${dark==='b'?'night':'day'}`,html);
  const left=page('left',leftSide(route,index),colors[0]);
  const right=page('right',route.stages?workflow(route,index):appendix(route,index),colors[1]);
  left.dataset.id=right.dataset.id=route.id;
  if(hasFolio(route))left.classList.add('folio-source');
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
  const before=noteSlips.prepare();
  $('note-context').textContent=context;
  noteBody.innerHTML=contents;noteNav.innerHTML=opts.nav||'';
  noteNav.hidden=!opts.nav;noteBack.hidden=!opts.back;returnFromNote=opts.back||null;
  leaflet.classList.toggle('wide',!!opts.wide);
  opts.mount?.(noteBody);
  if(!leaflet.open)leaflet.showModal();
  leaflet.querySelector('[data-dismiss]').focus({preventScroll:true});noteBody.scrollTop=0;
  if(opts.personId){
    // Position the role before measuring (and tilting) the paper on a phone.
    const target=noteBody.querySelector('.assignment[open] summary');
    if(target&&target.getBoundingClientRect().bottom>noteBody.getBoundingClientRect().bottom)
      target.scrollIntoView({block:'center',behavior:'instant'});
  }
  if(!opts.source)noteSlips.show(before,opts);
}
function closeNote(){
  cancelPageRequest();
  const returnSlip=noteSlips.leave();
  if(leaflet.open){
    const source=noteSource?.fold();noteSource=null;
    leaflet.close();leaflet.classList.remove('ink-note');returnSlip?.();source?.focus({preventScroll:true});
  }
  if(activeStage>=0){activeStage=-1;address();}
  returnFromNote=null;
}
function describe(route){
  activeStage=-1;address();
  displayNote(`Связка ${pad(current)} / ${chapterGroup(route)}`,
    `${h2(route.title)}<p>${esc(route.intro)}</p><h3>Результат</h3><p>${esc(route.result)}</p>`,
    {origin:pages.querySelector('[data-about]'),direction:-1,nav:goLink('Блок-схема','data-unfold')+goLink('К первому этапу','data-stage="0"')});
}
function stageNote(i,personId='',source=null){
  const route=chapters[current], stage=route.stages?.[i];if(!stage)return;
  const direction=i<activeStage?-1:1;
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
    {wide:true,source,personId,direction,nav:(i?`<button class="paper-link" data-stage="${i-1}">${esc(route.stages[i-1].name)}</button>`:`<button class="paper-link" data-about>О связке</button>`)+
     (inOrder?goLink(inOrder.name,`data-stage="${i+1}"`):goLink(insert.open?'К схеме':'К развороту','data-dismiss'))});
  if(source){noteSource=source;source.unfold();}
}
function table(columns,rows,label){
  return `<div class="table-box" role="region" aria-label="${esc(label)}" tabindex="0"><table><thead><tr>${columns.map(c=>`<th scope="col"><span>${esc(c)}</span></th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((s,i)=>`<td data-column="${esc(columns[i])}"><span>${esc(s)}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
// A printed name in the comparison is a shortcut to its full measurement.
// The short table may abbreviate a build; never route by row order alone.
function linkMeasurements(host,test,prefix='test-result-'){
  const records=host.querySelectorAll('.test-result');
  for(const tr of host.querySelectorAll('.table-box tbody tr')){
    const first=tr.cells[0],name=first.textContent,value=tr.cells[1]?.textContent;
    const exact=test.rows.filter(r=>r.name===name);
    const matches=exact.length?exact:test.rows.filter(r=>r.value===value&&r.name.split(' (')[0]===name.split(' (')[0]);
    if(matches.length!==1)continue;
    const i=test.rows.indexOf(matches[0]),entry=records[i],label=el('button','result-ref');
    entry.id=prefix+i;label.type='button';label.textContent=name;
    label.setAttribute('aria-controls',entry.id);label.setAttribute('aria-label','К замерам: '+matches[0].name);
    label.addEventListener('click',()=>{
      const summary=entry.querySelector('summary');
      if(!entry.open||entry.classList.contains('slip-closing'))summary.click();
      summary.focus({preventScroll:true});
      summary.scrollIntoView({block:'start',behavior:stopMotion()?'instant':'smooth'});
    });
    first.replaceChildren(label);
  }
}
// The same five fields are printed on the quick slip and on the loose reference sheet.
// A rank belongs to its run group; an aggregate is never another contestant.
function testPrint(t){
  const summary=t.summaryTable;
  const rows=t.rows.map((r,i)=>{
    const m=Atlas.measure(r),group=r.group&&r.group!==t.rows[i-1]?.group?`<div class="stand-label">${esc(r.group)}</div>`:'';
    const rank=r.rank===null?'Сводка':r.secondRank?`Места: ${r.rank} и ${r.secondRank}`:`Место ${r.rank}`;
    const data=(label,value,cl)=>`<span class="${cl}" data-label="${esc(label)}" aria-label="${esc(label+': '+value)}">${esc(value)}</span>`;
    return `${group}<details class="test-result"><summary>
      <span class="row-index" aria-label="${rank}" title="${rank}">${m.place}</span><strong>${esc(r.name)}</strong>
      ${data('Результат',r.value,'score')}${data('Время',m.time,'elapsed')}
      <span class="api-rate" data-label="API" aria-label="${esc(m.reason+': '+m.price)}" title="${esc(m.reason+' · '+m.basis)}">${esc(m.price)}</span></summary>
      <p class="basis"><b>${esc(m.reason)}.</b> ${esc(m.basis)}</p><p>${esc(r.note)}</p>
      <dl>${r.facts.map(f=>facts(f.label,f.value)).join('')}</dl></details>`;
  }).join('');
  return `<details class="rule"><summary>Как проверяли</summary><p>${esc(t.protocol)}</p></details>
    ${summary?`<details class="rule"><summary>Сводные результаты</summary>${table(summary.columns,summary.rows,'Сводные результаты')}</details>`:''}
    <div class="measure-guide"><b>${esc(t.metric)}</b><span>${t.rows.some(row=>row.measurement.kind==='equivalent')?'≈ расчёт по API':t.id==='images'?'За кадр или проход':'Без обращения к API'}</span></div>
    <div class="ratings${t.id==='video'?' paired':''}"><div class="score-key" aria-hidden="true"><span title="Место">№</span><span>Модель</span><span>Результат</span><span>Время</span><span>Цена API</span></div>${rows}</div>`;
}
function testCount(t){
  return t.parts?numWord(t.parts.length,'тест','теста','тестов'):numWord(t.rows.length,'замер','замера','замеров');
}
function mountTest(host,section,entry,onChange){
  const results=el('div','test-content');
  Atlas.testSwitch(host,section,(test,changed)=>{
    if(changed)noteSlips.finish();
    results.innerHTML=testPrint(test);
    if(test.summaryTable)linkMeasurements(results,test,onChange?'folio-result-':'test-result-');
    if(changed)onChange?.(test.id);
  },entry);
  host.append(results);
}
function testNote(t,origin){
  displayNote(`Тесты моделей / ${labData.date}`,h2(t.title),{origin,wide:true,mount:host=>mountTest(host,t)});
}
function pricePrint(item,budget,large=false){
  const pools=budget.pools, tokens=item.tokens?facts('Объём',item.tokens):'';
  const values=item.shares.map(s=>{
    const p=pools.find(p=>p.id===s.pool);
    const cash=s.display.includes('$');
    const bar=cash?'':`<meter min="0" max="100" value="${Number(s.percent)}" aria-label="${esc(p.title)}" aria-valuetext="${esc(s.display)}"></meter>`;
    const period=large&&!cash?`<small class="pool-period">${esc(p.period)}</small>`:'';
    return `<div class="share"><div><b>${cash?'Доплата OpenRouter':esc(p.title)}${period}</b><span>${esc(s.display)}</span></div>${bar}</div>`;
  }).join('');
  const commands=item.phases.map(p=>`<p>${esc(p.title)}</p><code>${esc(p.cmd)}</code>`).join('');
  const sum=large&&item.apiCost?.match(/^[~≈]?\s*\$[\d.,–-]+/);
  const price=sum?`<div class="account-sum"><div>Эквивалент API<small>${item.id==='week'?'За неделю':'За запуск'} · не списание</small></div><strong>${esc(sum[0].replace(/^~/,'≈ '))}</strong></div>`:'';
  const api=item.apiCost&&item.apiCost!==sum?.[0]?facts('По ставкам API',item.apiCost):'';
  const basis=`<p>${esc(item.note)}</p><dl>${api}${tokens}</dl>`;
  const quota=`<h3>${item.shares.some(s=>s.display.includes('$'))?'Доли лимитов и доплаты':'Доли лимитов'}</h3>${values}`;
  const schedule=commands?`<details class="rule"><summary>Запуск по этапам</summary>${commands}</details>`:'';
  if(large&&item.id!=='week')return `${price}${quota}<details class="rule"><summary>Что входит в расчёт</summary>${basis}</details>${schedule}`;
  return `${price}${basis}${quota}${schedule}`;
}
function priceNote(item,fromRoute=false,mount,origin){
  if(fromRoute)origin=insert.querySelector('[data-breakdown]');
  previousPrice=()=>priceNote(item,fromRoute,mount);
  const budget=labData?.costs||tariff;
  displayNote(`Расход / ${budget.date}`,h2(item.title)+pricePrint(item,budget),
    {origin,mount,direction:-1,nav:goLink('Ставки и подписки','data-entry="rates" data-index="0"')+(fromRoute?goLink('Все расчёты',`data-jump="${chapters.findIndex(c=>c.id==='limits')}"`):'')});
}
function ratesPrint(costs){
  const pool=costs.pools.map(p=>`<details class="rule"><summary>${esc(p.title)} · ${esc(p.period)}</summary><p>${esc(p.detail)}</p></details>`).join('');
  return `<div class="tariff-print">${pool}<h3>Ставки API</h3>${table(['Модель','Вход','Кэш','Выход'],(costs.rates||[]).map(p=>[p.name,p.input,p.cache,p.output]),'Ставки API')}</div>`;
}
function ratesNote(origin){
  const costs=labData?.costs||tariff;
  displayNote(`Расход / ${costs.date}`,h2('Ставки и подписки')+ratesPrint(costs),{origin,wide:true,back:previousPrice});
}
let previousPrice=null;
function openEntry(type,i){
  const tag=chapters[current].title;
  const origin=pages.querySelector(`[data-entry="${CSS.escape(type)}"][data-index="${i}"]`);
  if(type==='test')testNote(labData.sections[i],origin);
  else if(type==='price')priceNote(labData.costs.cases[i],false,null,origin);
  else if(type==='rates'){if(!leaflet.open)previousPrice=null;ratesNote(origin);}
  else if(type==='rule'){
    const entry=labData.rules[i];displayNote(tag,h2(entry.title)+`<p>${esc(entry.body)}</p>`,{origin});
  }else if(type==='lead'){
    const entry=data.leads[i];displayNote(tag,h2(entry.role)+`<h3>${esc(people[entry.person].name)}</h3><p>${esc(entry.detail)}</p>`,{origin});
  }else if(type==='launch'){
    const entry=data.launch[i];displayNote(tag,h2(entry.title)+`<p>${esc(entry.text)}</p>`,{origin});
  }else if(type==='cast'){
    displayNote(tag,h2('Все модели')+Object.entries(people).map(([id,p])=>{
      const jobs=routes.map((r,i)=>[i+1,r.stages.filter(s=>s.people.some(a=>a.person===id))]).filter(pair=>pair[1].length);
      return `<details class="rule"><summary>${esc(p.name)} · ${esc(p.family)}</summary>${jobs.length?jobs.map(([i,stages])=>goLink(human(chapters[i])+': '+stages.map(s=>s.name).join(', '),`data-jump="${i}"`)).join(''):'<p>Нет текущих назначений.</p>'}</details>`;
    }).join(''),{origin});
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
// A preview owns the clock, not the print. Keep the closure over the
// actual score and its cursor, including a partially inked glyph.
function suspendInk(){
  const run=penWork;
  if(!run)return null;
  cancelAnimationFrame(run.frame);run.air?.pause();
  run.paused=true;
  return {run,at:performance.now()};
}
function resumeInk(snapshot){
  if(!snapshot||snapshot.run!==penWork||!penWork.paused)return;
  const {run,at}=snapshot,delay=performance.now()-at;
  run.paused=false;run.started+=delay;
  if(run.air)run.air.play();
  else{run.time+=delay;run.frame=requestAnimationFrame(run.advance);}
}
function discardSuspendedInk(snapshot){
  if(snapshot&&snapshot.run===penWork)stopInk(true);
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
function flyPen(origin,duration,single,right,landing){
  const run=penWork={frame:0,air:null,started:performance.now()};
  nibHalf=nib.offsetHeight*.5;
  const deskBox=landing||$('stand').getBoundingClientRect();
  // Measure in the plane of the book, not the tilted face in #lift.
  const head=right.querySelector('.running>span');
  const x=deskBox.left+deskBox.width*(single?.25:.5)+head.offsetLeft*(landing?.sx||1)-3;
  const line=single&&head.querySelector('.mini-title')||head;
  const y=deskBox.top+(head.offsetTop+parseFloat(getComputedStyle(line).lineHeight)*.67)*(landing?.sy||1);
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
    // Use the complete printed box, not just the letters inside it. The
    // raised star is part of the same mark, never a line of its own.
    const mark=text.parentElement.closest('.actor,.mini-key,.reference-list .ordinal');
    if(mark&&text.parentElement.tagName==='SUP')continue;
    range.selectNodeContents(text);
    for(const r of mark?[mark.getBoundingClientRect()]:range.getClientRects()){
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
    const time=run.time=performance.now();
    // Include the actual flight time. Avoid racing the pen after a delayed frame.
    const pace=cursor/Math.max(1980,(sheetSize.matches?2930:3040)-(time-run.started));
    nib.style.transform=penOrigin();run.air.cancel();run.air=null;
    function tick(now){
      if(penWork!==run||run.paused)return;
      const at=Math.max(0,now-run.time)*pace;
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
      const angle=-16-31*clampInk((p.y-80)/Math.max(170,innerHeight*.35))+2.25*Math.sin((now-run.time)*.009)+p.tilt;
      nib.style.transform=penPose(p.x,p.y,angle,.959+pressure*.041);
      run.frame=requestAnimationFrame(advance);
    }
    function advance(now){
      try{tick(now);}catch(err){if(penWork===run)trace();console.warn('Перо:',err.message);}
    }
    run.advance=advance;tick(time);
  }catch(err){trace();console.warn('Перо:',err.message);}
}

// One path in the coordinates of the actual step buttons. The compositor
// bends only paper: the pen and the ink score live in ink.js.
const binding=$('binding');
let moving=null;
function fitActors(map){
  for(const actors of map.querySelectorAll('.steps .actors')){
    actors.style.removeProperty('font-size');
    const copy=actors.parentElement;
    if(!copy)continue;
    const avail=copy.clientWidth;
    if(avail>0&&actors.scrollWidth>avail+1){
      const base=parseFloat(getComputedStyle(actors).fontSize)||12;
      const scale=Math.max(.72,(avail-2)/actors.scrollWidth);
      actors.style.fontSize=(base*scale).toFixed(2)+'px';
    }
  }
}
function pathThrough(map){
  fitActors(map);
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
  if(pair.right.dataset.focusEntry){
    const key=pair.right.dataset.focusEntry;delete pair.right.dataset.focusEntry;
    pair.right.querySelector(`.register-line[data-leaf="${key}"]`)?.focus({preventScroll:true});
  }
}
function finishTurn(departing=false){
  gestures.interrupt();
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
      band.poses.push({transform:`scaleZ(.68) matrix3d(${basis.map(n=>+n.toFixed(7))})`});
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
    const slot=el('div','facet-slot');
    slot.style.zIndex=String(i+1);
    const panel=el('div','facet');
    const lo=100*i/count,hi=100*(i+1)/count;
    // Overprint interior creases (extra backing under the next facet) to seal
    // subpixel seams without extending past the outer edges of the sheet.
    const loPad=i?-1.5:0,hiPad=i<count-1?2.5:0;
    const cut=(n,d)=>`calc(${back?100-n:n}% + ${sign*d}px)`;
    panel.style.clipPath=`polygon(${cut(lo*rake,loPad)} 0,${cut(hi*rake,hiPad)} 0,${cut(hi,hiPad)} 100%,${cut(lo,loPad)} 100%)`;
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
    panel.append(recto,verso,glint);slot.append(panel);leaf.append(slot);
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
// One set of keyframes for both the automatic turn and the finger. In the
// latter case the browser interpolates the matrices, but never runs a clock.
class TurnTransaction {
  constructor(pair,before,after,controlled){
    this.next=pair;this.before=before;this.after=after;this.controlled=controlled;
    this.single=sheetSize.matches;this.back=after<before;this.hard=!before||!after;
    this.duration=this.hard?830:this.single?560:760;
    this.effects=[];this.progress=0;this.frame=0;this.focus=document.activeElement;
    this.drawRight=!!after&&!pair.right.classList.contains('register');
  }
  animate(node,frames){
    const effect=node.animate(frames,{duration:this.duration,fill:'both',easing:'linear',
      direction:!this.controlled&&this.single&&this.back?'reverse':'normal'});
    this.effects.push(effect);
    if(this.controlled){effect.pause();effect.currentTime=0;}
    return effect;
  }
  play(node,frames){
    if(this.controlled&&this.single&&this.back){
      // WebKit applies a reversed step at the wrong side of the edge.
      // Swap the printed faces explicitly, then run every effect forwards.
      if(frames[0].easing==='steps(1,end)'){
        return revealAt(node,1-frames[1].offset,(n,k)=>this.animate(n,k),frames[1].opacity);
      }
      frames=frames.slice().reverse().map(k=>k.offset==null?k:{...k,offset:1-k.offset});
    }
    return this.animate(node,frames);
  }
  seek(value){
    this.progress=clampInk(value);
    const time=this.progress*this.duration;
    for(const a of this.effects)a.currentTime=time;
  }
  follow(value){
    this.wanted=value;
    if(!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=0;this.seek(this.wanted);});
  }
  hold(){cancelAnimationFrame(this.frame);this.frame=0;return this.progress;}
  settle(commit,velocity,distance,done){
    const from=this.hold(),start=performance.now(),left=1-from;
    const ms=Math.min(430,Math.max(130,this.duration*left/(1+Math.max(0,velocity))));
    const slope=Math.max(0,Math.min(3*left,velocity*ms/distance));
    if(commit){
      if(this.drawRight){
        const pose=penOrigin();
        if(this.restingPen){
          this.restingPen.cancel();this.effects=this.effects.filter(a=>a!==this.restingPen);
        }
        flyPen(pose,ms,this.single,this.next.right,this.landing);
      }else parkPen();
    }
    const drive=now=>{
      const elapsed=Math.max(0,now-start);
      if(commit){
        // Monotone Hermite release: inherit the finger's slope and land flat.
        const t=Math.min(1,elapsed/ms);
        this.seek(from+left*easeInk(t)+slope*t*(1-t)**2);
        if(t===1)return done();
      }else{
        const t=elapsed/85,initial=Math.min(0,velocity)*85/distance;
        this.seek(Math.exp(-1.43*t)*(from*Math.cos(t)+(1.43*from+initial)*Math.sin(t)));
        if(this.progress<.0005||elapsed>=430)return done();
      }
      this.frame=requestAnimationFrame(drive);
    };
    this.frame=requestAnimationFrame(drive);
  }
}

// Measure both layouts once. Keep the stand at its source dimensions so
// container units and glyphs don't reflow on every pointermove (FLIP).
function coverScene(tx){
  const stand=$('stand'),parts=[binding,$('binding-title'),...reader.querySelectorAll('.set .prop'),nib];
  const pose=node=>{
    const {transform,opacity}=getComputedStyle(node);
    return {transform,opacity,x:node.offsetLeft,y:node.offsetTop};
  };
  const a=stand.getBoundingClientRect(),from=parts.map(pose);
  reader.classList.toggle('shut',!tx.after);
  const b=stand.getBoundingClientRect(),to=parts.map(pose);
  reader.classList.toggle('shut',!tx.before);
  const sx=b.width/a.width,sy=b.height/a.height,dx=b.left-a.left+(b.width-a.width)/2,dy=b.top-a.top+(b.height-a.height)/2;
  tx.landing={left:b.left,top:b.top,width:b.width,sx,sy};
  tx.animate(stand,[{transform:'translate(-50%,-50%)'},
    {transform:`translate(-50%,-50%) translate(${dx}px,${dy}px) scale(${sx},${sy})`}]);
  for(const [i,node] of parts.entries()){
    const first=from[i],last=to[i];
    const matrix=new DOMMatrix(last.transform==='none'?undefined:last.transform);
    matrix.m41+=(last.x-first.x);matrix.m42+=(last.y-first.y);
    if(node===binding){matrix.m41/=sx;matrix.m42/=sy;}
    const effect=tx.animate(node,[{transform:first.transform,opacity:first.opacity},{transform:matrix.toString(),opacity:last.opacity}]);
    if(node===nib)tx.restingPen=effect;
  }
}
function disposeTurn(tx){
  tx.hold();
  for(const a of tx.effects){a.onfinish=a.oncancel=null;a.cancel();}
  tx.effects.length=0;
  if(!tx.controlled)return;
  reader.classList.toggle('shut',!(tx.committed?tx.after:tx.before));
  reader.classList.remove('opening','closing','turning');
  lift.replaceChildren();pages.inert=false;
  // Flush the endpoint before re-enabling CSS transitions on the stand.
  if(tx.hard)void binding.offsetWidth;
  reader.classList.remove('scrubbing');
}
function rollbackTurn(tx){
  disposeTurn(tx);
  if(pages.contains(tx.focus)&&!document.querySelector('dialog[open]'))tx.focus.focus({preventScroll:true});
}
function landTurn(tx){
  if(tx.drawRight)penWork?.air?.finish();
  disposeTurn(tx);seat(tx.next);
  if(tx.drawRight)writePage(tx.next.right);else trace();
}
function createTurn(pair,before,after,controlled=false){
  const tx=new TurnTransaction(pair,before,after,controlled);
  try{mountTurn(tx);return tx;}
  catch(error){disposeTurn(tx);throw error;}
}
function mountTurn(tx){
  releaseTouch(true);
  const {next:pair,before,after,single,back,hard,controlled}=tx;
  const closing=after===0,opening=before===0,left=back&&!single;
  const previous={left:pages.querySelector(':scope>.left'),right:pages.querySelector(':scope>.right')};
  if(tx.drawRight)pair.right.classList.add('unprinted');
  reader.classList.add('turning');
  if(opening)reader.classList.add('opening');
  if(controlled){
    // Originals stay attached with their event listeners and partial ink.
    // Only expendable prints may be cut into the moving facets.
    reader.classList.add('scrubbing');
    if(closing)reader.classList.add('closing');
    previous.left=previous.left?.cloneNode(true);previous.right=previous.right.cloneNode(true);
    if(hard)coverScene(tx);
  }
  let front,reverse,under;
  if(single){
    front=back?pair.right:previous.right;under=[back?previous.right:pair.right];
    // In one-page mode only the stock, never a desktop frontispiece, can
    // peek around the edge of the rolled sheet.
    if(!hard)reverse=el('div','page paper '+(front.classList.contains('night')?'night':'day'));
    else if(controlled)reverse=el('div','page paper night reverse-face');
  }else if(back){
    front=previous.left;reverse=pair.right;under=[pair.left,previous.right];
  }else{
    front=previous.right;reverse=pair.left;under=[previous.left,pair.right];
  }
  pages.inert=true;
  const stock=controlled?el('div','turn-stock'):pages;
  stock.replaceChildren(...under.filter(Boolean));
  if(!controlled)reader.classList.toggle('shut',closing);
  const play=(node,frames)=>tx.play(node,frames);
  const {leaf,clock}=(hard?hardCover:curlLeaf)(front,reverse,left,single,play);
  tx.clock=clock;
  if(single&&hard&&controlled)revealAt(reverse,.72,play);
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
  lift.replaceChildren();
  if(controlled)lift.append(stock);
  lift.append(shadow(left,false));
  if(!single)lift.append(shadow(!left,true));
  lift.append(leaf);
}
function flip(pair,before,after,animate){
  if(!animate||stopMotion()||!pages.firstElementChild||!Element.prototype.animate||document.hidden||before===after){
    releaseTouch(true);reader.classList.toggle('shut',after===0);seat(pair);trace();return;
  }
  const departure=penOrigin(),plate=pair.left?.querySelector('img.plate');
  const tx=createTurn(pair,before,after),{duration,single,drawRight,clock,effects}=tx;
  if(drawRight)flyPen(departure,duration,single,pair.right);
  else parkPen(); // Keep the last stroke on the departing page under the board.
  let finished=false;
  moving=(write,departing=false)=>{
    if(finished)return;finished=true;moving=null;
    disposeTurn(tx);seat(pair);
    if(write&&drawRight)writePage(pair.right);
    else if(!departing)trace();
  };
  const complete=moving;
  clock.onfinish=()=>complete(true);clock.oncancel=()=>complete(false);
  // A cold print under a backward flip can be exposed on the very first
  // frame. Hold the closed edge until it is drawable. A second flick owns
  // its own animations and must never restart this one.
  if(!single&&after&&((plate&&!plate.complete)||document.fonts.status==='loading')){
    const flights=penWork?.air?[...effects,penWork.air]:effects;
    for(const animation of flights)animation.pause();
    Promise.allSettled([plate?.decode(),document.fonts.ready]).then(()=>{
      if(moving!==complete)return;
      for(const animation of flights)animation.play();
    });
  }
}
window.addEventListener('atlas:viewport',()=>{finishTurn();trace();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)finishTurn();});
window.addEventListener('pagehide',()=>finishTurn());

// One owner per finger. Neither an implicit pointer capture nor a compatibility
// click should turn a drag on a printed button into a second action.
function createGestures(){
  const root=document.documentElement;
  const native='.folio-panel,.folio-rail,.table-box,input,textarea,select,summary,code,a,[contenteditable=true]';
  const fixed='#iris-compact,.mast,.dock,[data-unfold],[data-about],[data-turn],.folio-source';
  const printed='#pages>.jacket[data-open],#pages .steps button,#pages .reference-list button';
  const modal=()=>directory.open||leaflet.open||insert.open||!!document.querySelector('dialog[open]');
  let phase='IDLE',hand=null,job=null,terminals,clickMark;

  function choose(target,x,y){
    const dialog=target.closest('dialog[open]');
    if(!dialog&&modal())return {native:true};
    if(target.closest(native))return {native:true};
    if(dialog){
      if(dialog===insert&&!leaflet.open&&target.closest('.terminal,.terminals'))return {contact:terminals};
      return {contact:printContact};
    }
    if(target.closest('#bookmark'))return {contact:registerContact,lock:bookmark};
    if(target.closest('.register-line'))return {contact:registerContact};
    if(target.closest('#binding-title'))return {contact:printContact,lock:nameplate};
    if(target.closest(fixed))return {contact:printContact};
    // The prop canvases themselves are transparent to hit testing. Do not
    // catch the invisible portion of a reel lying underneath the paper.
    if(target===desk||target.closest('#iris,.prop,#nib')){
      const prop=deskProps.hitTest(x,y);
      if(prop)return {prop};
      if(target.closest('#iris'))return {contact:printContact};
    }
    // An edge gesture belongs to the system for its full lifetime. Do not
    // start painting a row halfway through an OS back gesture either.
    if(x<20||x>innerWidth-20)return {native:true};
    const button=target.closest('button');
    const swipe=desk.contains(target)&&!contentsOpen&&(!button||button.matches(printed))&&
      !reader.classList.contains('fetching');
    return {contact:printContact,swipe};
  }
  function feedback(e){
    if(hand.prop)deskProps.contactMove(e.clientX,e.clientY);
    else hand.contact?.move(hand.lock||document.elementFromPoint(e.clientX,e.clientY),e);
  }
  function release(immediate=false){
    if(hand.prop){delete hand.prop.dataset.contact;deskProps.contactEnd();}
    hand.contact?.end(immediate);
    if(hand.drag)clickMark={until:performance.now()+340,id:hand.id,target:hand.target,x:hand.samples.at(-1).x,y:hand.lastY};
    hand=null;
  }
  function finish(){
    const pending=job;job=null;phase='IDLE';
    if(!pending)return;
    pending.cancelled=true;
    if(pending.tx?.committed)landTurn(pending.tx);
    else{
      if(pending.tx)rollbackTurn(pending.tx);
      resumeInk(pending.saved);
    }
  }
  function interrupt(){
    if(hand)release(true);
    if(job||phase!=='IDLE')finish();
  }
  function settle(commit,speed){
    const {tx,span,saved}=job;
    if(!tx){
      // A cold plate can finish decoding after pointerup. Never confirm a
      // destination for which we don't have a printable pair yet.
      if(commit)job.released={speed};else finish();
      return;
    }
    phase=commit?'SETTLING_COMMIT':'SETTLING_CANCEL';
    tx.hold();tx.seek(job.progress);
    if(commit){
      tx.committed=true;discardSuspendedInk(saved);commitDestination(job);
    }
    tx.settle(commit,speed,span,finish);
  }
  function begin(dir){
    printContact.end(true);deskProps.interrupt();
    hand.drag=true;hand.contact=null;hand.dir=dir;
    try{desk.setPointerCapture(hand.id);}catch{} // Can already be up or synthetic.
    if(moving)moving(false);
    const to=resolveDestination(dir),right=pages.querySelector(':scope>.right');
    if(stopMotion()||!Element.prototype.animate||!right||to===current){phase='PROP';return;}
    cancelPageRequest();
    const pending=job={to,preview:true,dir,focus:document.activeElement,saved:suspendInk(),
      span:Math.max(1,.88*right.getBoundingClientRect().width),progress:0};
    phase='PREPARING';
    const failed=error=>{
      if(job!==pending)return;
      const confirmed=!!pending.released;
      interrupt();
      if(confirmed)offlineNote(`data-jump="${to}"`,error);
    };
    prepareDestination(pending,next=>{
      if(job!==pending)return;
      if(modal()||document.hidden)return interrupt();
      try{pending.tx=createTurn(next,current,to,true);}catch(error){failed(error);return;}
      phase='SCRUB';pending.tx.follow(pending.progress);
      if(pending.released)settle(true,pending.released.speed);
    },failed);
  }
  function down(e){
    clickMark=null;
    if(e.pointerType!=='touch'){
      if(!hand)delete root.dataset.hand;
      return;
    }
    root.dataset.hand='touch';
    if(!e.isPrimary||hand){interrupt();return;}
    if(job&&phase!=='SETTLING_CANCEL')finish();
    const {clientX:x,clientY:y,target,pointerId:id,timeStamp:t}=e;
    const owner=choose(target,x,y);
    if(job&&!owner.swipe)finish();
    hand={...owner,target,id,x,y,lastY:y,samples:[{x,t}]};
    if(job){
      // Catch the returning leaf at its *painted* position, not the last
      // requested point. Its original pages and ink remain suspended.
      hand.base=job.progress=job.tx.hold();hand.dir=job.dir;hand.drag=true;
      hand.contact=null;phase='SCRUB';return;
    }
    phase=owner.native?'NATIVE':owner.swipe?'PENDING':'PROP';
    if(owner.prop){owner.prop.dataset.contact='';deskProps.contactStart(x,y);}
    else if(!owner.native)feedback(e);
  }
  function move(e){
    if(e.pointerType!=='touch'){
      if(!hand&&root.dataset.hand==='touch')delete root.dataset.hand;
      return;
    }
    if(!hand||hand.id!==e.pointerId||phase==='NATIVE')return;
    if(hand.swipe&&modal())return interrupt();
    const x=e.clientX,dx=x-hand.x,dy=e.clientY-hand.y,ax=Math.abs(dx),ay=Math.abs(dy);
    const {samples}=hand,t=e.timeStamp;
    while(samples.length&&t-samples[0].t>95)samples.shift();
    samples.push({x,t});hand.lastY=e.clientY;
    if(ax>=10||ay>=10)hand.drag=true;
    if(phase==='PENDING'){
      if(ax>=10&&ax>=ay*1.38)begin(dx<0?1:-1);
      else if((ay>=10&&ay>=ax*1.15)||Math.max(ax,ay)>18)phase='PROP';
    }
    if(job){
      job.progress=clampInk((hand.base??(-8/job.span))-job.dir*dx/job.span);
      job.tx?.follow(job.progress);
    }else if(hand)feedback(e);
  }
  function velocity(samples,dir){
    // Only the final uninterrupted stroke counts. A fast throw back must
    // cancel even if the corner spent most of the gesture beyond halfway.
    const end=samples.at(-1);let first=end,sign=0;
    for(let i=samples.length-2;i>=0;i--){
      const p=samples[i],s=Math.sign(p.x-first.x);
      if(sign&&s&&s!==sign)break;
      if(s)sign=s;first=p;
    }
    return end.t>first.t?dir*(first.x-end.x)/(end.t-first.t):0;
  }
  function up(e){
    if(!hand||hand.id!==e.pointerId)return;
    if(phase==='PENDING'||hand.dir)move(e);
    if(!hand)return;
    const {dir,x,samples}=hand;release();
    if(!dir){phase='IDLE';return;}
    const travel=dir*(x-e.clientX),speed=velocity(samples,dir);
    const flick=speed>=.55&&travel>=24;
    if(job)settle(speed>-.55&&(job.progress>=.38||flick),speed);
    else{
      phase='IDLE';
      if(!modal()&&speed>-.55&&(flick||travel>=Math.max(36,Math.min(84,innerWidth*.085))))turn(dir);
    }
  }
  function cancel(e){
    if(!hand||hand.id!==e.pointerId)return;
    if(e.type==='lostpointercapture'&&e.target!==desk&&desk.hasPointerCapture(e.pointerId))return;
    release(true);finish();
  }
  const capture={capture:true,passive:true};
  for(const [name,fn] of Object.entries({pointerdown:down,pointermove:move,pointerup:up,pointercancel:cancel,lostpointercapture:cancel}))
    window.addEventListener(name,fn,capture);
  window.addEventListener('click',e=>{
    if(!clickMark||!e.detail||performance.now()>clickMark.until)return;
    const {id,target,x,y}=clickMark;
    if(e.pointerId!==id&&e.target!==desk&&!target.contains(e.target)&&!e.target.contains(target)&&Math.hypot(e.clientX-x,e.clientY-y)>24)return;
    clickMark=null;e.preventDefault();e.stopImmediatePropagation();
  },true);
  for(const name of ['resize','blur','pagehide'])window.addEventListener(name,interrupt);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt();});
  // Includes direct showModal() calls, not just the reader's launch buttons.
  new MutationObserver(changes=>{
    if((job||hand)&&changes.some(c=>c.target.matches('dialog[open]')&&!c.target.contains(hand?.target||null)))interrupt();
  }).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  return {interrupt,bindTerminals:api=>{terminals=api;},get busy(){return phase!=='IDLE';},get turning(){return !!job;}};
}

// One stable hit box, one moving line of type. All motion settles in CSS;
// pointer events only schedule work when the pointer actually moved.
const fineHand=matchMedia('(any-hover: hover) and (any-pointer: fine)');
const touchSelector=[
  '#pages .paper button','#pages .abstract','#pages .running > span',
  '#pages .page-foot > span','#pages .chapter-title:not(:has(button))','#pages div.plate-bay',
  '#reader .mast button','#reader .dock button','#reader .colophon > span',
  '#directory button','#directory-heading','#leaflet button','#leaflet summary',
  '#leaflet h2','#leaflet h3','#leaflet p','#leaflet .fact','#leaflet .share',
  '#insert-foot button','.insert-titlebar > *',
  '#insert .lg-row','#insert .lg-stat','#insert .lg-sum','#insert .lg-payment > span:not(.lg-dots)',
  '#insert .lg-mode','#insert .lg-limits > span','#insert .lg-label'
].join(',');
let touchItem=null,touchFrame=0,handX=0,handY=0;
const settlingType=new Map();
let contactHost=null,contactActor=null;
function restorePrint(node,attribute,value){
  // Flush lazy CSSOM serialization first; removing a dirty style directly
  // can leave style="" behind on the next innerHTML read.
  if(node.getAttribute(attribute)===value)return;
  if(value===null)node.removeAttribute(attribute);else node.setAttribute(attribute,value);
}
function settleType(element){
  const item=settlingType.get(element);if(!item)return;
  clearTimeout(item.timer);settlingType.delete(element);
  if(element.getAttribute('class')===item.liveClass)restorePrint(element,'class',item.originalClass);
  else element.classList.remove('quill-touch');
}
function releaseTouch(immediate=false){
  if(touchFrame)cancelAnimationFrame(touchFrame);touchFrame=0;
  if(contactHost)delete contactHost.dataset.contact;
  if(contactActor)delete contactActor.dataset.contact;
  contactHost=contactActor=null;
  if(setFrame||typeBox)clearType();
  if(touchItem){
    const item=touchItem,{element,well,host}=item;touchItem=null;
    if(well){
      restorePrint(well,'style',item.wellStyle);
      if(!host.matches(':focus-visible'))host.querySelector('.mini-feed')?.remove();
    }
    const lifted=element.style.getPropertyValue('--quill-x');
    restorePrint(element,'style',item.originalStyle);delete element.dataset.touch;
    settlingType.set(element,item);
    if(immediate||!lifted||!element.isConnected)settleType(element);
    else item.timer=setTimeout(()=>settleType(element),500);
  }
  // Several lines may still be returning. No transient class, keyboard
  // lead or re-serialized inline style may reach a cloned curl face.
  if(immediate){
    for(const element of settlingType.keys())settleType(element);
    for(const lead of pages.querySelectorAll('.mini-feed'))lead.remove();
  }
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
function movePrint(target,event,finger=false){
  if(stopMotion()||document.hidden||!target||target.closest('input,textarea,select,code,.table-box,[contenteditable=true]'))return releaseTouch();
  const host=target.closest(touchSelector)||(finger&&target.closest('#binding-title,#pages>.jacket,.folio-source'));
  if(!host||host.closest('#lift,.unprinted,[data-flight],.stripped,[data-ink]')||host.querySelector('[data-ink]')||host.matches('.register-line'))return releaseTouch();
  if(finger&&host!==contactHost){
    releaseTouch();contactHost=host;host.dataset.contact='';
  }
  if(host===nameplate)return setType(event);
  if(host.matches('.proof-window,.jacket,.folio-source'))return;
  if(touchItem?.host!==host){
    if(touchItem)releaseTouch();
    const box=host.getBoundingClientRect();if(!box.width||!box.height)return;
    const plate=host.matches('.plate-bay'),row=host.matches('.steps button,.reference-list button,#directory-list button');
    const title=host.matches('h2,.chapter-title button,.mini-title');
    const element=plate?host.firstElementChild:row?host.querySelector('.stage-copy,span:nth-child(2)'):host.querySelector(':scope>.folio-label')||host;
    if(!element)return;
    const type=plate?'plate':row?'row':title?'title':host.matches('button,summary')?'link':'text';
    settleType(element);
    touchItem={host,element,box,type,originalClass:element.getAttribute('class'),originalStyle:element.getAttribute('style')};
    if(row&&!moving&&host.closest('#pages'))wetPrint(touchItem,event);
    element.classList.add('quill-touch');
    touchItem.liveClass=element.getAttribute('class');
    element.dataset.touch=type;
  }
  if(finger){
    const actor=target.closest('.actor');
    if(actor!==contactActor){
      if(contactActor)delete contactActor.dataset.contact;
      contactActor=actor;if(actor)actor.dataset.contact='';
    }
  }
  handX=event.clientX;handY=event.clientY;
  if(!touchFrame)touchFrame=requestAnimationFrame(moveType);
}
const printContact={move:(element,e)=>movePrint(element,e,true),end:releaseTouch};
function touchPrint(event){
  if(event.pointerType==='touch'||contactHost)return;
  if(event.buttons||!fineHand.matches)return releaseTouch();
  if(!nameplate.contains(event.target))movePrint(event.target,event);
}
for(const name of ['pointerover','pointermove'])document.addEventListener(name,touchPrint,{passive:true});
// Remove transition metadata only after the line has physically settled.
function forgetType(e){
  const it=e.target;
  if(e.propertyName!=='translate'||!settlingType.has(it))return;
  if(e.type==='transitioncancel'&&it.getAnimations().some(a=>a.transitionProperty==='translate'))return;
  settleType(it);
}
for(const name of ['transitionend','transitioncancel'])document.addEventListener(name,forgetType);
document.addEventListener('pointerout',e=>{if(e.pointerType!=='touch'&&!contactHost&&touchItem&&(!(e.relatedTarget instanceof Node)||!touchItem.host.contains(e.relatedTarget)))releaseTouch();},{passive:true});
for(const name of ['pointerdown','pointercancel'])document.addEventListener(name,e=>{if(e.pointerType!=='touch'&&!contactHost)releaseTouch();},{capture:true,passive:true});
for(const event of ['blur','pagehide','resize'])window.addEventListener(event,()=>releaseTouch(true));
document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseTouch(true);});

// Letterpress on the closed title. The type pushes its neighbours aside,
// but the heading itself stays put, so there is never a repeated enter/leave.
const nameplate=$('binding-title');
const titleLetters=Array.from(nameplate.textContent,char=>el('span','',esc(char)));
nameplate.setAttribute('aria-label',nameplate.textContent);nameplate.replaceChildren(...titleLetters);
let setFrame=0,pressX=0,pressY=0,typeBox=null;
function clearType(){
  if(setFrame)cancelAnimationFrame(setFrame);setFrame=0;typeBox=null;
  for(const c of titleLetters)restorePrint(c,'style',null);
}
function pressType(){
  setFrame=0;
  if(stopMotion()||!reader.classList.contains('shut')||moving)return;
  typeBox||={r:nameplate.getBoundingClientRect(),centres:titleLetters.map(c=>{
    const r=c.getBoundingClientRect();return r.left+r.width/2;
  })};
  const {r,centres}=typeBox,x=pressX,y=Math.max(0,Math.min(1,(pressY-r.top)/r.height));
  for(const [i,centre] of centres.entries()){
    const d=(centre-x)/r.height,k=Math.exp(-5.75*d*d);
    const lift=k*(.028+.035*(1-y)),angle=d*k*8;
    titleLetters[i].style.transform=`translate(${(d*k*.044).toFixed(4)}em,${-lift.toFixed(4)}em) rotate(${angle.toFixed(2)}deg)`;
    titleLetters[i].style.textShadow=`.002em ${(k*.022).toFixed(4)}em .032em rgba(23,21,12,${(k*.21).toFixed(3)})`;
  }
}
function setType(e){
  pressX=e.clientX;pressY=e.clientY;
  if(!setFrame)setFrame=requestAnimationFrame(pressType);
}
nameplate.addEventListener('pointermove',e=>{
  if(e.pointerType!=='touch'&&!contactHost&&fineHand.matches&&!stopMotion()&&!moving)setType(e);
},{passive:true});
for(const event of ['pointerleave','pointercancel'])nameplate.addEventListener(event,e=>{if(e.pointerType!=='touch'&&!contactHost)clearType();});
window.addEventListener('blur',clearType);
reduce.addEventListener('change',clearType);
$('motion').addEventListener('click',clearType);

// Draw just the lead being inspected. All measurements are taken before
// moving the print, so the dot's path ends on the real, stationary hit box.
let feedLead;
function feedStage(row){
  const actor=row.querySelector('.actor');if(!actor||row.querySelector('[data-ink]'))return;
  const ring=row.querySelector('.ordinal').getBoundingClientRect(),end=actor.getBoundingClientRect(),b=row.getBoundingClientRect();
  if(!b.width||!b.height)return;
  const x=ring.right-b.left+ring.width*.036,y=ring.top+ring.height/2-b.top;
  const ex=end.left-b.left,ey=end.top+end.height/2-b.top,dx=(ex-x)*.7;
  if(dx<2)return;
  if(!feedLead){
    feedLead=document.createElementNS('http://www.w3.org/2000/svg','svg');
    feedLead.setAttribute('class','mini-feed');feedLead.setAttribute('aria-hidden','true');
    const path=document.createElementNS(feedLead.namespaceURI,'path');path.setAttribute('pathLength','1');feedLead.append(path);
  }
  if(feedLead.parentNode!==row)row.append(feedLead);
  feedLead.setAttribute('viewBox',`0 0 ${b.width} ${b.height}`);
  feedLead.firstChild.setAttribute('d',`M${x} ${y} C${x+dx} ${y} ${ex-dx} ${ey} ${ex} ${ey}`);
}
pages.addEventListener('focusin',e=>{
  if(!moving&&!stopMotion()&&e.target.matches('.steps button:focus-visible'))feedStage(e.target);
});
pages.addEventListener('focusout',e=>{if(e.target!==touchItem?.host)e.target.querySelector('.mini-feed')?.remove();});
// One drop per entry, even while crossing multiple actors in the same row.
function wetPrint(item,event){
  const row=item.host,well=row.querySelector('.ordinal'),r=well.getBoundingClientRect();
  item.well=well;item.wellStyle=well.getAttribute('style');
  feedStage(row);
  const dx=event.clientX-r.left-r.width/2,dy=event.clientY-r.top-r.height/2;
  const reach=36/Math.max(1,Math.hypot(dx,dy));
  well.style.setProperty('--wet-x',(50+dx*reach).toFixed(1)+'%');
  well.style.setProperty('--wet-y',(50+dy*reach).toFixed(1)+'%');
}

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

// A sewn-in index, separate from the pleated menu. Keep the reader's place
// in `current`: the ribbon goes back there, even after previewing other plates.
const bookmark=$('bookmark');
let contentsOpen=false;
function letGoRibbon(){reader.classList.remove('tug');}
function catchRibbon(){
  if(!moving&&!stopMotion()&&!insert.open&&!directory.open&&!leaflet.open)reader.classList.add('tug');
}
const proofs=new WeakMap();
const registerContact=(()=>{
  let held=null,x=0,y=0;
  function end(){
    if(!held)return;
    delete held.dataset.contact;
    if(held===bookmark){
      letGoRibbon();bookmark.style.removeProperty('--pull');bookmark.style.removeProperty('--swing');
      if(!bookmark.style.length)restorePrint(bookmark,'style',null);
    }else proofs.get(held.closest('.register-list'))?.();
    held=null;
  }
  function move(element,e){
    const next=element?.closest('#bookmark,#pages .register-line')||null;
    if(!next||moving||document.hidden)return end();
    if(next!==held){
      if(held&&next!==bookmark&&held!==bookmark)delete held.dataset.contact;
      else end();
      held=next;held.dataset.contact='';
      if(held!==bookmark)return proofs.get(held.closest('.register-list'))?.(held);
      x=e.clientX;y=e.clientY;catchRibbon();
    }
    if(held===bookmark&&!stopMotion()){
      bookmark.style.setProperty('--swing',Math.max(-20,Math.min(20,4-(e.clientX-x)*.47))+'deg');
      bookmark.style.setProperty('--pull',Math.max(.95,Math.min(1.42,1.18+(e.clientY-y)*.006)));
    }
  }
  return {move,end};
})();
for(const name of ['pointerenter','pointerdown'])bookmark.addEventListener(name,e=>{if(e.pointerType!=='touch')catchRibbon();});
bookmark.addEventListener('focus',()=>{if(bookmark.matches(':focus-visible'))catchRibbon();});
for(const name of ['pointerleave','pointercancel','blur'])bookmark.addEventListener(name,e=>{if(e.pointerType!=='touch'&&!bookmark.hasAttribute('data-contact'))letGoRibbon();});
window.addEventListener('blur',letGoRibbon);
bookmark.addEventListener('click',e=>jump(current,{contents:!contentsOpen,keyboard:!e.detail,bookmark:true}));
function registerKey(e){
  if(e.key==='Escape'){e.preventDefault();jump(current);return true;}
  if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return false;
  e.preventDefault();finishTurn();
  const entries=[...pages.querySelectorAll('.register-line')],n=entries.length;
  if(n){
    const i=entries.indexOf(document.activeElement);
    const target=i<0?(current?current-1:e.key==='ArrowDown'?0:n-1):(i+(e.key==='ArrowDown'?1:-1)+n)%n;
    entries[target].focus({preventScroll:true});
  }
  return true;
}
function proofOf(i){
  const r=chapters[i],printed=prints[r.id];
  const plate=i===0?jacket().querySelector('.jacket-art').src:printed;
  const positive=!i||scheme[(i-1)%scheme.length][0]==='b';
  const illustration=plate?`<img class="register-print${positive?' positive':''}" draggable="false" src="${plate}" alt="">`:
    engraving(Math.max(0,i-1-routes.length));
  const proof=el('span','register-proof',`<span class="proof-plate">${illustration}</span>
    <span class="proof-caption"><span>${i?esc(chapterGroup(r)):'NWORK'}</span><span>${i?pad(2*i-1)+' / '+pad(2*i):esc(year)}</span></span>
    <strong>${i?esc(titleOf(r)):'Сценарии и код'}</strong>`);
  return proof;
}
function composeRegister(mark,keyboard){
  const left=el('section','page paper night left register',head(`${svg('mark')} NWORK`,'Атлас')+
    `<h2 class="chapter-title">Оглавление</h2><button class="proof-window" tabindex="-1"></button>
     <div class="page-foot"><span>Сценарии и код</span><button class="index-foot" data-home>${svg('book')}Обложка</button></div>`);
  const groups=new Map();
  for(let i=1;i<chapters.length;i++){
    const r=chapters[i], group=chapterGroup(r);
    if(!groups.has(group))groups.set(group,[]);
    const name=level[r.id]?titleOf(r):human(r);
    const marked=i===mark?' aria-current="location"':'';
    groups.get(group).push(`<button class="register-line" data-leaf="${i}"${marked} aria-label="${esc(human(r))}, стр. ${2*i-1}"><span class="rubric">${esc(name)}</span><span class="leaders"></span><span class="start-page">${pad(2*i-1)}</span></button>`);
  }
  const rows=Array.from(groups,([group,buttons])=>`<section class="register-group"><h3>${esc(group)}</h3>${buttons.join('')}</section>`).join('');
  const right=el('section','page paper day right register',head('<span class="register-desktop">Разделы</span><span class="register-mobile">Оглавление</span>','Стр.')+
    `<nav class="register-list" aria-label="Оглавление книги">${rows}</nav>
     <div class="page-foot"><span>${numWord(chapters.length-1,'раздел','раздела','разделов')}</span><button class="index-foot" data-leaf="${mark}">${mark?'Вернуться: '+esc(titleOf(chapters[mark])):'К обложке'}</button></div>`);
  left.dataset.id=right.dataset.id='contents';
  if(keyboard)right.dataset.focusEntry=String(mark||1);
  const windowPrint=left.querySelector('.proof-window'),list=right.querySelector('nav');
  let revision=0;
  // Keep the old ink visible until the new woodcut is decoded. A quick pass
  // over several rows can never paint a stale plate over the last selection.
  function show(i,first=false){
    if(!first&&(sheetSize.matches||moving))return;
    const token=++revision;
    if(String(i)===windowPrint.dataset.leaf)return;
    const proof=proofOf(i),img=proof.querySelector('img');
    function commit(){
      if(revision!==token||(!first&&!windowPrint.isConnected))return;
      const old=windowPrint.lastElementChild;
      windowPrint.dataset.leaf=i;windowPrint.setAttribute('aria-label',titleAt(i));
      windowPrint.replaceChildren(proof);
      if(!old||stopMotion()||!proof.animate||document.hidden)return;
      const turn=Number(old.dataset.number)>i?-1:1;
      old.setAttribute('aria-hidden','true');windowPrint.prepend(old);
      const out=old.animate([{opacity:1,transform:'none'},{opacity:0,transform:`translateY(${-turn*4}%) rotate(${-2*turn}deg) scale(.96)`}],{duration:145,fill:'forwards',easing:'ease-out'});
      out.onfinish=()=>old.remove();
      proof.animate([{opacity:0,transform:`translateY(${turn*5}%) rotate(${3*turn}deg) scale(.94)`},{opacity:1,transform:'none'}],{duration:335,easing:'cubic-bezier(.19,.79,.19,1)'});
    }
    proof.dataset.number=i;
    if(first||!img||img.complete||!img.decode)commit();else img.decode().then(commit,()=>{});
  }
  show(mark,true);
  const showRow=(row=list.querySelector('.register-line:focus-visible'))=>show(row?Number(row.dataset.leaf):mark);
  proofs.set(list,showRow);
  function preview(e){
    const row=e.target.closest('.register-line');
    if(!row||e.pointerType==='touch'||(e.relatedTarget instanceof Node&&row.contains(e.relatedTarget)))return;
    if(e.type==='focusin'&&!row.matches(':focus-visible'))return;
    showRow(row);
  }
  list.addEventListener('pointerover',preview,{passive:true});
  list.addEventListener('focusin',preview);
  list.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')showRow();});
  list.addEventListener('focusout',e=>{if(!list.contains(e.relatedTarget)&&!list.querySelector('[data-contact]'))show(mark);});
  return {left,right};
}
// An extra, unnumbered flyleaf at the front keeps the short trip from page
// 01 tactile. Never load the lab archive just to flip past a closed section.
function guardLeaves(n){
  const guard=side=>el('div','page paper guard-leaf '+side+(side==='left'?' night':' day'),
    n?head('NWORK',pad(n))+`<div class="guard-title">${esc(titleOf(chapters[n]))}</div>`:svg('mark'));
  return {left:guard('left'),right:guard('right')};
}
function riffle(pair,back,depth,write){
  releaseTouch(true);
  const single=sheetSize.matches,origin=penOrigin();
  const previous={left:pages.querySelector(':scope>.left'),right:pages.querySelector(':scope>.right')};
  const between=[];
  for(let i=1;i<depth;i++){
    const chapter=chapters[i];
    between.push(chapter.stages||labData||chapter.id==='team'?compose(i):guardLeaves(i));
  }
  while(between.length<2)between.unshift(guardLeaves(0));
  if(back)between.reverse();
  const signatures=[previous,...between,pair],count=signatures.length-1;
  const duration=(single?415:525)+Math.min(500,count*53),travel=Math.min(duration*.75,single?410:505);
  const effects=[];
  const play=(node,keys,opts={})=>{
    const a=node.animate(keys,{duration,fill:'both',...opts});effects.push(a);return a;
  };
  if(write)pair.right.classList.add('unprinted');
  reader.classList.add('turning','riffling');pages.inert=true;
  const under=single?[back?previous.right:pair.right]:back?[pair.left,previous.right]:[previous.left,pair.right];
  pages.replaceChildren(...under);lift.replaceChildren();
  const cast=el('i','fan-shadow');lift.append(cast);
  const clock=play(cast,[{opacity:0},{opacity:.84,offset:.24},{opacity:.6,offset:.73},{opacity:0}]);
  const sheetPack=document.createDocumentFragment();
  // One real face per side. A sheet nearer the head starts first; its verso
  // seats underneath the next one. Never duplicate interactive IDs or canvases.
  for(let j=0;j<count;j++){
    const from=signatures[j],to=signatures[j+1];
    const leaf=el('div','leaf fan-leaf'+(back&&!single?' backward':''));
    const front=single?(back?to.right:from.right):(back?from.left:from.right);
    const reverse=single?null:back?to.right:to.left;
    const light=el('i','fan-glint');
    leaf.append(front);
    if(reverse){reverse.classList.add('reverse-face');leaf.append(reverse);}
    leaf.append(light);sheetPack.append(leaf);
    const delay=(duration-travel)*j/(count-1),timing={duration:travel,delay};
    const dir=back?1:-1,frames=[];
    for(let k=0;k<=24;k++){
      const t=k/24,p=t*t*(3-2*t),arch=Math.sin(Math.PI*p);
      const degrees=single?(back?1-p:p)*-99:dir*180*p;
      const z=(1+(count-1-j)*(1-p)+j*p)*.34;
      frames.push({transform:`translateZ(${z.toFixed(2)}px) rotateY(${degrees.toFixed(2)}deg) skewY(${(-dir*arch*(1.4+j%3*.42)).toFixed(2)}deg) scaleY(${(1+.007*arch).toFixed(4)})`,
        zIndex:single?(back?j+1:count-j):p<.5?count-j:count+j+1});
    }
    play(leaf,frames,timing);
    if(reverse){
      const local=(face,poses)=>play(face,poses,timing);
      revealAt(front,.5,local,1);revealAt(reverse,.5,local);
    }else{
      play(leaf,[{opacity:1},{opacity:1,offset:.76},{opacity:0,offset:.88},{opacity:0}],{...timing,direction:back?'reverse':'normal'});
    }
    play(light,[{opacity:0},{opacity:.63,offset:.25},{opacity:1,offset:.47},{opacity:.48,offset:.74},{opacity:0}],timing);
  }
  lift.append(sheetPack);
  for(const map of lift.querySelectorAll('.route-map'))if(!map.querySelector('.thread path').hasAttribute('d'))pathThrough(map);
  if(write)flyPen(origin,duration,single,pair.right);else parkPen();
  moving=function land(complete,departing=false){
    if(moving!==land)return;
    moving=null;clock.onfinish=clock.oncancel=null;
    for(const a of effects)a.cancel();
    reader.classList.remove('riffling');seat(pair);
    if(complete&&write)writePage(pair.right);else if(!departing)trace();
  };
  const land=moving;clock.onfinish=()=>land(true);clock.oncancel=()=>land(false);
}

// Notes picked up from the spread. Diagram pieces own their own flight in
// pickup.js; we only turn the next explanation once that flight has settled.
const noteSlips=(()=>{
  const enabled=()=>!stopMotion()&&!document.hidden&&!!leaflet.animate;
  const folds=new Map();
  let flight=null,anchor=null,dismiss=false;

  // The native summary remains the only switch, including for Space/Enter.
  // Keep the real contents in flow during collapse; reversing the same clock
  // preserves the reading position and the exact height under a second click.
  function toggle(detail){
    const pending=folds.get(detail);
    if(pending){pending.run(!pending.open);return;}
    const opening=!detail.open;
    let text=detail.querySelector(':scope > .slip-text');
    if(!text){
      text=el('div','slip-text');
      const summary=detail.querySelector('summary');
      while(summary.nextSibling)text.append(summary.nextSibling);
      detail.append(text);
    }
    detail.open=true;
    const height=text.offsetHeight,duration=215+Math.min(100,height*.25);
    const state={open:opening,run,end};let motion;
    function end(){
      if(folds.get(detail)!==state)return;
      folds.delete(detail);detail.open=state.open;
      detail.classList.remove('slip-bending','slip-closing');
      if(motion){motion.onfinish=motion.oncancel=null;motion.cancel();}
    }
    function run(open){
      state.open=open;
      // play() would auto-rewind from an endpoint on a same-frame reversal.
      if(open?motion.currentTime>=duration:motion.currentTime<=0){end();return;}
      detail.classList.toggle('slip-closing',!open);
      motion.playbackRate=open?1:-1.35;motion.play();
    }
    folds.set(detail,state);
    if(!height){end();return;}
    detail.classList.add('slip-bending');
    try{
      motion=text.animate([
        {height:'0px',opacity:.16,transform:'perspective(950px) rotateX(-28deg)',boxShadow:'inset 0 12px 16px -11px #452d0344'},
        {height:height+'px',opacity:1,transform:'perspective(950px) rotateX(0deg)',boxShadow:'inset 0 0 0 0 #452d0300'}
      ],{duration,fill:'both',easing:'cubic-bezier(.24,.54,.34,1)'});
      motion.onfinish=motion.oncancel=end;
      motion.currentTime=opening?0:duration;run(opening);
    }catch{end();}
  }
  for(const area of [noteBody,$('insert-body')]){
    area.addEventListener('click',e=>{
      const summary=e.target.closest('summary');
      if(!summary||e.defaultPrevented||!enabled())return;
      e.preventDefault();toggle(summary.parentElement);
    });
    area.addEventListener('focusin',e=>{
      if(e.target.closest('.slip-text'))folds.get(e.target.closest('details'))?.end();
    });
  }
  function finish(){
    flight?.end();
    for(const fold of folds.values())fold.end();
  }
  function prepare(){
    const before=leaflet.open?leaflet.getBoundingClientRect():null;
    finish();dismiss=false;
    if(!leaflet.open)anchor=null;
    return before;
  }
  // One owner of all temporary sheets, effects and clocks. Do not cancel
  // unrelated animations on the dialog (in particular the loose insert).
  function animate(kind,duration,draw,progress=1){
    const back=kind==='back',runs=[],parts=[];
    const state=flight={kind,end};
    function end(){
      if(flight!==state)return;
      flight=null;
      for(const a of runs){a.onfinish=a.oncancel=null;a.cancel();}
      for(const part of parts)part.remove();
      leaflet.classList.remove('slip-air','slip-return');
      if(back){
        if(leaflet.parentElement===insert)insert.before(leaflet);
        leaflet.inert=false;
      }
    }
    function play(node,keys){
      const a=node.animate(keys,{duration,fill:'both',direction:back?'reverse':'normal'});
      runs.push(a);if(back&&progress<1)a.currentTime=duration*(1-progress);
      return a;
    }
    function layer(parent,cls){
      const part=el('div',cls);part.setAttribute('aria-hidden','true');
      parts.push(part);parent.append(part);return part;
    }
    try{
      const motion=state.motion=draw(play,layer);
      motion.onfinish=motion.oncancel=end;
    }catch{end();}
  }
  function travel(origin,back=false,progress=1,scroll=0){
    const rect=origin.getBoundingClientRect();
    if(!rect.width||!rect.height||!progress)return;
    const base=insert.open?insert:document.body;
    animate(back?'back':'rise',back?285:465,(play,layer)=>{
      // A closed, inert dialog paints the return. Only the ledger lives above
      // document.body in the top layer. Keep scroll and input state intact.
      if(back){
        leaflet.inert=true;leaflet.classList.add('slip-return');
        if(insert.open)insert.append(leaflet);
        noteBody.scrollTop=scroll;
      }else leaflet.classList.add('slip-air');
      const box=leaflet.getBoundingClientRect();
      const x=rect.left+rect.width/2-box.left-box.width/2;
      const y=rect.top+rect.height/2-box.top-box.height/2,side=x<0?-1:1;
      const w0=Math.min(rect.width,box.width),h0=Math.max(24,rect.height);
      const fold=layer(leaflet,'slip-fold'),title=el('b','');
      title.textContent=(origin.querySelector('strong')||origin.querySelector(':scope > span:nth-child(2)')||origin).textContent;
      fold.append(title);
      const typeSize=Math.min(1,(w0-4)/Math.max(1,title.offsetWidth));
      // Pass the small caption to the real heading, with matching baselines
      // and wrap. A scrolled note comes back with its visible role instead.
      const header=noteBody.querySelector('#note-title'),target=header?.getBoundingClientRect();
      const headline=target?.height&&target.top>=noteBody.getBoundingClientRect().top-1?el('span','slip-heading'):null;
      const match=headline&&header.textContent===title.textContent;
      let wordWidth=0,small=0;
      if(headline){
        headline.textContent=header.textContent;
        Object.assign(headline.style,{width:target.width+'px',left:(target.left-box.left)+'px',top:(target.top-box.top)+'px'});
        fold.append(headline);
        // When the line is already the title, move that one piece of type
        // all the way to its final baseline. Never crossfade two copies.
        if(match){
          const words=document.createRange();words.selectNodeContents(header);
          wordWidth=Math.max(1,words.getBoundingClientRect().width);
          small=Math.min(17/parseFloat(getComputedStyle(header).fontSize),(w0-6)/wordWidth,(h0-4)/target.height);
          title.remove();
        }
      }
      const paper=[],lettering=[],printing=[],ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
      // Lift the line, loosen the long fold first, then let the two short
      // edges settle. Counter-scale the title until it gives way to the text.
      for(let i=0;i<=28;i++){
        const t=i/28,lift=ease(t/.26)*(1-ease((t-.26)/.57));
        const land=Math.sin(Math.PI*ease((t-.62)/.38));
        const glide=1-ease((t-.025)/.76)-.005*land;
        const w=1-(1-w0/box.width)*(1-ease((t-.03)/.64))+.006*land;
        const h=1-(1-h0/box.height)*(1-ease((t-.13)/.59))+.009*land;
        const tilt=`perspective(1360px) rotateX(${-21*lift+1.1*land}deg) rotateY(${side*9*lift}deg) rotateZ(${side*(2.9*lift-.27*land)}deg)`;
        paper.push({opacity:ease(t/.12),transform:`translate3d(${x*glide}px,${y*glide-24*lift}px,0) ${tilt} scale(${w},${h})`});
        const size=typeSize+(1.13-typeSize)*ease(t/.38);
        // A person's name and the longer stage headline are different pieces
        // of type. Lift one clear of the crease before printing the other.
        const leave=ease((t-.225)/.115),enter=ease((t-.36)/.135);
        lettering.push({opacity:1-(headline?leave:ease((t-.46)/.19)),transform:`translate(-50%,-50%) scale(${size/w},${size/h}) translateY(${-8*leave}px)`});
        // Hand the type back to the paper before the fold becomes translucent,
        // so its two impressions are registered throughout the final fade.
        const lock=ease((t-.42)/.14),fit=(size,axis)=>size/(axis+(1-axis)*lock);
        if(match){
          const arrive=ease((t-.145)/.415),rise=1-arrive,sz=small+(1-small)*arrive;
          const dx=rise*(box.width/2-(target.left-box.left)-wordWidth*sz/(2*w));
          const dy=rise*(box.height/2-(target.top-box.top)-target.height/2);
          printing.push({transform:`translate(${dx}px,${dy}px) scale(${fit(sz,w)},${fit(sz,h)})`});
        }else if(headline){
          const arrive=ease((t-.31)/.25),rise=1-arrive,sz=.47+.53*arrive;
          const dx=rise*(box.width*.14-(target.left-box.left));
          const dy=rise*(box.height*.455-(target.top-box.top)-target.height/2);
          printing.push({opacity:enter,transform:`translate(${dx}px,${dy}px) scale(${fit(sz,Math.max(.47,w))},${fit(sz,Math.max(.26,h))})`});
        }
      }
      if(!match)play(title,lettering);
      if(headline)play(headline,printing);
      play(fold,[{opacity:1},{offset:.56,opacity:1},{offset:.79,opacity:0},{opacity:0}]);
      // Keep the stagger, but finish the last score as the fold clears (.79).
      // Animate only the ink, never the summary's input rectangle.
      if(!noteBody.scrollTop){
        const scores=noteBody.querySelectorAll('.test-result .score,.share meter');
        for(let i=0;i<Math.min(8,scores.length);i++)play(scores[i],[
          {opacity:0,transform:'translateX(-8px)'},{offset:.52+i*.01,opacity:0,transform:'translateX(-8px)'},
          {offset:.72+i*.01,opacity:1,transform:'translateX(0)'},{opacity:1,transform:'translateX(0)'}
        ]);
      }
      play(layer(base,'slip-wash'),[{opacity:0},{offset:.7,opacity:1},{opacity:1}]);
      return play(leaflet,paper);
    },progress);
  }
  function exchange(before,dir){
    const box=leaflet.getBoundingClientRect();
    if(!box.width||!box.height)return;
    // Morph the paper boundary from the previous slip. The short lateral
    // movement follows the reading direction, including Back and the arrows.
    animate('change',245,play=>{
      const easing='cubic-bezier(.2,.72,.22,1)';
      play(noteBody,[{opacity:.17,transform:`translateX(${dir*32}px)`,easing},{opacity:1,transform:'translateX(0)'}]);
      if(!noteNav.hidden)play(noteNav,[{opacity:.3},{opacity:1}]);
      return play(leaflet,[
        {transform:`perspective(1400px) rotateY(${dir*-4}deg) scale(${before.width/box.width},${before.height/box.height})`,easing},
        {transform:'perspective(1400px) rotateY(0deg) scale(1,1)'}
      ]);
    });
  }
  function show(before,{origin,personId,direction=1}){
    if(before){if(enabled())exchange(before,direction);return;}
    if(activeStage>=0&&!insert.open){
      const stage=chapters[current].stages[activeStage];
      // Direct links open ready to read. A key or actor uses the real row,
      // even on browsers that don't focus clicked buttons.
      if(location.hash===`#book/${chapters[current].id}/${stage.id}`&&!personId)return;
      const row=pages.querySelector(`[data-stage="${activeStage}"]`);
      const actor=personId&&row?.querySelector(`.actor[data-person="${CSS.escape(personId)}"]`);
      origin=actor||row;
    }
    anchor=origin;
    if(anchor&&enabled())travel(anchor);
  }
  // Capture the intent, not the event itself. Native cancel/backdrop and the
  // reader's buttons still call closeNote() synchronously. Navigation has no tail.
  leaflet.addEventListener('cancel',()=>{dismiss=true;});
  leaflet.addEventListener('click',e=>{dismiss=e.target===leaflet||!!e.target.closest('[data-dismiss]');});
  window.addEventListener('click',()=>{dismiss=false;});
  function leave(){
    const progress=flight?.kind==='rise'?flight.motion.effect.getComputedTiming().progress:1;
    const origin=anchor,back=dismiss&&leaflet.open&&!noteSource&&origin?.isConnected;
    finish();dismiss=false;anchor=null;
    if(!back)return;
    const scroll=noteBody.scrollTop;
    return ()=>{
      origin.closest('button')?.focus({preventScroll:true});
      if(enabled())travel(origin,true,progress,scroll);
    };
  }
  const interrupt=()=>{if(flight?.kind==='back')finish();};
  for(const type of ['pointerdown','keydown','click','wheel'])document.addEventListener(type,interrupt,{capture:true,passive:true});
  for(const type of ['resize','pagehide'])window.addEventListener(type,finish,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finish();});
  reduce.addEventListener('change',finish);$('motion').addEventListener('click',finish);
  return {prepare,show,leave,finish};
})();

// Desk still life. Work in still.py's orthographic camera coordinates, not
// viewport pixels. The original CSS pose, perspective and shadows stay intact.
const deskProps=(()=>{
  const table=$('desk'),tau=2*Math.PI,clamp=n=>Math.max(-1,Math.min(1,n));
  const circle=(c,x,y,r,k=1)=>{c.moveTo(x+r,y);c.ellipse(x,y,r,r*k,0,0,tau);};
  // Turn a circular part in its own plane, then project it back. Each height
  // above the table has a slightly different apparent centre in the photograph.
  function rotatePart(c,photo,x,y,k,outer,inner,angle){
    c.save();c.translate(x,y);c.scale(1,k);c.beginPath();circle(c,0,0,outer);
    if(inner)circle(c,0,0,inner);
    c.clip('evenodd');c.rotate(angle);c.scale(1,1/k);c.drawImage(photo,-x,-y);c.restore();
  }
  function glow(c,x,y,r,light){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,light);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function spool({ctx:c,photo},lift,x,y,lag){
    const angle=.73*lift+.48*y+.16*x, cx=422.87,cy=440.28,k=.987688;
    // Keep the rolled edge and the underside on the table. The square drive
    // projects a little higher than the six-window stamped plate.
    rotatePart(c,photo,cx,cy,k,346,0,angle);
    rotatePart(c,photo,cx,438.4,k,102,0,angle);
    c.save();c.beginPath();circle(c,cx,cy,345,k);c.clip();
    c.globalAlpha=Math.min(1,Math.abs(angle)*1.7);
    glow(c,96,318,410,'rgba(255,255,255,.44)');
    glow(c,595,135,360,'rgba(0,0,0,.42)');c.restore();

    // The first bend is trapped under the flange. Feed the free end with a
    // delayed flex. Adjacent affine bands share exact, whole-pixel boundaries;
    // the perforations, negative and translucent contact shadow travel together.
    const feed=lag+.47*y,flex=lift-lag;
    c.clearRect(0,810,992,438);
    let dx=0,sy=810;
    for(let row=810;row<1248;row+=20){
      const t=(row+20-810)/370;
      const end=(28*t*t-19*Math.sin(Math.PI*t))*feed+33*flex*t;
      const next=row+20-22*feed*t*t, shear=(end-dx)/20,stretch=20/(next-sy);
      c.save();c.beginPath();c.rect(0,row,992,20);c.clip();
      c.transform(1,0,shear*stretch,stretch,dx-shear*stretch*sy,row-stretch*sy);
      c.drawImage(photo,0,0);c.restore();dx=end;sy=next;
    }
    // Feather the displaced penumbra before it reaches the plate boundary.
    c.save();c.globalCompositeOperation='destination-out';
    const fade=c.createLinearGradient(0,1210,0,1248);
    fade.addColorStop(0,'transparent');fade.addColorStop(1,'black');
    c.fillStyle=fade;c.fillRect(0,1210,992,38);c.restore();
  }

  // Separate the two studio windows and their internal reflections once.
  // Threshold only the glass, not the light lettering or machined edges.
  function reflections(photo){
    const layer=document.createElement('canvas');layer.width=400;layer.height=216;
    const c=layer.getContext('2d');c.drawImage(photo,-277,-247);
    const pixels=c.getImageData(0,0,400,216),d=pixels.data;
    const clean=layer.cloneNode(),base=clean.getContext('2d'),bed=new ImageData(d.slice(),400,216);
    // Recover the baffles hidden under the panes from the unlit upper-right
    // quadrant, at the same optical radius. Leave all other grain untouched.
    for(let i=0;i<d.length;i+=4){
      const u=i/4%400,v=Math.floor(i/1600);
      const pane=u<198?u>9&&v>9&&v<207&&u>1.37*(v-127):v>132&&v<206;
      d[i+3]=pane?(d[i]-46)*4:0;
      if(!d[i+3])continue;
      const r=Math.hypot(u-200,(v-182)/.985);
      const dark=d[4*(Math.round(200+.75*r)+400*Math.round(182-.651*r))];
      bed.data[i]=bed.data[i+1]=bed.data[i+2]=dark;
    }
    base.putImageData(bed,0,0);c.putImageData(pixels,0,0);return {layer,clean};
  }
  function aperture(c,hover,twist){
    c.save();c.translate(477.37,445.1);c.scale(1,.984808);
    c.beginPath();circle(c,0,0,148);c.clip();
    c.fillStyle='#08090a';c.fillRect(-149,-149,298,298);
    glow(c,5,52,102,'#1b1b1b');
    // Opposing edges share a Bezier. Keep the pivot under the retaining ring;
    // the focus spring can breathe through a wide stop, never reopen a shut one.
    const step=tau/10,r=(111-19*hover)*(1-stop),a=.51+.58*stop;
    const tipX=176*Math.cos(a),tipY=176*Math.sin(a),bend=136-46*stop;
    c.rotate(twist-.038+.81*stop);
    for(let i=0;i<10;i++){
      const steel=c.createLinearGradient(r,0,tipX,tipY);
      steel.addColorStop(0,'#252629');steel.addColorStop(.45,'#47484a');steel.addColorStop(1,'#202022');
      c.beginPath();c.moveTo(r,0);c.quadraticCurveTo(bend,12,tipX,tipY);
      c.rotate(step);c.lineTo(tipX,tipY);c.quadraticCurveTo(bend,12,r,0);c.closePath();
      c.fillStyle=steel;c.fill();c.strokeStyle='#0a0a0b';c.lineWidth=2.3;c.stroke();
      c.beginPath();c.moveTo(r,2);c.quadraticCurveTo(bend-2,16,tipX-3,tipY);
      c.strokeStyle='#e4e6e845';c.lineWidth=1.45;c.stroke();
    }
    const rim=c.createRadialGradient(0,0,64,0,0,149);
    rim.addColorStop(0,'transparent');rim.addColorStop(1,'#030304be');
    c.fillStyle=rim;c.fillRect(-160,-160,320,320);
    glow(c,-91,72,180,'#ffffff0d');c.restore();
  }
  function focus({ctx:c,photo,glass},lift,x,y,lag){
    const cx=477.37,cy=411.97,k=.984808,turn=.43*lift+.3*y-.19*x+.14*stroke;
    // Distance scale is recessed behind the barrel; do not rotate the teeth,
    // side wall or cast shadow with the front inscription.
    c.save();c.beginPath();circle(c,cx,440.43,366,k);circle(c,cx,cy,335,k);
    c.clip('evenodd');c.fillStyle='#090909';c.fillRect(96,70,760,740);
    c.translate(cx,440.43);c.scale(1,k);c.rotate(turn);c.scale(1,1/k);c.translate(-cx,-440.43);
    c.beginPath();circle(c,cx,440.43,367,k);circle(c,cx,cy,335,k);c.clip('evenodd');
    c.drawImage(photo,0,0);c.restore();
    rotatePart(c,photo,cx,cy,k,312,257,turn*.63);

    // Light reflected at the front element moves against the smaller ghosts
    // behind it. The iris moves independently beneath both optical surfaces.
    c.save();c.beginPath();circle(c,cx,419,207,k);c.clip();
    c.drawImage(photo,0,0);c.drawImage(glass.clean,277,247);
    aperture(c,Math.max(-.15,Math.min(1.27,1.52*lift-.68*lag-.26*x)),turn*.87);
    glow(c,384+47*x+151*stroke,344+34*y,172,`rgba(255,255,255,${Math.max(0,lift*.058+stroke*.09)})`);
    c.globalAlpha=1-.22*stop;
    c.drawImage(glass.layer,0,0,198,216,277+20*x+12*lag,247+15*y+6*lag,198,216);
    c.drawImage(glass.layer,198,0,202,216,475-12*x-8*lag,247-11*y,202,216);
    c.restore();
  }

  function pen(item,lift,x,y,lag){
    const s=nib.style;
    s.setProperty('--pen-rest',item.rest.pose);
    // On the cover the cap is next to the lens; rock away from its teeth.
    const direction=reader.classList.contains('shut')?1:-1;
    s.setProperty('--pen-tilt',(direction*(2.4*lift+1.2*x-.9*y+.7*(lift-lag)))+'deg');
    s.setProperty('--pen-gloss',Math.max(0,.56*lift+.42*(lift-lag)));
    s.setProperty('--pen-shine',(109*lag+50*x+9*y-23)+'%');
    nib.classList.add('poised');
  }

  // A cached, unperturbed projection keeps hover stable as the pen rocks.
  function projection(i){
    const b=i.node.getBoundingClientRect(),s=getComputedStyle(i.node),pose=s.transform;
    const m=new DOMMatrix(pose==='none'?undefined:pose).inverse();
    const scale=Math.min(parseFloat(s.width)/i.w,parseFloat(s.height)/i.h);
    return {pose,m,scale,x:b.x+b.width/2,y:b.y+b.height/2};
  }
  const items=[
    {node:nib,w:1496,h:144,draw:pen,hit:(u,v)=>u>-30&&u<1510&&Math.abs(v-72)<65&&[u/748-1,(v-72)/65]},
    {node:table.querySelector('.optic'),w:1200,h:1200,draw:focus,hit:(u,v)=>{
      const x=(u-477)/390,y=(v-453)/404;return x*x+y*y<1&&[x,y];
    }},
    {node:table.querySelector('.reel'),w:992,h:1248,draw:spool,hit:(u,v)=>{
      const x=(u-423)/369,y=(v-454)/377;
      if(x*x+y*y<1)return [x,y];
      const mid=783+58*Math.cos((v-612)*.0108),width=Math.min(86,(v-429)*.41,24+(1173-v)*.73);
      return v>440&&v<1173&&Math.abs(u-mid)<width&&[(u-mid)/width,1];
    }}
  ];
  // Draw in negative coordinates. Refit the backing store on fold/rotation,
  // capping Retina phones at two pixels per displayed pixel.
  function fitPlate(i){
    const c=i.ctx,layer=c.canvas,dpr=Math.min(devicePixelRatio||1,2);
    const compact=root.dataset.device==='duo'||devicePixelRatio>2;
    const scale=compact?Math.min(1,dpr*projection(i).scale):1;
    const w=Math.floor(i.w*scale),h=Math.floor(i.h*scale);
    if(!w||!h||layer.width===w&&layer.height===h)return;
    layer.width=w;layer.height=h;c.scale(w/i.w,h/i.h);c.drawImage(i.photo,0,0);
  }
  function prepare(i){
    if(i.draw===pen||i.ctx)return true;
    if(!i.photo){
      const src=getComputedStyle(i.node).backgroundImage.match(/^url\(["']?(.*?)["']?\)$/)?.[1];
      if(!src)return false;
      i.photo=new Image();i.photo.onload=()=>{if(i===lens)restLens();if(i===over)wake();};i.photo.src=src;
    }
    if(!i.photo.naturalWidth)return false;
    const layer=el('canvas','prop-plate');
    i.ctx=layer.getContext('2d');if(!i.ctx)return false;
    fitPlate(i);
    if(i.draw===focus)i.glass=reflections(i.photo);
    layer.setAttribute('aria-hidden','true');i.node.append(layer);return true;
  }
  // The switch is a child of the actual plate, so every projection, including
  // an in-flight turn, carries the elliptical hit area with the optical axis.
  const lens=items[1],key='nwork:exposure:v1',root=document.documentElement;
  const iris=el('button','iris-control'),compact=el('button','iris-control',
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path/></svg>');
  iris.id='iris';compact.id='iris-compact';compact.hidden=true;
  lens.node.parentElement.removeAttribute('aria-hidden');items[2].node.setAttribute('aria-hidden','true');
  lens.node.append(iris);$('motion').before(compact);
  const glyph=compact.querySelector('path'),shade=el('div','iris-shade');
  shade.setAttribute('aria-hidden','true');reader.append(shade);
  let dark=root.dataset.theme==='dark',stop=0,stroke=0,travel=null;
  if(!root.dataset.theme)try{dark=localStorage.getItem(key)==='dark';}catch{}
  function restLens(){
    if(!prepare(lens))return;
    focus(lens,0,0,0,0);lens.node.classList.add('iris-set');
  }
  function drawStop(value){
    stop=value;stroke=travel?Math.sin(Math.PI*stop):0;
    lens.node.classList.toggle('iris-throw',!!travel);
    shade.style.opacity=String(stroke);
    // The small six-leaf mark follows the same stop, even on a touch screen.
    let d='';const r=4.9*(1-stop),xy=(a,r)=>`${12+Math.cos(a)*r} ${12+Math.sin(a)*r}`;
    for(let i=0;i<6;i++){
      const a=i*tau/6+.62*stop;
      d+=`M${xy(a+tau/6,r)}L${xy(a,r)}Q${xy(a+.26,6.6)} ${xy(a+1.06,10)}`;
    }
    glyph.setAttribute('d',d);
    if(!lens.rest)restLens();
  }
  function expose(next,animate){
    dark=next;const theme=dark?'dark':'light';
    root.dataset.theme=theme;
    for(const button of [iris,compact]){
      button.setAttribute('aria-pressed',String(dark));
      button.title=dark?'Открыть диафрагму · Светлая тема':'Закрыть диафрагму · Тёмная тема';
    }
    travel=null;
    if(animate&&!stopMotion()&&!document.hidden&&stop!==Number(dark)){
      travel={start:performance.now(),from:stop,duration:dark?350:390};
      lens.node.classList.add('iris-throw');wake();
    }else drawStop(Number(dark));
  }
  function toggle(){
    expose(!dark,true);
    Atlas.haptic('iris','selection',.45);
    const theme=root.dataset.theme;
    try{localStorage.setItem(key,theme);}catch{}
    window.dispatchEvent(new CustomEvent('atlas:exposure',{detail:{theme}}));
  }
  for(const button of [iris,compact]){
    button.type='button';button.setAttribute('aria-label','Тёмная тема');
    button.addEventListener('click',toggle);
  }
  // One tab stop. Keep the exposed part of the lens clickable even if the
  // book has slid it almost entirely out of view.
  const small=matchMedia('(max-width:760px), (max-height:480px)');
  let full=false;
  function dockIris(){
    const edge=root.dataset.barEdge,style=getComputedStyle(root),box=iris.getBoundingClientRect();
    const width=parseFloat(style.getPropertyValue('--native-bar-width'))||0;
    const top=parseFloat(style.getPropertyValue('--native-protected-top'))||0;
    const unsafe=box.top<top&&(edge==='left'&&box.left<width||edge==='right'&&box.right>innerWidth-width);
    const fallback=!full||small.matches||unsafe;
    iris.tabIndex=fallback?-1:0;
    if(fallback)compact.hidden=false;
    else iris.removeAttribute('aria-hidden');
    if(document.activeElement===(fallback?iris:compact)) (fallback?compact:iris).focus({preventScroll:true});
    if(fallback)iris.setAttribute('aria-hidden','true');
    compact.hidden=!fallback;
  }
  iris.addEventListener('focus',()=>{if(iris.tabIndex<0)compact.focus({preventScroll:true});});
  if(window.IntersectionObserver){
    const visibility=new IntersectionObserver(entries=>{full=entries.at(-1).intersectionRatio>=.995;dockIris();},{threshold:.995});
    visibility.observe(iris);
    lens.node.addEventListener('transitionend',dockIris);
  }else dockIris();
  function clear(i){
    i.rest=i.springs=null;
    if(i.draw!==pen){i.node.classList.remove('live-plate');if(i===lens)restLens();return;}
    nib.classList.remove('poised');
    for(const key of ['rest','tilt','gloss','shine'])nib.style.removeProperty('--pen-'+key);
    if(!nib.style.length)restorePrint(nib,'style',null);
  }
  let over=null,frame=0,last=0,point=null;
  function wake(){if(!frame)frame=requestAnimationFrame(tick);}
  function locate(x,y){
    if(!window.DOMMatrix)return null;
    for(const i of items){
      if(i.draw===pen&&(penWork||nib.classList.contains('writing')||nib.getAnimations().length))continue;
      const p=i.rest||projection(i),dx=x-p.x,dy=y-p.y;
      const hit=i.hit((dx*p.m.a+dy*p.m.c)/p.scale+i.w/2,(dx*p.m.b+dy*p.m.d)/p.scale+i.h/2);
      if(hit)return {i,p,hit};
    }
    return null;
  }
  function pick(){
    const found=locate(point.x,point.y);
    over=found?.i||null;
    if(over){over.rest=found.p;over.target=[1,...found.hit.map(clamp)];}
    point=null;
  }
  // The finger owns the part it caught, even beyond its silhouette. Resolve
  // the displacement in its resting plane, independent of implicit capture.
  let grip=null;
  function contactStart(x,y){
    release();
    const found=locate(x,y);if(!found||stopMotion())return;
    const {i,p,hit}=found;
    grip={i,p,x,y,hit};over=i;i.rest=p;i.target=[1,...hit.map(clamp)];wake();
  }
  function contactMove(x,y){
    if(!grip)return;
    const {i,p,hit}=grip,dx=(x-grip.x)/p.scale,dy=(y-grip.y)/p.scale;
    const [w,h]=i===lens?[390,404]:i.draw===pen?[748,65]:[369,377];
    i.target=[1,clamp(hit[0]+(dx*p.m.a+dy*p.m.c)/w),clamp(hit[1]+(dx*p.m.b+dy*p.m.d)/h)];wake();
  }
  function tick(now){
    frame=0;
    if(stopMotion()||document.hidden||reader.classList.contains('turning')){reset();return;}
    if(point)pick();
    if(travel){
      const {start,from,duration}=travel,t=Math.min(1,Math.max(0,(now-start)/duration));
      if(t===1)travel=null;else wake();
      drawStop(Number(dark)+(from-Number(dark))*(1-t)**3*(1+3*t));
    }
    const dt=last?Math.max(0,Math.min(.05,(now-last)/1000)):1/60;last=now;
    const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps;
    for(const i of items){
      if(!i.rest)continue;
      if(i.draw===pen&&penWork){clear(i);continue;}
      if(!prepare(i)){if(i!==over)clear(i);continue;}
      // A slower second spring carries momentum into the tail and iris. At
      // equilibrium the clock stops, even with the cursor still on a prop.
      const springs=i.springs||=Array.from({length:4},()=>({value:0,v:0}));
      const speed=i.draw===spool?10:i.draw===focus?15:18;
      let moving=false;
      const pose=springs.map((s,j)=>{
        const goal=j===3?springs[0].value:i===over?i.target[j]:0;
        const f=j===3?speed*.88:speed+(j?4:0),drag=j===3?1.14:1.51;
        for(let n=0;n<steps;n++){
          s.v+=((goal-s.value)*f*f-drag*f*s.v)*h;s.value+=s.v*h;
        }
        if(Math.abs(s.value-goal)+Math.abs(s.v)/f<.0009){s.value=goal;s.v=0;}
        else moving=true;
        return s.value;
      });
      if(!moving&&i!==over){clear(i);continue;}
      i.draw(i,...pose);if(i.ctx)i.node.classList.add('live-plate');
      if(moving)wake();
    }
    if(!frame)last=0;
  }
  function release(){point=grip=null;if(over){over=null;wake();}}
  function reset(){
    if(frame)cancelAnimationFrame(frame);
    frame=last=0;point=over=grip=null;
    if(travel){travel=null;drawStop(Number(dark));}
    for(const i of items)if(i.rest)clear(i);
  }
  expose(dark,false);
  document.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||grip)return;
    if(!window.DOMMatrix||(e.target!==table&&e.target!==iris)||e.buttons||!fineHand.matches||stopMotion())return release();
    point={x:e.clientX,y:e.clientY};wake();
  },{passive:true});
  document.addEventListener('pointerout',e=>{if(!e.relatedTarget&&e.pointerType!=='touch'&&!grip)release();},{passive:true});
  for(const event of ['pointercancel','pointerdown'])document.addEventListener(event,e=>{if(e.pointerType!=='touch'&&!grip)release();},{passive:true});
  for(const event of ['resize','blur','pagehide'])window.addEventListener(event,reset);
  window.addEventListener('atlas:viewport',()=>{
    dockIris();
    for(const item of items)if(item.ctx)fitPlate(item);
    if(lens.ctx)restLens();
  });
  document.addEventListener('visibilitychange',reset);
  const observer=new MutationObserver(reset);
  observer.observe(reader,{attributes:true,attributeFilter:['class']});
  observer.observe(pages,{childList:true});
  for(const d of [directory,leaflet,$('insert')])observer.observe(d,{attributes:true,attributeFilter:['open']});
  return {hitTest:(x,y)=>locate(x,y)?.i.node||null,contactStart,contactMove,contactEnd:release,interrupt:reset};
})();

// Inputs, URL and accessibility. The current spread is part of its shareable URL.
const insert=$('insert');
let loose=null, sheetRequest=0, tariff;
function dropSheet(){
  sheetRequest++;reader.classList.remove('fetching');
  if(loose?.open)loose.close(true);
}
async function unfold(view='scheme',instant=false,step=''){
  const route=chapters[current],folio=hasFolio(route);if(contentsOpen||(!route?.stages&&!folio))return;
  if(folio)view='folio';
  const ticket=++sheetRequest;
  closeNote();closeDirectory();finishTurn();
  if(loose?.open){loose.close(true);}
  reader.classList.add('fetching');
  try{
    const factory=await Atlas.getInsert();
    if(sheetRequest!==ticket||route!==chapters[current])return;
    if(!loose)loose=factory({$,el,esc,svg,pad,reader,pages,insert,people,chargeId,titleOf,stopMotion,stageNote,priceNote,closeNote,leaflet,address,gestures,
      costs:async()=>tariff||=await Atlas.costs(),archive:{data:()=>labData,routes,mountTest,testCount,pricePrint,ratesPrint,finishNotes:noteSlips.finish}});
    await loose.show(route,current,view,instant,step);
    if(!folio&&step&&sheetRequest===ticket){const ix=route.stages.findIndex(s=>s.id===step);if(ix>=0)stageNote(ix);}
  }catch(err){
    if(sheetRequest===ticket){dropSheet();if(instant)throw err;offlineNote('data-unfold',err);}
  }finally{if(sheetRequest===ticket)reader.classList.remove('fetching');}
}
function warmInsert(e){if(e.target.closest('[data-unfold],.folio-source')&&!navigator.connection?.saveData)Atlas.getInsert().catch(()=>{});}
pages.addEventListener('pointerover',warmInsert,{passive:true});
pages.addEventListener('focusin',e=>{
  if(penWork&&!penWork.paused&&e.target.matches(':focus-visible')&&e.target.closest('.in-progress'))trace();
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
  const ref=contentsOpen?'#book/contents':current?'#book/'+part.id+extra+(stage?'/'+stage.id:''):'#top';
  pendingRef=ref;baseHash=location.hash;
  queueMicrotask(()=>Atlas.notifyState('route'));
  if(!addressQueued){addressQueued=true;queueMicrotask(commitAddress);}
  document.title=(contentsOpen?'Оглавление · ':(stage?stage.name+' · ':'')+(current?titleAt(current)+' · ':''))+'Связки · NWORK';
}
function updateBar(){
  $('edition').hidden=contentsOpen||!!current;
  $('volume').textContent=contentsOpen?'Оглавление':current?titleAt(current):numWord(routes.length,'связка','связки','связок')+' NWORK';
  $('open-book').hidden=!!current||contentsOpen;
  $('spoken').textContent=contentsOpen?'Оглавление книги. '+numWord(chapters.length-1,'раздел','раздела','разделов'):current?`${titleAt(current)}, разворот ${current} из ${chapters.length-1}`:'Обложка книги «Связки»';
  bookmark.setAttribute('aria-pressed',String(contentsOpen));
  bookmark.setAttribute('aria-label',contentsOpen?'Закладка: вернуться к разделу «'+titleAt(current)+'»':'Закладка: открыть оглавление в книге');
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
  if(q){letGoRibbon();flattenIndex();releaseTouch(true);finishTurn();trace();loose?.finish();}
}
// A fetch may outlive several flicks. Count from the last requested spread,
// not from the one still visible, and commit only the latest destination.
let waitingPage=null;
function cancelPageRequest(){
  if(!waitingPage)return;
  waitingPage.cancelled=true;
  waitingPage=null;reader.removeAttribute('aria-busy');
}
function resolveDestination(direction){
  if(contentsOpen&&!waitingPage)return direction>0?1:0;
  const from=waitingPage?.to??current;
  return direction>0&&from===chapters.length-1?0:Math.max(0,from+direction);
}
function needsArchive(to){return !labData&&to>routes.length&&chapters[to].id!=='team';}
// Keep the warm path synchronous (keyboard, wheel and index). The same
// cancellation token guards both the cold archive and a cold engraving.
function prepareDestination(request,ready,failed){
  const {to,options={}}=request;
  function composeReady(){
    if(request.cancelled)return;
    const next=options.contents?composeRegister(to,options.keyboard):compose(to);
    const plate=next.left?.querySelector('img.plate');
    if(plate)plate.decoding='sync';
    if(request.preview&&!sheetSize.matches&&((plate&&!plate.complete)||document.fonts.status==='loading')){
      return Promise.allSettled([plate?.decode(),document.fonts.ready]).then(()=>{
        if(!request.cancelled)return ready(next);
      });
    }
    return ready(next);
  }
  if(options.contents||!needsArchive(to))return composeReady();
  return Atlas.lab().then(archive=>{
    if(request.cancelled)return;
    labData=archive;return composeReady();
  },err=>{if(!request.cancelled)return failed(err);});
}
function commitDestination(request,present){
  const {to,options={},focus=document.activeElement}=request;
  const before=current,fromList=contentsOpen,showingList=!!options.contents;
  const focusLost=$('open-book')===focus||pages.contains(focus)||(!to&&!showingList&&(focus===desk||focus===$('to-cover')));
  current=to;activeStage=-1;contentsOpen=showingList;
  present?.();updateBar();
  if(focusLost)(to||showingList?desk:$('open-book')).focus({preventScroll:true});
  if(!options.initial){
    if(options.bookmark)Atlas.haptic('bookmark','selection',.4);
    else if((!before&&!fromList)||(!to&&!showingList))Atlas.haptic('coverCommit','impact',.75);
    else Atlas.haptic('pageCommit','impact',.38);
  }
  return showRoute(to,options);
}
function showRoute(to,options){
  if(contentsOpen){address();return;}
  const target=chapters[to];
  if(options.view&&(target.stages?options.view!=='folio':hasFolio(target)&&options.view==='folio')){
    return unfold(options.view,true,options.stage);
  }
  const si=target.stages?.findIndex(s=>s.id===options.stage)??-1;
  if(si>=0)stageNote(si);else if(!options.initial||location.hash)address();
  if(options.initial&&current)document.fonts.ready.then(()=>{
    if(!moving&&!gestures.turning&&current===to&&!penWork)trace();
  });
}
async function jump(to,options={}){
  if(!Number.isInteger(to)||to<0||to>=chapters.length)return;
  const showingList=!!options.contents,fromList=contentsOpen,changeList=showingList!==fromList;
  letGoRibbon();dropSheet();closeDirectory();closeNote();finishTurn((changeList||to!==current)&&!options.instant&&!stopMotion());
  if(!changeList&&current===to&&pages.firstElementChild)return showRoute(to,options);
  const before=current,request={to,options};
  if(!showingList&&needsArchive(to)){
    waitingPage=request;parkPen();reader.setAttribute('aria-busy','true');
  }
  return prepareDestination(request,next=>{
    if(request===waitingPage)cancelPageRequest();
    return commitDestination(request,()=>{
      // The register is in front of page 01, never an extra numbered chapter.
      if(changeList&&(showingList?before:to)&&!options.instant&&!stopMotion()&&pages.firstElementChild&&!document.hidden&&Element.prototype.animate){
        riffle(next,showingList,showingList?before:to,!showingList&&before!==to);
      }else flip(next,fromList ? .5 : before,showingList ? .5 : to,!options.instant);
    });
  },err=>{
    cancelPageRequest();if(options.initial)throw err;
    trace();offlineNote(`data-jump="${to}"`,err);
  });
}
function fromURL(){
  pendingRef='';
  const bits=location.hash.slice(1).split('/');
  if(bits[0]==='book'&&bits[1]==='contents')return jump(current,{contents:true,instant:true,initial:true});
  const idx=bits[0]==='book'?chapters.findIndex(c=>c.id===bits[1]):0;
  const view=['scheme','expenses','folio'].includes(bits[2])?bits[2]:null;
  return jump(Math.max(0,idx),{instant:true,stage:bits[view?3:2],view,initial:true});
}
function turn(d){return jump(resolveDestination(d));}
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
const desk=$('desk'),gestures=createGestures();
let cancelClick=0;
document.addEventListener('click',e=>{
  if(cancelClick&&e.detail>0&&performance.now()<cancelClick&&$('desk').contains(e.target)){e.preventDefault();e.stopImmediatePropagation();}
},true);
document.addEventListener('click',e=>{
  const btn=e.target.closest('button');
  if(!btn&&e.target.closest('#pages .folio-source')&&!window.getSelection()?.toString()){
    unfold('folio');return;
  }
  if(!btn||btn.disabled)return;
  const d=btn.dataset;
  if('home' in d)jump(0);
  else if('open' in d)jump(1);
  else if('jump' in d)jump(Number(d.jump));
  else if('leaf' in d)jump(Number(d.leaf));
  else if('turn' in d)turn(Number(d.turn));
  else if('dismiss' in d)btn.closest('dialog')===directory?closeDirectory():closeNote();
  else if('unfold' in d)unfold(d.unfold||'scheme');
  else if('about' in d&&chapters[current].stages)describe(chapters[current]);
  else if('stage' in d)stageNote(Number(d.stage),e.target.closest('.actor[data-person]')?.dataset.person||'');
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
  if(contentsOpen&&registerKey(e))return;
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
// Preserve mouse/pen drags and the independent fineHand hover path.
let touch;
desk.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||!e.isPrimary||e.button!==0||leaflet.open||directory.open||insert.open){touch=null;return;}
  touch={id:e.pointerId,x:e.clientX,y:e.clientY};
},{passive:true});
window.addEventListener('pointerup',e=>{
  if(e.pointerType==='touch'||!touch||touch.id!==e.pointerId)return;
  const dx=e.clientX-touch.x,dy=e.clientY-touch.y;touch=null;
  if(leaflet.open||directory.open||insert.open)return;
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
reduce.addEventListener('change',syncQuiet);
window.addEventListener('hashchange',()=>fromURL().catch(err=>{Atlas.notifyState('failed');offlineNote('data-home',err);}));
buildContents();syncQuiet();
Atlas.bindReader({ready:fromURL(),interrupt:gestures.interrupt,
  hash:()=>pendingRef&&location.hash===baseHash?pendingRef:location.hash,quiet:()=>quiet,
  busy:()=>gestures.busy||!!(moving||penWork||waitingPage||indexFlight||directory.open||
    (leaflet.open&&activeStage<0)||loose?.busy||reader.classList.contains('fetching'))});
})();