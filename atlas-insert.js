Atlas.createSheet=function(api){
"use strict";
const {$,el,esc,svg,pad,reader,pages,insert,people,chargeId,titleOf,stopMotion,stageNote,priceNote,closeNote,leaflet,address,costs}=api;
// Printed circuit: every worker has one node, every phase one bus. Terminals
// are real buttons above one retina drawing. No geometry or text is hardcoded
// by chapter; the same canvas becomes the texture of the crumpling sheet.
function printCircuit(root,route){
  const canvas=el('canvas','circuit'), keys=el('div','terminals');
  canvas.setAttribute('aria-hidden','true');
  keys.setAttribute('aria-label','Этапы и модели');keys.setAttribute('role','group');
  root.replaceChildren(canvas,keys);
  const W=root.clientWidth,H=root.clientHeight;if(!W||!H)return;
  const scale=Math.min(2.5,Math.max(1.5,devicePixelRatio),2200/W,2000/H);
  canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
  const g=canvas.getContext('2d');g.scale(canvas.width/W,canvas.height/H);
  const ink='#20211e', paper='#f8f7f0', grey='#5c5d56', faint='rgba(32,32,27,.217)';
  const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
  const levels=[], groups=[], returns=[];
  for(const [i,s] of route.stages.entries()){
    const group={i,from:levels.length,s};
    for(const phase of [...new Set(s.people.map(p=>p.phase||1))].sort((a,b)=>a-b)){
      levels.push({i,phase,participants:s.people.filter(p=>(p.phase||1)===phase)});
    }
    group.to=levels.length-1;groups.push(group);
    for(const branch of s.branches||[]){
      const target=route.stages.findIndex(t=>t.id===branch.to);
      if(target>=0)returns.push({origin:i,target,text:branch.label});
    }
  }
  const narrow=W<460&&H>W*.92,compact=H<350;
  const base=clamp(Math.min(W/61,H/36),10,21);
  const lineWidth=clamp(W/800,.8,1.5);
  const small=narrow?clamp(W/31,8.7,13):clamp(base*.81,8.1,17);
  const gap=narrow?3:clamp(.78*base,6,18);
  const circuitX=narrow?1:W*.288;
  const margin=returns.length?Math.max(narrow?W*.067:W*.054,returns.length*(narrow?5:10)+8):base*.24;
  const right=W-margin,span=right-circuitX,mid=circuitX+span/2;
  function text(v,x,y,sz,weight=600,color=ink,align='left',face='Manrope,Arial,sans-serif',max=Infinity){
    g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.font=`${weight} ${sz}px ${face}`;
    if(isFinite(max))g.fillText(String(v),x,y,max);else g.fillText(String(v),x,y);
  }
  function wrap(s,sz,max,weight){
    g.font=`${weight} ${sz}px Manrope,Arial,sans-serif`;
    const result=[];let current='';
    for(const part of s.split(/\s+/)){
      const test=(current?current+' ':'')+part;
      if(current&&g.measureText(test).width>max){result.push(current);current=part;}else current=test;
    }
    if(current)result.push(current);return result;
  }
  function segment(x1,y1,x2,y2,color=ink,weight=lineWidth){
    g.strokeStyle=color;g.lineWidth=weight;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();
  }
  function spot(x,y,r,fill=ink,stroke=null){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=lineWidth;g.strokeStyle=stroke;g.stroke();}
  }
  function control(x,y,w,h,label,stage,person='',cls=''){
    const b=el('button','terminal '+cls);b.type='button';b.dataset.terminal=String(stage);
    if(person)b.dataset.person=person;
    b.setAttribute('aria-label',label);b.title=label;
    Object.assign(b.style,{top:y+'px',left:x+'px',width:w+'px',height:h+'px'});keys.append(b);
  }
  const legendColumns=narrow?1:returns.length;
  const legendRows=returns.length?Math.ceil(returns.length/legendColumns):0;
  const legStep=narrow?small*1.74:small*2.65;
  const legHeight=returns.length?legStep*legendRows+(narrow?5:base*.76):0;
  const heading=narrow?Math.min(H*.034,small*1.8):0;
  const padOut=narrow?2:Math.min(12,H*.022);
  const pitch=(H-legHeight-2*padOut-heading*groups.length)/levels.length;
  const cellH=Math.min(pitch*(narrow?.74:.618),narrow?small*3.18:base*3.35);
  const labelFont=narrow?clamp(heading*.76,9.2,15):clamp(base*1.13,9,24);
  const prevY=idx=>levels[idx].y;
  for(const [n,level] of levels.entries()){
    level.y=padOut+(n+.5)*pitch+(level.i+1)*heading;
    const count=level.participants.length;
    const w=Math.min(span*(count===1?.39:count===2?.345:.305),(span-(count-1)*gap)/count);
    level.width=w;
    level.xs=level.participants.map((_,i)=>mid+(i-(count-1)/2)*(w+gap));
  }
  // Header rails on each parallel rank meet at the join before the next rank.
  for(const [n,v] of levels.entries()){
    const top=v.y-cellH/2, bottom=v.y+cellH/2;
    const head=top-(pitch-cellH)*.37,foot=bottom+(pitch-cellH)*.37;
    v.head=head;v.foot=foot;
    if(n){const py=levels[n-1].foot;
      if(narrow&&levels[n-1].i!==v.i){
        segment(mid,py,mid,py+1.9);segment(mid,head-1.9,mid,head);
      }else segment(mid,py,mid,head);
    }
    if(v.xs.length>1){
      segment(v.xs[0],head,v.xs.at(-1),head);
      segment(v.xs[0],foot,v.xs.at(-1),foot);
      for(const x of v.xs){segment(x,head,x,top);segment(x,bottom,x,foot);}
      if(!narrow&&!compact){spot(mid,head,lineWidth*1.8);spot(mid,foot,lineWidth*1.8);}
    }else{segment(mid,head,mid,top);segment(mid,bottom,mid,foot);}
    if(!n){spot(mid,head,Math.min(3.3,pitch*.07));}
    if(n===levels.length-1){spot(mid,foot,Math.min(4.4,pitch*.097),paper,ink);spot(mid,foot,Math.min(2.05,pitch*.043));}
  }
  const badges=[];
  for(const [j,b] of returns.entries()){
    const from=levels[groups[b.origin].to], to=levels[groups[b.target].from];
    const sx=from.xs.at(-1)+from.width/2, ex=to.xs.at(-1)+to.width/2;
    const y0=from.y+cellH*.12, y1=to.y+cellH*.24*(j-(returns.length-1)/2);
    const x=right+margin*(.31+.48*(j+1)/returns.length),r=Math.min(7,(x-right)*.47,Math.abs(y1-y0)*.2);
    g.lineWidth=lineWidth;g.strokeStyle=grey;g.setLineDash([3.5,3]);g.beginPath();g.moveTo(sx,y0);g.arcTo(x,y0,x,y1,r);g.arcTo(x,y1,ex,y1,r);g.lineTo(ex,y1);g.stroke();g.setLineDash([]);
    const rr=Math.min(pitch*.225,narrow?5.8:base*.66);
    badges.push({x,y:y0,rr,j});
    spot(ex,y1,Math.min(2.5,lineWidth*2.1));
  }
  for(const {x,y,rr,j} of badges){
    spot(x,y,rr+.5,paper,ink);text('АБВГДЕ'[j]||String(j+1),x,y+.15,rr*1.2,790,ink,'center');
  }
  for(const {i,from,to,s} of groups){
    const groupStart=prevY(from)-pitch*.5-heading, groupEnd=prevY(to)+pitch*.5;
    if(narrow){
      const title=pad(i+1)+'   '+s.name;
      text(title,1,groupStart+heading*.51,labelFont,770,ink,'left',undefined,W-2);
      control(0,groupStart,W,heading,s.title,i,'','terminal-title');
    }else{
      const nameX=clamp(W*.039,22,51),nameW=circuitX-nameX-gap*.96;
      const title=wrap(s.name,labelFont,nameW,740);
      const desc=wrap(s.packet.replace(/\s*->\s*/g,' / '),small,nameW,550);
      const fit=!compact&&(title.length*labelFont*1.15+desc.length*small*1.32+5<groupEnd-groupStart-base*.33);
      const blockHeight=title.length*labelFont*1.14+(fit?desc.length*small*1.27+3:0);
      const y=(groupStart+groupEnd-blockHeight)/2+labelFont*.58;
      if(i)segment(0,groupStart,circuitX-gap,groupStart,faint,.72);
      text(pad(i+1),.5,y+1,small*1.06,550,grey,'left','ui-monospace,Menlo,monospace',nameX-3);
      title.forEach((v,j)=>text(v,nameX,y+j*labelFont*1.14,labelFont,740,ink,'left',undefined,nameW));
      if(fit)desc.forEach((line,j)=>text(line,nameX,y+(title.length-.08)*labelFont*1.14+2+j*small*1.27,small,550,grey,'left',undefined,nameW));
      control(0,groupStart,circuitX-gap,groupEnd-groupStart,s.title,i,'','terminal-title');
    }
  }
  for(const [n,v] of levels.entries()){
    for(const [k,person] of v.participants.entries()){
      const cx=v.xs[k],cy=v.y,w=v.width,x=cx-w/2,y=cy-cellH/2;
      const single=v.participants.length===1,solid=single&&!person.optional;
      const label=people[person.person].name;
      const radius=Math.min(cellH*.14,5);
      g.beginPath();g.roundRect(x,y,w,cellH,radius);
      g.lineWidth=lineWidth;g.strokeStyle=ink;g.fillStyle=solid?ink:paper;g.fill();
      if(person.optional)g.setLineDash([3.3,2.65]);g.stroke();g.setLineDash([]);
      const limit=w-(narrow?4:gap*.8);
      let size=narrow?Math.min(small*1.09,cellH*.43):Math.min(base*1.015,cellH*.46);
      let words=wrap(label,size,limit,690);
      if(words.length>2||words.length*size*1.18>cellH-1){size=Math.max(7.4,Math.min(size,cellH*.38));words=wrap(label,size,limit,690);}
      if(words.length>2){const parts=label.split(' ');words=[parts[0],parts.slice(1).join(' ')];}
      const color=solid?paper:ink;
      words.forEach((word,j)=>text(word,cx,cy+(j-(words.length-1)/2)*size*1.12,size,690,color,'center',undefined,limit));
      control(x,y,w,cellH,`${pad(v.i+1)}. ${label} · ${person.role}`+(person.optional?' (по необходимости)':''),v.i,person.person,solid?'ink-block':'');
    }
  }
  if(returns.length){
    const start=H-legHeight;
    segment(0,start,W,start,faint,.95);
    for(const [i,b] of returns.entries()){
      const xl=(i%legendColumns)*W/legendColumns,yt=start+(narrow?4:base*.53)+Math.floor(i/legendColumns)*legStep;
      const d=small*1.48;const line='АБВГДЕ'[i]||String(i+1);
      const msg=`Из ${pad(b.origin+1)} в ${pad(b.target+1)} · ${b.text.replace(/\s+-\s+/g,': ')}`;
      const max=W/legendColumns-d-8,lines=narrow?[msg]:wrap(msg,small,max,600);
      const centre=yt+legStep*.49;
      spot(xl+d*.5+1,centre,d*.46,paper,ink);text(line,xl+d*.5+1,centre,small*.86,750,ink,'center');
      lines.forEach((l,j)=>text(l,xl+d+6,centre+(j-(lines.length-1)/2)*small*1.17,small,600,grey,'left',undefined,max));
      control(xl,yt,W/legendColumns,legStep,msg,b.target,'','legend-terminal');
    }
  }
  return canvas;
}
// Стоимость в центах. Доли недельных и пятичасовых квот не являются ценами.
// Объём вводит читатель. Он общий для связок и живёт только в текущей вкладке.
let monthlyRuns='';
const cents=n=>Math.round(Number(n.replace(',','.'))*100);
const asUSD=(n,compact=false)=>'$'+(n/100).toFixed(compact&&n%100===0?0:2).replace('.',',');
function outlay(shares,pools,deep,modes,covered){
  const ids=new Set(shares.map(s=>s.pool));
  const fees=new Map();
  for(const id of ids){
    const pool=pools.find(p=>p.id===id);
    const fee=pool?.detail.match(/\$(\d+(?:[,.]\d{1,2})?)\s*\/мес/);
    if(fee)fees.set(id,cents(fee[1]));
    // Claude в Ultra не образует вторую абонплату за тот же тариф.
    else if(!(id==='claude'&&ids.has('gemini')&&/в Ultra/i.test(pool?.detail||'')))return null;
  }
  if(!fees.size)return null;
  const monthly=[...fees.values()].reduce((a,b)=>a+b,0);
  const charges=[];
  const add=(label,value)=>{
    const m=value.match(/^[~≈]?\s*\$(\d+(?:[,.]\d{1,2})?)(?:[-–](\d+(?:[,.]\d{1,2})?))?$/);
    if(m)charges.push({label,low:cents(m[1]),high:cents(m[2]||m[1])});
  };
  if(modes.length)for(const [,mode,,money] of modes)add(mode,money);
  else if(deep)add('С доплатой за DeepSeek',deep[2]);
  else if(covered)charges.push({label:'Без доплаты',low:0,high:0});
  return {monthly,charges};
}
// The same number and rounding appear on the receipt and in the explanation.
// Don't show a default monthly volume: that would look like a measured cost.
function perRun(quote){
  if(!monthlyRuns||!quote?.charges.length)return [];
  const share=quote.monthly/Number(monthlyRuns);
  const total=extra=>asUSD(Math.round(share+extra));
  return quote.charges.map(({label,low,high})=>({label,
    value:'≈ '+total(low)+(low===high?'':'–'+total(high).slice(1))}));
}
function printTotal(quote){
  const button=insert.querySelector('[data-breakdown]');
  if(!button)return;
  const lines=perRun(quote);
  const caption='Себестоимость и детали';
  button.replaceChildren();button.classList.toggle('with-total',!!lines.length);
  if(!lines.length){button.textContent=caption;button.removeAttribute('title');button.removeAttribute('aria-label');return;}
  const data=lines.map(({label,value})=>(lines.length===1?'Итого за запуск':'Итого · '+label)+' '+value);
  for(const text of data){const row=document.createElement('span');row.textContent=text;button.append(row);}
  button.title=caption+' · '+monthlyRuns+' в месяц';
  button.setAttribute('aria-label',data.join('. ')+'. '+button.title);
}
function mountOutlay(host,quote){
  if(!quote?.charges.length)return;
  const block=el('section','unit-cost',`
    <h3>Себестоимость запуска</h3>
    <label for="unit-count">Всего запусков за месяц <input id="unit-count" inputmode="numeric" type="text" pattern="[0-9]+" maxlength="7" autocomplete="off" aria-describedby="unit-basis" /></label>
    <output for="unit-count" aria-live="polite"></output>
    <p id="unit-basis">Делим ${asUSD(quote.monthly,true)} в месяц поровну между запусками всех связок и добавляем только доплату за выбранную связку. Эквивалент API и проценты квот в сумму не входят.</p>`);
  host.querySelector('#note-title').after(block);
  const input=block.querySelector('input'),result=block.querySelector('output');
  input.value=monthlyRuns;
  const update=()=>{
    const raw=input.value.trim(),n=Number(raw);
    monthlyRuns='';result.replaceChildren();
    const invalid=!!raw&&(!/^\d+$/.test(raw)||!Number.isSafeInteger(n)||n<1);
    input.setAttribute('aria-invalid',String(invalid));
    if(!invalid)monthlyRuns=raw;
    printTotal(quote);
    if(invalid){result.textContent='Нужно целое число от 1.';return;}
    if(!raw){result.textContent='Введи число запусков, чтобы увидеть цену одного.';return;}
    const share=quote.monthly/n;
    const line=(label,amount,cls)=>{
      const row=el('span',cls);row.append(document.createTextNode(label),el('b','',amount));result.append(row);
    };
    line('Доля подписок',asUSD(Math.round(share)),'unit-base');
    for(const {label,value} of perRun(quote))line(quote.charges.length===1?'Итого за запуск':'Итого · '+label,value,'unit-total');
  };
  input.addEventListener('input',update);update();
}
// Одна смета на запуск. Эквивалент, кошелёк и тарифы никогда не суммируются.
function makeLedger(route, costs, index){
  const lgCase=costs.cases.find(c=>c.id===chargeId(route));
  if(!lgCase)return {html:'<p class="lg-empty">Нет расчёта для этой связки.</p>'};
  const {apiCost,shares,note,tokens}=lgCase;
  const lgPool=id=>costs.pools.find(p=>p.id===id);
  const lgNum=s=>esc(s.replace(/^[~≈]\s*/,'≈\u2009').replace(/(\d)\.(?=\d)/g,'$1,').replace(/(\d)-(?=\d)/g,'$1–'));
  const lgAmount=s=>lgNum(s).replace(/^≈\u2009/,'<span class="lg-approx">≈</span>');
  const lgApi=apiCost.match(/^[~≈]?\s*\$[\d.,–-]+/);
  // У поиска темы доплата есть только в note. У XL она уже дана в деньгах в shares.
  const lgDeep=`${apiCost} ${note}`.match(/(DeepSeek\s+\d+)(?:\s+(?:OR|FP8))*\s+([~≈]?\$[\d.,–-]+)/i);
  const lgPaid=shares.find(s=>s.display.includes('$'));
  const lgNoOpus=/без Opus|Opus полностью убран/i.test(note);
  const onPlan=lgNoOpus&&['coding_mid','coding_hard'].includes(route.id)&&!lgPaid&&!lgDeep&&
    route.stages.every(s=>s.people.every(p=>/^(?:astra|sol|neon|carbon|helium)(?:_|$)/.test(p.person)));
  const lgModes=lgPaid?.display.split('·').map(s=>s.trim().match(/^(.+?):\s*(\d+)\s+.*?\(([~≈]?\$[\d.,–-]+)\)/)).filter(Boolean)||[];
  const lgOpus=lgPaid?.display.match(/Opus\s+[\d.]+/)?.[0];
  const quote=outlay(shares,costs.pools,lgDeep,lgModes,onPlan);
  const fixed=quote?` · <span class="lg-fixed">${asUSD(quote.monthly,true)}/мес</span>`:'';
  const lgModeTitle=mode=>{
    const lgFull=[...apiCost.matchAll(/ на (\S+) за \d+/g)].find(m=>m[1].toLowerCase().startsWith(mode.toLowerCase()+'/'));
    return esc(mode)+(lgFull?`<span class="lg-detail">${esc(lgFull[1].slice(mode.length))}</span>`:'');
  };
  const lgCash=lgModes.length?lgModes.map(([,mode,n,money])=>`
    <div class="lg-mode"><span>${lgModeTitle(mode)} · ${esc(n)} ${n==='1'?'вызов':'вызова'}</span><span class="lg-dots"></span><span class="lg-money">${lgNum(money)}</span></div>`).join(''):
    `<div class="lg-payment">
      <span class="lg-money">${lgDeep?lgAmount(lgDeep[2]):onPlan?'Без доплаты':'Не указана'}</span>
      <span class="lg-dots"></span>
      <span class="lg-caption">${lgDeep?esc(lgDeep[1])+'<span class="lg-long"> · сбор материала</span>':onPlan?'По подпискам':lgNoOpus?'Без Opus':''}</span>
    </div>`;

  // Доли берём именно из display: percent – служебная середина, а не интервал.
  const lgRows=shares.filter(s=>s!==lgPaid).map(({pool,display})=>{
    const p=lgPool(pool), [name,...rest]=p.title.split(' ');
    const fee=p.detail.match(/\$[\d.,]+(?=\/мес)/)?.[0];
    const share=display.match(/^[~≈]?[\d.,–-]+%/)?.[0];
    const condition=display.match(/[\d.,]+% без квоты/)?.[0];
    const claude=pool==='claude';
    const plan=claude?condition||(lgNoOpus?p.detail.match(/\((Opus [^()]+)\)/)?.[1]:'При наличии квоты'):
      rest.join(' ').replace(/^в /,'');
    const period=claude?p.detail.match(/отдельный пул/i)?.[0]:p.period;
    const tariff=fee?lgNum(fee)+'<span class="lg-short">/мес</span>':`в ${esc(rest[0])}`;
    return `<div class="lg-row" role="row">
      <div class="lg-name" role="rowheader">${esc(name)}<span class="lg-plan">${esc(plan)}</span></div>
      <div class="lg-rate${fee?'':' lg-included'}" role="cell">${tariff}</div>
      <div class="lg-period" role="cell">${esc(period)}<span class="lg-dots"></span></div>
      <div class="lg-share" role="cell">${share?lgNum(share):esc(display)}</div>
    </div>`;
  }).join('');
  const lgCaps=lgPaid?[
    ['Порог за вызов',apiCost.match(/мягкий порог (\$[\d.,]+)/)?.[1]],
    ['Потолок старта',apiCost.match(/потолок старта (\$[\d.,]+)/)?.[1]],
    ['Стоп за день',lgPool(lgPaid.pool).detail.match(/дневной стоп (\$[\d.,]+)/)?.[1]]
  ].filter(([,v])=>v):[];
  const lgLimits=lgCaps.length?`<div class="lg-limits" aria-label="Лимиты OpenRouter">${lgCaps.map(([label,v])=>`<span>${label} <b>${lgNum(v)}</b></span>`).join('')}</div>`:'';

  const lgVolume=tokens.match(/^(.+?) вход\s*\(кэш (.+?)\)\s*·\s*(.+?) выход/);
  const lgTokens=lgVolume?['Токены на входе','Из них в кэше','Токены на выходе'].map((label,i)=>`
    <div class="lg-stat"><div class="lg-label">${label}</div><div class="lg-figure">${lgNum(lgVolume[i+1].replace(/M$/,'\u00a0млн').replace(/k$/,'\u00a0тыс.'))}</div></div>`).join(''):esc(tokens);
  const html=`<section class="lg-sheet${lgLimits?' lg-dual':''}" aria-label="Расход ${esc(pad(index))}. ${esc(titleOf(route))}">
    <div class="lg-top">
      <div class="lg-api">
        <div class="lg-label">Эквивалент API</div>
        <div class="lg-sum">${lgApi?lgAmount(lgApi[0]):'Нет оценки'}</div>
        <div class="lg-caption">За один запуск, не списание</div>
      </div>
      <div class="lg-wallet">
        <div class="lg-label">${onPlan?'OpenRouter':'Доплата из кошелька OpenRouter'}${lgOpus?`<span class="lg-model">${esc(lgOpus)}</span>`:''}</div>
        ${lgCash}
      </div>
    </div>
    ${lgLimits}
    <div class="lg-book">
      <div class="lg-table" role="table" aria-label="Расход квот по подпискам">
        <div class="lg-head lg-label" role="row"><span role="columnheader">Подписки${fixed}</span><span role="columnheader">Тариф/мес</span><span role="columnheader">Квота</span><span role="columnheader">Доля за запуск</span></div>
        ${lgRows}
      </div>
    </div>
    <div class="lg-tokens">${lgTokens}</div>
  </section>`;
  return {html,quote,mount:host=>mountOutlay(host,quote)};
}
// A small, local typesetter for the two faces that actually move. It prints
// the visible words in their measured positions. No DOM screenshot service,
// foreignObject, readback from the GPU, cross-origin fetch or text copy.
function imprintFace(page,isFlow=false){
  const box=page.getBoundingClientRect(),w=box.width,h=box.height;
  const dpi=Math.min(Math.max(1.25,devicePixelRatio),1.86,1750/w,1520/h);
  const film=document.createElement('canvas');film.width=Math.round(w*dpi);film.height=Math.round(h*dpi);
  const ctx=film.getContext('2d',{alpha:false});ctx.scale(film.width/w,film.height/h);
  const night=page.classList.contains('night');
  const paper=night?'#22221f':'#f7f6ef',ink=night?'#f0efe9':'#20211f';
  ctx.fillStyle=paper;ctx.fillRect(0,0,w,h);
  const local=r=>({x:r.left-box.left,y:r.top-box.top,w:r.width,h:r.height});
  const plot=page.querySelector('canvas.circuit');
  if(plot?.width){const r=local(plot.getBoundingClientRect());ctx.drawImage(plot,r.x,r.y,r.w,r.h);}
  const plate=page.querySelector('img.plate');
  if(plate&&plate.naturalWidth){
    const r=local(plate.getBoundingClientRect());const side=Math.min(r.w,r.h);
    ctx.save();ctx.globalCompositeOperation=night?'screen':'multiply';
    if('filter' in ctx){ctx.filter=night?'invert(1)':'none';ctx.drawImage(plate,r.x+(r.w-side)/2,r.y+(r.h-side)/2,side,side);}
    else{
      const tile=document.createElement('canvas');tile.width=plate.naturalWidth;tile.height=plate.naturalHeight;
      const c=tile.getContext('2d');c.drawImage(plate,0,0);
      if(night){const a=c.getImageData(0,0,tile.width,tile.height);for(let n=0;n<a.data.length;n+=4)a.data[n]=a.data[n+1]=a.data[n+2]=255-a.data[n];c.putImageData(a,0,0);}
      ctx.drawImage(tile,r.x+(r.w-side)/2,r.y+(r.h-side)/2,side,side);
    }
    ctx.restore();
  }
  for(const e of page.querySelectorAll('.running,.page-foot,.insert-titlebar,#insert-foot,.steps li:not(:first-child)')){
    const r=local(e.getBoundingClientRect());const bottom=e.matches('.running,.insert-titlebar');
    ctx.fillStyle=night?'#53534e':'#bebeb7';ctx.fillRect(r.x,r.y+(bottom?r.h:0),r.w,.75);
  }
  const inkButton=page.querySelector('.inset-switch');
  if(inkButton){const r=local(inkButton.getBoundingClientRect());ctx.fillStyle=ink;ctx.beginPath();ctx.roundRect(r.x,r.y,r.w,r.h,r.h/2);ctx.fill();}
  const line=page.querySelector('.thread path');
  if(line?.getAttribute('d')){
    const r=local(line.parentNode.getBoundingClientRect());ctx.save();ctx.strokeStyle=ink;ctx.lineWidth=1.15;
    ctx.translate(r.x,r.y);ctx.scale(r.w/line.parentNode.viewBox.baseVal.width,r.h/line.parentNode.viewBox.baseVal.height);
    ctx.stroke(new Path2D(line.getAttribute('d')));ctx.restore();
  }
  const walker=document.createTreeWalker(page,NodeFilter.SHOW_TEXT);const range=document.createRange();
  while(walker.nextNode()){
    const token=walker.currentNode,owner=token.parentElement;
    if(!token.nodeValue.trim()||owner.closest('svg,.terminals,[hidden],.access')||!owner.getClientRects().length)continue;
    const style=getComputedStyle(owner);if(style.visibility==='hidden')continue;
    const size=parseFloat(style.fontSize);ctx.font=`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    if('letterSpacing' in ctx)ctx.letterSpacing=style.letterSpacing==='normal'?'0px':style.letterSpacing;
    ctx.fillStyle=style.color;ctx.textBaseline='alphabetic';
    const metrics=ctx.measureText('Йру');
    const asc=metrics.fontBoundingBoxAscent||size*.95,desc=metrics.fontBoundingBoxDescent||size*.25;
    for(const word of token.nodeValue.matchAll(/\S+/gu)){
      range.setStart(token,word.index);range.setEnd(token,word.index+word[0].length);
      const r=local(range.getBoundingClientRect());if(r.w<.1||r.h<.1)continue;
      const text=style.textTransform==='uppercase'?word[0].toUpperCase():word[0];
      ctx.fillText(text,r.x,r.y+r.h/2+(asc-desc)*.5,r.w+.9);
    }
  }
  const closer=page.querySelector('#insert-close');
  if(closer){const rect=local(closer.getBoundingClientRect());const x=rect.x+rect.w/2,y=rect.y+rect.h/2;ctx.beginPath();ctx.moveTo(x-6,y-6);ctx.lineTo(x+6,y+6);ctx.moveTo(x-6,y+6);ctx.lineTo(x+6,y-6);ctx.strokeStyle=ink;ctx.lineWidth=1.6;ctx.stroke();}
  if(!isFlow){
    const shade=ctx.createLinearGradient(0,0,w,0);
    shade.addColorStop(0,'rgba(18,16,8,.04)');shade.addColorStop(.07,'transparent');shade.addColorStop(.75,'transparent');shade.addColorStop(.955,'rgba(20,17,8,.07)');shade.addColorStop(1,'rgba(19,16,8,.28)');
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
  }
  return film;
}

function fibrousEdge(key,count=185){
  let x=key*777+89;
  const next=()=>((x=Math.imul(1664525,x)+1013904223>>>0)/4294967296);
  const points=[];
  for(let j=0;j<=count;j++){
    const t=j/count;
    const depth=.1+Math.abs(Math.sin(t*27))*.09+Math.pow(next(),3)*.44+(j%19===1?.19:0);
    points.push(`calc(${(t*100).toFixed(3)}% - ${t===1?'.5':'0'}px) ${depth.toFixed(3)}%`);
  }
  return 'polygon(0 100%,0 0,'+points.join(',')+',100% 0,100% 100%)';
}

// One transient piece of paper. Textures are the printed faces, not a video.
// UV is fixed to the material. The tear advances down the binding. On turning,
// portrait paper rotates a quarter turn in its own plane to expose the landscape
// drawing on its back. The second motion crushes that same drawing into a ball.
const vertexSource=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec4 seed;
uniform vec2 viewport;
uniform vec4 startRect, finishRect;
uniform float phase;
uniform int crush, wide;
out vec2 uv;
out vec3 location3;
out float inkShade;
out vec4 folds;
const float PI=3.141592654;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float sm(float a,float b,float x){return smoothstep(a,b,x);}
vec3 pull(vec2 p,float t){
  float s=sm(.18,.955,t),tw=sm(.21,.976,t);
  float wave=sin(PI*s), lift=sin(PI*sm(.0,1.,t));
  float rip=sm(-.08,.075,t-.038-.283*uv.y-.043*uv.x);
  float tension=(1.-sm(.30,.53,t))*rip;
  float free=sm(0.,.30,t)*(1.-sm(.23,.5,t));
  vec2 size=mix(startRect.zw,wide==1?finishRect.wz:finishRect.zw,tw);
  vec2 moveTo=mix(startRect.xy,finishRect.xy,sm(.15,.93,t));
  vec2 centre=moveTo+vec2(-.05*size.x*tension-.082*size.x*wave,-.036*size.y*wave-.012*size.y*free);
  float k=min(size.x,size.y);
  float angle=PI*s;
  vec3 pt=vec3(p*size,0.);
  // A cylindrical arc keeps the width of the fibre instead of stretching a flat card.
  float bow=(.13*tension+1.13*wave)*(.88+.22*uv.y);
  if(bow>.0003){float a=bow*p.x;pt.x=sin(a)*size.x/bow;pt.z=(cos(a)-cos(.5*bow))*size.x/bow;}
  pt.z+=k*(.10*tension*(1.-uv.x)+.053*free*pow(1.-uv.x,2.)+.043*wave*sin(5.*uv.y+3.*uv.x+8.*t));
  pt.x-=k*.013*tension*pow(uv.x,5.)*sin(11.*uv.y+17.*t);
  pt.y-=k*.021*tension*(1.-uv.y)*uv.x;
  pt.xz=rot(angle)*pt.xz;
  pt.yz=rot(-.145*wave-.048*tension)*pt.yz;
  float yaw=wide==1?1.5707963*tw:0.;
  pt.xy=rot(yaw-.128*lift+.042*sin(4.*PI*t)*wave+.019*sin(PI*sm(.80,1.,t)))*pt.xy;
  pt.z+=k*(.25*wave+.026*lift+.055*free);
  float settle=sin(PI*sm(.77,1.,t));
  pt.xy*=1.+.012*settle-.093*wave;
  inkShade=1.-.09*wave-.07*tension*uv.x;
  return pt+vec3(centre,0.);
}
vec3 fold(vec2 p,float t){
  vec2 size=finishRect.zw;float k=min(size.x,size.y);
  float edge=length(p);
  float angle=atan(p.y+.0001,p.x+.0001);
  float seed1=seed.z-.5,seed2=seed.w-.5;
  float crimp=sm(.018,.31,t+edge*.042);
  float grab=sm(.035,.64,t+.047*sin(angle*3.+1.1)+.044*(edge-.34));
  float ball=sm(.385,.707,t), fly=sm(.644,1.,t);
  float press=sm(.0,.42,t), curl=sin(PI*grab);
  float radius=k*(.124-.021*sm(.54,.73,t));
  // Fixed crease fields: changing time moves the material, not random noise.
  float a=12.*p.x+5.*p.y+.54*sin(11.*p.y), b=13.*p.y-4.*p.x;
  float c=7.*p.y-5.*p.x, d=9.*p.x+13.*p.y+1.55*cos(c);
  float f=23.*p.x-31.*p.y+1.24*sin(9.*p.x);
  float broad=sin(a)*cos(b), corner=abs(sin(d))-.56, fine=abs(sin(f))-.47;
  float crease=broad*.65+fine*.49+corner*.42+seed1*.18;
  // Short creases die out along the folds; reserve the hard crinkles for the ball.
  float taper=.58+.39*sin(a+b+.7*cos(d));
  float fineAngle=f+.83*sin(b)+.49*cos(d)+.16*seed2, ridge=sin(fineAngle);
  float relief=.65*broad+.42*corner+.42*taper*(abs(ridge)-.59);
  vec3 q=vec3(p*size,0.);
  q.xy*=1.-grab*.79;
  q.xy+=k*vec2(sin(p.y*17.+p.x*4.2),cos(11.*p.x-p.y*4.))*(.028*curl);
  q.xy+=k*.003*vec2(seed1,seed2)*grab;
  q.z=k*(.045*press+.05*crimp*relief+.124*curl*(.6*broad+.34*corner+.018*seed1)+.18*edge*curl);
  q.xy=rot(-.285*grab+.024*crimp)*q.xy;
  float lat=edge*5.92+.24*broad+.044*seed2;
  float lon=angle+edge*.94+.166*fine+.033*seed1;
  vec3 sphere=vec3(sin(lat)*cos(lon),sin(lat)*sin(lon),cos(lat));
  sphere*=radius*(1.+.223*crease+.065*seed1);
  sphere.xy=rot(-.17-1.94*fly)*sphere.xy;
  sphere.yz=rot(-.91*ball-3.2*fly)*sphere.yz;
  sphere.z+=radius;
  q=mix(q,sphere,ball);
  vec2 centre=finishRect.xy;
  centre.x+=k*(.075*grab+.235*fly-.038*sin(PI*press));
  centre.y+=k*(-.065*curl-.064*ball)+(viewport.y-centre.y+1.93*radius)*fly*fly;
  q.z+=k*(.087*curl+.08*ball*(1.-fly));
  // Shade the continuous sheet, not each triangle. Only the tight wad needs face normals.
  vec2 db=vec2(-4.,13.), dd=vec2(9.,13.)-1.55*sin(c)*vec2(-5.,7.);
  vec2 slope=cos(a)*cos(b)*vec2(12.,5.+5.94*cos(11.*p.y))-sin(a)*sin(b)*db;
  vec2 df=vec2(23.+11.16*cos(9.*p.x),-31.)+.83*cos(b)*db-.49*sin(d)*dd;
  vec2 grad=(.0325*crimp+.0744*curl)*slope+(.021*crimp+.042*curl)*sign(sin(d))*cos(d)*dd;
  grad+=.021*crimp*taper*sign(ridge)*cos(fineAngle)*df;
  vec3 normal=normalize(vec3(-grad*k/size,1.-.79*grab));
  float matte=.79+.27*dot(normal,normalize(vec3(-.49,-.55,1.)));
  inkShade=mix(matte*(.967+.135*relief),.85+.195*crease,ball);
  float shoulder=.6+.37*sin(b-a+.8*ridge);
  folds=vec4(sin(d)+.057*seed1,ridge,shoulder*cos(d),taper*cos(fineAngle));
  return q+vec3(centre,0.);
}
void main(){
  uv=seed.xy;
  folds=vec4(0.);
  vec3 q=crush==1?fold(uv-.5,phase):pull(uv-.5,phase);
  location3=q;
  vec2 xy=q.xy/viewport*2.-1.;
  float D=2.35*max(viewport.x,viewport.y);
  float w=1.-q.z/D;
  gl_Position=vec4(xy.x,-xy.y,-q.z/D,w);
}`;
const fragmentSource=`#version 300 es
precision highp float;
precision highp int;
in vec2 uv;
in vec3 location3;
in float inkShade;
in vec4 folds;
uniform sampler2D recto,verso;
uniform int crush,wide;
uniform float phase;
out vec4 frag;
float grain(vec2 st){vec3 q=fract(vec3(st.xyx)*vec3(.11369,.13787,.09987));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
void main(){
  float n=grain(floor(vec2(uv.y*725.,uv.y*983.)));
  if(crush==0&&uv.x>1.-(.00055+n*n*.0047)*smoothstep(.03,.24,phase))discard;
  vec3 N=normalize(cross(dFdx(location3),dFdy(location3)));
  if(N.z<0.)N=-N;
  vec2 reverseUV=wide==1?vec2(1.-uv.y,1.-uv.x):vec2(1.-uv.x,uv.y);
  vec3 a=texture(recto,uv).rgb;
  vec3 b=texture(verso,reverseUV).rgb;
  vec3 paper=vec3(.965,.961,.929);
  vec3 color=gl_FrontFacing?a:(crush==1?paper:b);
  float strength=crush==1?smoothstep(.0,.285,phase):sin(3.14159265*phase);
  vec3 light=normalize(vec3(-.49,-.55,1.));
  float slope=dot(N,light);
  if(crush==1){
    float ball=smoothstep(.385,.707,phase);
    // A narrow occluded seam and a softer lit shoulder on just one side.
    vec2 seam=1.-smoothstep(vec2(0.),vec2(.15,.21),abs(folds.xy));
    vec2 flank=clamp(folds.xy*18.,-1.,1.)*folds.zw;
    float trough=dot(seam*abs(folds.zw),vec2(.13,.145))-dot(flank,vec2(.055,-.065));
    float shade=inkShade*mix(.93+.115*slope,.77+.34*slope,ball)-trough*(1.-ball);
    color*=mix(1.,min(1.04,shade),strength);
  }else{
    float diffuse=(.686+.423*slope)*inkShade;
    float intensity=mix(1.,max(.28,diffuse),strength);
    color=color*intensity+.064*strength*max(0.,1.-N.z);
  }
  color+=(grain(floor(uv*vec2(1200.,945.)))-.5)*.037;
  frag=vec4(color,1.);
}`;
function createPress(){
  const surface=el('canvas','paper-flight');surface.setAttribute('aria-hidden','true');
  const gl=surface.getContext('webgl2',{alpha:true,antialias:true,depth:true,preserveDrawingBuffer:false,powerPreference:'low-power',premultipliedAlpha:true});
  if(!gl)return null;
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]){
    const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const loc=Object.fromEntries(['viewport','phase','recto','verso','wide','crush','startRect','finishRect'].map(k=>[k,gl.getUniformLocation(program,k)]));
  // The topology is stable from first to last frame: no swimming creases.
  const verts=[],indices=[];let rnd=57439;
  const r=()=>((rnd=Math.imul(1664525,rnd)+0x3c6ef35f>>>0)/4294967296);
  const columns=57,rows=45;
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    const u=(i+(i===0||i===columns?0:(r()-.5)*.6))/columns;
    const v=(j+(j===0||j===rows?0:(r()-.5)*.6))/rows;
    verts.push(u,v,r(),r());
    if(i===columns||j===rows)continue;
    const a=j*(columns+1)+i,b=a+1,c=a+columns+1,d=c+1;
    if(r()>.5)indices.push(a,c,b,b,c,d);else indices.push(a,c,d,a,d,b);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  const textures=[];
  function upload(unit,image){
    const tex=gl.createTexture();textures.push(tex);gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.generateMipmap(gl.TEXTURE_2D);
  }
  const rect=(key,r)=>gl.uniform4f(loc[key],r.left+r.width*.5,r.top+r.height*.5,r.width,r.height);
  return {
    prepare(front,back,origin,end,crush){
      if(gl.isContextLost())throw new Error('WebGL rendering context unavailable');
      const w=innerWidth,h=innerHeight;
      const dpr=Math.min(devicePixelRatio||1,1.65,Math.sqrt(2450000/(w*h)));
      surface.width=Math.round(w*dpr);surface.height=Math.round(h*dpr);
      gl.viewport(0,0,surface.width,surface.height);gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
      gl.clearColor(0,0,0,0);gl.uniform2f(loc.viewport,w,h);
      rect('startRect',origin);rect('finishRect',end);
      gl.uniform1i(loc.crush,crush?1:0);gl.uniform1i(loc.wide,end.width>end.height?1:0);
      upload(0,front);if(!crush)upload(1,back);
      gl.uniform1i(loc.recto,0);gl.uniform1i(loc.verso,crush?0:1);
      insert.append(surface);
    },
    draw(t){
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(loc.phase,t);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    },
    idle(){surface.remove();for(const texture of textures.splice(0))gl.deleteTexture(texture);surface.width=surface.height=1;},
    get lost(){return gl.isContextLost();}
  };
}
// Canvas path for readers without WebGL. A sliced recto/verso flexes in
// perspective. At the handoff the same imprint closes along fixed creases.
function flatPress(){
  const face=el('canvas','paper-flight');face.setAttribute('aria-hidden','true');
  const g=face.getContext('2d');if(!g)return null;
  const {sin,cos,PI,abs,max,min}=Math;
  const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t);};
  let a,b,orig,end,crush,dpr;
  function turn(t){
    const p=smooth((t-.19)/.75), wave=sin(PI*p),lift=sin(PI*t);
    const horizontal=end.width>end.height,front=p<.5;
    const ink=front?a:b;
    const w=orig.width*(1-p)+(horizontal?end.height:end.width)*p;
    const h=orig.height*(1-p)+(horizontal?end.width:end.height)*p;
    const angle=(horizontal?PI*.5*p:0)-.11*lift;
    const cx=(orig.left+orig.width/2)*(1-p)+(end.left+end.width/2)*p-w*.075*lift;
    const cy=(orig.top+orig.height/2)*(1-p)+(end.top+end.height/2)*p-h*.07*lift;
    g.translate(cx,cy);g.rotate(angle);
    const m=20;
    const point=v=>({x:w*(v-.5)*abs(cos(PI*p))+.105*w*wave*sin(PI*v),y:lift*(v-.5)*.055*h,z:1+.085*wave*sin(PI*v)});
    for(let i=0;i<m;i++){
      const l=point(i/m),r=point((i+1)/m),width=r.x-l.x;
      if(abs(width)<.2)continue;
      g.save();g.translate(l.x,l.y);g.transform(width+.77,r.y-l.y,0,h*l.z,0,-h*l.z/2);
      if(!front&&horizontal){g.translate(0,1);g.rotate(-PI/2);g.drawImage(ink,0,ink.height*i/m,ink.width,ink.height/m,0,0,1,1);}
      else g.drawImage(ink,ink.width*i/m,0,ink.width/m,ink.height,0,0,1,1);
      g.fillStyle=`rgba(20,18,13,${wave*(.06+.19*(1-i/m))})`;g.fillRect(0,0,1,1);g.restore();
    }
  }
  function fold(t){
    const grab=smooth((t-.01)/.64),fall=smooth((t-.64)/.36),crinkle=smooth(t/.38);
    const w=end.width,h=end.height,r=min(w,h)*.22;
    const ww=(1-grab)*w+r*grab,hh=(1-grab)*h+r*grab;
    g.translate(end.left+w/2+ww*.032*grab+w*.19*fall,end.top+h/2-h*.11*sin(grab*PI)+(innerHeight/2+r)*fall*fall);
    g.rotate(-.19*grab-2.3*fall);g.scale(ww,hh);
    const n=16,points=[];
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const x=i/n-.5,y=j/n-.5,d=1-grab*1.48*x*x*y*y*4;
      points.push([x*d+sin(71*i+29*j)*.029*crinkle,y*d+sin(19*i+37*j)*.028*crinkle]);
    }
    g.beginPath();for(let i=0;i<n;i++)g.lineTo(...points[i]);for(let i=0;i<n;i++)g.lineTo(...points[i*(n+1)+n]);
    for(let i=n;i>0;i--)g.lineTo(...points[n*(n+1)+i]);for(let i=n;i>0;i--)g.lineTo(...points[i*(n+1)]);
    g.closePath();g.clip();g.drawImage(a,-.5,-.5,1,1);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const v=j*(n+1)+i;
      for(const indices of [[v,v+1,v+n+1],[v+1,v+n+2,v+n+1]]){
        g.beginPath();for(const ix of indices)g.lineTo(...points[ix]);g.closePath();
        const lighting=cos(i*36.3+j*13.4+indices[0]*2.83)*.27-.07-(i+j)*.005;
        g.fillStyle='rgba('+(lighting>0?'255,255,246,':'34,32,26,')+(abs(lighting)*crinkle)+')';g.fill();
      }
    }
  }
  return {prepare(front,back,start,finish,ball){
    a=front;b=back;orig=start;end=finish;crush=ball;dpr=min(1.5,devicePixelRatio||1);
    face.width=Math.round(innerWidth*dpr);face.height=Math.round(innerHeight*dpr);insert.append(face);
  },draw(t){g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,innerWidth,innerHeight);g.save();if(crush)fold(t);else turn(t);g.restore();},
  idle(){face.remove();face.width=face.height=1;a=b=null;},get lost(){return false;}};
}

// The sheet is a small state machine. An interrupted gesture must always
// resolve to exactly one legible sheet, or the intact original spread.
function bindInsert(){
  const sheet=$('insert-paper'),body=$('insert-body'),foot=$('insert-foot');
  const stand=insert.querySelector('.insert-stand'),shade=insert.querySelector('.insert-shadow');
  const dusk=insert.querySelector('.insert-dusk'),exit=$('insert-close');
  const grounding=el('div','fold-shadow');grounding.setAttribute('aria-hidden','true');
  let route,index,source,ledger,receipt,active='scheme',generation=0,press=null,flight=null,resizeFrame=0;
  const smooth=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v);};
  const motion=()=>!stopMotion()&&!document.hidden;
  function original(){
    const left=pages.querySelector('.page.left');
    return left?.offsetWidth?left:pages.querySelector('.page.right');
  }
  function holdSource(){
    const next=original();
    if(source!==next)source?.classList.remove('stripped');
    source=next;source?.classList.add('stripped');
  }
  function refresh(){
    if(!insert.open||active!=='scheme')return;
    const focus=document.activeElement, nodes=[...body.querySelectorAll('button')];
    const i=nodes.indexOf(focus);printCircuit(body,route);
    if(i>=0&&!leaflet.open)body.querySelectorAll('button')[i]?.focus({preventScroll:true});
  }
  function display(view){
    active=view;insert.dataset.view=view;
    const cost=view==='expenses';
    $('insert-title').textContent=titleOf(route);
    $('insert-kind').textContent=cost?'Расходы':'Блок-схема';
    $('insert-number').textContent='Связка '+pad(index);
    const optional=route.stages.some(s=>s.people.some(p=>p.optional));
    const guide=cost?'<button class="sheet-facts" data-breakdown>Себестоимость и детали</button>':
      `<div class="sheet-guide"><span>Нажми на этап или модель</span>${optional?'<span class="sheet-conditional">По необходимости</span>':''}</div>`;
    const carry=foot.contains(document.activeElement);
    foot.innerHTML=guide+`<button type="button" class="inset-switch">${cost?'К схеме':'Расходы'}</button>`;
    if(cost){receipt=makeLedger(route,ledger,index);body.innerHTML=receipt.html;printTotal(receipt.quote);}else refresh();
    if(carry)foot.querySelector('.inset-switch').focus({preventScroll:true});
    address();
  }
  function finish(){flight?.end();}
  function clearBusy(){delete insert.dataset.loading;insert.removeAttribute('aria-busy');}
  function reset(){
    if(resizeFrame)cancelAnimationFrame(resizeFrame);resizeFrame=0;
    source?.classList.remove('stripped');source=null;
    insert.close();clearBusy();delete insert.dataset.flight;
    body.replaceChildren();foot.replaceChildren();receipt=null;active='scheme';address();
  }
  function cleanMotion(){
    press?.idle();grounding.remove();delete insert.dataset.flight;delete insert.dataset.renderer;
    for(const node of [stand,dusk,shade]){node.style.removeProperty('opacity');node.style.removeProperty('transform');}
  }
  function readyPress(){
    if(!press||press.lost){
      try{press=createPress();}catch(err){console.warn('Печать на Canvas:',err.message);press=null;}
      if(!press){press=flatPress();if(press)press.flat=true;}
    }
    return press;
  }
  function animate(kind,front,back,origin,end,duration,onFinish=()=>{}){
    const fold=kind==='crush'||kind==='reveal', reverse=kind==='return'||kind==='reveal';
    if(!motion()||!front||(!fold&&!back)){onFinish();return;}
    let frame=0,start=0,done=false;
    function settle(){
      if(done)return;done=true;cancelAnimationFrame(frame);flight=null;
      cleanMotion();onFinish();
    }
    try{
      if(!readyPress()){onFinish();return;}
      try{press.prepare(front,back,origin,end,fold);}
      catch(error){
        press.idle();if(press.flat)throw error;
        press=flatPress();if(!press)throw error;press.flat=true;
        press.prepare(front,back,origin,end,fold);
      }
      insert.dataset.flight=kind;insert.dataset.renderer=press.flat?'canvas':'webgl';
      flight={end:settle};
      if(fold)insert.append(grounding);
      const x0=origin.left+origin.width/2-end.left-end.width/2;
      const y0=origin.top+origin.height/2-end.top-end.height/2;
      function draw(t){
        if(!fold){
          const s=smooth((t-.14)/.82),swing=Math.sin(Math.PI*s);
          const x=x0*(1-s)+swing*end.width*.035, y=y0*(1-s)+swing*end.height*.049;
          const sx=(origin.width/end.width*(1-s)+s)*(1-.66*swing);
          const sy=(origin.height/end.height*(1-s)+s)*(1-.065*swing);
          shade.style.transform=`translate3d(${x+3}px,${y+5}px,0) rotate(${swing*32}deg) scale(${sx},${sy})`;
          shade.style.opacity=String(smooth(t/.32)*(1-.46*swing));
          dusk.style.opacity=String(smooth(t/.76));
        }else{
          const reveal=smooth(t/.24),lift=1-smooth(t/.56);
          const grab=smooth((t-.035)/.605),ball=smooth((t-.385)/.322),fly=smooth((t-.644)/.356);
          const k=Math.min(end.width,end.height),sw=(.12+.92*(1-grab))*(1-.22*ball)+.058*ball;
          const dx=k*(.083*grab+.23*fly+.018),dy=k*(.026+.045*Math.sin(Math.PI*grab))+(innerHeight/2+.2*k)*fly*fly;
          grounding.style.transform=`translate3d(${dx}px,${dy}px,0) rotate(${-14*grab}deg) scale(${sw},${sw*(1-.39*ball)})`;
          grounding.style.opacity=String(smooth(t/.26)*(.89-.42*fly));
          stand.style.transform=`translate3d(${lift*2.1}%,${lift*2.2}%,0) rotate(${lift*1.8}deg) scale(${1-.055*lift})`;
          stand.style.opacity=String(reveal);shade.style.opacity=String(.74+.26*reveal);
          shade.style.transform=stand.style.transform;
        }
        press.draw(t);
      }
      function tick(now){
        if(done)return;
        if(!start)start=now;
        if(!motion()||press.lost||now-start>=duration){settle();return;}
        try{const u=(now-start)/duration;draw(reverse?1-u:u);frame=requestAnimationFrame(tick);}
        catch(error){console.warn('Бумага:',error.message);settle();}
      }
      draw(reverse?1:0);frame=requestAnimationFrame(tick);
    }catch(error){console.warn('Поворот листа:',error.message);settle();}
  }
  function tear(reverse=false){
    const end=sheet.getBoundingClientRect();
    let front,back,origin;
    try{
      source?.classList.remove('stripped');source=original();origin=source?.getBoundingClientRect();
      if(origin?.width&&motion()){
        front=imprintFace(source);back=imprintFace(sheet,true);
      }
    }catch(e){console.warn('Оттиск листа:',e.message);}
    holdSource();
    animate(reverse?'return':'tear',front,back,origin,end,reverse?580:965,reverse?reset:()=>{});
  }
  async function budget(){
    if(ledger)return ledger;
    insert.dataset.loading='';insert.setAttribute('aria-busy','true');
    const ticket=++generation;
    try{
      const values=await costs();
      if(ticket!==generation||!insert.open)return;
      ledger=values;return ledger;
    }catch(error){
      if(ticket!==generation||!insert.open)return;
      const text=el('span','insert-warning');text.setAttribute('role','status');
      text.textContent='Расчёт не загрузился. Попробуй ещё раз.';
      foot.firstElementChild?.replaceWith(text);
      foot.querySelector('.inset-switch').textContent='Повторить';
    }finally{if(ticket===generation)clearBusy();}
  }
  async function changeFace(){
    if(flight||!insert.open||insert.hasAttribute('data-loading'))return;
    const reverse=active==='expenses';
    if(!reverse&&!(await budget()))return;
    if(!insert.open)return;
    const end=sheet.getBoundingClientRect();
    // On the way back the real cost sheet stays underneath until the last
    // frame. No bitmap of a second long text is necessary.
    if(reverse){
      if(!motion()){display('scheme');return;}
      const saved=[...body.childNodes],oldFoot=[...foot.childNodes];
      let front;
      try{
        display('scheme');front=imprintFace(sheet,true);
      }catch(error){console.warn('Оттиск схемы:',error.message);}
      body.replaceChildren(...saved);foot.replaceChildren(...oldFoot);
      $('insert-kind').textContent='Расходы';insert.dataset.view='expenses';
      const complete=()=>{display('scheme');foot.querySelector('.inset-switch').focus({preventScroll:true});};
      animate('reveal',front,null,end,end,725,complete);return;
    }
    let front;
    if(motion())try{front=imprintFace(sheet,true);}catch(error){console.warn('Оттиск схемы:',error.message);}
    display('expenses');animate('crush',front,null,end,end,1040);
  }
  async function show(item,number,view='scheme',instant=false){
    generation++;route=item;index=number;sheet.style.setProperty('--deckle',fibrousEdge(number));
    if(!insert.open)insert.showModal();
    display('scheme');
    const mark=generation;
    if(!instant&&motion())tear();else holdSource();
    if(!leaflet.open)exit.focus({preventScroll:true});
    if(document.fonts.status!=='loaded')document.fonts.ready.then(()=>{if(insert.open&&generation===mark&&!flight)refresh();});
    if(view==='expenses'&&await budget())display('expenses');
  }
  function close(instant=false){
    if(!insert.open)return;
    ++generation;clearBusy();
    const busy=!!flight;finish();if(!insert.open)return;
    if(leaflet.open)closeNote();
    if(instant||busy||!motion()){reset();return;}
    tear(true);
  }
  function reflow(){
    if(!insert.open)return;finish();
    if(resizeFrame||!insert.open)return;
    resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;if(insert.open){holdSource();refresh();}});
  }
  insert.addEventListener('cancel',e=>{e.preventDefault();close();});
  insert.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(e.target===insert||button===exit){close();return;}
    if(!button||flight)return;
    if(button.matches('.inset-switch'))changeFace();
    else if(button.matches('[data-terminal]'))stageNote(Number(button.dataset.terminal),button.dataset.person);
    else if(button.matches('[data-breakdown]')){
      const record=ledger?.cases.find(e=>e.id===chargeId(route));
      if(record)priceNote(record,true,receipt?.mount);
    }
  });
  window.addEventListener('resize',reflow,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finish();});
  document.fonts.addEventListener('loadingdone',()=>{if(insert.open&&!flight)refresh();});
  window.addEventListener('pagehide',finish);
  return {show,close,finish,get open(){return insert.open;},get view(){return active;}};
}
return bindInsert();
};