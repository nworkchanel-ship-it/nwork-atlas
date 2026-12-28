Atlas.createSheet=function(api){
"use strict";
const {$,el,esc,svg,pad,reader,pages,insert,people,chargeId,titleOf,stopMotion,stageNote,priceNote,closeNote,leaflet,address,costs,archive,gestures}=api;
// Each terminal has its own ink on the live sheet. Stamp the same marks
// on a complete, immutable canvas.circuit for both faces of the tear/fold.
function printCircuit(root,route){
  const canvas=el('canvas','circuit'), keys=el('div','terminals'), lines=el('canvas','circuit-lines');
  canvas.setAttribute('aria-hidden','true');
  keys.setAttribute('aria-label','Этапы и модели');keys.setAttribute('role','group');
  lines.setAttribute('aria-hidden','true');
  root.replaceChildren(canvas,keys);keys.append(lines);
  const W=root.clientWidth,H=root.clientHeight;if(!W||!H)return;
  const scale=Math.min(2.5,Math.max(1.5,devicePixelRatio),2200/W,2000/H);
  canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
  const print=canvas.getContext('2d');print.scale(canvas.width/W,canvas.height/H);
  lines.width=canvas.width;lines.height=canvas.height;
  const wires=lines.getContext('2d');wires.scale(lines.width/W,lines.height/H);
  const style=getComputedStyle(root),tone=(key,fallback)=>style.getPropertyValue('--folio-'+key).trim()||fallback;
  const ink=tone('ink','#20211e'),paper=tone('paper','#f8f7f0'),grey=tone('muted','#5c5d56'),faint=tone('line','rgba(32,32,27,.217)');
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
  const narrow=W<650&&H>W*.92,compact=H<350;
  const base=clamp(Math.min(W/61,H/36),10,21);
  const lineWidth=clamp(W/800,.8,1.5);
  const small=narrow?clamp(W/31,8.7,13):clamp(base*.81,8.1,17);
  const gap=narrow?clamp(W*.011,3,7):clamp(.52*base,4,12);
  const circuitX=narrow?1:W*.246;
  const margin=returns.length?Math.max(narrow?W*.067:W*.054,returns.length*(narrow?5:10)+8):base*.24;
  const right=W-margin,span=right-circuitX,mid=circuitX+span/2;
  function text(g,v,x,y,sz,weight=600,color=ink,align='left',face='Manrope,Arial,sans-serif',max=Infinity){
    g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.font=`${weight} ${sz}px ${face}`;
    if(isFinite(max))g.fillText(String(v),x,y,max);else g.fillText(String(v),x,y);
  }
  function wrap(s,sz,max,weight){
    print.font=`${weight} ${sz}px Manrope,Arial,sans-serif`;
    const result=[];let current='';
    for(const part of s.split(/\s+/)){
      const test=(current?current+' ':'')+part;
      if(current&&print.measureText(test).width>max){result.push(current);current=part;}else current=test;
    }
    if(current)result.push(current);return result;
  }
  function segment(g,x1,y1,x2,y2,color=ink,weight=lineWidth){
    g.strokeStyle=color;g.lineWidth=weight;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();
  }
  function spot(g,x,y,r,fill=ink,stroke=null){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=lineWidth;g.strokeStyle=stroke;g.stroke();}
  }
  function control(x,y,w,h,label,stage,person,cls,draw){
    const b=el('button','terminal '+cls);b.type='button';b.dataset.terminal=String(stage);
    if(person)b.dataset.person=person;
    b.setAttribute('aria-label',label);b.setAttribute('aria-haspopup','dialog');
    Object.assign(b.style,{top:y+'px',left:x+'px',width:w+'px',height:h+'px'});keys.append(b);
    // Leave one pixel around the centreline of the stroke, not around the hit target.
    const face=el('span','cut-face'), tile=el('canvas','cut-print'), bleed=person?1:0;
    const tw=w+bleed*2,th=h+bleed*2;
    tile.width=Math.ceil(tw*scale);tile.height=Math.ceil(th*scale);
    const pen=tile.getContext('2d');pen.scale(tile.width/tw,tile.height/th);pen.translate(bleed-x,bleed-y);
    draw(pen);print.drawImage(tile,x-bleed,y-bleed,tw,th);
    face.setAttribute('aria-hidden','true');face.append(tile);b.append(face);
    return b;
  }
  const legendColumns=narrow?1:returns.length;
  const legendRows=returns.length?Math.ceil(returns.length/legendColumns):0;
  const legStep=narrow?small*1.65:small*2.14;
  const legHeight=returns.length?legStep*legendRows+(narrow?5:base*.76):0;
  const heading=narrow?Math.min(H*.034,small*1.8):0;
  const padOut=narrow?2:Math.min(7,H*.012);
  const pitch=(H-legHeight-2*padOut-heading*groups.length)/levels.length;
  const cellH=Math.min(pitch*(narrow?.8:.765),narrow?small*5.9:base*5.6);
  const labelFont=narrow?clamp(heading*.71,9.2,15):clamp(base*1.02,9,22);
  const prevY=idx=>levels[idx].y;
  for(const [n,level] of levels.entries()){
    level.y=padOut+(n+.5)*pitch+(level.i+1)*heading;
    const count=level.participants.length;
    const w=Math.min(span*(count===1?(narrow?.74:.47):count===2?(narrow?.49:.396):.329),(span-(count-1)*gap)/count);
    level.width=w;
    level.xs=level.participants.map((_,i)=>mid+(i-(count-1)/2)*(w+gap));
  }
  function port(level,k,x,y){
    const p=pickup.project(level.buttons?.[k],x,y);
    return {x:level.xs[k]+p.x,y:level.y+p.y};
  }
  function connect(g){
    // Header rails on each parallel rank meet at the join before the next rank.
    for(const [n,v] of levels.entries()){
      const top=v.y-cellH/2, bottom=v.y+cellH/2;
      const head=top-(pitch-cellH)*.37,foot=bottom+(pitch-cellH)*.37;
      v.head=head;v.foot=foot;
      if(n){const py=levels[n-1].foot;
        if(narrow&&levels[n-1].i!==v.i){
          segment(g,mid,py,mid,py+1.9);segment(g,mid,head-1.9,mid,head);
        }else segment(g,mid,py,mid,head);
      }
      if(v.xs.length>1){
        segment(g,v.xs[0],head,v.xs.at(-1),head);
        segment(g,v.xs[0],foot,v.xs.at(-1),foot);
        if(!narrow&&!compact){spot(g,mid,head,lineWidth*1.8);spot(g,mid,foot,lineWidth*1.8);}
      }
      for(const [k,x] of v.xs.entries()){
        const a=port(v,k,0,-cellH/2),b=port(v,k,0,cellH/2);
        segment(g,x,head,a.x,a.y);segment(g,b.x,b.y,x,foot);
      }
      if(!n){spot(g,mid,head,Math.min(3.3,pitch*.07));}
      if(n===levels.length-1){spot(g,mid,foot,Math.min(4.4,pitch*.097),paper,ink);spot(g,mid,foot,Math.min(2.05,pitch*.043));}
    }
    const badges=[];
    for(const [j,b] of returns.entries()){
      const from=levels[groups[b.origin].to], to=levels[groups[b.target].from];
      const {x:sx,y:y0}=port(from,from.xs.length-1,from.width/2,cellH*.12);
      const {x:ex,y:y1}=port(to,to.xs.length-1,to.width/2,cellH*.24*(j-(returns.length-1)/2));
      const x=right+margin*(.31+.48*(j+1)/returns.length),r=Math.min(7,(x-right)*.47,Math.abs(y1-y0)*.2);
      g.lineWidth=lineWidth;g.strokeStyle=grey;g.setLineDash([3.5,3]);g.beginPath();g.moveTo(sx,y0);g.arcTo(x,y0,x,y1,r);g.arcTo(x,y1,ex,y1,r);g.lineTo(ex,y1);g.stroke();g.setLineDash([]);
      const rr=Math.min(pitch*.21,narrow?5.8:base*.62,margin*.19-1);
      badges.push({x,y:y0,rr,j});
      spot(g,ex,y1,Math.min(2.5,lineWidth*2.1));
    }
    for(const {x,y,rr,j} of badges){
      spot(g,x,y,rr+.5,paper,ink);text(g,'АБВГДЕ'[j]||String(j+1),x,y+.15,rr*1.2,790,ink,'center');
    }
    if(!narrow)for(const {i,from} of groups)if(i){
      const y=prevY(from)-pitch*.5;segment(g,0,y,circuitX-gap,y,faint,.72);
    }
    if(returns.length)segment(g,0,H-legHeight,W,H-legHeight,faint,.95);
  }
  connect(wires);print.drawImage(lines,0,0,W,H);
  for(const {i,from,to,s} of groups){
    const groupStart=prevY(from)-pitch*.5-heading, groupEnd=prevY(to)+pitch*.5;
    if(narrow){
      const title=pad(i+1)+'   '+s.name;
      control(0,groupStart,W,heading,s.title,i,'','terminal-title',g=>
        text(g,title,1,groupStart+heading*.51,labelFont,770,ink,'left',undefined,W-2));
    }else{
      const nameX=clamp(W*.031,17,42),nameW=circuitX-nameX-gap*1.32;
      const title=wrap(s.name,labelFont,nameW,740);
      const desc=wrap(s.packet.replace(/\s*->\s*/g,' / '),small,nameW,550);
      const fit=!compact&&(title.length*labelFont*1.15+desc.length*small*1.32+5<groupEnd-groupStart-base*.33);
      const blockHeight=title.length*labelFont*1.14+(fit?desc.length*small*1.27+3:0);
      const y=(groupStart+groupEnd-blockHeight)/2+labelFont*.58;
      control(0,groupStart,circuitX-gap,groupEnd-groupStart,s.title,i,'','terminal-title',g=>{
        text(g,pad(i+1),.5,y+1,small*1.06,550,grey,'left','ui-monospace,Menlo,monospace',nameX-3);
        title.forEach((v,j)=>text(g,v,nameX,y+j*labelFont*1.14,labelFont,740,ink,'left',undefined,nameW));
        if(fit)desc.forEach((line,j)=>text(g,line,nameX,y+(title.length-.08)*labelFont*1.14+2+j*small*1.27,small,550,grey,'left',undefined,nameW));
      });
    }
  }
  // Fit the actual Manrope ink, not a character count. A shorter caption is
  // preferable to a third line, an ellipsis or an illegibly compressed role.
  function typeset(label,person,limit){
    const width=(s,weight)=>{
      print.font=`${weight} 100px Manrope,Arial,sans-serif`;
      return print.measureText(s).width/100;
    };
    function split(s,weight){
      const parts=s.split(/\s+/),one={rows:[s],em:width(s,weight)};
      let two;
      for(let i=1;i<parts.length;i++){
        const a=parts.slice(0,i).join(' '),b=parts.slice(i).join(' ');
        const em=Math.max(width(a,weight),width(b,weight));
        const score=em+(/(?:^|\s)(и|в|с|по|на|из|для|к|от|за|без|или|[+·])$/i.test(a)||/^[+·] /.test(b)?2:0);
        if(!two||score<two.score)two={rows:[a,b],em,score};
      }
      return two?[one,two]:[one];
    }
    const aim=narrow?clamp(small*1.1,10.5,14.5):clamp(base*1.02,10,22);
    const ratio=narrow?.84:compact?.86:.765;
    const headings=split(label,760);
    const captions=[...new Set([person.caption||person.role,person.brief].filter(Boolean))];
    let best;
    for(const [index,copy] of captions.entries()){
      const choices=split(copy,560);
      for(const name of headings)for(const role of choices){
        const lines=name.rows.length*1.11+.17+role.rows.length*ratio*1.19;
        const sz=Math.min(aim,limit/name.em,limit/(ratio*role.em),cellH*.899/lines);
        const tight=compact||(narrow&&limit<108);
        const score=sz/aim-(name.rows.length-1)*(tight?.035:.165)
          -(role.rows.length-1)*.045-index*(tight?.042:.175);
        if(!best||score>best.score)best={names:name.rows,roles:role.rows,sz,sub:ratio*sz,leading:ratio*sz*1.19,sep:sz*.17,score};
      }
    }
    return best;
  }
  for(const v of levels){
    v.buttons=[];
    for(const [k,person] of v.participants.entries()){
      const cx=v.xs[k],cy=v.y,w=v.width,x=cx-w/2,y=cy-cellH/2;
      const single=v.participants.length===1,solid=single&&!person.optional;
      const label=people[person.person].name;
      const radius=Math.min(cellH*.14,5);
      const limit=w-2*clamp(w*.039,2,10);
      const color=solid?paper:ink;
      const {names,roles,sz,sub,leading,sep}=typeset(label,person,limit);
      const yName=cy-(names.length*sz*1.11+sep+roles.length*leading)/2+sz*.58;
      const yRole=yName+(names.length-.5)*sz*1.11+sep+leading*.5;
      v.buttons[k]=control(x,y,w,cellH,`${pad(v.i+1)}. ${label} · ${person.role}`+(person.optional?' (по необходимости)':''),v.i,person.person,solid?'ink-block':'',g=>{
        g.beginPath();g.roundRect(x,y,w,cellH,radius);
        g.lineWidth=lineWidth;g.strokeStyle=ink;g.fillStyle=solid?ink:paper;g.fill();
        if(person.optional)g.setLineDash([3.3,2.65]);g.stroke();g.setLineDash([]);
        names.forEach((word,j)=>text(g,word,cx,yName+j*sz*1.11,sz,760,color,'center',undefined,limit));
        g.globalAlpha=solid?.86:1;
        roles.forEach((word,j)=>text(g,word,cx,yRole+j*leading,sub,560,solid?paper:grey,'center',undefined,limit));
      });
    }
  }
  if(returns.length){
    const start=H-legHeight;
    for(const [i,b] of returns.entries()){
      const xl=(i%legendColumns)*W/legendColumns,yt=start+(narrow?4:base*.53)+Math.floor(i/legendColumns)*legStep;
      const d=small*1.48;const line='АБВГДЕ'[i]||String(i+1);
      const msg=`Из ${pad(b.origin+1)} в ${pad(b.target+1)} · ${b.text.replace(/\s+-\s+/g,': ')}`;
      const max=W/legendColumns-d-8,lines=narrow?[msg]:wrap(msg,small,max,600);
      const centre=yt+legStep*.49;
      control(xl,yt,W/legendColumns,legStep,msg,b.target,'','legend-terminal',g=>{
        spot(g,xl+d*.5+1,centre,d*.46,paper,ink);text(g,line,xl+d*.5+1,centre,small*.86,750,ink,'center');
        lines.forEach((l,j)=>text(g,l,xl+d+6,centre+(j-(lines.length-1)/2)*small*1.17,small,600,grey,'left',undefined,max));
      });
    }
  }
  pickup.bind(keys,()=>{wires.clearRect(0,0,W,H);connect(wires);});
  return canvas;
}
// Scoped to a single loose leaf. Only the ink moves: buttons keep their hit
// boxes, tab order and pointer behaviour, including during the return trip.
const pickup=(()=>{
  const lifted=new Map(), wiring=new WeakMap();
  let frame=0,last=0,slot=-1,flight=null,contact=null;
  const enabled=()=>!document.hidden&&!stopMotion()&&insert.open&&!insert.dataset.flight;
  const source=()=>slot<0?null:insert.querySelectorAll('[data-terminal]')[slot];
  function project(button,x,y){
    const matrix=lifted.get(button)?.matrix;
    if(!matrix)return {x,y};
    const p=matrix.transformPoint({x,y});return {x:p.x/p.w,y:p.y/p.w};
  }
  function rest(b){
    b.classList.remove('on-air');b.firstElementChild.removeAttribute('style');lifted.delete(b);
  }
  function flatten(){
    cancelAnimationFrame(frame);frame=last=0;
    if(contact){delete contact.dataset.contact;contact=null;}
    if(!lifted.size)return;
    for(const b of lifted.keys())rest(b);
    wiring.get(insert.querySelector('.terminals'))?.();
  }
  // Exact step of a damped spring. Preserve the velocity on direction changes;
  // stop drawing (including the leads) once all three axes are at rest.
  function tick(now){
    frame=0;
    if(!enabled()||leaflet.open||flight){flatten();return;}
    const dt=last?Math.min(.05,(now-last)/1000):1/90;
    const decay=Math.exp(-21*dt),c=Math.cos(19*dt),s=Math.sin(19*dt);
    let busy=false,draw;
    for(const [b,state] of lifted){
      if(!b.isConnected){rest(b);continue;}
      let moving=false;
      const [x,y,z]=state.axes.map((axis,i)=>{
        const target=state.goal[i],d=axis.p-target,v=axis.v;
        axis.p=target+decay*(d*c+(v+21*d)*s/19);
        axis.v=decay*(v*c-(21*v+802*d)*s/19);
        if(Math.abs(axis.p-target)<.001&&Math.abs(axis.v)<.035){axis.p=target;axis.v=0;}
        else moving=true;
        return axis.p;
      });
      if(b.dataset.person)draw=wiring.get(b.parentElement);
      if(!moving&&!z){rest(b);continue;}
      busy||=moving;
      const {width:w,height:h}=state.rect,k=Math.min(1,h/44,250/w);
      const transform=`translate3d(${x*4.5*k}px,${(y*3.4-4.2*z)*k}px,0) perspective(820px) rotateX(${-8*y*k}deg) rotateY(${6*x*k}deg) rotateZ(${(x*1.25-.32*z)*k}deg) scale(${1+.064*k*z})`;
      state.matrix=new DOMMatrix(transform);
      const face=b.firstElementChild;
      face.style.transform=transform;
      face.style.setProperty('--height',Math.max(0,z));
      face.style.setProperty('--light',`${45+x*44}%`);
    }
    draw?.();last=busy?now:0;
    if(busy)frame=requestAnimationFrame(tick);
  }
  function aim(button,event){
    if(!enabled()||leaflet.open||flight||!window.DOMMatrix?.prototype.transformPoint)return;
    for(const [other,state] of lifted)if(other!==button)state.goal=[0,0,0];
    if(button){
      if(!lifted.has(button)){
        lifted.set(button,{rect:button.getBoundingClientRect(),axes:[0,1,2].map(()=>({p:0,v:0}))});
        button.classList.add('on-air');
      }
      const state=lifted.get(button),r=state.rect;
      const axis=t=>Math.min(1,Math.max(-1,t*2-1));
      state.goal=event?[axis((event.clientX-r.left)/r.width),axis((event.clientY-r.top)/r.height),1]:[0,0,1];
    }
    if(lifted.size&&!frame)frame=requestAnimationFrame(tick);
  }
  // The arbiter hit-tests against the stationary buttons, even while the
  // system is implicitly capturing all moves on the very first terminal.
  function pointAt(element,event){
    const button=element?.closest('#insert .terminal')||null;
    if(contact!==button){
      if(contact)delete contact.dataset.contact;
      contact=button;if(button)button.dataset.contact='';
    }
    // Only change the spring target on release. take() still needs the
    // actual live rotation when the browser delivers its click.
    aim(button,event);
  }
  gestures.bindTerminals({move:pointAt,end:()=>pointAt(null)});
  function bind(keys,redraw){
    settle();wiring.set(keys,redraw);
    if(leaflet.open&&enabled())source()?.classList.add('off-sheet');
    keys.addEventListener('pointermove',e=>{
      if(e.pointerType!=='touch'&&!e.buttons)aim(e.target.closest('.terminal'),e);
    },{passive:true});
    keys.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')aim(null);});
    keys.addEventListener('pointercancel',e=>{if(e.pointerType!=='touch')flatten();});
    keys.addEventListener('focusin',e=>{if(e.target.matches('.terminal:focus-visible'))aim(e.target);});
    keys.addEventListener('focusout',()=>aim(null));
  }

  // The opening runs on the actual modal. On close a non-interactive print
  // completes the same path backwards while the real dialog closes now.
  function returningCopy(box,cover){
    const sheet=el('div','paper-dialog cut-return');
    sheet.classList.toggle('ink-note',leaflet.classList.contains('ink-note'));
    for(const child of leaflet.children)sheet.append(child.cloneNode(true));
    // IDs live exclusively on the real note. Copy only the title and footer
    // rules that would otherwise be lost, and keep the reading position.
    const copyStyles=(id,props)=>{
      const tile=sheet.querySelector('#'+id),style=getComputedStyle($(id));
      for(const prop of props)tile.style[prop]=style[prop];
    };
    copyStyles('note-title',['font','letterSpacing','marginBottom','textWrap']);
    copyStyles('note-nav',['display','fontSize','justifyContent','gap','padding','borderTop']);
    for(const e of sheet.querySelectorAll('*')){
      e.removeAttribute('id');e.removeAttribute('autofocus');
      for(const key of Object.keys(e.dataset))delete e.dataset[key];
    }
    sheet.style.width=box.width+'px';sheet.style.height=box.height+'px';
    cover.append(sheet);insert.append(cover);
    sheet.querySelector('.note-body').scrollTop=$('note-body').scrollTop;
    return sheet;
  }
  function settle(){flatten();flight?.end();}
  function reset(){
    settle();source()?.classList.remove('off-sheet');slot=-1;
  }
  function move(back,tilt='',progress=1){
    const button=source();
    if(!button||!enabled()||!leaflet.animate||progress<=0||(back&&!button.classList.contains('off-sheet'))){if(back)reset();return;}
    const rect=button.getBoundingClientRect(),box=leaflet.getBoundingClientRect();
    if(!rect.width||!rect.height||!box.width||!box.height){if(back)reset();return;}
    const cover=el('div','cut-cover'),lining=el('div','cut-lining'),stamp=el('canvas','cut-stamp');
    cover.setAttribute('aria-hidden','true');cover.inert=true;lining.setAttribute('aria-hidden','true');
    const animations=[],duration=back?305:425;
    function end(){
      if(flight?.end!==end)return;
      flight=null;
      for(const a of animations){a.oncancel=a.onfinish=null;a.cancel();}
      lining.remove();cover.remove();leaflet.classList.remove('unfolding');
      if(back){button.classList.remove('off-sheet');slot=-1;}
    }
    flight={end,back,tilt,duration};
    try{
      const pane=back?returningCopy(box,cover):leaflet;
      const ink=button.querySelector('.cut-print'),extra=button.dataset.person?2:0;
      stamp.width=ink.width;stamp.height=ink.height;stamp.getContext('2d').drawImage(ink,0,0);
      stamp.style.width=(rect.width+extra)+'px';stamp.style.height=(rect.height+extra)+'px';
      lining.append(stamp);pane.append(lining);button.classList.add('off-sheet');
      if(!back)leaflet.classList.add('unfolding');
      const x=rect.left+rect.width/2-box.left-box.width/2;
      const y=rect.top+rect.height/2-box.top-box.height/2;
      const sx=rect.width/box.width,sy=rect.height/box.height,dir=x<0?-1:1;
      const play=(element,keys)=>{
        const a=element.animate(keys,{duration,direction:back?'reverse':'normal',fill:'both'});
        if(back&&progress<1)a.currentTime=duration*(1-progress);
        animations.push(a);return a;
      };
      // Lift first, open the short fold, then land square. Counter-scale the
      // original label so its lettering never stretches with the opening paper.
      const path=[],marks=[];
      const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
      for(let i=0;i<=32;i++){
        const offset=i/32;
        const turn=ease(offset/.28)*(1-ease((offset-.28)/.49));
        const spring=.01*Math.sin(Math.PI*ease((offset-.62)/.38));
        const glide=1-ease((offset-.04)/.74)-spring*.48;
        const w=sx+(1-sx)*ease((offset-.08)/.65)+spring;
        const d=sy+(1-sy)*ease((offset-.11)/.62)+spring;
        const bend=`perspective(1250px) rotateX(${-16*turn}deg) rotateY(${dir*10*turn}deg) rotateZ(${dir*3.2*turn}deg)`;
        // Blend from the live hover pose over the first few samples.
        if(!tilt||i===0||i>=3){
          const pose=i===0&&tilt?tilt:bend;
          path.push({offset,transform:`translate3d(${x*glide}px,${y*glide-26*turn}px,0) ${pose} scale(${w},${d})`});
        }
        const size=Math.min(1+.16*turn,w/sx,d/sy);
        marks.push({offset,opacity:1-ease((offset-.355)/.12),transform:`translate(-50%,-50%) scale(${size/w},${size/d})`});
      }
      play(stamp,marks);
      // Peel the two creases back from the edges, without ghosting letters
      // over the role description as the ink changes hands.
      play(lining,[{opacity:1,maskSize:'100% 150%'},{offset:.29,opacity:1,maskSize:'100% 150%'},
        {offset:.46,opacity:1,maskSize:'100% 72%'},{offset:.65,opacity:0,maskSize:'100% 14%'},
        {opacity:0,maskSize:'100% 14%'}]);
      if(back)play(cover,[{backgroundColor:'transparent'},{offset:.73,backgroundColor:'#14140f54'},{backgroundColor:'#14140f54'}]);
      const motion=flight.motion=play(pane,path);
      motion.onfinish=motion.oncancel=end;
    }catch{end();button.classList.remove('off-sheet');}
  }
  function fold(){
    const button=source(),progress=flight?flight.motion.currentTime/flight.duration:1;
    const tilt=flight?.tilt;
    settle();move(true,tilt,progress);
    return button;
  }
  function take(button){
    const tilt=button.firstElementChild.style.transform;
    reset();slot=[...insert.querySelectorAll('[data-terminal]')].indexOf(button);
    stageNote(Number(button.dataset.terminal),button.dataset.person,{
      ink:button.classList.contains('ink-block'),settle,fold,unfold:()=>move(false,tilt)
    });
  }
  // A second action never waits for a visual return. In particular, Escape
  // can immediately put the sheet back, and another node can be picked up.
  const interrupt=e=>{
    if(flight?.back)settle();
    if(e.type==='click'&&!e.target.closest('.terminal'))flatten();
  };
  for(const type of ['pointerdown','click','keydown'])insert.addEventListener(type,interrupt,true);
  window.addEventListener('blur',flatten);
  window.addEventListener('pagehide',settle);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)settle();});
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>{
    settle();if(stopMotion())source()?.classList.remove('off-sheet');
  });
  return {bind,project,settle,reset,take,get busy(){return !!flight;}};
})();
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
  const slot=host.querySelector('[data-calculator]');
  if(slot)slot.replaceChildren(block);else host.querySelector('#note-title').after(block);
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
  const lgDeep=`${apiCost} ${note}`.match(/(DeepSeek\s+\d+(?::\d+)?)(?:\s+(?:OR|FP8))*\s+([~≈]?\$[\d.,–-]+)/i);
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
  const ctx=film.getContext('2d',{alpha:isFlow});ctx.scale(film.width/w,film.height/h);
  const dark=document.documentElement.dataset.theme==='dark';
  const night=dark||page.classList.contains('night'),css=getComputedStyle(page);
  const tint=(key,fallback)=>css.getPropertyValue(key).trim()||fallback;
  const paper=dark?tint(isFlow?'--folio-paper':'--paper','#303133'):night?'#22221f':'#f7f6ef';
  const ink=dark?tint(isFlow?'--folio-ink':'--print','#efeee6'):night?'#f0efe9':'#20211f';
  ctx.fillStyle=paper;ctx.fillRect(0,0,w,h);
  const local=r=>({x:r.left-box.left,y:r.top-box.top,w:r.width,h:r.height});
  const plot=page.querySelector('canvas.circuit');
  if(plot?.width){const r=local(plot.getBoundingClientRect());ctx.drawImage(plot,r.x,r.y,r.w,r.h);}
  const plate=page.querySelector('img.plate');
  if(plate&&plate.naturalWidth){
    const r=local(plate.getBoundingClientRect());const side=Math.min(r.w,r.h);
    ctx.save();ctx.globalCompositeOperation=night?'screen':'multiply';
    // Night plates are already separated for white ink. The airborne print
    // follows the live CSS, including on WebKit without Canvas filters.
    if('filter' in ctx)ctx.filter=getComputedStyle(plate).filter;
    ctx.drawImage(plate,r.x+(r.w-side)/2,r.y+(r.h-side)/2,side,side);
    ctx.restore();
  }
  for(const e of page.querySelectorAll('.running,.page-foot,.insert-titlebar,#insert-foot,.steps li:not(:first-child)')){
    if(!e.getClientRects().length)continue;
    const r=local(e.getBoundingClientRect());const bottom=e.matches('.running,.insert-titlebar');
    ctx.fillStyle=night?'#53534e':'#bebeb7';ctx.fillRect(r.x,r.y+(bottom?r.h:0),r.w,.75);
  }
  const inkButton=page.querySelector('.inset-switch');
  if(inkButton){const r=local(inkButton.getBoundingClientRect());ctx.fillStyle=ink;ctx.beginPath();ctx.roundRect(r.x,r.y,r.w,r.h,r.h/2);ctx.fill();}
  // Match the live engraving, including the two independently turning passes.
  for(const ellipse of page.querySelectorAll('.guilloche ellipse')){
    const m=ellipse.getScreenCTM();if(!m)continue;
    ctx.save();ctx.transform(m.a,m.b,m.c,m.d,m.e-box.left,m.f-box.top);
    ctx.beginPath();ctx.ellipse(ellipse.cx.baseVal.value,ellipse.cy.baseVal.value,ellipse.rx.baseVal.value,ellipse.ry.baseVal.value,0,0,Math.PI*2);
    ctx.strokeStyle=ink;ctx.lineWidth=.47;ctx.stroke();ctx.restore();
  }
  // Measuring a closed disclosure can still yield boxes for its hidden body.
  // Keep the summary, but skip both the hidden words and hidden table rules.
  const folded='details:not([open]) > :not(summary)';
  const clips=new Map();
  for(const region of page.querySelectorAll('.folio-panel,.folio-rail,.table-box')){
    if(region.closest(folded))continue;
    const clip=local(region.getBoundingClientRect());clips.set(region,clip);
    ctx.save();ctx.beginPath();ctx.rect(clip.x,clip.y,clip.w,clip.h);ctx.clip();
    for(const e of region.querySelectorAll('.folio-tab,details,.score-key,.account-sum,tr')){
      if(e.closest(folded))continue;
      const r=local(e.getBoundingClientRect());if(!r.w||!r.h||r.y>clip.y+clip.h||r.y+r.h<clip.y)continue;
      if(e.matches('.folio-tab[aria-selected=true]')){ctx.fillStyle=ink;ctx.fillRect(r.x,r.y+2,r.w,Math.max(1,r.h-4));}
      else{ctx.fillStyle=night?'#555754':'#c9c7bf';ctx.fillRect(r.x,r.y,r.w,.72);}
    }
    ctx.restore();
  }
  const line=page.querySelector('.thread path');
  if(line?.getAttribute('d')){
    const r=local(line.parentNode.getBoundingClientRect());ctx.save();ctx.strokeStyle=ink;ctx.lineWidth=1.15;
    ctx.translate(r.x,r.y);ctx.scale(r.w/line.parentNode.viewBox.baseVal.width,r.h/line.parentNode.viewBox.baseVal.height);
    ctx.stroke(new Path2D(line.getAttribute('d')));ctx.restore();
  }
  // On a phone the right face itself is torn out. Keep the stage rails,
  // dotted optional blocks and phase changes in its moving paper print.
  if(!isFlow&&page.querySelector('.mini-phase')){
    ctx.save();ctx.strokeStyle=ink;ctx.globalAlpha=.61;ctx.lineWidth=.9;
    for(const phase of page.querySelectorAll('.mini-phase')){
      const r=local(phase.getBoundingClientRect());
      const banks=phase.querySelectorAll('.mini-bank');
      if(phase.previousElementSibling){
        const prev=local(phase.previousElementSibling.getBoundingClientRect());
        const fromX=phase.previousElementSibling.querySelectorAll('.mini-bank').length>1?prev.x+prev.w/2:prev.x+prev.w;
        const toX=banks.length>1?r.x+r.w/2:r.x;
        ctx.beginPath();ctx.moveTo(fromX,r.y+r.h/2);ctx.lineTo(toX,r.y+r.h/2);ctx.stroke();
      }
      for(const bank of banks){
        const blocks=[...bank.children],rail=banks.length>1?r.y+r.h/2:r.y+r.h;
        const dots=[];
        for(const block of blocks){
          const box=local(block.getBoundingClientRect());
          if(block.classList.contains('optional'))ctx.setLineDash([3,2]);
          ctx.beginPath();ctx.roundRect(box.x+.5,box.y+.5,box.w-1,box.h-1,box.h*.14);ctx.stroke();ctx.setLineDash([]);
          if(blocks.length>1||banks.length>1){
            const x=box.x+box.w/2;if(blocks.length>1)dots.push(x);
            ctx.beginPath();ctx.moveTo(x,bank.previousElementSibling?box.y:box.y+box.h);ctx.lineTo(x,rail);ctx.stroke();
          }
        }
        if(dots.length){ctx.beginPath();ctx.moveTo(dots[0],rail);ctx.lineTo(dots[dots.length-1],rail);ctx.stroke();}
      }
    }
    ctx.restore();
  }
  const walker=document.createTreeWalker(page,NodeFilter.SHOW_TEXT);const range=document.createRange();
  while(walker.nextNode()){
    const token=walker.currentNode,owner=token.parentElement;
    if(!token.nodeValue.trim()||owner.closest(`svg,.terminals,[hidden],.access,${folded}`)||owner.matches('details:not([open])')||!owner.getClientRects().length)continue;
    const style=getComputedStyle(owner);if(style.visibility==='hidden')continue;
    const clip=clips.get(owner.closest('.folio-rail,.folio-panel'));
    if(clip){
      const r=local(owner.getBoundingClientRect());
      if(r.y>clip.y+clip.h||r.y+r.h<clip.y||r.x>clip.x+clip.w||r.x+r.w<clip.x)continue;
      ctx.save();ctx.beginPath();ctx.rect(clip.x,clip.y,clip.w,clip.h);ctx.clip();
      const table=clips.get(owner.closest('.table-box'));
      if(table){ctx.beginPath();ctx.rect(table.x,table.y,table.w,table.h);ctx.clip();}
    }
    const size=parseFloat(style.fontSize);ctx.font=`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    if('letterSpacing' in ctx)ctx.letterSpacing=style.letterSpacing==='normal'?'0px':style.letterSpacing;
    ctx.fillStyle=style.color;ctx.textBaseline='alphabetic';
    const metrics=ctx.measureText('Йру');
    const asc=metrics.fontBoundingBoxAscent||size*.95,desc=metrics.fontBoundingBoxDescent||size*.25;
    for(const word of token.nodeValue.matchAll(/\S+/gu)){
      range.setStart(token,word.index);range.setEnd(token,word.index+word[0].length);
      const r=local(range.getBoundingClientRect());if(r.w<.1||r.h<.1)continue;
      const text=style.textTransform==='uppercase'?word[0].toUpperCase():word[0];
      // A narrow heading may split even a single word across lines. Its
      // bounding box then spans both lines, so print the glyphs in place.
      if(owner.id==='insert-title'&&page.dataset.face==='scheme'&&range.getClientRects().length>1){
        let start=word.index;
        for(const char of word[0]){
          range.setStart(token,start);start+=char.length;range.setEnd(token,start);
          const part=local(range.getBoundingClientRect());
          ctx.fillText(char,part.x,part.y+part.h/2+(asc-desc)*.5,part.w+.9);
        }
        continue;
      }
      ctx.fillText(text,r.x,r.y+r.h/2+(asc-desc)*.5,r.w+.9);
    }
    if(clip)ctx.restore();
  }
  const closer=page.querySelector('#insert-close');
  if(closer){const rect=local(closer.getBoundingClientRect());const x=rect.x+rect.w/2,y=rect.y+rect.h/2;ctx.beginPath();ctx.moveTo(x-6,y-6);ctx.lineTo(x+6,y+6);ctx.moveTo(x-6,y+6);ctx.lineTo(x+6,y-6);ctx.strokeStyle=ink;ctx.lineWidth=1.6;ctx.stroke();}
  if(isFlow){
    film.margin=selvage.lip.getBoundingClientRect().height/h;
    tearImprint(ctx,w,h*film.margin);
  }else{
    film.binding=page.classList.contains('right')?-1:1;
    const shade=ctx.createLinearGradient(0,0,w,0);
    shade.addColorStop(0,'rgba(18,16,8,.04)');shade.addColorStop(.07,'transparent');shade.addColorStop(.75,'transparent');shade.addColorStop(.955,'rgba(20,17,8,.07)');shade.addColorStop(1,'rgba(19,16,8,.28)');
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
  }
  return film;
}

// Build one fracture per chapter. Coordinates are in the unrolled margin,
// not screen pixels: the DOM, the moving ink and the stub share these samples.
let selvage;
function fibrousEdge(key,sheet,shade){
  const dark=document.documentElement.dataset.theme==='dark';
  if(selvage?.key===key&&selvage.dark===dark)return;
  const W=2400,H=100,points=[];
  let seed=key*777+89;
  const rnd=()=>((seed=Math.imul(1664525,seed)+0x3c6ef35f>>>0)/4294967296);
  const jitter=()=>rnd()+rnd()-1;
  // Long pulls along the grain, interrupted by a few short cross-grain slips.
  // Displace a noncentral point recursively so the slips never form sawteeth.
  function split(x,y,u,v){
    if(u-x<3.2){points.push([x,y]);return;}
    const f=.32+.36*rnd(), m=x+(u-x)*f;
    const d=Math.min(14,1.72*Math.sqrt(u-x))*jitter();
    const h=Math.max(4,Math.min(78,y+(v-y)*f+d));
    split(x,y,m,h);split(m,h,u,v);
  }
  const anchors=[[0,21]];
  for(const [centre,span,depth,lean] of [[.09,93,54,.12],[.23,263,77,.9],[.367,43,52,.38],
    [.54,155,48,.17],[.72,345,75,.72],[.88,66,60,.85],[.958,61,32,.18]]){
    const x=W*(centre+.031*jitter()),w=span*(.78+.42*rnd()),y=depth-13*rnd();
    const l=x-w*lean,r=Math.min(W-3,l+w);
    anchors.push([l,10+18*rnd()],[x-5,y-8],[x,y],[x+.29*(r-x),y-3-11*rnd()],[r,9+17*rnd()]);
  }
  anchors.push([W,13+20*rnd()]);anchors.sort((a,b)=>a[0]-b[0]);
  for(let i=1;i<anchors.length;i++)split(...anchors[i-1],...anchors[i]);
  points.push(anchors.at(-1));
  // Mirror only the cut on the reverse, never the printed words.
  function cut(samples,back){
    const clip=samples.map(([x,y])=>`${(100*(back?W-x:x)/W).toFixed(3)}% calc(var(--tear-h)*${(y/H).toFixed(4)})`);
    return `polygon(0 100%,${clip.join(',')},100% 100%)`;
  }
  const edges=[cut(points,false),cut([...points].reverse(),true)];
  const stub=points.filter((_,i)=>i%3===0||i===points.length-1).map(([x,y])=>`${(100-y*.0524).toFixed(2)}% ${(100-100*x/W).toFixed(2)}%`);
  pages.style.setProperty('--stub',`polygon(100% 100%,${stub.join(',')},100% 0)`);
  const lip=sheet.parentElement.querySelector('.torn-edge')||el('canvas','torn-edge');
  lip.width=W;lip.height=H;lip.setAttribute('aria-hidden','true');sheet.after(lip);
  const g=lip.getContext('2d'),gap=new Path2D();
  // Overscan the outside of the gap so the antialiased edge of the original
  // rectangle cannot survive as a straight hairline on an oblique slice.
  gap.moveTo(-6,-24);gap.lineTo(-6,points[0][1]);
  for(const [x,y] of points)gap.lineTo(x,y);
  gap.lineTo(W+6,points.at(-1)[1]);gap.lineTo(W+6,-24);gap.closePath();
  // Split plies catch the light on different sides. Draw the darker underside
  // first, interrupted by pale ribbons and occasional tufts beyond the cut.
  const band=new Path2D();band.moveTo(...points[0]);
  for(const [x,y] of points)band.lineTo(x,y);
  let width=5;
  for(let i=points.length-1;i>=0;i--){
    const [x,y]=points[i];width=Math.max(.1,Math.min(15,width*.966+1.85*jitter()+.23));
    band.lineTo(x,y+width+2*rnd());
  }
  band.closePath();g.fillStyle='rgba(96,69,29,.19)';g.fill(band);
  g.save();g.clip(band);g.lineJoin='round';
  for(const [weight,alpha] of [[17,.45],[8,.9]]){
    g.strokeStyle=dark?`rgba(105,106,103,${alpha})`:`rgba(255,255,250,${alpha})`;g.lineWidth=weight;g.stroke(gap);
  }
  g.restore();
  for(const [x,y] of points){
    const tuft=rnd()>.9,dx=3+6*rnd(),dy=tuft?5+7*rnd():1+2.7*rnd();
    for(let k=tuft?5:2;k;k--){
      const sx=x+5*jitter(),sy=y+5*rnd();
      g.beginPath();g.moveTo(sx,sy);g.lineTo(sx-dx*rnd(),sy-dy*rnd());
      g.strokeStyle=rnd()<.78?(dark?'#938f83ae':'#fffef6bc'):(dark?'#5e5f617a':'#b0a48b73');g.lineWidth=.55+1.4*rnd();g.stroke();
    }
  }
  selvage={key,dark,lip,gap,sheet,shade,edges};
}
function faceEdge(back){
  const {sheet,shade,edges}=selvage;
  for(const node of [sheet,shade])node.style.setProperty('--deckle',edges[back?1:0]);
  selvage.back=back;
}
// Ease the moving penumbra down to the resting contact shadow, in either direction.
function shadowFocus(t){
  const blur=1.1+5.9*Math.min(1,(1-t)*6);
  selvage.shade.style.setProperty('--tear-blur',blur.toFixed(2)+'px');
}
// Punch out the missing paper before uploading the impression. Its alpha is
// the template for the unprinted face during the tear and the return.
function tearImprint(ctx,width,depth){
  const {lip,gap}=selvage;
  ctx.save();
  if(selvage.back){ctx.translate(width,0);ctx.scale(-1,1);}
  ctx.scale(width/lip.width,depth/lip.height);
  ctx.globalCompositeOperation='destination-out';ctx.fill(gap);
  ctx.globalCompositeOperation='source-over';ctx.drawImage(lip,0,0);ctx.restore();
}
// One transient piece of paper. Textures are the printed faces, not a video.
// UV is fixed to the material. The tear advances down the binding. On turning,
// portrait paper rotates a quarter turn in its own plane to expose the landscape
// drawing on its back.
const vertexSource=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec2 seed;
uniform vec2 viewport;
uniform vec4 startRect, finishRect;
uniform float phase;
uniform int binding;
out vec2 uv;
out vec3 location3;
out float inkShade;
const float PI=3.141592654;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float sm(float a,float b,float x){return smoothstep(a,b,x);}
vec3 pull(vec2 p,float t){
  float s=sm(.18,.955,t),tw=binding==1?sm(.21,.976,t):sm(.4,.78,t);
  float wave=sin(PI*s), lift=sin(PI*sm(.0,1.,t));
  float side=float(binding),bound=side>0.?uv.x:1.-uv.x;
  float rip=sm(-.08,.075,t-.038-.283*uv.y-.043*bound);
  float tension=(1.-sm(.30,.53,t))*rip;
  float free=sm(0.,.30,t)*(1.-sm(.23,.5,t));
  vec2 size=mix(startRect.zw,finishRect.wz,tw);
  vec2 moveTo=mix(startRect.xy,finishRect.xy,sm(.15,.93,t));
  vec2 centre=moveTo+vec2(-side*(.05*size.x*tension+.082*size.x*wave),-.036*size.y*wave-.012*size.y*free);
  float k=min(size.x,size.y);
  float angle=PI*s;
  vec3 pt=vec3(p*size,0.);
  // A cylindrical arc keeps the width of the fibre instead of stretching a flat card.
  float bow=(.13*tension+1.13*wave)*(.88+.22*uv.y);
  if(bow>.0003){float a=bow*p.x;pt.x=sin(a)*size.x/bow;pt.z=(cos(a)-cos(.5*bow))*size.x/bow;}
  pt.z+=k*(.10*tension*(1.-bound)+.053*free*pow(1.-bound,2.)+.043*wave*sin(5.*uv.y+3.*bound+8.*t));
  pt.x-=side*k*.013*tension*pow(bound,5.)*sin(11.*uv.y+17.*t);
  pt.y-=k*.021*tension*(1.-uv.y)*bound;
  pt.xz=rot(side*angle)*pt.xz;
  pt.yz=rot(-.145*wave-.048*tension)*pt.yz;
  float yaw=side*1.5707963*tw;
  pt.xy=rot(yaw-.128*lift+.042*sin(4.*PI*t)*wave+.019*sin(PI*sm(.80,1.,t)))*pt.xy;
  pt.z+=k*(.25*wave+.026*lift+.055*free);
  float settle=sin(PI*sm(.77,1.,t));
  pt.xy*=1.+.012*settle-.093*wave;
  inkShade=1.-.09*wave-.07*tension*bound;
  return pt+vec3(centre,0.);
}
void main(){
  uv=seed;
  vec3 q=pull(uv-.5,phase);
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
uniform sampler2D recto,verso;
uniform vec3 fibre;
uniform int binding;
uniform float phase;
out vec4 frag;
float grain(vec2 st){vec3 q=fract(vec3(st.xyx)*vec3(.11369,.13787,.09987));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
void main(){
  vec3 N=normalize(cross(dFdx(location3),dFdy(location3)));
  if(N.z<0.)N=-N;
  // Both wings turn their bound edge up. The cut travels from head to tail;
  // at rest its coverage is exactly the verso imprint.
  vec2 reverseUV=binding==1?1.-uv.yx:uv.yx;
  float rip=smoothstep(-.059,.069,phase-.08-.283*uv.y);
  vec2 maskUV=vec2(reverseUV.x,reverseUV.y/max(.01,rip));
  vec4 a=texture(recto,uv);
  vec4 b=texture(verso,maskUV);
  float alpha=rip==0.?1.:b.a;
  if(alpha<.01)discard;
  vec3 paper=fibre;
  vec3 color=gl_FrontFacing?a.rgb/max(.01,a.a):b.rgb/max(.01,b.a);
  if(gl_FrontFacing&&rip>0.&&maskUV.y<.06){
    float fuzz=1.-textureLod(verso,maskUV-vec2(0.,.0024),0.).a;
    color=mix(color,paper,.62*fuzz*rip);
  }
  float strength=sin(3.14159265*phase);
  vec3 light=normalize(vec3(-.49,-.55,1.));
  float slope=dot(N,light);
  float diffuse=(.686+.423*slope)*inkShade;
  float intensity=mix(1.,max(.28,diffuse),strength);
  color=color*intensity+.064*strength*max(0.,1.-N.z);
  color+=(grain(floor(uv*vec2(1200.,945.)))-.5)*.037;
  frag=vec4(color*alpha,alpha);
}`;
// WebKit counts even deliberately lost WebGL contexts against its limit
// until GC. Release the GPU on close, but reuse the same detached canvas
// on the next tear. Never ask for restoration during the loss event itself.
let parkedPress=null;
function parkSurface(surface,gl){
  if(gl.isContextLost())return;
  const ext=gl.getExtension('WEBGL_lose_context');
  if(!ext)return;
  const slot=parkedPress={surface,gl,ext,ready:false};
  surface.addEventListener('webglcontextlost',event=>{
    event.preventDefault();slot.ready=true;
  },{once:true});
  ext.loseContext();
}
async function createPress(){
  const slot=parkedPress;
  if(slot){
    if(!slot.ready)return null; // An immediate second action can use flatPress.
    slot.ready=false;
    const awake=await new Promise(resolve=>{
      let expired=false;
      const timer=setTimeout(()=>{expired=true;resolve(false);},90);
      slot.surface.addEventListener('webglcontextrestored',()=>{
        clearTimeout(timer);
        if(expired)parkSurface(slot.surface,slot.gl);else resolve(true);
      },{once:true});
      slot.ext.restoreContext();
    });
    if(!awake)return null;
    parkedPress=null;
  }
  const surface=slot?.surface||el('canvas','paper-flight');surface.setAttribute('aria-hidden','true');
  const gl=slot?.gl||surface.getContext('webgl2',{alpha:true,antialias:true,depth:true,preserveDrawingBuffer:false,powerPreference:'low-power',premultipliedAlpha:true});
  if(!gl)return null;
  // A lost surface cannot accept a 2D context. Let the current flight
  // continue on a new Canvas at the same phase, never wait for restoration.
  let lost=false,disposed=false;
  const onLoss=()=>{lost=true;};
  surface.addEventListener('webglcontextlost',onLoss);
  function dispose(){
    if(disposed)return;
    disposed=true;surface.removeEventListener('webglcontextlost',onLoss);
    surface.remove();surface.width=surface.height=1;
    parkSurface(surface,gl);
  }
  try{
    const mesh=paperMesh(surface,gl);
    return {...mesh,dispose,get lost(){return lost||disposed||gl.isContextLost();}};
  }catch(error){dispose();throw error;}
}
function paperMesh(surface,gl){
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]){
    const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const loc=Object.fromEntries(['viewport','phase','recto','verso','binding','startRect','finishRect','fibre'].map(k=>[k,gl.getUniformLocation(program,k)]));
  // Keep the original random sequence so the tear uses the same triangulation.
  const verts=[],indices=[];let rnd=57439;
  const r=()=>((rnd=Math.imul(1664525,rnd)+0x3c6ef35f>>>0)/4294967296);
  const columns=57,rows=45;
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    const u=(i+(i===0||i===columns?0:(r()-.5)*.6))/columns;
    const v=(j+(j===0||j===rows?0:(r()-.5)*.6))/rows;
    verts.push(u,v);r();r();
    if(i===columns||j===rows)continue;
    const a=j*(columns+1)+i,b=a+1,c=a+columns+1,d=c+1;
    if(r()>.5)indices.push(a,c,b,b,c,d);else indices.push(a,c,d,a,d,b);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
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
    prepare(front,back,origin,end){
      if(gl.isContextLost())throw new Error('WebGL rendering context unavailable');
      const w=innerWidth,h=innerHeight;
      const dpr=Math.min(devicePixelRatio||1,1.65,Math.sqrt(2450000/(w*h)));
      surface.width=Math.round(w*dpr);surface.height=Math.round(h*dpr);
      gl.viewport(0,0,surface.width,surface.height);gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
      gl.clearColor(0,0,0,0);gl.uniform2f(loc.viewport,w,h);
      rect('startRect',origin);rect('finishRect',end);
      gl.uniform1i(loc.binding,front.binding||1);
      gl.uniform3fv(loc.fibre,selvage.dark?[.35,.35,.34]:[.965,.961,.929]);
      upload(0,front);upload(1,back);
      gl.uniform1i(loc.recto,0);gl.uniform1i(loc.verso,1);
      insert.append(surface);
    },
    draw(t){
      shadowFocus(t);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(loc.phase,t);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    },
    idle(){surface.remove();for(const texture of textures.splice(0))gl.deleteTexture(texture);surface.width=surface.height=1;}
  };
}
// Canvas path for readers without WebGL. A sliced recto/verso flexes in
// perspective for the tear and the return to the binding.
function flatPress(){
  const face=el('canvas','paper-flight');face.setAttribute('aria-hidden','true');
  const g=face.getContext('2d');if(!g)return null;
  const {sin,cos,PI,abs,max,min}=Math;
  const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t);};
  let a,b,orig,end,dpr;
  function turn(t){
    shadowFocus(t);
    const p=smooth((t-.19)/.75),wave=sin(PI*p),lift=sin(PI*t)*(1-smooth((t-.88)/.12));
    const side=a.binding,front=p<.5,ink=front?a:b,tw=side===1?p:smooth((t-.4)/.38);
    const w=orig.width*(1-tw)+end.height*tw,h=orig.height*(1-tw)+end.width*tw;
    const angle=side*PI*.5*tw-.11*lift;
    const cx=(orig.left+orig.width/2)*(1-p)+(end.left+end.width/2)*p-w*.075*lift;
    const cy=(orig.top+orig.height/2)*(1-p)+(end.top+end.height/2)*p-h*.07*lift;
    g.translate(cx,cy);g.rotate(angle);
    const m=36;
    const point=v=>({x:w*(v-.5)*abs(cos(PI*p))+.105*w*wave*sin(PI*v),y:lift*(v-.5)*.055*h,z:1+.085*wave*sin(PI*v)});
    for(let i=0;i<m;i++){
      const l=point(i/m),r=point((i+1)/m),width=r.x-l.x;
      if(abs(width)<.2)continue;
      g.save();g.translate(l.x,l.y);g.transform(width+(i===m-1?0:.77),r.y-l.y,0,h*l.z,0,-h*l.z/2);
      if(!front){
        const row=side>0?i:m-i-1;
        g.translate(side<0?1:0,side>0?1:0);g.rotate(-side*PI/2);
        g.drawImage(ink,0,ink.height*row/m,ink.width,ink.height/m,0,0,1,1);
      }else g.drawImage(ink,ink.width*i/m,0,ink.width/m,ink.height,0,0,1,1);
      g.globalCompositeOperation='source-atop';
      g.fillStyle=`rgba(20,18,13,${wave*(.06+.19*(1-i/m))})`;g.fillRect(0,0,1,1);g.restore();
    }
    if(front){
      // The initial face is still whole below the advancing split.
      const edge=point(side>0?1:0),depth=w*b.margin*max(0,abs(cos(PI*p))-side*.33*wave);
      const span=h*point(side>0?1-1/m:0).z,rip=span*smooth((t-.03)/.34);
      if(depth<.1||!rip)return;
      g.transform(0,-side,-side,0,edge.x,edge.y+side*span/2);
      g.beginPath();g.rect(side>0?span-rip-1:-1,-3,rip+2,depth+3);g.clip();
      tearImprint(g,span,depth);
    }
  }
  return {prepare(front,back,start,finish){
    a=front;b=back;orig=start;end=finish;dpr=min(1.5,devicePixelRatio||1);
    face.width=Math.round(innerWidth*dpr);face.height=Math.round(innerHeight*dpr);insert.append(face);
  },draw(t){g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,innerWidth,innerHeight);g.save();turn(t);g.restore();},
  idle(){face.remove();face.width=face.height=1;a=b=null;},get lost(){return false;}};
}
// One continuous loose leaf, with an index at its cut edge. Cache real panels while
// the leaf is open, so the reader can compare tasks without losing an open result.
function referenceFolio({route,index,body,foot,motion,entry}){
  const data=archive.data(),lab=route.id==='benchmark',budget=data.costs;
  const items=lab?data.sections:[...budget.cases,{id:'rates',title:'Ставки и подписки'}];
  const nodes=new Map(),positions=new Map();
  const label=i=>items[i].title, upper=items.length-1;
  const choices=new Map();
  const series=lab?'Задачи':'Расчёты';
  const root=el('section','folio-layout');
  let selected=-1,swipe,after,swallowed=0;
  const signal=new AbortController(),on=(target,type,fn,options={})=>target.addEventListener(type,fn,{...options,signal:signal.signal});
  $('insert-number').textContent='Раздел / '+pad(index);
  $('insert-kind').textContent=lab?'Лаборатория':'Бюджет';
  $('insert-title').textContent=route.title;
  const rail=el('div','folio-rail');
  rail.setAttribute('role','tablist');rail.setAttribute('aria-label',series);
  const tabs=items.map((item,i)=>{
    const tab=el('button','folio-tab',`<span class="folio-n" aria-hidden="true">${pad(i+1)}</span><span>${esc(label(i))}</span>`);
    tab.setAttribute('role','tab');tab.id='tab-'+route.id+'-'+item.id;
    tab.setAttribute('aria-controls','folio-panel');tab.dataset.item=item.id;
    tab.type='button';rail.append(tab);return tab;
  });
  const panel=el('div','folio-panel');panel.id='folio-panel';panel.tabIndex=0;panel.setAttribute('role','tabpanel');
  const slide=el('div','folio-slide');slide.append(panel);
  root.append(rail,slide);body.replaceChildren(root);
  const arrow=dir=>`<svg viewBox="0 0 30 16" class="folio-arrow" aria-hidden="true"><path d="M2 8H28M21 1L28 8L21 15" transform="${dir<0?'rotate(180 15 8)':'translate(0 0)'}"/></svg>`;
  foot.innerHTML=`<button type="button" data-move="-1">${arrow(-1)}<span></span></button>
    <span class="folio-meter" role="status" aria-atomic="true"></span>
    <button type="button" data-move="1"><span></span>${arrow(1)}</button>`;
  const pager=foot.querySelector('.folio-meter');
  const continuation=()=>slide.classList.toggle('continues',panel.scrollHeight-panel.scrollTop-panel.clientHeight>5);
  const resizeObserver=new ResizeObserver(continuation);
  on(panel,'scroll',continuation,{passive:true});
  function stop(){after?.cancel();after=null;}
  function orient(){
    const horizontal=getComputedStyle(rail).flexDirection==='row';
    rail.setAttribute('aria-orientation',horizontal?'horizontal':'vertical');
    return horizontal;
  }
  function reveal(smooth=false){
    const tab=tabs[selected],r=rail.getBoundingClientRect(),b=tab.getBoundingClientRect();
    const delta=orient()?(b.right>r.right-2||b.left<r.left+2?{left:b.left-r.left+(b.width-r.width)/2}:null):
      b.bottom>r.bottom?{top:b.bottom-r.bottom+1}:b.top<r.top?{top:b.top-r.top-1}:null;
    if(delta)rail.scrollBy({...delta,behavior:smooth&&motion()?'smooth':'instant'});
  }
  function make(i){
    const item=items[i],rates=!lab&&item.id==='rates';
    const heading=`<div class="folio-heading"><h3>${esc(item.title)}</h3><span>${esc(lab?archive.testCount(item):budget.date)}</span></div>`;
    const html=lab?'':rates?archive.ratesPrint(budget):archive.pricePrint(item,budget,true);
    const print=el('section','folio-print note-body',heading+html);
    if(lab)archive.mountTest(print,item,entry,id=>{
      choices.set(i,id);address();continuation();
    });
    if(!lab&&!rates){
      const route=archive.routes.find(r=>chargeId(r)===item.id);
      if(route){
        const receipt=makeLedger(route,budget,archive.routes.indexOf(route)+1);
        if(receipt.quote?.charges.length){
          const slot=el('div','');slot.dataset.calculator='';
          const command=print.querySelector('.rule');if(command)command.before(slot);else print.append(slot);
          receipt.mount(print);
        }
      }
    }
    nodes.set(i,print);return print;
  }
  function select(i,focus=false){
    if(i<0||i>upper||i===selected)return;
    const initial=selected<0,direction=i>selected?1:-1;
    stop();archive.finishNotes();
    if(!initial)positions.set(selected,panel.scrollTop);
    selected=i;
    const print=nodes.get(i)||make(i);
    for(const [j,tab] of tabs.entries()){
      tab.tabIndex=i===j?0:-1;tab.setAttribute('aria-selected',String(i===j));
    }
    panel.setAttribute('aria-labelledby',tabs[i].id);
    panel.replaceChildren(print);
    resizeObserver.disconnect();resizeObserver.observe(print);
    // Share only the volume across all seven calculators, not their price.
    const input=print.querySelector('#unit-count');
    if(input&&input.value!==monthlyRuns){input.value=monthlyRuns;input.dispatchEvent(new Event('input'));}
    panel.scrollTop=positions.get(i)||0;continuation();
    for(const btn of foot.querySelectorAll('[data-move]')){
      const j=i+Number(btn.dataset.move);
      const off=!items[j];btn.disabled=off;
      const text=off?(j<0?'Начало':'Конец'):label(j);
      btn.querySelector('span').textContent=text;
      btn.setAttribute('aria-label',off?text:(j<i?'Назад: ':'Дальше: ')+text);
    }
    pager.textContent=pad(i+1)+' / '+pad(items.length);
    pager.setAttribute('aria-label',`${i+1} из ${items.length}. ${label(i)}`);
    if(focus)tabs[i].focus({preventScroll:true});
    reveal(!initial);
    if(!initial){
      address();
      if(motion()&&slide.animate){
        const timing={duration:280,easing:'cubic-bezier(.18,.72,.23,1)'};
        after=slide.animate([{boxShadow:`inset ${direction*25}px 0 29px -20px #291b095e`},{boxShadow:'inset 0 0 0 transparent'}],timing);
      }
    }
  }
  const busy=()=>!insert.open||!!insert.dataset.flight||leaflet.open;
  on(rail,'click',ev=>{const tab=ev.target.closest('.folio-tab');if(tab&&!busy())select(tabs.indexOf(tab),true);});
  on(foot,'click',ev=>{
    const target=ev.target.closest('[data-move]');if(!target||busy())return;
    select(selected+Number(target.dataset.move));if(target.disabled)tabs[selected].focus({preventScroll:true});
  });
  on(insert,'keydown',ev=>{
    if(busy()||ev.defaultPrevented||ev.altKey||ev.metaKey||ev.ctrlKey||ev.target.closest('input,textarea,select,[contenteditable]'))return;
    const inTabs=rail.contains(ev.target),vertical=inTabs&&!orient();
    if(!inTabs&&ev.target.closest('.table-box'))return;
    let to;
    if(ev.key==='ArrowLeft'||vertical&&ev.key==='ArrowUp')to=selected-1;
    else if(ev.key==='ArrowRight'||vertical&&ev.key==='ArrowDown')to=selected+1;
    else if(inTabs&&ev.key==='Home')to=0;
    else if(inTabs&&ev.key==='End')to=upper;
    if(to==null)return;
    ev.preventDefault();select((to+items.length)%items.length,true);
  });
  // The thumb can swipe on the text, but tables and the ribbon own their horizontal scroll.
  on(panel,'touchstart',e=>{
    swipe=!busy()&&e.touches.length===1&&!e.target.closest('input,.table-box,code')?e.touches[0]:null;
  },{passive:true});
  on(panel,'touchcancel',()=>{swipe=null;},{passive:true});
  on(panel,'touchend',e=>{
    const a=swipe,b=e.changedTouches[0];swipe=null;
    if(!a||!b||busy())return;
    const dx=b.clientX-a.clientX,dy=b.clientY-a.clientY;
    if(Math.abs(dx)<Math.max(42,Math.abs(dy)*1.65))return;
    swallowed=performance.now()+355;select(selected+(dx<0?1:-1));
  },{passive:true});
  on(panel,'click',e=>{if(e.detail&&performance.now()<swallowed){e.preventDefault();e.stopPropagation();}},{capture:true});
  let dx=0,last=-Infinity,flick=false;
  on(panel,'wheel',e=>{
    if(busy()||e.ctrlKey||e.metaKey||Math.abs(e.deltaX)<=Math.abs(e.deltaY)*1.7||e.target.closest('.table-box,code'))return;
    e.preventDefault();
    if(e.timeStamp-last>150||dx*e.deltaX<0){dx=0;flick=false;}
    last=e.timeStamp;dx+=e.deltaX*(e.deltaMode?18:1);
    if(!flick&&Math.abs(dx)>66){flick=true;select(selected+Math.sign(dx));}
  },{passive:false});
  const initial=items.findIndex(t=>t.id===entry||t.parts?.some(p=>p.id===entry));
  if(initial>=0)choices.set(initial,entry);
  select(Math.max(0,initial));
  return {get key(){return choices.get(selected)||items[selected].id;},resize(){stop();reveal();},
    stop,destroy(){stop();archive.finishNotes();signal.abort();resizeObserver.disconnect();nodes.clear();}};
}

// The sheet is a small state machine. An interrupted gesture must always
// resolve to exactly one legible sheet, or the intact original spread.
// Shared, factory-local density for the circuit, its terminals and both
// paper renderers. Never override the browser's window.devicePixelRatio.
const sheetDensity=()=>Math.min(window.devicePixelRatio||1,2);
let devicePixelRatio=sheetDensity();
function bindInsert(){
  const sheet=$('insert-paper'),body=$('insert-body'),foot=$('insert-foot');
  const shade=insert.querySelector('.insert-shadow');
  const dusk=insert.querySelector('.insert-dusk'),exit=$('insert-close');
  const toggle=el('button','inset-switch');toggle.type='button';
  let route,index,source,ledger,receipt,active='scheme',generation=0,press=null,flight=null;
  const smooth=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v);};
  const motion=()=>!stopMotion()&&!document.hidden;
  let folio=null;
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
    sheet.dataset.face=view;faceEdge(cost);
    $('insert-title').textContent=titleOf(route);
    $('insert-kind').textContent=cost?'Расходы':'Блок-схема';
    $('insert-number').textContent='Связка '+pad(index);
    const carry=document.activeElement===toggle||foot.contains(document.activeElement);
    toggle.textContent=cost?'К схеме':'Расходы';
    if(cost){
      foot.innerHTML='<button type="button" class="sheet-facts" data-breakdown>Себестоимость и детали</button>';
      foot.append(toggle);
      receipt=makeLedger(route,ledger,index);body.innerHTML=receipt.html;printTotal(receipt.quote);
    }else{
      foot.replaceChildren();exit.before(toggle);refresh();
    }
    if(carry)toggle.focus({preventScroll:true});
    address();
  }
  function finish(){folio?.stop();flight?.end();}
  function clearBusy(){delete insert.dataset.loading;insert.removeAttribute('aria-busy');}
  function reset(){
    pickup.reset();releasePress();
    source?.classList.remove('stripped');source=null;
    folio?.destroy();folio=null;
    insert.close();clearBusy();delete insert.dataset.flight;delete insert.dataset.view;
    toggle.remove();body.replaceChildren();foot.replaceChildren();receipt=null;active='scheme';address();
  }
  function cleanMotion(){
    press?.idle();delete insert.dataset.flight;delete insert.dataset.renderer;
    for(const node of [dusk,shade]){node.style.removeProperty('opacity');node.style.removeProperty('transform');}
  }
  function releasePress(){
    press?.dispose?.();press=null;
  }
  function canvasPress(){
    releasePress();press=flatPress();if(press)press.flat=true;
    return press;
  }
  async function animate(kind,front,back,origin,end,duration,onFinish=()=>{}){
    const reverse=kind==='return';
    if(!motion()||!front||!back){onFinish();return;}
    let frame=0,start=0,done=false;
    function settle(){
      if(done)return;done=true;cancelAnimationFrame(frame);flight=null;
      cleanMotion();onFinish();
    }
    try{
      flight={end:settle};insert.dataset.flight=kind;
      if(!press){
        let next;
        try{next=await createPress();}catch{/* Context or shader unavailable. */}
        // Escape, reflow or a new route may have retired this flight.
        if(done){next?.dispose();return;}
        press=next;
      }
      if((!press||press.lost)&&!canvasPress())return settle();
      try{press.prepare(front,back,origin,end);}
      catch(error){
        if(press.flat||!canvasPress())throw error;
        press.prepare(front,back,origin,end);
      }
      insert.dataset.renderer=press.flat?'canvas':'webgl';
      const x0=origin.left+origin.width/2-end.left-end.width/2;
      const y0=origin.top+origin.height/2-end.top-end.height/2;
      function draw(t){
        if(press.lost){
          if(!canvasPress())return settle();
          press.prepare(front,back,origin,end);insert.dataset.renderer='canvas';
        }
        const s=smooth((t-.14)/.82),swing=Math.sin(Math.PI*s);
        const x=x0*(1-s)+swing*end.width*.035, y=y0*(1-s)+swing*end.height*.049;
        const sx=(origin.width/end.width*(1-s)+s)*(1-.66*swing);
        const sy=(origin.height/end.height*(1-s)+s)*(1-.065*swing);
        shade.style.transform=`translate3d(${x+3}px,${y+5}px,0) rotate(${swing*32}deg) scale(${sx},${sy})`;
        shade.style.opacity=String(smooth(t/.32)*(1-.46*swing));
        dusk.style.opacity=String(smooth(t/.76));
        press.draw(t);
      }
      function tick(now){
        if(done)return;
        if(!start)start=now;
        if(!motion()||now-start>=duration){settle();return;}
        try{const u=(now-start)/duration;draw(reverse?1-u:u);frame=requestAnimationFrame(tick);}
        catch(error){console.warn('Бумага:',error.message);settle();}
      }
      draw(reverse?1:0);frame=requestAnimationFrame(tick);
    }catch(error){console.warn('Поворот листа:',error.message);settle();}
  }
  function tear(reverse=false){
    folio?.stop();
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
      foot.replaceChildren(text);toggle.textContent='Повторить';refresh();
    }finally{if(ticket===generation)clearBusy();}
  }
  // Move the actual diagram canvases or ledger into a short-lived, inert
  // print. Only the target owns IDs, focus and the interactive switch.
  function outgoing(){
    const old=sheet.cloneNode(false),content=body.cloneNode(false);
    content.append(...body.childNodes);
    old.append(sheet.querySelector('header').cloneNode(true),content,foot.cloneNode(true));
    old.removeAttribute('id');old.inert=true;old.setAttribute('aria-hidden','true');
    for(const node of old.querySelectorAll('[id],[autofocus]')){
      node.removeAttribute('id');node.removeAttribute('autofocus');
    }
    old.querySelector('.inset-switch').className='inset-print';
    sheet.before(old);return old;
  }
  function flip(next){
    if(!motion()||!sheet.animate){display(next);return;}
    const old=outgoing();
    insert.dataset.flight='flip';
    display(next);
    const runs=[],light=el('div','flip-light');
    const timing={duration:500,easing:'cubic-bezier(.32,.1,.68,.9)',fill:'both'};
    const reverse=next==='scheme';
    // Both directions sample the same turn. At rest the print, fibres
    // and projected shadow coincide with their non-animated CSS positions.
    const plane=angle=>`rotateY(${angle}deg)`;
    function play(node,frames){
      const run=node.animate(frames,timing);
      runs.push(run);return run;
    }
    function settle(){
      if(flight?.end!==settle)return;
      flight=null;
      for(const run of runs){run.onfinish=run.oncancel=null;run.cancel();}
      old.remove();light.remove();delete insert.dataset.flight;
    }
    flight={end:settle};
    try{
      // Stop each print exactly edge-on for its hidden half. WebKit can
      // composite a clipped, blended layer even with backface-visibility:hidden.
      const turn=reverse?90:-90;
      const flat={transform:plane(0)},edge={transform:plane(turn)},other={transform:plane(-turn)};
      play(old,[flat,edge,edge]);play(sheet,[other,other,flat]);
      for(const face of [old,sheet]){
        const wash=face===sheet?light:light.cloneNode();face.append(wash);
        play(wash,[{opacity:0},{opacity:1},{opacity:0}]);
      }
      const start=reverse?-180:0;
      play(selvage.lip,[0,1,2].map(t=>({transform:plane(start+turn*t)})));
      const shadow=play(shade,[-2,-1,0].map(t=>({
        transform:`translate(3px,5px) ${plane(turn*t)}`,opacity:t===-1?.26:1
      })));
      shadow.onfinish=shadow.oncancel=settle;
    }catch(error){console.warn('Переворот листа:',error.message);settle();}
  }
  async function changeFace(){
    if(flight||!insert.open||insert.hasAttribute('data-loading'))return;
    const reverse=active==='expenses';
    if(!reverse&&!ledger&&!(await budget()))return;
    if(insert.open&&!flight&&!leaflet.open)flip(reverse?'scheme':'expenses');
  }
  async function show(item,number,view='scheme',instant=false,entry=''){
    generation++;route=item;index=number;fibrousEdge(number,sheet,shade);
    if(!insert.open)insert.showModal();
    if(view==='folio'){
      toggle.remove();
      active='folio';insert.dataset.view=sheet.dataset.face='folio';faceEdge(false);
      folio=referenceFolio({route,index,body,foot,motion,entry});address();
    }else display('scheme');
    const mark=generation;
    if(!instant&&motion())tear();else holdSource();
    if(!instant)Atlas.haptic('insert','impact',.65);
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
    devicePixelRatio=sheetDensity();
    // A software keyboard is not a new sheet. In particular, do not
    // reprint a focused calculator or move its caret while the IME is up.
    if(document.activeElement?.id==='unit-count')return;
    if(!insert.open)return;
    // atlas:viewport is already coalesced into a frame. Update the physical
    // stub before exposing an idle sheet, never one paint after data-flight.
    pickup.settle();holdSource();finish();
    if(insert.open){refresh();folio?.resize();}
  }
  insert.addEventListener('cancel',e=>{e.preventDefault();close();});
  insert.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(e.target===insert||button===exit){close();return;}
    if(!button||flight)return;
    if(button.matches('.inset-switch'))changeFace();
    else if(button.matches('[data-terminal]'))pickup.take(button);
    else if(button.matches('[data-breakdown]')){
      const record=ledger?.cases.find(e=>e.id===chargeId(route));
      if(record)priceNote(record,true,receipt?.mount);
    }
  });
  document.addEventListener('focusout',e=>{
    if(e.target.id!=='unit-count')return;
    requestAnimationFrame(()=>{
      if(document.activeElement?.id==='unit-count')return;
      window.scrollTo(0,0);reflow();
    });
  });
  window.addEventListener('atlas:viewport',reflow);
  window.addEventListener('atlas:exposure',reflow);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finish();});
  document.fonts.addEventListener('loadingdone',()=>{if(insert.open&&!flight)refresh();});
  window.addEventListener('pagehide',()=>{finish();releasePress();});
  return {show,close,finish,get open(){return insert.open;},get busy(){return !!(flight||pickup.busy||insert.hasAttribute('data-loading'));},
    get view(){return folio?'folio/'+folio.key:active;}};
}
return bindInsert();
};