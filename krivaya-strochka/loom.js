(()=>{
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)], clamp=(a,l=0,h=1)=>Math.min(h,Math.max(l,a)),lerp=(a,b,t)=>a+(b-a)*t, norm=(a,b,x)=>clamp((x-a)/(b-a)), smooth=t=>t*t*(3-2*t), phase=(a,b,x)=>smooth(norm(a,b,x));
const root=document.documentElement,still=()=>root.classList.contains('still'), button=$('#motion'),media=matchMedia('(prefers-reduced-motion: reduce)'), hero=$('.opening'), sky=$('.sky'),room=$('.dream'),view=$('.vista'),intro=$('.lead'),dots=$$('.signature i'),floats=$$('.float'),stage=$('.stage'),hole=$('#hole'),tipPaths=$$('.sewing'),hamburger=$('.burger'),menu=$('#smallnav'),nav=$('header'),openingArt=$('.printed'), sticker=$('.sticker'),ribbon=$('.sky>.ribbon');

const setNav=state=>{menu.hidden=!state;hamburger.setAttribute('aria-expanded',String(state));hamburger.setAttribute('aria-label',state?'Закрыть меню':'Открыть меню')};
hamburger.addEventListener('click',()=>setNav(menu.hidden));document.addEventListener('click',e=>{if(!menu.hidden&&!hamburger.contains(e.target))setNav(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){setNav(false);hamburger.focus()}});
// No scroll hijacking: only the visible elements get transform updates on demand.
let W=0,H=0,travel=0,frame=0,last=0,active=true,aperture=-1,ox=0,oy=0,tx=0,ty=0,sy=0,ropeW=0,ropeH=0;
const movers=[...$$('.piece,.sewing,.sample-area,.paper,.endcloud,.intro,.fabric-copy,.palette,.names>h2,.ask')];
const stamps=[...$$('.cord.upper,.cord.lower,.cord.phone')];const seen=new Set();
const activeOnly=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting)seen.add(e.target);else seen.delete(e.target)} lastY=-1;schedule()},{rootMargin:'18% 0px 18% 0px'});movers.forEach(el=>activeOnly.observe(el));
const stageIO=new IntersectionObserver(([e])=>{active=e.isIntersecting;sky.classList.toggle('offstage',!active||aperture>.91);if(active)schedule()});stageIO.observe(stage);
const motionOverlay=new Map();const place=(node)=>{let x=0,y=0,p=node;while(p){x+=p.offsetLeft;y+=p.offsetTop;p=p.offsetParent}return {x,y,w:node.offsetWidth,h:node.offsetHeight}};
let positions=[],signArea,home={},pathRows=[];

const selv=$('.selvedge'),cloth=$('.cloth'),zip=$('.fastener'),zips=$$('.teeth',zip),zCards=$$('.stringside',zip).map(n=>$$('path',n)),lock=$('.lock',zip),pendant=$('.pendant',zip),zone=$('#fabric');let gate={};
function mapGate(){
 const on=!still()&&window.CSS?.supports('overflow','clip')&&CSS.supports('clip-path',`path('M 0 0 L 9 0 L 9 9 Z')`)&&innerHeight>=482;selv.classList.toggle('running',on);const w=cloth.offsetWidth,h=cloth.offsetHeight,lip=Math.round((innerHeight-h)/2),trackTop=place(selv).y;
 selv.style.setProperty('--lip',lip+'px');selv.style.setProperty('--gate',h+'px');zone.style.height=h+'px';zone.style.scrollMarginTop=lip+'px';
 gate={w,h,lip,on,top:trackTop-lip,dist:Math.max(1,selv.offsetHeight-h),old:-1};zip.classList.remove('end');cloth.inert=false;
 if(!on){delete cloth.dataset.locked;zip.hidden=true}else{zip.hidden=false;zipFrame(scrollY)}
}
function zipFrame(y){if(!gate.on)return;const {w,h,top,dist,old}=gate;const f=clamp((y-top+innerHeight*.35)/(dist+innerHeight*.31));if(f===old)return;gate.old=f;if(f>0)zip.classList.add('warm');
 zip.classList.toggle('end',f>=.981);if(f>=.981)return;
 const z=phase(.01,.99,f),c=w*.5,scale=clamp(Math.min(w/950,h/610),.67,1.6),head=lerp(-5*scale,h*2.04,z),flare=lerp(.05,.94,z)*w;
 const m=phase(.58,1,z),width=flare*(.5+1.57*m);const dy=Math.max(0,head);
 for(let k=0;k<2;k++){
  const d=k?1:-1,edge=k?w:0,side=c+d*width,kink=c+d*width*.30,px=c+d*6*scale;
  const Y=(v)=>v.toFixed(2);let curve=`M ${Y(c)} ${Y(head)} C ${Y(c)} ${Y(dy*.67)} ${Y(kink)} ${Y(dy*.5)} ${Y(side)} -3`;
  const clip=`path('${curve} L ${edge} -4 L ${edge} ${h+1} L ${c} ${h+1} Z')`;
  zips[k].style.clipPath=clip;const path=`M ${Y(px)} ${h+5} L ${Y(px)} ${Y(head)} C ${Y(px)} ${Y(dy*.67)} ${Y(kink)} ${Y(dy*.5)} ${Y(side)} -3`;
  for(const seg of zCards[k])seg.setAttribute('d',path);
 }
 lock.setAttribute('transform',`translate(${c},${head}) scale(${scale})`);pendant.setAttribute('transform',`rotate(${Math.sin(f*Math.PI*4.5)*8+6})`);
}

function resize(){mapGate();W=stage.clientWidth;H=stage.clientHeight;travel=Math.max(1,hero.offsetHeight-H);positions=floats.map(place);signArea=place(openingArt);home=place(hero);pathRows=[];
 for(const m of movers){if(!m.matches('svg'))motionOverlay.set(m,place(m))}
 for(const [id,el] of tipPaths.entries()){
 const {w,h,y}=place(el.parentNode),needle=$('.tip',el),thread=$('.stitches',el);const pts=w>720?(id===0?[[.04,-.02],[-.10,.32],[.59,.07],[.54,.41],[.51,.75],[.24,.31],[.57,.45],[1.12,.70],[.87,.84],[.49,1.04]]:[[.82,-.02],[.97,.11],[.14,.25],[.45,.43],[.78,.61],[.76,.22],[.44,.56],[.04,1],[.72,.79],[.9,1.1]]):(id===0?[[.84,-.02],[1.21,.28],[.73,.44],[.52,.43],[-.12,.39],[.19,.66],[.43,.53],[.96,.25],[1.32,.92],[.37,1.03]]:[[.84,-.04],[1.25,.31],[.64,.47],[.44,.53],[.03,.66],[-.06,.38],[.4,.5],[1.42,.81],[.81,.91],[.42,1.02]]);
 const full=pts.map(([x,z],i)=>(i===0?'M':i%3===1?'C':' ')+(x*w).toFixed(1)+','+(z*h).toFixed(1)).join('');thread.setAttribute('d',full);const len=thread.getTotalLength(),gap=7,steps=Math.round(len/(2*gap));
 const key='travel-'+id;let pen=$('.pen',el);if(!pen){const ns='http://www.w3.org/2000/svg';const mask=document.createElementNS(ns,'mask');mask.id=key;mask.setAttribute('maskUnits','userSpaceOnUse');pen=document.createElementNS(ns,'path');pen.setAttribute('class','pen');pen.setAttribute('stroke','white');pen.setAttribute('stroke-width','9');pen.setAttribute('fill','none');mask.append(pen);el.prepend(mask);thread.setAttribute('mask','url(#'+key+')')}
 pen.setAttribute('d',full);pen.setAttribute('stroke-dasharray',`${len} ${len+2}`);pathRows.push({el,thread,needle,len,pen,h,w,y,old:-1})
 }
 if(typeof prepareLine==='function')prepareLine();aperture=-1;schedule();
}
function schedule(){if(!frame&&!document.hidden)frame=requestAnimationFrame(update)}
let lastY=-1;function update(ts){frame=0;const delta=Math.min(48,ts-(last||ts-16));last=ts;const y=scrollY;const vh=innerHeight,scrolled=y!==lastY||aperture===-1;lastY=y;zipFrame(y);const p=norm(0,travel,y-home.y);const frozen=still();const bias=1-Math.exp(-delta/100);ox=lerp(ox,tx,bias);oy=lerp(oy,ty,bias);
 if((active||p<1||aperture<1)&&(!frozen||aperture!==-2)){if(!frozen){drawCover(p)}else if(aperture!==-2){clearCover();aperture=-2}}
 if(scrolled)for(const e of seen){if(!motionOverlay.has(e))continue;const pos=motionOverlay.get(e),fraction=(y+vh-pos.y)/(pos.h+vh),d=gate.on&&cloth.contains(e)?clamp((y-gate.top+vh*.3)/(gate.dist+vh*.3)):clamp(fraction),lift=phase(.04,.44,d),side=pos.x<W*.3?-1:1;let effect='';
  if(!frozen){
   if(e.matches('.piece,.paper')){const turn=(1-lift)*side*9+(d-.52)*-3;effect=`perspective(1300px) translate3d(${(1-lift)*side*W*.075}px,${(1-lift)*54}px,0) rotateY(${side*(1-lift)*22}deg) rotate(${turn}deg)`;$('.print',e).style.transform=`translateZ(0)`;const pic=$('.print img',e);pic.style.translate=`0 ${(d-.49)*-5}%`;pic.style.scale='1.054'}
   else if(e.matches('.sample-area'))effect=`rotate(${lerp(-26,-3,phase(0,.73,d))}deg) translateY(${(1-lift)*60}px) scale(${.64+.36*lift})`;
   else if(e.matches('.endcloud')){const back=e.classList.contains('other');effect=`translate(${(back?1:-1)*36*(1-lift)}%,${(1-lift)*40}%) rotate(${(back?-1:1)*(17+32*(1-lift))}deg)`}
   else effect=`translateY(${(1-lift)*36}px)`;
  }e.style.transform=effect;
 }
 for(const a of pathRows){if(!seen.has(a.el))continue;const track=frozen?1:phase(.06,.94,(y+vh-a.y)/(vh+a.h));if(Math.abs(track-a.old)<.00006)continue;a.old=track;
  const distance=track*a.len;const xy=a.thread.getPointAtLength(distance),to=a.thread.getPointAtLength(Math.min(distance+3,a.len)),from=a.thread.getPointAtLength(Math.max(0,distance-3));
  const ang=Math.atan2(to.y-from.y,to.x-from.x)*180/Math.PI;
  a.needle.setAttribute('transform',`translate(${xy.x} ${xy.y}) rotate(${ang}) scale(${W>720?.81:.46})`);a.needle.style.visibility=(!frozen&&track>0&&track<.999)?'visible':'hidden';
  a.pen.style.strokeDashoffset=a.len-distance;
 }
 if(lineVisible&&!frozen)tickLine(ts,delta);if(p<1&&active&&!frozen&&(Math.abs(ox-tx)>.002||Math.abs(oy-ty)>.002))schedule()
}
// The cloud travels across the artwork, then becomes an aperture onto the room.
const rim=[[.115,.955],[.052,.95],[-.013,.82],[.01,.696],[.015,.647],[.038,.583],[.105,.534],[.087,.38],[.171,.264],[.262,.282],[.265,.085],[.377,-.03],[.5,.015],[.594,.03],[.654,.135],[.677,.24],[.77,.17],[.884,.301],[.881,.481],[.985,.522],[1.012,.705],[.981,.825],[.955,.949],[.901,.968],[.844,.964],[.615,.945],[.292,.964],[.115,.955]];
function drawCover(p){if(aperture===1&&p===1)return;let edge=phase(.34,.92,p),fly=phase(.021,.425,p);aperture=p;const show=p>.335;const leave=p>.92;
 room.style.visibility=show?'visible':'hidden';room.style.pointerEvents=p>.80?'auto':'none';room.inert=p<.65;sky.inert=p>=.65;sky.classList.toggle('offstage',!active||leave);sky.style.visibility=leave?'hidden':'visible';
 if(!leave){const dx=W*.008*ox,dy=H*.01*oy;
 for(let k=0;k<floats.length;k++){const node=floats[k],pos=positions[k],dir=k%2===0?-1:1,shift=phase(.025+.015*k,.56,p);let x,y,z=1,r=0;
  if(k===0){x=fly*(W*.5-pos.x)+dx*(1-fly)*1.8;y=fly*(H*.5-pos.y)-Math.sin(Math.PI*fly)*H*.12+dy;r=-fly*18;z=lerp(1,Math.min(W*.78,H*1.27)/pos.w,fly)*(.998+phase(.4,.72,p)*1.16);node.style.zIndex=p>.06?6:3;node.style.opacity=String(1-phase(.33,.47,p))}
  else{x=shift*(pos.x-W/2)*1.18+dx*(k%3+1)*dir;y=shift*(pos.y-H/2)*1.8+dy*(1+k%2);r=shift*dir*93;z=1+shift*.24}
  node.style.transform=`translate3d(calc(-50% + ${x}px),calc(-50% + ${y}px),0) rotate(calc(var(--tilt) + ${r}deg)) scale(${z})`;
 }
 for(let k=0;k<dots.length;k++){
  const f=phase(.007+(k%6)*.019,.40+(k%4)*.034,p),dir=k<6?-1:1,base=k<6?2.5:9,side=(k-base)/3;let d=dots[k];
  d.style.transform=`translate3d(${(f*side*W*.54-dx*.8)}px,${(dir*f*(1.05-.12*Math.cos(k))*H*.79-dy*.68)}px,0) rotate(${f*(k%3-1)*64+ox*side*1.95}deg) scale(${1-f*.32})`;
 }
 const fade=phase(.013,.186,p);for(const item of [sticker,ribbon,nav,button]){item.style.opacity=String(1-fade);item.style.pointerEvents=fade>.84?'none':''}sticker.style.translate=`0 ${fade*H*.13}px`;ribbon.style.translate=`-50% ${fade*80}px`;for(const [i,s] of stamps.entries())s.style.transform=`translate3d(0,${(i?1:-1)*H*fly*.42}px,0) rotate(${(i?1:-1)*fly*34}deg) scale(${1+fly*.9})`;
 }
 if(show){const span=Math.min(W*.78,H*1.27),zoom=lerp(span*.73,Math.max(W*1.89,H*3.2),Math.pow(edge,1.39));const ww=zoom/W,hh=zoom*.602/H;
 if(p<.91){hole.setAttribute('d',rim.map(([x,y],i)=>(i===0?'M':i%3===1?'C':' ')+(.5+(x-.5)*ww).toFixed(5)+','+(.5+(y-.5)*hh).toFixed(5)).join('')+'Z');room.style.clipPath='url(#passage)'}else room.style.clipPath='none';
 view.style.transform=`scale(${1.18-.18*phase(.42,1,p)})`;let reveal=phase(.61,.925,p);intro.style.transform=`translateY(${(1-reveal)*74}px)`;intro.style.opacity=reveal;$('.further').style.opacity=reveal;
 }
}
function clearCover(){[room,sky,view,intro,...dots,...floats,sticker,nav,ribbon,button,...stamps,$('.further')].forEach(el=>{for(const prop of ['transform','translate','margin-top','opacity','visibility','pointer-events','clip-path','z-index'])el.style.removeProperty(prop)});sky.inert=room.inert=false;sky.classList.remove('offstage');for(const el of movers){if(!el.matches('svg'))el.style.transform=''}$$('.print img').forEach(n=>{n.style.scale='';n.style.translate=''})}
function labelMotion(){button.setAttribute('aria-pressed',String(still()));button.setAttribute('aria-label',still()?'Включить анимацию':'Приостановить анимацию')}
function enableStill(s){root.classList.toggle('still',s);labelMotion();clearCover();resize();if(s)restLine();else kick(-1,2.8)}
button.onclick=()=>{enableStill(!still());try{localStorage.ksMotion=still()?'off':'on'}catch{}};media.addEventListener('change',e=>enableStill(e.matches));labelMotion();
sky.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||still())return;tx=e.clientX/W*2-1;ty=e.clientY/H*2-1;schedule()},{passive:true});sky.addEventListener('pointerleave',()=>{tx=ty=0;schedule()});
const squash=(el,sign=1)=>{if(still()||!el.animate)return;el.animate([{scale:'1',rotate:'0deg'},{scale:'1.19 .73',rotate:`${sign*5}deg`,offset:.22},{scale:'.93 1.115',rotate:`${-sign*3}deg`,offset:.45},{scale:'1.04 .965',offset:.68},{scale:'1'}],{duration:630,easing:'ease-out'})};
let lastDot=-1;function bounce(e){if(still()||aperture>.1)return;const k=dots.findIndex(n=>{const r=n.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom});if(k===lastDot&&e.type==='pointermove')return;lastDot=k;if(k>=0)squash(dots[k],k%2===0?1:-1)}$('.signature').addEventListener('pointermove',bounce,{passive:true});$('.signature').addEventListener('pointerdown',bounce,{passive:true});

// The colour chip swaps a photographed texture only after decode. The fabric
// under a finger yields locally; an underdamped spring returns it to shape.
const sample=$('.pressable'),original=$('img',sample),canvas=$('canvas',sample),swatches=$$('.chips button'),ctx=canvas.getContext('2d'),colours=["Молочный","Бежевый","Карамельный","Графит","Розовый"];
const backgrounds=['#f2c1c4','#b5d8ea','#f4d797','#eac8dd','#cad9bc'];let request=0,pressure=0,sp=0,goal=0,xp=.5,yp=.5,pressFrame=0,stampTime=0,finger=null,selection=0;
swatches.forEach((sw,k)=>sw.addEventListener('click',async()=>{const ver=++request;const pic=new Image();pic.src=`img/tone${k}.webp`;try{await pic.decode()}catch{$('#tone').textContent='Не удалось загрузить цвет. Попробуйте ещё раз.';return}if(ver!==request)return;
 swatches.forEach((el,j)=>el.setAttribute('aria-pressed',String(j===k)));selection=k;canvas.hidden=true;original.style.opacity='';original.src=pic.src;$('.cloth').style.backgroundColor=backgrounds[k];$('#tone').textContent=colours[k];squash(sample,k%2===0?1:-1)
}));
function dent(t){pressFrame=0;const dt=clamp((t-stampTime)/16.67,.5,2.2);stampTime=t;
 if(still()||!ctx||!original.complete||original.naturalWidth===0){resetPress();return}
 for(let n=0;n<3;n++){sp+=(goal-pressure)*.083*dt;sp*=Math.pow(.809,dt);pressure+=sp*.333*dt}
 if(Math.abs(pressure-goal)<.002&&Math.abs(sp)<.002&&goal===0){resetPress();return}
 if(canvas.hidden){const w=Math.min(800,Math.round(sample.offsetWidth*Math.min(1.38,devicePixelRatio)));canvas.width=Math.floor(w*1.1);canvas.height=Math.floor(w*.602*1.16);canvas.hidden=false;original.style.opacity='0'}
 const w=canvas.width/1.1,h=canvas.height/1.16;ctx.clearRect(0,0,canvas.width,canvas.height);const cols=Math.min(Math.floor(w/3),170),unit=w/cols;
 for(let i=0;i<cols;i++){
  const a=i/cols,b=(i+1)/cols,dx=(a-xp)*6.8,lift=pressure*Math.exp(-dx*dx)*h*.21,fx=z=>z+pressure*(z-.5)*.052+pressure*(z-xp)*.117*Math.exp(-((z-xp)**2)*21);
  ctx.drawImage(original,a*original.naturalWidth,0,original.naturalWidth/cols,original.naturalHeight,w*(.05+fx(a)),h*.08+lift*(1-yp)+h*.03*pressure,w*(fx(b)-fx(a))+.73,h*(1-pressure*.04)-lift)
 }
 const px=(xp+.05)*w,py=(yp+.08)*h,g=ctx.createRadialGradient(px,py,0,px,py,w*.17);g.addColorStop(0,`rgba(49,20,22,${clamp(pressure)*.33})`);g.addColorStop(1,'rgba(70,15,20,0)');ctx.globalCompositeOperation='source-atop';ctx.fillStyle=g;ctx.fillRect(0,0,canvas.width,canvas.height);ctx.globalCompositeOperation='source-over';
 if(Math.abs(sp)>.001||Math.abs(pressure-goal)>.001)pressFrame=requestAnimationFrame(dent)
}
function resetPress(){canvas.hidden=true;original.style.opacity='';goal=sp=pressure=0;finger=null}
function deform(){if(!pressFrame&&!still())pressFrame=requestAnimationFrame(dent)}
function position(e){let r=sample.getBoundingClientRect();xp=clamp((e.clientX-r.left)/r.width,.04,.96);yp=clamp((e.clientY-r.top)/r.height,.13,.85);deform()}
function release(e){if(finger!==null&&e.pointerId===finger){goal=0;sp+=.095;finger=null;deform()}}
sample.onpointerdown=e=>{if(still()||finger!==null)return;finger=e.pointerId;sample.setPointerCapture(finger);goal=1;pressure=Math.max(.12,pressure);sp=.14;position(e)};sample.onpointermove=e=>{if(e.pointerId===finger)position(e)};sample.onpointerup=sample.onpointercancel=sample.onlostpointercapture=release;
sample.onkeydown=e=>{if([' ','Enter'].includes(e.key)&&!e.repeat){e.preventDefault();xp=.5;yp=.48;goal=1;deform()}};sample.onkeyup=sample.onblur=()=>{goal=0;deform()};
// One tightly packed atlas, no generated requests and no names sent to a server.
const mounts={"А":[[52.1,12.4]],"Б":[[53.3,11.4]],"В":[[53.3,11.0]],"Г":[[47.5,11.4]],"Д":[[52.1,10.0]],"Е":[[52.1,11.4]],"Ё":[[45.4,10.0]],"Ж":[[52.1,16.2]],"З":[[52.1,11.9]],"И":[[32.5,11.4],[66.2,12.4]],"Й":[[39.2,10.0],[58.8,10.0]],"К":[[64.6,11.9]],"Л":[[47.5,11.4]],"М":[[27.5,11.4],[71.2,11.9]],"Н":[[32.5,11.9],[64.2,12.4]],"О":[[52.1,11.4]],"П":[[52.1,11.4]],"Р":[[52.1,11.4]],"С":[[53.8,11.0]],"Т":[[52.1,11.0]],"У":[[32.1,11.4],[68.3,11.9]],"Ф":[[47.5,11.0]],"Х":[[34.2,11.4],[66.2,11.4]],"Ц":[[32.5,10.5],[60.0,10.5]],"Ч":[[35.4,11.9],[65.4,11.4]],"Ш":[[52.1,16.2]],"Щ":[[46.7,10.0]],"Ъ":[[42.9,11.9]],"Ы":[[25.4,12.4],[77.9,11.9]],"Ь":[[33.3,11.4]],"Э":[[47.1,11.4]],"Ю":[[55.4,15.7]],"Я":[[52.1,11.4]]};
const alphabet={"А":[0,0.713,0.1],"Б":[1,0.621,0.1],"В":[2,0.629,0.095],"Г":[3,0.537,0.1],"Д":[4,0.667,0.081],"Е":[5,0.537,0.1],"Ё":[6,0.442,0.086],"Ж":[7,0.842,0.143],"З":[8,0.562,0.095],"И":[9,0.646,0.1],"Й":[10,0.525,0.086],"К":[11,0.625,0.105],"Л":[12,0.688,0.095],"М":[13,0.754,0.1],"Н":[14,0.675,0.1],"О":[15,0.708,0.095],"П":[16,0.671,0.095],"Р":[17,0.613,0.095],"С":[18,0.604,0.095],"Т":[19,0.646,0.095],"У":[20,0.629,0.1],"Ф":[21,0.787,0.09],"Х":[22,0.604,0.095],"Ц":[23,0.642,0.086],"Ч":[24,0.629,0.1],"Ш":[25,0.846,0.143],"Щ":[26,0.863,0.081],"Ъ":[27,0.792,0.095],"Ы":[28,0.833,0.105],"Ь":[29,0.617,0.1],"Э":[30,0.613,0.1],"Ю":[31,0.854,0.138],"Я":[32,0.613,0.1]},line=$('.workshop'),string=$$('.string path'),hang=$('.hanging'),field=$('#yourname'),total=$('#count'),notice=$('#inputnote'),clear=$('.clear');
let items=[],lineVisible=false,sag=0,vel=0,rest=0,hold=null,stringParts=[],ropeBase=0;const namesHeight=()=>line.clientHeight;
function prepareLine(){ropeW=line.clientWidth;ropeH=line.clientHeight;const count=items.length;ropeBase=ropeH*.065;rest=ropeH*(count?.28:.16);sag=rest;
 const totalUnits=items.reduce((n,q)=>n+q.width+.046,0),size=Math.min(ropeH*.632,ropeW*.268,(ropeW*(W<700?.91:.745))/Math.max(totalUnits,1));let x=(ropeW-totalUnits*size)*.5;
 for(const i of items){i.size=size;i.x=x+size*(i.width+.046)*.5;i.el.style.width=size+'px';x+=size*(i.width+.046)}drawLine();
}
function drawLine(){const a=ropeW,b=ropeBase;let path=`M-7 ${b} Q${a*.5} ${b+sag*2} ${a+7} ${b}`;
 for(const one of string)one.setAttribute('d',path);
 for(const item of items){const u=(item.x+7)/(a+14),y=b+4*u*(1-u)*sag,an=Math.atan((4*sag*(1-2*u))/(a+14));item.y=y;
 item.el.style.transform=`translate3d(${item.x-item.size*.5}px,${y+item.size*.025}px,0) rotate(${item.a+an*.90}rad)`}
}
function kick(n=-1,amount=1){if(still())return;items.forEach((q,k)=>{q.v+=(n===-1?Math.sin(1.4+k*1.38):Math.exp(-Math.abs(n-k)*.95))*amount*.079});vel=amount*.68;schedule()}
function restLine(){hold=null;vel=0;sag=rest;for(const item of items){item.a=0;item.v=0}drawLine()}
function tickLine(ts,delta){let moving=false;const dt=clamp(delta/16.67,.16,2.15);if(!hold&&Math.abs(sag-rest)<.04&&Math.abs(vel)<.022&&!items.some(i=>Math.abs(i.v)>.00015||Math.abs(i.a)>.0009))return;
 for(let z=0;z<2;z++){
  let desired=rest+(hold?hold.pull:0);vel+=(desired-sag)*.032*dt;vel*=Math.pow(.918,dt);sag+=vel*dt*.5;
  for(let k=0;k<items.length;k++){const item=items[k],a=item.a,before=items[k-1]?.a||0,after=items[k+1]?.a||0;
   if(hold&&item===hold.item){item.v=(hold.alpha-a)*.49}else{item.v+=(-a*(.023+.003*Math.sin(k))+(before+after-2*a)*.0046+vel*(k%2?1:-1)*.00045)*dt;item.v*=Math.pow(.962,dt)}item.a=clamp(item.a+item.v*dt*.5,-1.19,1.19);
   if(Math.abs(item.v)>.00015||Math.abs(item.a)>.0009)moving=true
  }
 }
 if(!moving&&!hold&&Math.abs(sag-rest)<.04&&Math.abs(vel)<.022)restLine();else{drawLine();schedule()}
}
function nameUpdate(anim=true){const val=field.value.normalize('NFC').toLocaleUpperCase('ru').trim(),chs=val.replace(/[^А-ЯЁ]/gu,'');const n=chs.length,valid=(!val||/^[А-ЯЁ]+(?:[\s-]+[А-ЯЁ]+)*$/u.test(val))&&n<=14;notice.textContent=!valid?'До 14 русских букв. Можно поставить пробел или дефис.':'';
 field.setAttribute('aria-invalid',String(!valid));clear.hidden=!field.value;
 const end=n%10,word=n>10&&n<15?'букв':end===1?'буква':end>1&&end<5?'буквы':'букв';
 total.textContent=!valid?'Проверьте имя':!n?'Введите имя · 500 ₽ за букву':`${n} ${word} × 500 ₽ = ${(n*500).toLocaleString('ru-RU').replace(/^(\d)(\d{3})$/,'$1 $2')} ₽`;
 const old=items;items=[];hold=null;hang.replaceChildren();
 if(valid)for(const [k,ch] of [...chs].entries()){
  const [index,width,top]=alphabet[ch],el=document.createElement('i');el.className='felt';el.style.backgroundPosition=`${index%6*20}% ${Math.floor(index/6)*20}%`;for(const [x,y] of mounts[ch]){const t=document.createElement('b');t.className='tab';t.style.setProperty('--x',x+'%');t.style.setProperty('--h',(y+10)+'%');el.append(t)}const cell=document.createElement('b');cell.className='soft-letter';el.append(cell);
  const i={el,width,a:old[k]?.a||0,v:old[k]?.v||0};items.push(i);hang.appendChild(el);
  el.onpointerdown=e=>{if(still()||hold)return;hold={item:i,ptr:e.pointerId,sx:e.clientX,sy:e.clientY,alpha:i.a,pull:0};el.setPointerCapture(e.pointerId);e.stopPropagation();kick(k,.95)};
  el.onpointermove=e=>{if(!hold||hold.item!==i||hold.ptr!==e.pointerId)return;hold.alpha=clamp((hold.sx-e.clientX)/(i.size*.57),-1.16,1.16);hold.pull=clamp((e.clientY-hold.sy)*.4,-rest*.56,rest*.4);schedule()};
  el.onpointerenter=e=>{if(!hold&&e.pointerType==='mouse')kick(k,e.movementX>0?-.75:.75)};
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(hold?.ptr===e.pointerId){hold=null;kick(k,i.a>0?-.98:.98)}};
  if(anim&&!still()&&old[k]?.el.style.backgroundPosition!==el.style.backgroundPosition)el.animate([{scale:'.32',opacity:0},{scale:'1.16',opacity:1,offset:.59},{scale:'1'}],{duration:525,easing:'ease-out'})
 }
 prepareLine();if(anim&&n)kick(n-1,.98)
}
field.addEventListener('input',e=>{if(!e.isComposing)nameUpdate()});field.addEventListener('compositionend',()=>nameUpdate());field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();field.blur()}};clear.onclick=()=>{field.value='';nameUpdate();field.focus()};
const watchLine=new IntersectionObserver(([e])=>{lineVisible=e.isIntersecting;if(lineVisible){line.classList.add('warm');if(!still())kick(-1,1.15);else restLine()}else restLine()},{threshold:.1});watchLine.observe(line);

// A deep link opens exactly one album. The browser handles swipe, focus and Back.
const book=$('#detail'),slider=$('.reel'),countLabel=$('#counter'),zoomBtn=$('.zoom'),data=[["meter","Большое облако","100 × 60 см","6 000 ₽","Можно поставить у изголовья или положить вдоль спинки дивана. На выбор две формы: облако с высокой серединой и длинная волна. Другой размер обсудим отдельно.",29,"room2 work14 room1 room3 p05"],["cloud","Облачко","39 × 24 см","1 500 ₽","Одно поместится в кресле. В пару можно выбрать любые два оттенка.","21","p08 cloud31 hands4 cloud33 p04 p01 hands6 cloud34 p03 hands7 cloud32 cloud35 p02 hands5"],["fir","Ёлочки","Два размера","от 1 000 ₽","Большая и маленькая ёлочки. Можно взять одну или собрать пару в разных цветах.",24,"p13 cloud30 hands2 hands1 cloud28 p12 cloud29 hands3 p11"],["letter","Подушка-буква","Высота 20 см","2 000 ₽","Сошью любую букву. Ширина зависит от формы. Например, графитовая «М» на фото получилась 20 × 20 см.",32,"room5 work15 room4 p14 room6"],["line","Именная гирлянда","Высота букв 12 см","500 ₽ за букву","Буквы висят на петельках, джутовый шпагат уже в комплекте. Чтобы увидеть пример, соберите своё имя.",35,"room8 work16 room7 work17 room9"]],money=[["100 × 60 см|6 000 ₽"],["Одно облачко|1 500 ₽","Два облачка|2 790 ₽"],["Маленькая · 35 × 25 см|1 000 ₽","Большая · 47 × 34 см|1 700 ₽","Пара «Новогодний дуэт»|2 490 ₽"],["Одна буква|2 000 ₽"],["Одна буква|500 ₽"]],photos={"cloud28":[960,1280,[540,960]],"cloud29":[960,1280,[540,960]],"cloud30":[960,1280,[540,960]],"cloud31":[1280,757,[540,1280]],"cloud32":[1280,960,[540,1280]],"cloud33":[1280,960,[540,1280]],"cloud34":[1280,1242,[540,1280]],"cloud35":[1242,1280,[540,1242]],"hands1":[896,1200,[540,896]],"hands2":[768,833,[540,768]],"hands3":[896,1200,[540,896]],"hands4":[896,1200,[540,896]],"hands5":[896,1200,[540,896]],"hands6":[768,814,[540,768]],"hands7":[896,1200,[540,896]],"p01":[1536,1920,[540,940,1450]],"p02":[1536,1920,[540,1450]],"p03":[1536,1920,[540,1450]],"p04":[1536,1920,[540,940,1450]],"p05":[2304,1536,[850,2020]],"p08":[1536,1920,[540,940,1450]],"p11":[1536,1920,[540,1450]],"p12":[1536,1920,[540,1450]],"p13":[1536,1920,[540,940,1450]],"p14":[1536,1920,[540,940,1450]],"room1":[1728,2304,[540,940,1450]],"room2":[1728,2304,[540,940,1450]],"room3":[1728,2304,[540,940,1450]],"room4":[1728,2304,[540,940,1450]],"room5":[1728,2304,[540,1450]],"room6":[1728,2304,[540,1450]],"room7":[1728,2304,[540,1450]],"room8":[1728,2304,[540,940,1450]],"room9":[1728,2304,[540,1450]],"work14":[1280,960,[540,1280]],"work15":[960,1280,[540,960]],"work16":[1280,960,[540,1280]],"work17":[1280,960,[540,1280]]};
let target=null,index=0,slideFrame=0,opener=null,backY=null,zz=null,gesture=null;
const slideNo=()=>clamp(Math.round(slider.scrollLeft/Math.max(1,slider.clientWidth)),0,slider.children.length-1);
function positionSlide(n,animate=false){const size=slider.children.length;if(!size)return;n=(n%size+size)%size;if(zz)zoom(false);slider.scrollTo({left:n*slider.clientWidth,behavior:animate&&!still()?'smooth':'instant'});if(!animate)displayIndex(n);else loadFrame(n)}
function loadFrame(n){const fig=slider.children[n];if(!fig||fig.firstChild)return;const pic=new Image(),id=fig.dataset.file,[w,h,choices]=photos[id];pic.alt=fig.getAttribute('aria-label');pic.width=w;pic.height=h;pic.decoding='async';pic.sizes='(max-width:720px) 100vw, (min-width:1277px) 600px, 47vw';pic.srcset=choices.map(s=>`img/${id}-${s}.webp ${s}w`).join(', ');pic.src=`img/${id}-${choices[0]}.webp`;
 pic.onerror=()=>{if(!fig.isConnected)return;const link=document.createElement('a');link.href=target.href;link.textContent='Открыть альбом в Telegram ↗';link.target='_blank';link.rel='noopener';fig.replaceChildren(link)};fig.appendChild(pic)
}
function displayIndex(n){index=n;const key=slider.children[n].dataset.file;$('.authentic').textContent=/^(work|cloud)/.test(key)?'Фото мастерской':'Визуализация';countLabel.textContent=`${n+1} / ${slider.children.length}`;loadFrame(n);if(!navigator.connection?.saveData)[n-1,n+1].forEach(loadFrame)}
slider.addEventListener('scroll',()=>{if(slideFrame)return;slideFrame=requestAnimationFrame(()=>{slideFrame=0;if(book.open&&slideNo()!==index)displayIndex(slideNo())})},{passive:true});
$('.prev').onclick=()=>positionSlide(index-1,true);$('.next').onclick=()=>positionSlide(index+1,true);
function pan(x,y){if(!zz)return;let {im}=zz;if(!im.naturalWidth)return;const a=im.clientWidth,b=im.clientHeight,scale=Math.min(a/im.naturalWidth,b/im.naturalHeight);const mx=Math.max(0,(im.naturalWidth*scale*zz.mag-a)/2),my=Math.max(0,(im.naturalHeight*scale*zz.mag-b)/2);zz.x=clamp(x,-mx,mx);zz.y=clamp(y,-my,my);im.style.transform=`translate(${zz.x}px,${zz.y}px) scale(${zz.mag})`}
function zoom(on,anchor=null){const im=$('img',slider.children[index]);if(on&&(!im||!im.naturalWidth))return;if(zz){zz.im.style.transform='';zz=null}gesture=null;
 book.classList.toggle('enlarge',on);zoomBtn.setAttribute('aria-pressed',String(on));zoomBtn.setAttribute('aria-label',on?'Свернуть фото':'Увеличить фото');
 if(!on)return;const gains=photos[im.parentElement.dataset.file][2];im.sizes=gains[gains.length-1]+'px';book.scrollTop=0;zz={im,x:0,y:0,mag:2.3};const rect=im.getBoundingClientRect();const px=anchor?rect.left+rect.width/2-anchor.clientX:0,py=anchor?rect.top+rect.height/2-anchor.clientY:0;pan(px*1.27,py*1.27);
}
zoomBtn.onclick=()=>zoom(!zz);let moved=false;slider.onclick=e=>{if(e.target.tagName==='IMG'&&!moved)zoom(!zz,e)};
slider.onpointerdown=e=>{moved=false;if(!zz)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,dx:zz.x,dy:zz.y};zz.im.setPointerCapture(e.pointerId)};
slider.onpointermove=e=>{if(!gesture||!zz||gesture.id!==e.pointerId)return;let x=e.clientX-gesture.x,y=e.clientY-gesture.y;if(Math.abs(x)+Math.abs(y)>5)moved=true;pan(gesture.dx+x,gesture.dy+y)};
slider.onpointerup=slider.onpointercancel=()=>{gesture=null};
function showProduct(id,a){const k=data.findIndex(row=>row[0]===id);if(k<0)return;if(backY===null)backY=history.state?.fromY??scrollY;const model=data[k];if(zz)zoom(false);target=a||$(`[data-id="${id}"]`);const pics=model[6].split(' ');$('#title').textContent=model[1];$('#size').textContent=model[2];$('#copy').textContent=model[4];$('#make').hidden=id!=='line';
 $('#options').replaceChildren(...money[k].map(text=>{const [name,price]=text.split('|'),row=document.createElement('p'),val=document.createElement('b');val.textContent=price;row.append(name,val);return row}));
 slider.replaceChildren(...pics.map((n,i)=>{const fig=document.createElement('figure');fig.dataset.file=n;fig.setAttribute('aria-label',`${model[1]}. ${/^work|^cloud/.test(n)?'Фото из мастерской':'Интерьерная визуализация'}. Кадр ${i+1} из ${pics.length}`);return fig}));
 if(!book.open){book.showModal();$('.close').focus({preventScroll:true})}book.scrollTop=0;positionSlide(0);
}
function closeBook(){if(zz)zoom(false);if(history.state?.album){history.back()}else{history.replaceState(null,'',location.pathname+location.search);hideBook()}}
function hideBook(restore=true){
 if(!book.open)return;if(zz)zoom(false);const top=backY;backY=null;book.close();if(opener)opener.focus({preventScroll:true});opener=null;
 if(restore&&Number.isFinite(top)){
   const homeHash=location.hash,fix=()=>{if(!book.open&&location.hash===homeHash&&Math.abs(scrollY-top)>1)scrollTo({top,behavior:'instant'})};
   fix();requestAnimationFrame(()=>{fix();requestAnimationFrame(fix)})
 }
}
// A fresh fragment opens after fonts and sticky layout are ready. Back from a photo restores the exact product row, not any stale menu hash.
const entryHash=location.hash;
function toSection(hash,useAnimation=false){const item=document.getElementById(hash.slice(1));if(!item||!['#start','#letters','#collection','#album','#guide','#fabric'].includes(hash))return;
 const distance=Math.abs(item.getBoundingClientRect().top);
 const animate=useAnimation&&!still()&&distance<2.4*innerHeight;
 item.scrollIntoView({block:'start',behavior:animate?'smooth':'instant'});
 if(useAnimation&&!animate&&!still()&&item.matches('.names,.care')){
  const title=$('h2',item);
  title?.animate([{opacity:.45,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:430,easing:'cubic-bezier(.2,.75,.25,1)'})
 }
}
for(const anchor of $$('main a[href^="#"],.skip'))anchor.addEventListener('click',e=>{
 if(e.ctrlKey||e.shiftKey||e.metaKey||e.button!==0)return;
 const hash=anchor.hash;if(!document.getElementById(hash.slice(1)))return;
 e.preventDefault();setNav(false);if(location.hash!==hash)history.pushState({section:hash},'',hash);toSection(hash,true)
});
function route(){const match=location.hash.match(/^#photo-(meter|cloud|fir|letter|line)$/);if(match){if(!book.open||target?.dataset.id!==match[1])showProduct(match[1])}else hideBook()}
for(const a of $$('.product'))a.addEventListener('click',e=>{if(e.shiftKey||e.metaKey||e.ctrlKey||!book.showModal)return;e.preventDefault();opener=a;backY=scrollY;history.replaceState({...history.state,fromY:backY},'',location.href);history.pushState({album:true,fromY:backY},'',`#photo-${a.dataset.id}`);showProduct(a.dataset.id,a)});
book.oncancel=e=>{e.preventDefault();if(zz)zoom(false);else closeBook()};$('.close').onclick=closeBook;book.addEventListener('click',e=>{if(e.target===book)closeBook()});
book.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();positionSlide(index+(e.key==='ArrowRight'?1:-1),true)}});$('#make').onclick=e=>{e.preventDefault();if(zz)zoom(false);hideBook(false);history.replaceState(null,'','#letters');toSection('#letters',true)};
window.addEventListener('popstate',route);window.addEventListener('hashchange',route);
// No alphabet or full-size fabric is downloaded before a visitor approaches it.
const warm=new IntersectionObserver(events=>{for(const e of events){if(!e.isIntersecting)continue;const key=e.target;if(key===selv)zip.classList.add('warm');if(key===line)line.classList.add('warm');warm.unobserve(key)}},{rootMargin:'125% 0px'});warm.observe(selv);warm.observe(line);
const resizeWatch=new ResizeObserver(()=>{resize();if(book.open){if(zz)pan(zz.x,zz.y);else positionSlide(index)}});resizeWatch.observe(document.body);
addEventListener('resize',()=>{if(stage.clientWidth!==W||Math.abs(stage.clientHeight-H)>2)resize()},{passive:true});addEventListener('scroll',()=>{if(!menu.hidden)setNav(false);schedule()},{passive:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden){last=0;schedule()}});
addEventListener('pageshow',()=>{resize();route()});$('main').addEventListener('toggle',e=>{if(e.target.tagName==='DETAILS')resize()},true);
nameUpdate(false);resize();route();
let interacted=false;
for(const action of ['pointerdown','wheel','keydown','touchstart'])addEventListener(action,()=>{interacted=true},{once:true,passive:true});
document.fonts.ready.then(()=>{resize();if(!interacted&&entryHash===location.hash&&!book.open)toSection(entryHash)});

})();