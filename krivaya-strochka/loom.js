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
const activeOnly=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting)seen.add(e.target);else seen.delete(e.target)} lastY=-1;schedule()},{rootMargin:'18% 0px 18% 0px'});movers.filter(el=>el.matches('.sewing')).forEach(el=>activeOnly.observe(el));
// Composited, one-off paper lifts: never transform a dozen photographs on every scroll.
const published=new WeakSet(),lifts=new Set();
const previews=new IntersectionObserver(entries=>{
 for(const {target:el,isIntersecting,boundingClientRect:b} of entries){
  if(!isIntersecting||published.has(el))continue;published.add(el);previews.unobserve(el);
  if(still()||!el.animate||b.top<innerHeight*.43)continue;
  const side=(b.left+b.width/2)<innerWidth/2?-1:1;
  const card=el.matches('.piece,.paper'),pillow=el.matches('.sample-area'),end=el.matches('.endcloud');
  const home=pillow?'rotate(-3deg)':end?(el.classList.contains('other')?'rotate(-27deg)':'rotate(17deg)'):'none';
  const from=card?`perspective(1050px) translate3d(${side*6}vw,44px,0) rotateY(${-side*17}deg) rotate(${side*8}deg)`:pillow?'translate3d(0,29px,0) rotate(-18deg) scale(.89)':end?`translate3d(${side*26}%,28%,0) rotate(${side*-34}deg)`:'translate3d(0,24px,0)';
  const mv=el.animate([{transform:from},{transform:home}],{duration:card?865:690,easing:'cubic-bezier(.16,.86,.23,1)'});lifts.add(mv);mv.onfinish=mv.oncancel=()=>lifts.delete(mv);
 }
},{rootMargin:'0px 0px 3.5% 0px',threshold:0});
for(const n of movers)if(!n.matches('svg,.intro,.sewing'))previews.observe(n);
const stageIO=new IntersectionObserver(([e])=>{active=e.isIntersecting;sky.classList.toggle('offstage',!touchFlight&&(!active||aperture>.91));if(active)schedule()});stageIO.observe(stage);
const place=(node)=>{let x=0,y=0,p=node;while(p){x+=p.offsetLeft;y+=p.offsetTop;p=p.offsetParent}return {x,y,w:node.offsetWidth,h:node.offsetHeight}};
let positions=[],signArea,home={},pathRows=[];

// One texture per moving surface. Sleep when off screen, keep the DOM stills as a fallback.
function surface(el,fragment,parameters,lit=false) {
 const gl=el.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
 if(!gl)return null;
 function shader(kind,text){let s=gl.createShader(kind);gl.shaderSource(s,text);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);return null}return s}
 const vert=shader(gl.VERTEX_SHADER,lit?`attribute vec4 point;attribute float lum;varying highp float glow;varying highp vec2 uv;void main(){uv=point.zw;glow=lum;gl_Position=vec4(point.xy,0.,1.);}`:`attribute vec4 point; varying highp vec2 uv;void main(){uv=point.zw;gl_Position=vec4(point.xy,0.,1.);}`);
 const frag=shader(gl.FRAGMENT_SHADER,'precision highp float;varying highp vec2 uv;uniform sampler2D photo;'+fragment);
 if(!vert||!frag)return null;
 const program=gl.createProgram();gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program);gl.deleteShader(vert);gl.deleteShader(frag);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
 gl.useProgram(program);let data=gl.createBuffer(),tex=gl.createTexture();gl.bindBuffer(gl.ARRAY_BUFFER,data);const i=gl.getAttribLocation(program,'point');gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,lit?20:0,0);
 if(lit){const l=gl.getAttribLocation(program,'lum');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,1,gl.FLOAT,false,20,16)}
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
 for(const prop of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,prop,gl.CLAMP_TO_EDGE);
 for(const prop of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,prop,gl.LINEAR);
 const loc=parameters.map(x=>gl.getUniformLocation(program,x));gl.clearColor(0,0,0,0);
 return {gl,loc,upload(im){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im)},start(){gl.viewport(0,0,el.width,el.height);gl.clear(gl.COLOR_BUFFER_BIT)},strip(a,n){gl.bufferData(gl.ARRAY_BUFFER,a,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLE_STRIP,0,n)}};
}
const selv=$('.selvedge'),cloth=$('.cloth'),zip=$('.fastener'),zips=$$('.teeth',zip),folds=$$('.fold',zip),lock=$('.lock',zip),pendant=$('.pendant',zip),zone=$('#fabric'),track=$('.track',zip),finishes=$$('.zip-finish',zip),spool=new Image();
let gate={},softRail=null,binding=null,hotZip=false,gettingZip=false,zipTouch=null,zipAngle=0,zipV=0,zipClock=0,zipRaf=0;
const woven=`uniform float light;void main(){vec4 c=texture2D(photo,vec2(uv.x,fract(uv.y)));float metal=smoothstep(.615,.66,uv.x);float beam=exp(-pow(abs(gl_FragCoord.y-light)*.008,2.));c.rgb*=.96+beam*metal*.32;gl_FragColor=c;}`;
function startZip(){if(gettingZip||still())return;gettingZip=true;zip.classList.add('warm');
 const tab=$('.pendant img',lock),head=$('.crown',lock);head.src='img/studio/crown.webp';tab.src='img/studio/charm.webp';
 spool.onload=()=>{hotZip=true;zip.classList.add('bound');gate.old=-1;schedule()};spool.onerror=()=>{zip.classList.add('noTrack');gate.old=-1;schedule()};spool.src='img/studio/selvage.webp';
}
track.addEventListener('webglcontextlost',e=>{e.preventDefault();binding=null;hotZip=false;zip.classList.add('noTrack')});track.addEventListener('webglcontextrestored',()=>{hotZip=true;gate.old=-1;zip.classList.remove('noTrack');schedule()});
function showBinding(w,h,k,y){if(!hotZip)return;
 if(!binding&&!softRail){try{binding=surface(track,woven,['light']);if(binding){binding.upload(spool);const gl=binding.gl;gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}}catch{binding=null}
  if(!binding){softRail=track.getContext('2d');if(!softRail){hotZip=false;zip.classList.add('noTrack');return}}}
 const ratio=Math.min(devicePixelRatio||1,w<=720?1.65:2.5,Math.sqrt(3340000/(w*h)));let rw=Math.round(w*ratio),rh=Math.round(h*ratio);if(track.width!==rw||track.height!==rh){track.width=rw;track.height=rh}
 if(softRail){softRail.setTransform(1,0,0,1,0,0);softRail.clearRect(0,0,rw,rh);return}
 binding.start();binding.gl.uniform1f(binding.loc[0],(h-y+36*k)*ratio)
}
// The software renderer stamps the same photographed tape along its arclength.
function ribbon2D(ctx,path,dir,c,k){if(!ctx)return;let old=path[0];const r=track.width/gate.w,th=spool.naturalHeight,tw=spool.naturalWidth;
 for(let i=1;i<path.length;i++){
  const pt=path[i],dx=(pt[0]-old[0])*dir,dy=pt[1]-old[1],ds=pt[4]-old[4],a=dx/ds,b=dy/ds;
  const tex=((old[4]/k+(dir===1?6:0))%96)*th/96,pix=Math.max(1,ds/k*th/96);
  ctx.setTransform(b*dir*r,-a*dir*r,a*r,b*r,(c+old[0]*dir)*r,old[1]*r);
  let split=Math.min(th-tex,pix),d=ds*split/pix;
  ctx.drawImage(spool,0,tex,tw,split,-78*k,-.47,100*k,d+1.12);
  if(split<pix)ctx.drawImage(spool,0,0,tw,pix-split,-78*k,d-.33,100*k,ds-d+.93);
  old=pt;
 }
}
function swing(time){zipRaf=0;if(still()||zip.classList.contains('end')||document.hidden)return;const dt=clamp((time-zipClock)/1000,.004,.03);zipClock=time;
 const rest=zipTouch?clamp(zipTouch.bend,-28,28):-4;zipV+=((rest-zipAngle)*186-zipV*11)*dt;zipAngle+=zipV*dt;pendant.style.transform=`rotate(${zipAngle.toFixed(2)}deg)`;
 if(Math.abs(zipV)>.14||Math.abs(zipAngle-rest)>.02)zipRaf=requestAnimationFrame(swing)
}
function nudgeZip(amt){if(still())return;zipV=clamp(zipV+amt,-170,170);if(!zipRaf)zipRaf=requestAnimationFrame(swing)}
function mapGate(){
 const on=!still()&&window.CSS?.supports('overflow','clip')&&CSS.supports('clip-path','polygon(0 0, 100% 0, 100% 100%)')&&innerHeight>=482;
 selv.classList.toggle('running',on);const w=cloth.offsetWidth,h=cloth.offsetHeight,lip=Math.round((innerHeight-h)/2),trackTop=place(selv).y;
 selv.style.setProperty('--lip',lip+'px');selv.style.setProperty('--gate',h+'px');zone.style.height=h+'px';zone.style.scrollMarginTop=lip+'px';
 gate={w,h,lip,on,top:trackTop-lip,dist:Math.max(1,selv.offsetHeight-h),old:-1};zip.classList.remove('end');cloth.inert=false;zip.hidden=!on;$('.clothin').inert=false;
 if(on){if(selv.getBoundingClientRect().top<innerHeight*2.25)startZip();zipFrame(scrollY)}
}
function zipFrame(y){if(!gate.on)return;const {w,h,top,dist,old}=gate;
 const f=clamp((y-top+innerHeight*.265)/(dist+innerHeight*.25));if(f===old)return;gate.old=f;
 if(f>0&&f<.99&&!gettingZip)startZip();const done=f>=.968;zip.classList.toggle('end',done);zip.classList.toggle('entering',!done&&f>0);$('.clothin').inert=!done&&f<.765;if(done){if(!zipTouch)zipAngle=zipV=0;return}
 const c=w*.5,k=clamp(Math.min(w/860,h/615),.70,1.4),head=Math.max(h*.109,91*k)+h*(1.235*f+1.88*phase(.56,.978,f)),incline=(.38+.88*f+.34*phase(.56,.91,f))*(w/h),bend=Math.max(115*k,.105*h)*Math.max(.52,incline),spread=phase(.02,1,f);
 if(hotZip)showBinding(w,h,k,head);
 // Vertical last few teeth: ease the arclength into a fixed top stop under the binding.
  const lower=h+6,upper=17*k,turn=Math.min(64*k,h*.112),diff=(w<=720?6:5)*k,rows=Math.ceil((lower-upper)/diff);let length=0,prev=0;
 const seam=[];for(let j=0;j<=rows;j++){
  const yy=lower-(lower-upper)*j/rows,u=clamp((yy-upper-12*k)/turn);
   const bendY=yy<upper+12*k+turn?upper+12*k+turn*(.5+.5*u*u):yy;
   const t=Math.max(0,head-bendY),r=Math.hypot(t,bend),dx=incline*(r-bend),der=incline*t/r*u,theta=Math.atan(der),co=Math.cos(theta),si=Math.sin(theta);
  if(j)length+=Math.hypot(dx-prev,(lower-upper)/rows);prev=dx;seam.push([dx,yy,co,si,length]);
 }
 for(let idx=0;idx<2;idx++){
  const dir=idx?1:-1,end=idx?w:0;let a=0,pts=[`${end}px -9px`,`${end}px ${lower}px`];const verts=new Float32Array(seam.length*8);
  for(const [dx,yy,co,si,len] of seam){let x=c+dx*dir;
   pts.push(x.toFixed(2)+'px '+yy.toFixed(2)+'px');
   for(const v of [-78,22]){const q=v*k;verts[a++]=(x-dir*q*co)/w*2-1;verts[a++]=1-(yy-q*si)*2/h;verts[a++]=v<0?0:1;verts[a++]=(len/k+idx*6)/96}
  }
  const anchor=c+seam[seam.length-1][0]*dir;
   pts.push(`${anchor}px -5px`);
   finishes[idx].style.transform=`translate3d(${anchor}px,0,0) scale(${-dir*k},${k})`;
   zips[idx].style.clipPath=`polygon(${pts.join(',')})`;
  folds[idx].style.transform=`translate3d(${dir*(spread*11)}%,${-3*spread}%,0) rotate(${dir*spread*6}deg)`;
  if(binding&&hotZip)binding.strip(verts,seam.length*2);else if(softRail&&hotZip)ribbon2D(softRail,seam,dir,c,k);
 }
 lock.style.transform=`translate3d(${c}px,${head}px,0) scale(${k})`;if(old>=0)nudgeZip((old-f)*500);
}
function goZip(){if(!gate.on)return;scrollTo({top:gate.top+gate.dist,behavior:still()?'instant':'smooth'})}
lock.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')nudgeZip(135)});
lock.addEventListener('pointerdown',e=>{if(zipTouch||e.button!==0||still())return;dragged=false;zipTouch={ptr:e.pointerId,x:e.clientX,y:e.clientY,from:scrollY,bend:0,moved:false};lock.setPointerCapture(e.pointerId);nudgeZip(-80)});
lock.addEventListener('pointermove',e=>{if(e.pointerId!==zipTouch?.ptr)return;const d=e.clientY-zipTouch.y;zipTouch.bend=(zipTouch.x-e.clientX)*.66;if(Math.abs(d)>5)zipTouch.moved=true;if(zipTouch.moved)scrollTo({top:zipTouch.from+d*(gate.dist+innerHeight*.25)/(1.23*gate.h),behavior:'instant'});nudgeZip(0)});
let dragged=false;function unholdZip(e){if(!zipTouch||e.pointerId!==zipTouch.ptr)return;dragged=zipTouch.moved;const pull=e.clientY-zipTouch.y;zipTouch=null;nudgeZip(75);if(dragged&&e.type==='pointerup'&&(pull>42||gate.old>.60))goZip()}
lock.onpointercancel=lock.onlostpointercapture=lock.onpointerup=unholdZip;
lock.onclick=e=>{if(!dragged||!e.detail)goZip();dragged=false};
function resize(){mapGate();W=stage.clientWidth;H=stage.clientHeight;fitPlate();travel=Math.max(1,hero.offsetHeight-H);positions=floats.map(place);signArea=place(openingArt);home=place(hero);pathRows=[];
 for(const [id,el] of tipPaths.entries()){
 const {w,h,y}=place(el.parentNode),needle=$('.tip',el),thread=$('.stitches',el);const pts=w>720?(id===0?[[.04,-.02],[-.10,.32],[.59,.07],[.54,.41],[.51,.75],[.24,.31],[.57,.45],[1.12,.70],[.87,.84],[.49,1.04]]:[[.82,-.02],[.97,.11],[.14,.25],[.45,.43],[.78,.61],[.76,.22],[.44,.56],[.04,1],[.72,.79],[.9,1.1]]):(id===0?[[.84,-.02],[1.21,.28],[.73,.44],[.52,.43],[-.12,.39],[.19,.66],[.43,.53],[.96,.25],[1.32,.92],[.37,1.03]]:[[.84,-.04],[1.25,.31],[.64,.47],[.44,.53],[.03,.66],[-.06,.38],[.4,.5],[1.42,.81],[.81,.91],[.42,1.02]]);
 const full=pts.map(([x,z],i)=>(i===0?'M':i%3===1?'C':' ')+(x*w).toFixed(1)+','+(z*h).toFixed(1)).join('');thread.setAttribute('d',full);const len=thread.getTotalLength(),gap=7,steps=Math.round(len/(2*gap));
 const key='travel-'+id;let pen=$('.pen',el);if(!pen){const ns='http://www.w3.org/2000/svg';const mask=document.createElementNS(ns,'mask');mask.id=key;mask.setAttribute('maskUnits','userSpaceOnUse');pen=document.createElementNS(ns,'path');pen.setAttribute('class','pen');pen.setAttribute('stroke','white');pen.setAttribute('stroke-width','9');pen.setAttribute('fill','none');mask.append(pen);el.prepend(mask);thread.setAttribute('mask','url(#'+key+')')}
 pen.setAttribute('d',full);pen.setAttribute('stroke-dasharray',`${len} ${len+2}`);pathRows.push({el,thread,needle,len,pen,h,w,y,old:-1})
 }
 if(typeof prepareLine==='function')prepareLine();phoneLayout();aperture=-1;schedule();
}
function schedule(){if(!frame&&!document.hidden)frame=requestAnimationFrame(update)}
let lastY=-1;function update(ts){frame=0;const delta=Math.min(48,ts-(last||ts-16));last=ts;const y=scrollY;const vh=innerHeight,scrolled=y!==lastY||aperture===-1;lastY=y;zipFrame(y);const p=norm(0,travel,y-home.y);const frozen=still();if(scrolled)stage.classList.toggle('asleep',!frozen&&y>home.y+travel+H+40);const bias=1-Math.exp(-delta/100);ox=lerp(ox,tx,bias);oy=lerp(oy,ty,bias);
 if((active||p<1||aperture<1)&&(!frozen||aperture!==-2)){if(!frozen){drawCover(p)}else if(aperture!==-2){clearCover();aperture=-2}}
 for(const a of pathRows){if(!seen.has(a.el))continue;const track=frozen?1:phase(.06,.94,(y+vh-a.y)/(vh+a.h));if(track===a.old||(W<=720&&track>0&&track<1&&Math.abs(track-a.old)*a.len<1.5))continue;a.old=track;
  const distance=track*a.len,xy=a.thread.getPointAtLength(distance);
  const to=a.thread.getPointAtLength(Math.min(distance+3,a.len)),from=W<=720?xy:a.thread.getPointAtLength(Math.max(0,distance-3));
  const ang=Math.atan2(to.y-from.y,to.x-from.x)*180/Math.PI;
  a.needle.setAttribute('transform',`translate(${xy.x} ${xy.y}) rotate(${ang}) scale(${W>720?.81:.46})`);a.needle.style.visibility=(!frozen&&track>0&&track<.999)?'visible':'hidden';
  a.pen.style.strokeDashoffset=a.len-distance;
 }
 if(lineVisible&&!frozen)tickLine(ts,delta);if(p<1&&active&&!frozen&&(Math.abs(ox-tx)>.002||Math.abs(oy-ty)>.002))schedule()
}
// The same source box and outline drive the flight, lightbox and room.
const cuts={
 "wide": {
  "box": [
   676,
   397,
   1125,
   631,
   2304,
   1536
  ],
  "path": "M5,823 5,835 9,842 7,865 10,870 11,884 16,899 17,916 25,927 27,937 39,957 50,964 61,976 71,981 100,983 142,990 201,990 212,987 271,989 400,975 556,973 565,978 601,984 655,984 757,975 861,994 883,994 940,981 949,976 964,956 968,943 977,899 982,887 985,872 989,864 991,829 995,816 994,802 996,788 992,770 995,748 990,727 990,713 984,699 984,691 980,681 980,672 973,661 972,651 957,613 940,594 932,575 916,567 910,558 901,555 897,547 880,540 861,523 856,513 834,434 821,399 786,344 769,334 765,325 736,320 729,314 721,317 713,312 702,314 697,309 686,281 685,269 680,261 678,246 672,235 668,214 643,139 620,97 590,60 572,44 551,32 545,22 536,22 526,17 520,10 462,10 456,6 452,13 444,16 432,14 424,24 414,25 396,41 388,55 376,68 365,74 358,95 349,111 340,119 338,133 329,146 322,173 313,185 313,192 307,201 305,219 290,250 268,254 257,260 251,258 240,261 228,271 211,277 193,296 176,307 139,366 119,414 100,496 100,558 96,569 97,596 94,601 80,609 74,620 56,637 31,678 24,708 14,729 13,746 8,777 7,815Z"
 },
 "narrow": {
  "box": [
   438,
   1035,
   1132,
   770,
   1728,
   2304
  ],
  "path": "M4,821 6,851 9,861 18,882 22,886 31,901 34,919 55,951 88,979 100,981 114,988 126,990 144,987 147,990 155,990 159,987 198,982 226,974 234,968 241,970 252,969 274,957 285,958 313,953 330,953 338,948 355,944 376,932 392,929 412,913 431,910 449,901 461,897 473,897 504,887 547,884 584,890 608,887 630,888 650,886 671,877 705,873 722,864 732,864 745,857 784,847 793,842 807,842 834,848 867,848 912,842 928,832 967,791 979,764 984,747 986,732 992,716 996,682 996,645 990,614 980,570 966,531 927,474 906,461 895,445 890,447 867,434 858,423 852,421 846,410 844,397 833,378 807,313 785,283 776,273 764,266 754,255 746,255 727,243 715,243 688,232 673,216 663,199 646,162 635,148 626,127 599,87 589,75 578,70 566,56 538,36 522,29 511,17 502,17 483,9 458,10 437,5 428,13 413,14 407,19 391,21 375,31 368,39 360,43 352,53 339,62 317,94 299,131 269,219 263,229 246,245 230,247 200,257 191,266 177,273 155,303 138,322 121,349 108,387 103,412 101,417 98,447 95,453 97,465 94,475 94,483 97,497 95,512 98,521 97,535 99,549 95,562 95,575 93,590 87,599 81,617 76,625 70,629 64,640 52,651 45,666 34,675 32,690 13,726 12,738 9,749 10,757 5,769 5,805Z"
 }
};
const portrait=matchMedia('(max-aspect-ratio:9/10)'),edgeArt=$('.selvage-trace'),dotsEdge=$('.stamp-outline'),loopEdge=$('.loopstitch'),plate=$('picture',view);let camera={};
function fitPlate(){const n=portrait.matches,{box,path}=cuts[n?'narrow':'wide'],[x,y,w,h,iw,ih]=box;
 for(const s of [hole,...$$('path',dotsEdge)])s.setAttribute('d',path);
 const s=Math.max(W/iw,H/ih),cx=(W-iw*s)*(n?.71:.54)+(x+w/2)*s,cy=(H-ih*s)*(n?.56:.51)+(y+h/2)*s;
 if(!still()){plate.style.width=iw*s+'px';plate.style.height=ih*s+'px'}
 camera={n,srcX:(x+w/2)*s,srcY:(y+h/2)*s,cx,cy,fw:w*s,r:h/w,tilt:parseFloat(getComputedStyle(floats[0]).getPropertyValue('--tilt'))||0};
}
portrait.addEventListener('change',()=>{aperture=-1;requestAnimationFrame(resize)});
// One paper cut per size. Never rebuild an SVG clip or a dotted stroke during touch scroll.
const portable=matchMedia('(pointer:coarse), (max-width:720px)'), apron=$('.apron');
const inBrowser=CSS.supports('animation-timeline: view()')&&CSS.supports('animation-range: contain 0px contain 10px')&&CSS.supports('view-timeline: --scroll block');
let touchFlight=false,patternKey='',softAnimations=[],lastGate=-1;
function makeApron(){
 const {n,fw,cx,cy,r}=camera;
 const ctx=apron.getContext('2d');if(!ctx||!window.Path2D)return false;
 const ratio=Math.min(1.8,devicePixelRatio||1,Math.sqrt(1450000/(W*H)));
 apron.width=Math.ceil(W*ratio);apron.height=Math.ceil(H*ratio);ctx.setTransform(apron.width/W,0,0,apron.height/H,0,0);
 const paper=ctx.createLinearGradient(0,0,W*.45,H);
 const fabric=[['#d5d9c8','#f2f2e7','#dadbca'],['#e6d5ca','#f7eee6','#e4d0c6'],['#d1d8da','#eeede9','#d4d9d7']][sky.dataset.thread]||['#e6dccd','#f5f0e8','#e1d6c5'];
 fabric.forEach((c,i)=>paper.addColorStop(i*.5,c));
 ctx.fillStyle=paper;ctx.fillRect(0,0,W,H);
 const rim=new Path2D(cuts[n?'narrow':'wide'].path),s=fw/1000;
 ctx.translate(cx-fw/2,cy-fw*r/2);ctx.scale(s,s*r);
 ctx.globalCompositeOperation='destination-out';ctx.fillStyle='black';ctx.fill(rim);
 ctx.globalCompositeOperation='source-over';ctx.lineCap='round';ctx.lineJoin='round';
 ctx.lineWidth=4.3/s;ctx.strokeStyle='#fff9ec';ctx.stroke(rim);ctx.strokeStyle='#89735c';ctx.lineWidth=1.5/s;ctx.setLineDash([4/s,6/s]);ctx.stroke(rim);
 apron.style.transformOrigin=`${cx}px ${cy}px`;return true;
}
function phoneLayout(){
 const wanted=!still()&&portable.matches&&W>0&&H>0&&(inBrowser||typeof stage.getAnimations==='function');
 if(!wanted&&!touchFlight)return;
 if(!wanted){delete stage.dataset.exposure;hero.classList.remove('unroll','native-flight','docked');touchFlight=false;patternKey='';softAnimations=[];apron.width=apron.height=1;clearCover();fitPlate();return}
 const key=[W,H,travel,camera.n,...Object.values(positions[0])].join('/');
 if(key===patternKey&&touchFlight)return;
 if(!touchFlight){clearCover();fitPlate()}
 try{if(!makeApron())return}catch{hero.classList.remove('unroll','native-flight');touchFlight=false;patternKey='';return}
 touchFlight=true;patternKey=key;lastGate=-1;const {fw,cx,cy,srcX,srcY}=camera,from=positions[0];
 const set=(k,v)=>hero.style.setProperty('--'+k,v);
 set('run',`${travel}px`);set('arrive',`translate3d(calc(-50% + ${cx-from.x}px),calc(-50% + ${cy-from.y}px),0) rotate(0deg) scale(${fw/from.w})`);
 set('via',`translate3d(calc(-50% + ${(cx-from.x)*.62}px),calc(-50% + ${(cy-from.y)*.28}px),0) rotate(-3deg) scale(${lerp(1,fw/from.w,.47)})`);
 plate.style.transform=`translate3d(${cx-srcX}px,${cy-srcY}px,0)`;
 const far=Math.max(Math.max(cy,H-cy)/(fw*camera.r*.34),Math.max(cx,W-cx)/(.37*fw));
 set('wide',Math.max(2.8,far).toFixed(3));
 hero.classList.add('unroll');hero.classList.toggle('native-flight',inBrowser);
 // Older engines keep the same transform-only keyframes and use the scroller as a clock.
 softAnimations=inBrowser?[]:stage.getAnimations({subtree:true}).filter(a=>a.animationName?.startsWith('loom-'));
 for(const a of softAnimations)a.pause();
}
function phoneFlight(p){
 if(aperture===p)return;aperture=p;
 if(!inBrowser)for(const a of softAnimations)a.currentTime=1000*p;
 const gate=p<.205?0:p<.285?1:p<.49?2:p<.71?3:p<.965?4:5;
 if(lastGate===gate)return;
 lastGate=gate;
 if(inBrowser)hero.classList.toggle('docked',gate===5);
 if(sky.inert!==(gate>0))sky.inert=gate>0;
 if(room.inert!==(gate<4))room.inert=gate<4;
 const layer=gate<2?'sign':gate===2?'match':gate<5?'cut':'room';
 if(stage.dataset.exposure!==layer)stage.dataset.exposure=layer;
 if(gate!==0&&!menu.hidden)setNav(false);
}
portable.addEventListener('change',()=>requestAnimationFrame(resize));
function drawCover(p){if(touchFlight){phoneFlight(p);return}
 if(aperture===1&&p===1)return;
 const fly=phase(.012,.394,p),open=phase(.4,.914,p),dolly=phase(.405,.905,p),show=p>=.394,leave=p>=.914;
 aperture=p;const {n,cx,cy,fw,r:rh,tilt,srcX,srcY}=camera;
 const aim=n?Math.min(.916*W,.72*H/rh):Math.max(fw*1.1,Math.min(W*.86,H*.74/rh));
 const seat=n?phase(.416,.584,p):dolly,px=lerp(W*.5,cx,seat),py=lerp(H*.49,cy,seat),size=lerp(aim,fw,seat);
 room.style.visibility=show?'visible':'hidden';room.style.pointerEvents=p>.80?'auto':'none';room.inert=p<.73;sky.inert=p>=.42;sky.classList.toggle('offstage',!active||leave);sky.style.visibility=leave?'hidden':'visible';
 if(!leave){const dx=W*.008*ox,dy=H*.01*oy;sunPrint.style.transform=`translate3d(${-dx*1.5}px,${-dy}px,0) scale(${1+p*.13})`;sunPrint.style.opacity=String(.36*(1-phase(.12,.41,p)));
 for(let k=0;k<floats.length;k++){const node=floats[k],pos=positions[k],dir=k%2===0?-1:1,shift=phase(.022+.012*k,.515,p);let x,y,z=1,r=0;
  if(k===0){x=fly*(px-pos.x)+dx*(1-fly)*1.7;y=fly*(py-pos.y)-Math.sin(Math.PI*fly)*H*.135+dy*(1-fly);r=-fly*tilt-Math.sin(fly*Math.PI)*6;z=lerp(1,size/pos.w,fly);node.style.zIndex=p>.055?6:3;node.style.opacity=String(1-phase(.4,.458,p));node.classList.toggle('inflight',p>.025)}
  else{x=shift*(pos.x-W/2)*1.18+dx*(k%3+1)*dir;y=shift*(pos.y-H/2)*1.8+dy*(1+k%2);r=shift*dir*93;z=1+shift*.24}
  node.style.transform=`translate3d(calc(-50% + ${x}px),calc(-50% + ${y}px),0) rotate(calc(var(--tilt) + ${r}deg)) scale(${z})`;
 }
 for(let k=0;k<dots.length;k++){
  const f=phase(.007+(k%6)*.019,.40+(k%4)*.034,p),dir=k<6?-1:1,base=k<6?2.5:9,side=(k-base)/3;let d=dots[k];
  d.style.transform=`translate3d(${(f*side*W*.54-dx*.8)}px,${(dir*f*(1.05-.12*Math.cos(k))*H*.79-dy*.68)}px,0) rotate(${f*(k%3-1)*64+ox*side*1.95}deg) scale(${1-f*.32})`;
 }
 const fade=phase(.013,.186,p);for(const item of [sticker,ribbon,nav,button]){item.style.opacity=String(1-fade);item.style.pointerEvents=fade>.84?'none':''}sticker.style.translate=`0 ${fade*H*.13}px`;ribbon.style.translate=`-50% ${fade*80}px`;for(const [i,s] of stamps.entries()){s.style.opacity=String(1-phase(.135,.32,p));s.style.transform=`translate3d(0,${(i?1:-1)*H*fly*.42}px,0) rotate(${(i?1:-1)*fly*34}deg) scale(${1+fly*.9})`;}
 }
 if(show){
  const w=lerp(aim,Math.max(W*2.35,H*2.58/rh),open**1.36),h=w*rh,l=px-w/2,t=py-h/2;
  if(!leave){
   hole.setAttribute('transform',`matrix(${w/(1000*W)} 0 0 ${h/(1000*H)} ${l/W} ${t/H})`);room.style.clipPath='url(#passage)';
   dotsEdge.setAttribute('transform',`matrix(${w/1000} 0 0 ${h/1000} ${l} ${t})`);edgeArt.style.opacity=(1-phase(.54,.756,p))*phase(.393,.44,p);loopEdge.style.strokeDashoffset=String(220*open);
  }else{room.style.clipPath='none';edgeArt.style.opacity=0}
  const zoom=size/fw;plate.style.transform=`translate3d(${px-srcX*zoom}px,${py-srcY*zoom}px,0) scale(${zoom})`;view.style.setProperty('--contrast',phase(.51,.82,p));
  let reveal=phase(.645,.943,p);intro.style.transform=`translateY(${(1-reveal)*65}px)`;intro.style.opacity=reveal;$('.further').style.opacity=reveal;
 }else edgeArt.style.opacity=0;
}
function clearCover(){for(const m of lifts)m.cancel();sunPrint.removeAttribute('style');for(const k of ['width','height','transform'])plate.style.removeProperty(k);view.style.removeProperty('--contrast');floats[0].classList.remove('inflight');edgeArt.style.opacity=0;[room,sky,view,intro,...dots,...floats,sticker,nav,ribbon,button,...stamps,$('.further')].forEach(el=>{for(const prop of ['transform','translate','margin-top','opacity','visibility','pointer-events','clip-path','z-index'])el.style.removeProperty(prop)});sky.inert=room.inert=false;sky.classList.remove('offstage');for(const el of movers){if(!el.matches('svg'))el.style.transform=''}$$('.print img').forEach(n=>{n.style.scale='';n.style.translate=''})}
function labelMotion(){button.setAttribute('aria-pressed',String(still()));button.setAttribute('aria-label',still()?'Включить анимацию':'Приостановить анимацию')}
function enableStill(s){root.classList.toggle('still',s);labelMotion();clearCover();resetPress();resize();if(s){finishEntrance();stopLeaf();stopLens();stopPlane();restLine();waveMotions.forEach(a=>a.cancel());waveMotions.clear();items.forEach(i=>i.turn?.cancel());$$('.flight-heart',line).forEach(el=>el.remove())}else kick(-1,2.8)}
button.onclick=()=>{enableStill(!still());try{localStorage.ksMotion=still()?'off':'on'}catch{}};media.addEventListener('change',e=>enableStill(e.matches));labelMotion();
sky.addEventListener('pointermove',e=>{if(touchFlight||e.pointerType!=='mouse'||still())return;tx=e.clientX/W*2-1;ty=e.clientY/H*2-1;schedule()},{passive:true});sky.addEventListener('pointerleave',()=>{tx=ty=0;schedule()});
const squash=(el,sign=1)=>{if(still()||!el.animate)return;el.animate([{scale:'1',rotate:'0deg'},{scale:'1.19 .73',rotate:`${sign*5}deg`,offset:.22},{scale:'.93 1.115',rotate:`${-sign*3}deg`,offset:.45},{scale:'1.04 .965',offset:.68},{scale:'1'}],{duration:630,easing:'ease-out'})};
let lastDot=-1;function bounce(e){if(still()||aperture>.1||(e.type==='pointermove'&&e.pointerType!=='mouse'))return;const k=dots.findIndex(n=>{const r=n.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom});if(k===lastDot&&e.type==='pointermove')return;lastDot=k;if(k>=0)squash(dots[k],k%2===0?1:-1)}$('.signature').addEventListener('pointermove',bounce,{passive:true});$('.signature').addEventListener('pointerdown',bounce,{passive:true});

// The same source image is sampled at native device density both at rest and in motion.
// q is a local cloth coordinate. A moving thumb displaces the fibres towards the contact
// point. The outer roll, tiny creases and light across the lip follow that same point.
const sample=$('.pressable'),original=$('img',sample),canvas=$('canvas',sample),swatches=$$('.chips button'),colours=['Молочный','Бежевый','Карамельный','Графит','Розовый'];
const backgrounds=['#dbd6c7','#e6ded1','#e7dfd1','#d2d5cb','#e7dbd2'];
// A damped mattress: the local load travels through the top layer and pushes the
// filling into the surrounding cells. Both renderers sample the unmodified photo.
const nx=94,ny=60,stride=nx+1,points=stride*(ny+1),du=1.12/nx,dv=1.18/ny;
const loft=new Float32Array(points),speed=new Float32Array(points),load=new Float32Array(points),
 fabricUV=new Float32Array(points*3),triangles=new Float32Array((ny*(nx+1)*2+2*(ny-1))*5);
let volume=0,fillSpeed=0,pullX=0,pullY=0;
const thumb=`varying highp float glow;
void main(){
 if(min(uv.x,uv.y)<0. || max(uv.x,uv.y)>1.){gl_FragColor=vec4(0.);return;}
 vec4 c=texture2D(photo,uv);c.rgb=min(c.rgb*glow,vec3(c.a));gl_FragColor=c;
}`;
function shapeFilling(dt){
 const n=Math.ceil(dt/.006),step=dt/n;
 for(let k=0;k<n;k++){
  sp+=((goal-pressure)*(goal?680:395)-sp*(goal?41:26))*step;pressure+=sp*step;
  fillSpeed+=((pressure-volume)*275-fillSpeed*19)*step;volume+=fillSpeed*step;
 }
 const shear=1-Math.exp(-dt*21);
 pullX=lerp(pullX,clamp(xp-px,-.09,.09)*pressure,shear);pullY=lerp(pullY,clamp(yp-py,-.11,.11)*pressure,shear);
 // Slightly oval contact and two broad gathers on the bias, not concentric rings.
 for(let y=0,i=0;y<=ny;y++)for(let x=0;x<=nx;x++,i++){
  const u=x*du-.06,v=y*dv-.09,dx=u-px,dy=(v-py)*.60,
   a=dx+.19*dy,b=dy-.12*dx,d=a*a*1.32+b*b*.84;
  if(d>.23){load[i]=0;continue}
  const cap=Math.exp(-d*119),pocket=Math.exp(-d*28),roll=Math.exp(-d*11),
   folds=(Math.exp(-((a+.47*b)**2)*1360)+.72*Math.exp(-((b-.38*a)**2)*1800))*(pocket-cap);
  load[i]=-(.068*cap+.029*pocket+.033*folds)*pressure+.033*(roll-pocket)*volume;
 }
 let moving=0;
 for(let k=0;k<n;k++){
  for(let y=0,i=0;y<=ny;y++)for(let x=0;x<=nx;x++,i++){
   const z=loft[i],bend=x&&y&&x<nx&&y<ny?loft[i-1]+loft[i+1]+loft[i-stride]+loft[i+stride]-4*z:0;
   speed[i]+=((load[i]-z)*1690+bend*810-56*speed[i])*step;
  }
  for(let i=0;i<points;i++)loft[i]+=speed[i]*step;
 }
 for(let y=0,i=0;y<=ny;y++)for(let x=0;x<=nx;x++,i++){
  const u=x*du-.06,v=y*dv-.09,dx=u-px,dy=(v-py)*.60,d=dx*dx+dy*dy,
   z=loft[i],sx=(loft[x<nx?i+1:i]-loft[x?i-1:i])/(2*du),sy=(loft[y<ny?i+stride:i]-loft[y?i-stride:i])/(1.20*dv);
  moving=Math.max(moving,Math.abs(speed[i]),Math.abs(z-load[i])*.18);
  const puff=volume*Math.exp(-d*6.4),dent=-z*3.65,tug=Math.exp(-d*24),
   light=(.44*sx+.71*sy)/Math.sqrt(1+sx*sx+sy*sy),occlusion=Math.min(0,z)*1.49;
  // UVs are an inverse warp. The near edge folds inward; distant shoulders swell.
  fabricUV[3*i]=u+dx*dent-(u-.5)*(.037*volume+.068*puff)-pullX*tug*.62+.002*sx;
  fabricUV[3*i+1]=v+(v-py)*dent+(v-.75)*(.052*volume+.167*puff)-pullY*tug*.7-.021*puff-.024*z;
  fabricUV[3*i+2]=clamp(1+occlusion+light*(light>0?.38:.68)+z*.18,.42,1.22);
 }
 return moving>.0034||Math.abs(fillSpeed)>.015||Math.abs(volume-pressure)>.002||Math.abs(pullX)+Math.abs(pullY)>.00024;
}
function paintKnits(){
 let o=0;
 function vertex(x,y){const i=(y*stride+x)*3;
  triangles[o++]=x*2/nx-1;triangles[o++]=1-y*2/ny;triangles[o++]=fabricUV[i];triangles[o++]=fabricUV[i+1];triangles[o++]=fabricUV[i+2];
 }
 for(let y=0;y<ny;y++){
  if(y){vertex(nx,y);vertex(0,y)}
  for(let x=0;x<=nx;x++){vertex(x,y);vertex(x,y+1)}
 }
 thumbGPU.start();thumbGPU.strip(triangles,o/5);
}
let request=0,pressure=0,sp=0,goal=0,xp=.5,yp=.5,px=.5,py=.5,pressFrame=0,stampTime=0,finger=null,selection=0,thumbGPU=null,thumbCPU=null,uploaded='',pressKey=false;
let heldAt=0,canGPU=true,dyeMoving=null;
const colourSheets=new Map();
function clothURL(k){const w=innerWidth*(innerWidth<=720?.82:.5)*(devicePixelRatio||1);return `img/studio/lamb-${k}-${w>1100?'1920':'1120'}.webp`}
function prepareColour(k){const url=clothURL(k);if(!colourSheets.has(url)){
 const im=new Image();im.decoding='async';im.src=url;const ready=im.decode().then(()=>im).catch(err=>{colourSheets.delete(url);throw err});colourSheets.set(url,ready)}return colourSheets.get(url)}
async function recolour(k){const ver=++request;sample.setAttribute('aria-busy','true');let pic;
 try{pic=await prepareColour(k)}catch{if(ver===request){sample.removeAttribute('aria-busy');$('#tone').textContent='Цвет не загрузился. Нажмите ещё раз.'}return}
 if(ver!==request)return;sample.removeAttribute('aria-busy');selection=k;resetPress();uploaded='';
 swatches.forEach((s,i)=>s.setAttribute('aria-pressed',String(k===i)));
 original.srcset=`img/studio/lamb-${k}-1120.webp 1120w, img/studio/lamb-${k}-1920.webp 1920w`;original.src=pic.src;cloth.style.backgroundColor=backgrounds[k];$('#tone').textContent=colours[k];
 if(!still()){dyeMoving?.cancel();dyeMoving=original.animate([{scale:'.974 1.025',rotate:'-.7deg'},{scale:'1.015 .975',offset:.46},{scale:'1',rotate:'0deg'}],{duration:480,easing:'cubic-bezier(.24,.8,.34,1)'})}
}
swatches.forEach((s,i)=>{s.addEventListener('click',()=>recolour(i));s.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!navigator.connection?.saveData)prepareColour(i).catch(()=>{})})});
function createPainter(){if(!thumbGPU&&!thumbCPU){if(canGPU)try{thumbGPU=surface(canvas,thumb,[],true)}catch{canGPU=false}
  if(!thumbGPU){const ctx=canvas.getContext('2d');if(ctx)thumbCPU={ctx};else return false}}
 const v=original.currentSrc||original.src,ratio=Math.min(3,devicePixelRatio||1,(v.includes('-1920.')?1920:1120)/sample.offsetWidth,Math.sqrt((thumbGPU?1690000:356000)/(sample.offsetWidth*sample.offsetHeight)));
 const w=Math.round(sample.offsetWidth*ratio*1.12),h=Math.round(sample.offsetHeight*ratio*1.18);
 if(w<2||h<2)return false;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;uploaded=''}
 if(uploaded!==v){if(thumbGPU)thumbGPU.upload(original);else{const g=thumbCPU.ctx;g.clearRect(0,0,w,h);g.imageSmoothingQuality='high';g.drawImage(original,w*.06/1.12,h*.09/1.18,w/1.12,h/1.18);thumbCPU.base=g.getImageData(0,0,w,h);thumbCPU.dest=g.createImageData(w,h)}uploaded=v}
 return true;
}
// Rasterise the same spring lattice on browsers with no WebGL. Each scan line
// interpolates a small set of UV/illumination samples rather than recomputing the field.
function softDent(){
 const {ctx,base,dest}=thumbCPU,w=base.width,h=base.height,src=base.data,out=dest.data;
 const wx=w/1.12,hy=h/1.18,row=new Float32Array(stride*3),units=nx/w;
 for(let y=0;y<h;y++){
  const ry=(y+.5)*ny/h,j=Math.floor(ry),frac=ry-j,p=j*stride*3;
  for(let m=0;m<row.length;m++)row[m]=lerp(fabricUV[p+m],fabricUV[p+m+row.length],frac);
  for(let x=0,to=y*w*4;x<w;x++,to+=4){
   const rx=(x+.5)*units,q=Math.floor(rx),s=rx-q,k=q*3;
   const u=(lerp(row[k],row[k+3],s)+.06)*wx-.5,v=(lerp(row[k+1],row[k+4],s)+.09)*hy-.5,shade=lerp(row[k+2],row[k+5],s);
   if(u<0||u>=w-1||v<0||v>=h-1){out[to+3]=0;continue}
   const ix=u|0,iy=v|0,fx=u-ix,fy=v-iy,offset=(iy*w+ix)*4,bottom=offset+w*4;
   for(let n=0;n<4;n++)out[to+n]=(n===3?1:shade)*((src[offset+n]*(1-fx)+src[offset+n+4]*fx)*(1-fy)+(src[bottom+n]*(1-fx)+src[bottom+n+4]*fx)*fy);
  }
 }
 ctx.putImageData(dest,0,0);
}
function dent(t){
 pressFrame=0;if(still()||!original.complete||!original.naturalWidth||document.hidden){resetPress();return}
 const dt=stampTime?clamp((t-stampTime)*.001,.003,.06):.016;stampTime=t;
 const f=1-Math.exp(-dt*27);px=lerp(px,xp,f);py=lerp(py,yp,f);
 const settling=shapeFilling(dt);
 if(!goal&&!settling&&Math.abs(pressure)<.002&&Math.abs(sp)<.035){resetPress();return}
 if(canvas.hidden){if(!createPainter()){resetPress();return}dyeMoving?.cancel();canvas.hidden=false;original.style.opacity='0'}
 if(thumbGPU)paintKnits();else softDent();
 if(settling||Math.abs(sp)>.008||Math.abs(pressure-goal)>.001||Math.abs(px-xp)+Math.abs(py-yp)>.00016)pressFrame=requestAnimationFrame(dent);
}
function resetPress(){
 if(pressFrame)cancelAnimationFrame(pressFrame);pressFrame=0;canvas.hidden=true;original.style.opacity='';finger=null;
 pressure=sp=goal=stampTime=volume=fillSpeed=pullX=pullY=0;loft.fill(0);speed.fill(0);pressKey=false;sample.classList.remove('sunk');
}
function deform(){if(!pressFrame&&!still()){stampTime=0;pressFrame=requestAnimationFrame(dent)}}
function position(e){const r=sample.getBoundingClientRect(),m=getComputedStyle(sample.parentNode).transform,mat=m==='none'?null:new DOMMatrixReadOnly(m).inverse();
 let dx=e.clientX-r.left-r.width*.5,dy=e.clientY-r.top-r.height*.5;
 xp=clamp(.5+(mat?mat.a*dx+mat.c*dy:dx)/sample.offsetWidth,.038,.962);yp=clamp(.5+(mat?mat.b*dx+mat.d*dy:dy)/sample.offsetHeight,.068,.94);
 if(canvas.hidden||pressure<.022){px=xp;py=yp}}
function letGo(impulse){
 goal=0;sample.classList.remove('sunk');
 if(impulse&&performance.now()-heldAt<130)sp=Math.max(sp,30*Math.max(0,1-pressure));deform();
}
function release(e){if(finger===null||finger!==e.pointerId||e.target!==sample)return;finger=null;letGo(e.type==='pointerup')}
sample.addEventListener('pointerdown',e=>{if(still()||e.button!==0||finger!==null)return;finger=e.pointerId;sample.setPointerCapture(e.pointerId);heldAt=performance.now();goal=e.pointerType==='pen'?clamp(.54+e.pressure*.64,.55,1.15):1;sp=Math.max(sp,11);sample.classList.add('sunk');position(e);deform()});
sample.onpointermove=e=>{if(still())return;if(e.pointerId===finger){if(e.pointerType==='pen')goal=clamp(.54+e.pressure*.64,.55,1.15);position(e);deform()}else if(e.pointerType==='mouse'&&finger===null&&e.buttons===0&&!pressKey){position(e);goal=.052;deform()}};
sample.onpointerleave=()=>{if(finger===null&&!pressKey){goal=0;deform()}};
sample.onpointerup=sample.onpointercancel=sample.onlostpointercapture=release;
sample.onkeydown=e=>{if(!still()&&[' ','Enter'].includes(e.key)){e.preventDefault();if(e.repeat)return;pressKey=true;heldAt=performance.now();px=xp=.5;py=yp=.54;goal=1;sp=11;sample.classList.add('sunk');deform()}};sample.onkeyup=sample.onblur=e=>{if(pressKey){pressKey=false;letGo(e.type==='keyup')}};
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();resetPress();thumbGPU=null;uploaded='';canGPU=false});canvas.addEventListener('webglcontextrestored',()=>{canGPU=true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetPress()});
new IntersectionObserver(([e])=>{if(!e.isIntersecting&&finger===null&&!canvas.hidden)resetPress()}).observe(sample);
// No name or input string is posted to a server.
const sheetCoords={"М":[0,2,0,0],"У":[0,2,1,0],"С":[0,2,0,1],"Я":[0,2,1,1],"А":[1,4,0,0],"Б":[1,4,1,0],"В":[1,4,2,0],"Г":[1,4,3,0],"Д":[1,4,0,1],"Е":[1,4,1,1],"Ё":[1,4,2,1],"Ж":[1,4,3,1],"З":[1,4,0,2],"И":[1,4,1,2],"Й":[1,4,2,2],"К":[1,4,3,2],"Л":[1,4,0,3],"Н":[1,4,1,3],"О":[1,4,2,3],"П":[1,4,3,3],"Р":[2,4,0,0],"Т":[2,4,1,0],"Ф":[2,4,2,0],"Х":[2,4,3,0],"Ц":[2,4,0,1],"Ч":[2,4,1,1],"Ш":[2,4,2,1],"Щ":[2,4,3,1],"Ъ":[2,4,0,2],"Ы":[2,4,1,2],"Ь":[2,4,2,2],"Э":[2,4,3,2],"Ю":[2,4,0,3]};
const mounts={"А":[[52.1,12.4]],"Б":[[53.3,11.4]],"В":[[53.3,11.0]],"Г":[[47.5,11.4]],"Д":[[52.1,10.0]],"Е":[[52.1,11.4]],"Ё":[[45.4,10.0]],"Ж":[[52.1,16.2]],"З":[[52.1,11.9]],"И":[[32.5,11.4],[66.2,12.4]],"Й":[[39.2,10.0],[58.8,10.0]],"К":[[64.6,11.9]],"Л":[[47.5,11.4]],"М":[[27.5,11.4],[71.2,11.9]],"Н":[[32.5,11.9],[64.2,12.4]],"О":[[52.1,11.4]],"П":[[52.1,11.4]],"Р":[[52.1,11.4]],"С":[[53.8,11.0]],"Т":[[52.1,11.0]],"У":[[32.1,11.4],[68.3,11.9]],"Ф":[[47.5,11.0]],"Х":[[34.2,11.4],[66.2,11.4]],"Ц":[[32.5,10.5],[60.0,10.5]],"Ч":[[35.4,11.9],[65.4,11.4]],"Ш":[[52.1,16.2]],"Щ":[[46.7,10.0]],"Ъ":[[42.9,11.9]],"Ы":[[25.4,12.4],[77.9,11.9]],"Ь":[[33.3,11.4]],"Э":[[47.1,11.4]],"Ю":[[55.4,15.7]],"Я":[[52.1,11.4]]};
const alphabet={"А":[0,0.713,0.1],"Б":[1,0.621,0.1],"В":[2,0.629,0.095],"Г":[3,0.537,0.1],"Д":[4,0.667,0.081],"Е":[5,0.537,0.1],"Ё":[6,0.442,0.086],"Ж":[7,0.842,0.143],"З":[8,0.562,0.095],"И":[9,0.646,0.1],"Й":[10,0.525,0.086],"К":[11,0.625,0.105],"Л":[12,0.688,0.095],"М":[13,0.754,0.1],"Н":[14,0.675,0.1],"О":[15,0.708,0.095],"П":[16,0.671,0.095],"Р":[17,0.613,0.095],"С":[18,0.604,0.095],"Т":[19,0.646,0.095],"У":[20,0.629,0.1],"Ф":[21,0.787,0.09],"Х":[22,0.604,0.095],"Ц":[23,0.642,0.086],"Ч":[24,0.629,0.1],"Ш":[25,0.846,0.143],"Щ":[26,0.863,0.081],"Ъ":[27,0.792,0.095],"Ы":[28,0.833,0.105],"Ь":[29,0.617,0.1],"Э":[30,0.613,0.1],"Ю":[31,0.854,0.138],"Я":[32,0.613,0.1]},line=$('.workshop'),string=$$('.string path'),hang=$('.hanging'),field=$('#yourname'),total=$('#count'),notice=$('#inputnote'),clear=$('.clear');
let items=[],lineVisible=false,sag=0,vel=0,rest=0,hold=null,linePath='',ropeBase=0;const namesHeight=()=>line.clientHeight;
function prepareLine(){ropeW=line.clientWidth;ropeH=line.clientHeight;const count=items.length;ropeBase=ropeH*.065;rest=ropeH*(count?.28:.16);sag=rest;
 const totalUnits=items.reduce((n,q)=>n+q.width+.046,0),size=Math.min(ropeH*.632,ropeW*.268,(ropeW*(W<700?.91:.745))/Math.max(totalUnits,1));let x=(ropeW-totalUnits*size)*.5;
 for(const i of items){i.size=size;i.x=x+size*(i.width+.046)*.5;i.el.style.width=size+'px';x+=size*(i.width+.046)}drawLine();
}
function drawLine(){const a=ropeW,b=ropeBase;let path=`M-7 ${b} Q${a*.5} ${b+sag*2} ${a+7} ${b}`;
 if(linePath!==path){for(const one of string)one.setAttribute('d',path);linePath=path}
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
// Letters with the same spelling have independent colours.
const locationPick=$('#place'), together=$('#together'), toneLabel=$('#thread-colour'),
 dyeBox=$('.dyebox'), cardButton=$('#postcard'), samples=$('.scraps');
const threads=['#eddfcc','#c7a683','#b97139','#524f51','#eaa0ae'];
// The screen and the exported print use the same three plies of each fibre.
const yarnTints=[['#ae9c88','#eaddca','#fff7ec'],['#886343','#c7a280','#f2dbbc'],
 ['#71371d','#b76734','#e49f64'],['#24242a','#505055','#89888c'],['#944553','#da8a9c','#fac7cc']];
const trims={rope:1,tabs:2}, trimPicks=$$('[data-trim]',dyeBox);
let trimTarget='';
const showTrim=part=>{
 const shades=yarnTints[trims[part]];
 ['edge','body','glint'].forEach((name,i)=>line.style.setProperty(`--${part}-${name}`,shades[i]));
};
Object.keys(trims).forEach(showTrim);
for(const control of trimPicks)control.onclick=()=>{
 const part=control.dataset.trim;trimTarget=trimTarget===part?'':part;allLetters=false;updateChoices();
 if(trimTarget)kick(-1,part==='rope'?.44:.27);
};
const threadButtons=swatches.map((swatch,k)=>{
 const b=document.createElement('button');b.type='button';b.className='swatch';b.dataset.shade=k;
 b.style.setProperty('--r',[-5,3,-2,5,-4][k]+'deg');b.setAttribute('aria-label',colours[k]);
 b.append($('img',swatch).cloneNode());samples.append(b);b.onclick=()=>setYarn(k);return b;
});
// Tonal curves sampled from the five bouclé chips. The loop shadows and highlights
// are recoloured once on a texture change, never in the pendulum/scroll loop.
const knots=[0,78,143,185,221,252,255];
const dyelots=[
 [[26,22,20],[90,76,61],[157,141,123],[200,185,165],[234,222,199],[255,253,236],[255,255,246]],
 [[34,22,17],[87,60,41],[139,106,76],[180,148,116],[211,183,154],[246,223,194],[255,242,222]],
 [[34,19,10],[81,34,15],[137,66,29],[175,96,48],[211,135,78],[247,187,134],[255,215,167]],
 [[14,13,14],[32,29,30],[54,51,51],[78,74,75],[105,101,101],[151,148,148],[177,175,172]],
 [[42,21,28],[126,64,76],[189,103,120],[222,143,160],[247,178,192],[255,218,223],[255,237,237]]
].map(stops=>Array.from({length:256},(_,v)=>{
 const i=knots.findIndex((n,i)=>i&&n>=v);return stops[i-1].map((z,c)=>Math.round(lerp(z,stops[i][c],(v-knots[i-1])/(knots[i]-knots[i-1]))));
}));
const sheets=new Map(),loading=new Map();let hotLetters=false,chosen=0,allLetters=false,defaultShade=0,sequence=[],firstWord=true;
function textile(ch,tone,fullSize=false){
 const [id,n,gx,gy]=sheetCoords[ch], ix=alphabet[ch][0];const hi=sheets.has(id),im=sheets.get(hi?id:3);
 if(!im)return null;
 const grid=hi?n:6,sw=im.naturalWidth/grid,sh=im.naturalHeight/grid,
  sx=(hi?gx:ix%6)*sw,sy=(hi?gy:Math.floor(ix/6))*sh;
 const surface=document.createElement('canvas');surface.width=Math.min(sw,fullSize?sw:W<=720?312:504);surface.height=Math.round(sh*surface.width/sw);
 const c=surface.getContext('2d',{willReadFrequently:tone!==0});if(!c)return null;
 c.imageSmoothingQuality='high';c.drawImage(im,sx,sy,sw,sh,0,0,surface.width,surface.height);
 if(tone!==0){
  const bitmap=c.getImageData(0,0,surface.width,surface.height),d=bitmap.data,table=dyelots[tone];
  for(let a=0;a<d.length;a+=4){if(!d[a+3])continue;const col=table[(d[a]*54+d[a+1]*183+d[a+2]*19)>>8];d[a]=col[0];d[a+1]=col[1];d[a+2]=col[2]}
  c.putImageData(bitmap,0,0);
 }
 return surface;
}
function updateCloth(item,flip=false,wait=0){
 const {el,ch,shade,cell}=item;el.style.setProperty('--yarn',threads[shade]);
 const [id]=sheetCoords[ch],res=sheets.has(id)?id:3,stamp=`${ch}/${shade}/${res}`;
 if(cell.dataset.stamp===stamp)return;
 let print;try{print=textile(ch,shade)}catch{print=null}
 if(!print){el.classList.remove('dyed');cell.replaceChildren();return}
 cell.dataset.stamp=stamp;el.classList.add('dyed');cell.replaceChildren(print);
 if(flip&&!still()&&cell.animate){
  item.turn?.cancel();item.turn=cell.animate([{transform:'rotateY(-82deg) scale(.93,1.03)'},
   {transform:'rotateY(15deg) scale(1.1,.94)',offset:.42},{transform:'rotateY(-7deg) scale(.98,1.04)',offset:.72},
   {transform:'rotateY(0) scale(1)'}],{duration:480,delay:wait,easing:'cubic-bezier(.19,.65,.3,1)',fill:'backwards'});
 }
}
function fetchKnit(id){
 if(sheets.has(id))return Promise.resolve(sheets.get(id));if(loading.has(id))return loading.get(id);
 const img=new Image();img.decoding='async';img.src=`img/studio/knit-${id}.webp`;
 const pending=img.decode().catch(()=>{if(!img.naturalWidth)throw new Error('Ткань не загрузилась')}).then(()=>{
  sheets.set(id,img);for(const i of items)if(id===3||sheetCoords[i.ch][0]===id)updateCloth(i);return img;
 }).finally(()=>loading.delete(id));loading.set(id,pending);return pending;
}
function warmThread(){hotLetters=true;line.classList.add('warm');
 for(const id of new Set([3,...items.map(i=>sheetCoords[i.ch][0])]))fetchKnit(id).catch(()=>{});
}
addEventListener('online',()=>{if(hotLetters)warmThread()});
function updateChoices(){
 const active=items[chosen];dyeBox.hidden=!active;cardButton.hidden=!active;$('.rock').hidden=!active;
 if(!active)return;
 const partName=trimTarget==='rope'?'Шнур':trimTarget==='tabs'?'Петли':'';
 trimPicks.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.trim===trimTarget)));
 samples.setAttribute('aria-label',partName?partName+': цвет':'Цвет букле для гирлянды');
 const current=trimTarget?trims[trimTarget]:allLetters?items.every(i=>i.shade===items[0].shade)?items[0].shade:-1:active.shade;
 for(const [k,i] of items.entries()){
  const sel=!trimTarget&&!allLetters&&k===chosen;
  i.pick.setAttribute('aria-pressed',String(sel));
  const name=`${k+1}. ${i.ch}, ${colours[i.shade]}`;i.pick.setAttribute('aria-label',name);
  locationPick.options[k].textContent=name;
 }
 $('#which').textContent=`Буква «${active.ch}»${items.filter(i=>i.ch===active.ch).length>1?' · '+(chosen+1):''}`;
 locationPick.value=String(chosen);locationPick.parentElement.classList.toggle('chosen',!trimTarget&&!allLetters);
 together.setAttribute('aria-pressed',String(allLetters));
 threadButtons.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===current)));
 toneLabel.textContent=current===-1?'Разные цвета':(partName?partName+' · ':'')+colours[current];
}
function choose(k){if(!items[k])return;chosen=k;trimTarget='';allLetters=false;updateChoices();kick(k,.65)}
locationPick.onchange=()=>choose(Number(locationPick.value));
locationPick.addEventListener('click',()=>{if(trimTarget||allLetters)choose(chosen)});
together.onclick=()=>{trimTarget='';allLetters=!allLetters;updateChoices();if(allLetters)kick(-1,.82)};
function setYarn(shade){
 if(!items.length)return;
 if(trimTarget){
  trims[trimTarget]=shade;showTrim(trimTarget);updateChoices();kick(-1,.55);return;
 }
 if(allLetters)defaultShade=shade;
 warmThread();items.forEach((item,j)=>{if(!allLetters&&chosen!==j)return;
  item.shade=shade;sequence[j].shade=shade;updateCloth(item,true,allLetters?j*36:0);
 });updateChoices();kick(allLetters?-1:chosen,1.28);
}
// Keep both sides of an edit, not just slots at the same numeric index. Caret
// position disambiguates which А was inserted/deleted in a run of equal letters.
function editColours(chs){
 const letters=Array.from(chs);if(firstWord){firstWord=false;if(chs==='МУСЯ')return letters.map((ch,i)=>({ch,shade:i<2?3:4}))}
 const old=sequence,caret=field.value.slice(0,field.selectionStart??field.value.length).normalize('NFC').replace(/[^А-Яа-яЁё]/gu,'').length;
 let start=0,tail=0;while(start<Math.min(caret,old.length,letters.length)&&old[start].ch===letters[start])start++;
 while(tail<Math.min(old.length-start,letters.length-start)&&old[old.length-1-tail].ch===letters[letters.length-1-tail])tail++;
 const sameSize=letters.length===old.length;
 const draft=letters.map((ch,j)=>{
  if(j<start)return old[j];if(j>=letters.length-tail)return old[old.length-(letters.length-j)];
  return {ch,shade:sameSize&&start+tail>0?old[j].shade:defaultShade};
 });
 const keep=draft.indexOf(old[chosen]);chosen=keep>=0?keep:Math.max(0,Math.min(start,letters.length-1));
 return draft;
}
function nameUpdate(anim=true){
 const val=field.value.normalize('NFC').toLocaleUpperCase('ru').trim(),chs=val.replace(/[^А-ЯЁ]/gu,'');
 const n=chs.length,valid=(!val||/^[А-ЯЁ]+(?:[\s-]+[А-ЯЁ]+)*$/u.test(val))&&n<=14;
 notice.textContent=!valid?'До 14 русских букв. Можно поставить пробел или дефис.':'';
 field.setAttribute('aria-invalid',String(!valid));field.classList.toggle('long',val.length>=9);clear.hidden=!field.value;
 const word=n===1?'буква':n>1&&n<5?'буквы':'букв';
 total.textContent=!valid?'Проверьте имя':!n?'Введите имя · 500 ₽ за букву':`${n} ${word} × 500 ₽ = ${(n*500).toLocaleString('ru-RU').replace(/^(\d)(\d{3})$/,'$1 $2')} ₽`;
 const old=items;items=[];hold=null;hang.replaceChildren();locationPick.replaceChildren();
 if(valid){sequence=editColours(chs);if(!n){chosen=0;allLetters=false;trimTarget='';defaultShade=0}}
 if(valid)for(const [k,{ch,shade}] of sequence.entries()){
  const [,width]=alphabet[ch],el=document.createElement('i');el.className='felt';el.dataset.letter=ch;
  el.style.setProperty('--hit',`${(width+.046)*100}%`);
  for(const [x,y] of mounts[ch]){const t=document.createElement('b');t.setAttribute('aria-hidden','true');t.className='tab';t.style.setProperty('--x',x+'%');t.style.setProperty('--h',(y+10)+'%');el.append(t)}
  const cell=document.createElement('b');cell.setAttribute('aria-hidden','true');cell.className='soft-letter';cell.dataset.symbol=ch;el.append(cell);
  const pick=document.createElement('button');pick.className='pick';pick.type='button';el.append(pick);locationPick.add(new Option(ch,String(k)));
  const i={el,cell,pick,width,ch,shade,a:old[k]?.a||0,v:old[k]?.v||0};items.push(i);hang.append(el);updateCloth(i);
  let dragged=false;
  pick.onclick=e=>{if(!dragged||!e.detail)choose(k);dragged=false};
  pick.onpointerdown=e=>{dragged=false;if(still()||hold||e.button!==0)return;hold={item:i,ptr:e.pointerId,sx:e.clientX,sy:e.clientY,alpha:i.a,pull:0};pick.setPointerCapture(e.pointerId);kick(k,.63)};
  pick.onpointermove=e=>{if(!hold||hold.item!==i||hold.ptr!==e.pointerId)return;
   if(Math.hypot(hold.sx-e.clientX,hold.sy-e.clientY)>9)dragged=true;
   hold.alpha=clamp((hold.sx-e.clientX)/(i.size*.57),-1.16,1.16);hold.pull=clamp((e.clientY-hold.sy)*.4,-rest*.56,rest*.4);schedule()};
  pick.onpointerenter=e=>{if(!hold&&e.pointerType==='mouse')kick(k,e.movementX>0?-.48:.48)};
  pick.onpointerup=pick.onpointercancel=pick.onlostpointercapture=e=>{if(hold?.ptr===e.pointerId){hold=null;if(dragged)kick(k,i.a>0?-.98:.98)}};
  if(anim&&!still()&&old[k]?.ch!==ch)el.animate([{scale:'.32',opacity:0},{scale:'1.12',opacity:1,offset:.59},{scale:'1'}],{duration:475,easing:'ease-out'});
 }
 updateChoices();prepareLine();if(anim&&n&&valid)kick(n-1,.76);if(anim||hotLetters||lineVisible)warmThread();
}
field.addEventListener('input',e=>{if(!e.isComposing)nameUpdate()});field.addEventListener('compositionend',()=>nameUpdate());
field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();field.blur()}};clear.onclick=()=>{field.value='';nameUpdate();field.focus()};
field.addEventListener('focus',warmThread);
const watchLine=new IntersectionObserver(([e])=>{lineVisible=e.isIntersecting;line.classList.toggle('swinging',lineVisible);if(lineVisible){warmThread();if(!still())kick(-1,1.15);else restLine()}else restLine()},{threshold:.1});watchLine.observe(line);

// A deep link opens exactly one album. Native focus and history; the seam tracks horizontal drags.
const book=$('#detail'),slider=$('.reel'),countLabel=$('#counter'),zoomBtn=$('.zoom'),
 data=[
 [
  "meter",
  "Большое облако",
  "100 × 60 см",
  "6 000 ₽",
  "Можно поставить у изголовья или положить вдоль спинки дивана. На выбор две формы: облако с высокой серединой и длинная волна. Другой размер обсудим отдельно.",
  29,
  "room2 room1 room3 p05"
 ],
 [
  "cloud",
  "Облачко",
  "39 × 24 см",
  "1 500 ₽",
  "Одно поместится в кресле. В пару можно выбрать любые два оттенка.",
  "21",
  "p08 hands4 p04 p01 pinCloud p03 hands7 p02 hands5"
 ],
 [
  "fir",
  "Ёлочки",
  "Два размера",
  "от 1 000 ₽",
  "Большая и маленькая ёлочки. Можно взять одну или собрать пару в разных цветах.",
  24,
  "p13 pinFir hands1 p12 hands3 p11"
 ],
 [
  "letter",
  "Подушка-буква",
  "Высота 20 см",
  "2 000 ₽",
  "Сошью любую букву высотой 20 см. Ширина зависит от формы: например, у «М» она тоже 20 см.",
  32,
  "room5 room4 p14 room6"
 ],
 [
  "line",
  "Именная гирлянда",
  "Высота букв 12 см",
  "500 ₽ за букву",
  "Буквы висят на петельках. Джутовый шнур входит в комплект. Можно выбрать цвет для каждой буквы.",
  35,
  "room8 room7 room9"
 ]
],money=[["100 × 60 см|6 000 ₽"],["Одно облачко|1 500 ₽","Два облачка|2 790 ₽"],["Маленькая · 35 × 25 см|1 000 ₽","Большая · 47 × 34 см|1 700 ₽","Пара «Новогодний дуэт»|2 490 ₽"],["Одна буква|2 000 ₽"],["Одна буква|500 ₽"]],
 photos={"hands1":[896,1200,[540,896]],"pinFir":[1088,1342,[540,940,1088]],"hands3":[896,1200,[540,896]],"hands4":[896,1200,[540,896]],"hands5":[896,1200,[540,896]],"pinCloud":[1088,1202,[540,940,1088]],"hands7":[896,1200,[540,896]],"p01":[1536,1920,[540,940,1450]],"p02":[1536,1920,[540,1450]],"p03":[1536,1920,[540,1450]],"p04":[1536,1920,[540,940,1450]],"p05":[2304,1536,[850,2020]],"p08":[1536,1920,[540,940,1450]],"p11":[1536,1920,[540,1450]],"p12":[1536,1920,[540,1450]],"p13":[1536,1920,[540,940,1450]],"p14":[1536,1920,[540,940,1450]],"room1":[1728,2304,[540,940,1450]],"room2":[1728,2304,[540,940,1450]],"room3":[1728,2304,[540,940,1450]],"room4":[1728,2304,[540,940,1450]],"room5":[1728,2304,[540,1450]],"room6":[1728,2304,[540,1450]],"room7":[1728,2304,[540,1450]],"room8":[1728,2304,[540,940,1450]],"room9":[1728,2304,[540,1450]]};
let target=null,index=0,slideFrame=0,opener=null,backY=null,zz=null,gesture=null;
// Each cut is traced from the displayed product's alpha, in four clockwise arcs.
// Photographs are real downsamples; they only bridge decoding on slow connections.
const patternCuts={"tall":[182,270,203,257,227,248,249,237,266,218,277,194,286,168,295,142,306,117,319,93,335,70,353,51,372,35,394,22,418,13,443,8,468,9,494,15,517,24,539,37,560,52,579,69,598,88,614,110,629,133,642,157,655,182,669,205,686,226,708,239,732,247,755,257,774,272,789,288,801,305,811,323,819,343,828,362,836,381,844,401,854,419,868,432,885,443,901,454,916,466,930,480,944,496,955,514,966,533,974,552,980,572,985,592,990,613,993,633,995,655,995,676,994,698,990,719,985,739,979,759,972,778,961,796,948,811,934,825,916,837,892,844,863,848,834,847,806,845,778,848,752,856,726,864,699,872,672,878,644,885,616,888,586,889,557,888,528,887,500,890,472,896,446,903,420,913,396,925,371,936,346,946,319,953,291,958,263,963,236,970,209,977,182,983,155,988,128,988,101,982,77,969,57,952,43,932,33,911,24,890,14,870,7,848,4,825,4,801,5,777,8,754,13,732,21,710,31,689,41,669,53,650,67,633,80,614,89,593,95,571,97,548,97,524,95,501,95,478,96,454,99,431,103,408,109,386,116,364,125,343,137,323,151,304,166,286],"wide":[210,279,227,269,244,261,263,256,281,250,294,237,303,218,309,198,317,179,325,160,332,140,341,121,351,104,361,87,373,70,385,55,398,40,413,28,429,19,447,13,465,9,484,7,503,9,522,13,538,21,554,32,569,43,584,55,597,69,610,84,622,101,632,119,643,140,653,167,663,197,672,226,680,256,690,285,706,307,731,316,758,325,780,342,799,364,815,390,828,418,837,447,846,477,857,505,873,529,894,547,915,565,935,584,952,608,965,636,976,665,984,695,991,725,994,756,995,787,993,818,990,850,984,880,976,910,968,940,954,965,933,981,907,990,879,993,851,992,822,987,794,983,766,979,737,978,707,980,678,982,648,984,618,985,589,982,561,977,533,974,503,974,472,975,441,975,411,975,381,977,352,980,323,984,294,987,264,989,234,990,205,991,175,991,145,990,116,987,88,982,62,974,42,958,28,939,19,917,13,894,10,871,8,848,6,824,7,801,9,777,11,753,16,730,22,707,30,685,40,664,52,644,66,626,80,610,92,592,97,571,99,547,100,523,101,499,105,476,110,453,115,430,122,407,130,385,140,364,152,344,164,324,179,307,194,292],"cloud":[203,281,221,275,241,271,261,266,277,255,288,238,295,217,302,197,311,177,319,157,329,137,339,118,351,100,364,83,377,67,390,52,405,39,421,28,438,20,455,13,473,9,492,9,511,12,529,19,546,29,562,40,578,52,593,66,607,81,619,98,630,117,641,135,651,156,661,183,672,210,682,238,691,266,706,291,727,307,752,315,777,325,799,341,815,364,825,392,833,420,839,450,848,477,864,498,887,512,911,526,931,544,947,567,961,593,973,620,982,648,988,677,991,707,993,737,994,768,991,798,985,827,978,856,968,884,954,910,935,931,914,947,889,957,862,961,833,961,805,959,775,957,746,957,717,960,689,963,659,964,631,964,603,964,575,962,548,958,520,954,491,952,462,951,433,953,405,957,378,962,351,968,324,974,296,977,267,980,240,984,211,987,182,989,152,990,124,988,97,981,75,968,56,950,43,930,32,910,22,889,16,867,13,844,10,821,7,798,6,775,8,752,12,729,17,707,24,684,32,663,43,643,55,624,68,607,82,590,93,570,99,549,102,526,104,502,106,479,109,456,114,433,119,411,126,389,135,368,146,347,158,327,172,309,187,294],"fir":[336,232,349,216,360,201,371,186,381,170,389,154,398,138,407,122,416,105,424,89,435,74,445,58,456,43,469,29,485,18,503,10,522,7,540,10,557,19,571,30,583,44,592,60,602,75,612,91,620,107,629,124,638,140,647,155,657,171,666,187,677,203,687,218,701,234,717,257,733,281,750,305,770,328,790,350,810,371,826,394,828,419,809,438,782,449,766,462,777,481,799,501,822,521,846,540,870,558,890,579,900,605,891,629,868,644,845,653,842,668,860,688,884,706,907,725,930,745,952,765,971,789,984,814,987,841,975,864,949,877,917,880,884,881,849,881,815,882,780,882,745,882,711,884,684,893,674,916,672,946,661,972,635,985,602,990,567,993,533,994,498,993,464,993,429,993,395,989,364,980,343,960,336,930,327,902,304,884,273,876,239,873,204,872,170,874,136,876,102,878,69,876,39,868,18,850,11,825,20,799,37,776,58,756,80,737,102,719,125,700,150,683,165,667,155,654,132,643,117,623,119,598,133,575,153,555,176,537,200,518,223,498,242,478,245,459,225,447,204,431,198,407,207,383,226,361,246,342,267,322,287,301,304,278,320,254],"letter":[82,84,106,66,135,54,166,51,199,51,231,52,262,56,292,65,320,77,347,93,369,115,390,139,411,163,433,187,456,208,484,221,512,219,537,202,555,177,570,151,586,124,602,98,619,72,639,49,665,32,694,20,724,13,757,11,790,11,822,13,851,21,877,37,897,60,909,83,916,108,918,134,920,160,923,187,927,214,931,240,936,266,940,293,944,319,948,346,953,372,959,397,963,424,967,450,971,477,973,504,974,532,975,560,977,587,979,615,982,642,984,669,987,696,988,723,986,750,983,777,978,803,969,827,958,851,945,873,923,894,884,912,838,922,791,921,747,907,712,877,690,837,676,793,672,745,673,696,676,647,674,602,653,581,615,589,571,607,526,619,479,621,433,612,391,609,367,626,371,665,382,711,389,758,391,806,388,855,378,901,355,940,318,968,273,981,225,985,176,981,133,965,103,938,88,911,81,885,77,858,74,831,72,803,70,775,67,748,63,720,59,693,56,666,53,638,51,610,49,582,47,554,46,526,44,498,40,471,34,444,30,417,27,390,26,363,23,335,20,308,17,280,13,253,11,225,11,197,15,171,27,147,43,126,62,105]};
const contacts={"hands1":"UklGRm4CAABXRUJQVlA4IGICAABwEACdASpLAGQAPwFusFQrJaUjKTGseWAgCWcA0YBLgPxYC3g4Fh5rDTtC1Z+UJ04wRwd7Z2BsDeOvAxBLmLcARbgD90OUTV1Q7doW1mWKkbAjndO2J3IXbCXZ18OVZ/YoDs/y/38AySKTZf8bcjJdscZ38W/y4JXTSS9UGfbwv/hR+SghGid3kwF2AAD+7Gb/+wyaP60t6NAkbe/2GfNrzRXIpsY+PBrlbCD7ynIjaCpWmuiRiQaG+3G8yRyxDXFIjQu8J9jHxUq5l0eqRG9WiRRe962DcGycP8V2eDuc8thHsREuj5l6sA4Ue0UJtx/dhJOzbjCWke0GLivNcDsVRe8U77bss2fWFWEDWmoCxDtKeiGAWt85Yt0bgmp9ScZFMnsyRO12s4BOE8y+W27O6bvMN1yOJvKJUWZKWDfiXoxBZiZham8pSamZ7AiGT18/93AjZc9Q+FMkb+GC4QfteEKylhMNRcTgAInm0237RPQj2s9S3SNuSJ1fowhH8GqkZiYwvoCNed6H8+3/ffGTbjeg6pbPcpD8geY7zUIa/dypxJzStjFBJjk0KhkLmkJ0F7l4ZaEt5YZ0ZmZEjrdbwpS83vLHo4o8C8R+sjVw0GNaBkrLHTvRQAZXtPSVjs1QpCWsoAe93wN15U3GT8LhMlV8zdGEq8CSiOgH+tobx0vIKcN8zu2XPYH/XSoFYOZ8lFQ70Iwui8y4rByBK3wPuSLzDibaW8g9fQ5eZCSTQ3IYYgx3MdtHVoL74lrpHXPr03gfLVKMGOWaQ8BbL89nmv+/sJOM5tj/x83OX6ISKAAA","pinFir":"UklGRsYEAABXRUJQVlA4ILoEAAAwHACdASpRAGQAPwFssFCrJaSirDcLsWAgCWMAx+JQ33Yv8vstoawIkI4U/VepMHpX+xhaLa0PLQDHlYkuS4MJgd/wRFNleItYNGyA1I7gzVP6X0brstf1M8O0C0pLIvUohBOE8N23GCf6bRGj3+DL8BmCJPauIqtBhOd1UCd+MrgCWXxIM5zZ0xtNxpHBp7Ka8gdfGXnlgHeTZ5ZrpXPVY7B8+MCV3/L3M8D0Tla2voZbBfPLMK+ylearz5ZtgRphOE78GVJVhToR5GU3+MhK9E3yJ9a/Uv1U/NaWIDWDP1VoWVo2Tj4iEAAA+TzUmNbMf2zC4F+tDmgeeHXFapX4QgcsJjScoX6aQMhqI6/nI1iQ/FmPH0uoEfHPMnVrKAy7+Qsjeljr4lfVLngzQneJkDd8EFlmfTcsLuriIhPyFO7IGYbeCaMGVO4HjkjnxyaVoBe9xHE5ZrDJCQcHIhwTssj8nxw0/BZkshKeqpj5Pylk/VRtogYrRVjOifFl9Y1159jFLxYf8an7+rqa4Jpb45qw7nXi41vYxrqsQgLIxqZ4vPNekV9M62d7ujVp/A515F6ia4HkAQUZ+ScIsSEpI1eGyNMQCiTXzjko+qO5AiEMK3OnI7WZL91Wo/ejOVb1qZmqqU8OMRwP2Q4JEFhAWDvuGjpOQ//HpMDUGNWMHTB5+izAFxhXfgLkbGcn1L9OncVTdOHwjF/OTp59kIyF0Nz2AHI0dbuWfN4UlMaRQbAokCPTTzwOVhbC+F/EWkvta+TCDhI5G3XqItssj27tQWhzavNhvSEdp/mCeQTWWQ8mDIm2skXA042q+CvOuuor3dqCzNs5s/AK9paE0Lou+QzWRS5omdMo1U6IiHORJaNaVlEP2YB+xmj7wl3NDq7t+WA1AvhhgqDA4pZg5OMBulvsADJV8X9OsMz9LkqGCTDmUFRAl+s9mPO0UY9H8vdJsa2m7yWqhN3xZ2XkDFyjJqXVQ5c5zRuhvyKO+kcq4p/HAPScZJqfOEqgNsru3tNuz+VR8eXAGk852JTWlMjOu/F221hGg2ngAwt50cHi1Ud36HPyPOP4O6q53436ymKOkA8IN211fA3tiMswcEMV5MqA73bOSJ1ecdR2u5imqfG7mUDeKHBLvu5XoG3NpXThtdxJCqEDJWTm5PKeiAqH0hCkKtMpmURg5ODeTYHebVkGthclMfh4e+38JLqHDKFzgTolPz8BitDYl32TWra8dEihWsqO0nvLI17tAuR+iCqS7lMNgV5186xIuP8A+HU8ZqEcuSGsgJGnvMcxKJcX4gc9TkP3PBTyBrWY13cEr0FST79QigiE60VUMoGVjgGDXl8fv7Rn3sZ1wEMY11LhPn6MHpEcZuAJPFegJEdKW+GKh58LyM3sobUetdZk+rzoyoqiPAW5qxvq5iCsTacW80uTKM4cEBiLKnCAjFSyv3gAV0CDqEEZchWhmdU4VVYTY7ZCGBHbNDDg7xH08GYbBll3VWohEGH7gSiOswy8PVNCEaBxKoOBu5B6ozJ/eIACTwGIDWTc5O9WU00YlSWyAT0Wxbl25xp1MQYGIbVHH97BeASBYdLzpQID4bpWJQLABdnPwEAYgAAA","hands3":"UklGRuoBAABXRUJQVlA4IN4BAAAQEACdASpLAGQAPwFmqE8rKqipsVlKgWAgCWkA0yQ39VZnCq3Yws96VnscLwwt9fKFYJW3n/TWR3vdkPCFTTpMb/RDyq4sQHVN7kFYpzI60b28amG8i3FDyii3cS/0YtkZV/fDyhgbdz9DyboiSg6gZKM7P9g5yGHiyz/wamJc3bQWa9ZFg5myAAD+4kHLz6x1nys2FW/OzH7PhiIC0uBwOggexD2i1i3P54yX20Sh0uhmTwVnMdtG+DP/mP2mJIanhlwFk5hWAZqLyEVFwckZRx37JCFMG24v0MnKk3ngeYxcSHWjLrgGM1ZQ/70GV0+Bws3iG4CfWLd9Kq+y9P8/G+g3bRFSUtPU4AofxMZg0IxCfywEI83MRQrKJQcSXqP3zXFVAkKCoyHVUHNN73XzBUAaeNhx43wGOgW+Hb0TR69PXb9r6ioACiCtq1aPBGlMTy7D805Cj4ZxOrSdmeDUqOFsthPC3XqRzKExcKLjSXrAZWFH9CAWCUAYQi6XJ5kytaI8uO26NtoWWEaWsys7a9JMXode1WqIg1Z0EoXpGHvKvHwFRDx3RMBGZUyH88nHhGpoecF3betwNhMGekJ4FLsKnSZeqV16GaeREBSDthwjLDjtTHAXEg70AAAA","hands4":"UklGRmoCAABXRUJQVlA4IF4CAAAwEQCdASpLAGQAPwFusFMrJaQiqTTceWAgCWcAz6BLgQ7qD8r9po4cnvxhhuGZCNsNzg9eXdsT3RyOxo4GNNftASzC8o8HVvxfNF2kKI8QmwhWz/2LIVQIZ9BLjTkQuBb84mzUDR7Jd59zI3f/1bMvfqQLzGTQUvykl8FXwUW3XPl66JysCAY9kqShB9ti99hI4AD+7B1/+wyaP7WjTo5vV9DqIkbRL1mdtNWFnLPD6G4ahZrHkWInHKJ3+dq3Vnh9HVxgP+SEZZwcl3OEbTOsEW4cgjIqKsRQ9EZwrDwSqHHVcf3YSVf8JeFHSqj1sG+Jx3twpG+cVKiU5N9dcS8IduBx6dz0csybRFtYLTMfvJohvtTLhLUjuXULZwFoBR5b1RKefLrlMPT2cXLz47Emeb4Z/JcPitMLnOuV4XnavRhGCBMnMjdt7Q3+QmgAuWYkhWOf/ucCnb6WNXKDNaCMmdS6NG9wTmzuNkKWYbHpn+U034m583AXw2GOTgD/0TnQsajp4DGzs+mW5hnaeWlMgS3XjmolbF88rW6MyFHKV8Aa9GmMuJAzUVIIHMn5dJ+kp50JD/D6bAEJ1ooDskvlHLTAKmmJ7xE1LXG7AbZjnXsgFDmcM95ZpMyjL6mr89m5SGxddCPykKENITQj4SUobg3R3aKMLRG55wDjkBXWZWlv1LUg6/3wqwB104igP4WkYoq3X5k09Aq61zvWYqUjN+BmeVOhE/fHSiR420dWgvvj44GcVPn1mUtcdW8f/AWlLPsC48Qa7XEfQS17a7K/zyxeLOfgaH9gDuacAAA=","hands5":"UklGRvgBAABXRUJQVlA4IOwBAACwEACdASpLAGQAPwF0slErJyUjqTTcKWAgCWkA0qw9j/2VuXmY6p+Z515jIsC+SGmCOCVpnawk+5lDr5quTdzmpiiH+p+jiTzkW+m+C5SPvfqKaLFrtNQxCj1q51AftFmQqv0ZEwejBFGohJ54e/QkUrss5b5QXXghsPj/HaEqUguxD6xtef1IeQ7P0r1AAP7oVoGw8dNLTS07huZ0GdEJ4EPaB7anTp8sr6e7RCajYCkzvP8ocyE3bT7N+W35gckmzg7DkS2mrw4NuWyAkW6MmVV/KutMVnPzVkxRVSBQ5eQUC3J6kcKNEKgfMPejj+wDexbHXnovGkxkhwBg6yYtIs7ElL22Jzxusw5/w/7H68hu7PVxtZiSlPcXg1OUJKzBbf9aTAGXUzgot6JmQQotYShQanfaEb5NYg6aJrqrvbzdE4ZJOKIF3OzRbEAOWw97OQIpCqxR68rTc98uDxsONd10lG/gMcsY+zznzZD5r8AgbIMmXOc8FDlPnu5ysXngJJ30/yZRjNfXu5aCa0MUe9ooTqfg30n+uMgz0oFBukJXrqMV1p20niKxFAtaztyqfqXmGAcq60/A6uMUZL+vQF2uSHB8FHx3f8AQPnsd0gkcHpTmQEgiwui2pzQnluCWLyx2UF8LikP5AAA=","pinCloud":"UklGRiIEAABXRUJQVlA4IBYEAABQGQCdASpWAF8APwFurFErJiQirHW9EWAgCWVjPllyrja9UW7l5qkEaNhp3DCslxTABjxvmzedimjmGg7o7HJvK6F9sqpIIoJOwSJguxhdFGyXV3QR1hW1VXBCMf6jc67IiSvaHrfiBhddE3WZ/PYTstk9ubGV8QGDr94PyCeVDN4nGFj18w74Y5KACM3qaglMyHzX6162da/iw9ovze9Qd0u+sIdPQeUEjIaBvNiGHN8UN5MCdocVVrAzYuuP4BdWQSmJuAFDDOggYpW4JX6nHdIgAP5k0wraY2pST8+pWoWFj7pUrySxTrhyexQWN1UZ+XSbicnl9wTJbekdsXxXxKBlF0jAaZtuVjoUAvRS3f0PklFl/BgLMPMrEyeCsJc5MqndKfF68kohmerzGybTCjT6yXoZv6GTpZe+CSdRxihb8yphc6Xm9TaDxc/vgOhH18LR/kKvoPHSeDRlUWNdWNqmq5gByScUlyvYktDP6zNEAjVBFhJfY+NpJtzLVNGHYlVUR1h3iNhmB0h5RkCqERfLJ5MdLPnfwggOAL6BH7try/zGcRl6PraMSypusZYiIpsGSgxTe4dV7czI+ZCfUC1jr87L8IcHzkGdzFbpVpb/YE6CeIoc/Su0P3vbTkFlGwsjFYXAIVZxIhHWtMGygcqfh8Fj762TZPmb80b74mzlyVfVdDRU4z/JH2ypVn66m/MGG3aw4bkuQ3ZTXZpoTP2wFaaCkzia1ckA7GZfAaFGf59NHzqheTq5xEuvp9W2sYfj8hX8hRWCvbButyujHAfftL7U7uV44jojVpKhlL6CPa1g+DFnuWe6QGo2W849DsTYzd8/XY8D29F6OmnREque9ZtmuL+3uJyTDC6Y+TkFKy6lDt7RufTPQkVd//kUvnExxEn/QBbu+4b53g0Y0RiWb/JdGFgmPyC179RXmauVgRRR/HEXOJp+y5cdXuyYmmwa2nhCs82fo+y4sjySrTdAR4pY4Om4MsTz7a4jZIdxFth9bLIKPHefNzU4JxYpMDCL+HLRuz6OghxZuZ2AYw+KI5i/Ou7JRRq20mFTaf0GfugfNXkA47N7EZAd+XPuiR0s3He0gAiCvfzq2mmbTtk0dlr61W40efinQCmj4zlnwpNsnmFXfxtaIoKWhSvKnalANbBGB5prTNCBL38ccS1TQxPdEzQDmM4oWLzHDU9Fl3I3MCfZ5tqa2CXWraP2kGTNBNt1vog76gkeP0wiDh0nLnqeP5t6LSgu3q4TZTE7uWjrODZ+2W9X2AtRMK/e3QEcYhO1f3u9awHQJIsL/Buci/4mGl74nv2izXzb9QRK29zH31YZF0muoSd3vXERtXIJdUl7GLVeNkxPAH672O3AKas6RXPQzllWy0zElTcnlyeAAA==","hands7":"UklGRn4CAABXRUJQVlA4IHICAAAQFACdASpLAGQAPwF6r1GrKKQiqFVc6WAgCWcAzQxDpf0qF9znzIOVSZ1kL0A6nSFIp5GKRXDosddKsb4wf7d5ascDzU2kL7q6YgEcp0qbLB5xGlc6fhW2d/+1XHvr+feMzeIZSX7Do1MiHAw35AqOBiSB7VO+37dtPahIVFnHxMNc+oG6P6QRJ1XWMP5r5RI1+miKRHTMczYpShVkaLziUV4zLrkqeLXAAP7twe+Z5MuLuSDtmucbsFD2Y4FXAeOv7DAqwNwBsJsSEIytyznx17I0ZLl2mhwa0SdAi69TK8XBr87+IVgWQToacPKjKKAg7CQHgrIaMBBg7kls47zueaIDfHGlmYf4hFjk6I1kWd9MIlJAqNRybRsXs/MDAi+IkvXNPyXe5bi3qQk1b2u4z0nDg/jN0i4+H6y+INI3po7VHoM6tyaVvubxXPhkhJiijrSnDLHwyXsgWzmj3FKXVFPCedNVCo8tdXNk6znbLh/uKZ6vRWVhZdFI4f8amOtfP7k/ZfQztoD7fou9kYvvsRP7hFF2/4ExHuhggoFdkKQ3asxTI87FS4mAPrbzwN6pzxiZbxubL8PVrtCjCGd9dnLeJaeKOl57jHE8Nb/ooq3h3Kfb+OlVaMoGnQ0SdbJijMC/H6ge66hxpSYCIC3Z0F/Xb4nSV1QmVe37hsyliUdAirxU0oZUM0CZQChlspS41jB93iFzVcMmFHv7350tn4Jg+I0EWhVFTqA83iiKkDUYc5T6McLalaSyR2zbo95kMxLh8WDos5du3TvXjArUbnZfB4+GDXr68BrYlthjTGz9jmh6xBwoUWd3YNu3RoAAAA==","p01":"UklGRsABAABXRUJQVlA4ILQBAADQDQCdASpQAGQAPwFwr1ArJq6mrrMLWdAgCWcGcAz9AC3GEUhDSMs0tuaymCVuhbqbybVjWJralk0M4gJwWiL2ztUDyRKwHZb6e5yzxJz2Ypp7USteYb2KHbNRaf/9UpnsZ892p/5hHYDyfr4VQdpKgIUTLAcAAAD+1PpVWIsFAsl7/1jc2OFQWpYqagPti2EAKt2Gba5MQ7TYIaKUhOnXVpxnOE0BYIr4LJVrITJ+OAKGuFh62c3IsdBhDawG1jHhroyLC9Idbue+R9PY3F54b+Navn3XlUc0n54qk4QyaXtd37aJoOhSCUybyWyaQzEzukHqUdr5mPMhZcQERDD1nhDZ21uJZ7FqQquydqNAKjuRW4Zzrz2+rfllgYr7O1VnNyWxxJ/tnSGhEdZmIurq1V09r+mVFLI6GYsSY+WF9INCLYDoSbcDazhl+l5nnQ5jdnJeEdZoEGLtHyw6HEquq4YskXK+a3oGchRQ1Y5rrr6xewBqPlVgP+Fz23SQ8VHCEPebqOtcG3rZVmz97xx5zPz+T0VlMRKVA9W4dwM0GGxfxXpBVrNbhkjmXD2+aHA4AAAA","p02":"UklGRi4DAABXRUJQVlA4ICIDAABQFgCdASpQAGQAPwFurE+rJqQiLbRNmWAgCWUAzce4ICNxxi82CinWuwL9j0yTVUDft5IWgPUxerx8SCGyMJpOUmZTFwhqAxODmLN+HJsBmcug/XR+3TS9BSosknlB6tGmTldLeTofr3Ne/uvekO4IsSks3bCNeomd7djjTBZMJ4B4DjvX9FmPC218fEjSob7+sVqY76V6AGGcE6m4bp6u/sgsFL76Qe7bE3xSuZtA4akDr44WgnMSzNoAAP5X/jBlNNNemqgtIYURM1vQfFy52PbdYvZUjXGTDQlYM2NvdYasPUWLP4KMQQFSYXtX8eKbv+a2U4sPoGDNtGFJgJke0JDKhAHRi0f1yF6tns8NqbpQyF0ysSkhp+PmTKDZJz1DqsrX6u4bu6myFm3FijWDlEYmE7QZHsjq9aUtvfeuhFNF3q8jXuPCuKTCGTWMHOIkcX1bDIOYO2T5bPAi6oW1I5FWkMXTG9+zWSjR3qhlF86SmbOsI4qHzEwcMI6K0uy/MIPg9Yrd7EFn/G0X9rRTpxPSwaYR1Wam6xCUMXwsE4pwFBRGxY7Hr9FRNBXrdvUt1XDZEc9/R4WP0icRz0VXxDlZQYDs0eojlYtzNT1oEuCvVP2AZKiofAtSBaaKSg8JNWHzoW0DlmaiAnT2r30rP8Q7nkLNNkTDQ2oa72AcWhRn4UrsW7S+Ri9omeug4/IYtis3dO1GXSbyUgGUbl5KfDffeycFJrSOTDwCW4Mcjo1oagSISsikCchE3NjObYDUtsj/PkYHKcrJ+V/NdKeDAGr3WPqoHXsg3LvvcUoajmlWSQTXlgwjMF+cXIDWU7OzCO9W2draeQ43ufYuGUWR0MX2KYQJ7soNmgpHjFFrKu2zgwAoD8D3gTr4ImjrW2NxH0p2CGikSsixTgbXp9OJ2l/8qI1GxV/t4sAP0musbLBHkzR8VsZ+o0YwxsuzA91SVNjyxpfjc+sHLKrB1qJkN+F2NFDIhmPdBA4Spz8dMiEVdIZpmIAQca2kdgN2DQZcD0rasAEFoo5UQlxi/Qaa6zzBHoH4vcYYEtgTBRXjgAAA","p03":"UklGRgYCAABXRUJQVlA4IPoBAAAQEgCdASpQAGQAPv1sqk69JiQpsHY9K6AfiWdpRcAAYUQU+nz/w0b9qr1vj0KLZ2lfOX5GCZBbgRoV6CNMSfqhbnFoRGhlaCPMRLirWzYd0mJAsaG8rmb744SdueNn/gpNxPoO3SmADTPoNrHqk+aZ8t9/JbNBWxi/F75BwP6DI/xC5lj61vc6635TKrnrqnsNFV3eQmy+oAAA/vOCdBpijBd96Xgbo+yraXOV37U8j4YBRxoC8YFZH3IAocufA1gm5fsY3HFEtdVozYs4URXeiREXWciY7VsNCiFWx78sMr1Y9EA91FBGjQi4SNQwcv8ixLS/ePAGrFGWyplxm3x1OdEd7UAjTxAj9V6t2NZm3PV19cNm6QpM9XqKRNR/GECkRuRLtDJkDCrmNzVxJWXQq05Q2oBds6SJ+8bhBagj5vAFpmjbldznLAD4Ad0qjAWsRFQHFA4EeqFDkhmCEsia+QPcmt942dMN2adb5Id+XzjmT2BHRYiqaoz5SjbQvRJ/r+EC/U7yU4peu80lwbNWEWH3aFETMKhM5erLX4Af0t9QeaER6qmPjzXe7iUu+KTSdSpNChI8w5FG80eQYki7bm/jX4sv8/Upaz907JDmYDyBxpKNrvU8jAZKhbya5w0qByEEG0/JTCCFPcYovGB6tiFf7hS70gAAAA==","p04":"UklGRnACAABXRUJQVlA4IGQCAAAwEwCdASpQAGQAPwFysFGrJq8ip1YNmeAgCWUAy2hE0Ojem7KzbCF+wRMJWVyqepDwmSAN2nEzIMvPwa2ZeTKc0rOd5nSabC6hphI0+JmV1F7DoM/OM4nPKP5uayr1y6GSQCAd50y+tXqyuKu7ItyeyIN3CWPfHIB3km3AdNg0oZHG9QZMHjkJ9b7GijcN2XjTyq27ZnL1XcbdG4x4Xemf+YAA/tMM7vlJHv7Pl/GXWPukDlH5c09QYMAnjS9ZC85t0HQDTwn1r0KTHQpcYJo+gGQmZlwuA87Rp+BbKhrcUfJm3PC5B5MsuW41JbB/yX39j66ngPkSQDrpDEEwfx2zVEbNg4cSyLyDWPola2f1RGcwa7RI4t/d3/FxWgD8wVQS+HARuFJqWMDaYctuUFkbmU5mATnjH6ZwweNeXOQI4jekZ4DbAhUFggpH07FJozc46wMpGd2SAgd80/92Lw03RoGDTQBF7GaAESEXL3V0lHF4jNWvbCJv3/2n3/74/39Kh6EJnrS7X24EwaZrSqFMWYj3PhyrfPEZMC9xMFPfr0hP5MTUjOXL4QwCKTFIOFsOKCRBWuxiPtiGqNKf0U74kDNSec69dM1D/Yu05N+ZjojiXMKC//u/qLwVYv9ZxxJuxerKRZB+XAfB2+B6vvGiay6cKmLnwp6LPhRh9mGJC7UCMJKd3uM9BAU12Fc0ciLDZ7FHNSUNzD5vDW1En5BugJdjWzXFPUx51WB/Y2AC84PSin5Qk6Kww8U4hbBkdxUVx06eMqwNycUirKUhjVdDttUBA9aioU4wSod4TzBQvni4AAA=","p05":"UklGRs4BAABXRUJQVlA4IMIBAABwDwCdASpWADkAPvlmrU6qpaSprVTe2VAfCWcAz6AHDBld6M98fUmbTFeHVZ57NYyp3/9O5chlyF/36tK/0xfb4TRbEShE50qtzOyoSW1ZwrUww2NznK+OEzY42wo3kng2/n10+lPOfYrB1esGyTOtmAAYvX9atKtXHQOs2RS95z6V/kgA/udIRYBTF0Mteg5CDSTc5e9NmBOYSOmPtUShBgfiWDdxTpqADdeEeE5jXQd4moVUdm+5Y3JRNAWJp3bR+lFZPjq3PiYj0s2OXSSfVNB2isVbs28XosfQzxIX9s+tXPYKFAci8PyZobVPjfnK/loBYmAT8GBh3Ep7tCnKyukSyc7BPhunjDthJXaqYvWRNR1lu3Fpb96SC7QDI+RnXje87XzUuFIEiWCGFKWaJs2SnJqzmPRsJiIBdUu/5Se6B8/BgLcyHwg7puK+84lWtk+wHbDQNqWoj2ztn/CKZgME3Uhhw9JcmycTW1mlKSDngEbnw2+Lof2kvKv68r+aklk3wNIo0NyP8OJd13o2+tnB/cJxo60RaAb+a6PEGph/cMKpD1NGHvx4Q2p8om3+eUmAlEH+K/JQ3Qoo24cgAAA=","p08":"UklGRjgCAABXRUJQVlA4ICwCAACQEgCdASpQAGQAPvVqrE6qsKSmMzbbahAeiWUAxr7VUsgXcklcXQe64jj9atezrxE0xoZO5DHcEBuf7ifSgH1Wt4P376+IzHC78al6xFWn2ylECLNsdgVhmGvS7ieXdacNTbqwR9/KIMt5LOM8J8Dza5KLERvxtqlbByqU/haLrByEpmd2h+IrIXxonMUvZ3AzC9r2izpf5EcUrzAAAP7k2GTzetF4JsneYRkp+6TibmlmTB+f3qI6r2I/mAssfFFevwPWrC19E6h/BkV+EqdSTl+27qJbBVPzmozPBKHC79V1uRhHm1w5uB+K3AafIAsWL/Gr6gq7BW6E71E54DJHHLXCjx/C2AjSAL+IeFmFdnxSTRwTm0id0WoIORNVGB87jquJdYfTffwtFo/1DeLqFgxmU9Wh3cPdL8NpdFcgVC3b+3ju0Hp9HcUDAuEJNjWkFcFIYeUveZ0IEMDGAgr6O4IhYWAwZ+dOGOPm/CvmOZrbyHz0bkg+rFGr01W79UlGHvMotzcCR/1GBNnbxo4K5ezFDZcAtPVC4zQV1F0XavRufpP99wj6aMTNSPbDCBNyW2UtsAdcqXUkPLqU7jswKzDAidAskq/tBd+w16QpptvZSztJpXtM196zfsL2u2lQ/NVG/Yzsazyb1TouQkVN1GbHNWuzgki5ZdC0zSApBFDtXHdh8Z7Frj0DrTYfM+Bmh/r3N+PwgEilgBzPAurCkVE+Yjff2DYEgAAA","p11":"UklGRmoBAABXRUJQVlA4IF4BAADQDQCdASpQAGQAPwFurU8rJrKpsHcaWlAgCWcA0FQ8bblPfTdnXA5S4liHWOdX9HgX8V6oJtHLKDhcVW6E3OX3iigllAyKrxn8NrWU/dqI6WgG4NukB+yfdPYCIxXiAOFW5RH7iycfDp/MES+oPIdtdWEzgeblgAD+7bijmBdpc2U9IU1ad8GfoX7pfxmJyhMOMoYZGlZlzeCC2bH9cL1aLEcxyEnsGV1e6dBG4jsGsJ9MaDzYMtUBK0R+u48vScuHl8FPSMjyRRB7jQimpIgnocz8tYjsmtNzEgNnFjSetctzVA64spAky1R0dG1y/FneXEXPvnjwD0RA1BUSyt82OAG/j35l5Mt9Iq7JoNmfzBNeb7z3OZRVzLXZHJuL18/PU1eXKwM7R7pHRSidF+0biODGBdjCmuq7iOD3GCMHQGLSv7BmTqCA4OC0q3l8tNuu7ysoN61Ryea8yKMAAA==","p12":"UklGRggCAABXRUJQVlA4IPwBAACQEQCdASpQAGQAPwFusFIrK6SnqvFc2XAgCWcA0YBs91NImFKbRioVPPCEipqBHS06re7OgdugFAwpqMjGfznotmJ3jWCes2VIjRJAKNGWLffzabWeP6LLxhb1NLeurkLIeGzMKwlq5w2K7GnP0sPf3mqjInzvMdqH7mVFKu8zb+BfSh9sIF4iI2cuKxV/KxX67DSvhAD51qcGgrFj0NGn4cLUFEc8j9Ck2LZFor/bug13kQpTf+oc837fxP2V0l3PTKZhp9nI1LpSH+WiycB22g2QsTnD8sGnKZU9d1dfZrcjr4BPZlvovb+XnDdJiDfbWRLvwC60JaKAZEdJePU6agPeEmfRDVcvNWln2p5nc+QN/uDi02TgdlzlIbsVY5oq0Dp8IYl6K8bmQ+t3fOtRYEK5mCalqNOt0U9Hz117h7142AoQ0mZFwjegz6gvB7MSnDwln18Pas5nAmWmJTGFFmCmHMcXetsFZvlw+qEnuWmG6ibaWRk5/2HlVxRalb8ORrO1rIbZk9Je+m0eAfndEYBl7MhntuFzoPKOPLhx9wUG+NeC4n2DxdanPtEjKtR7Izq6ZoAyCc9k8QHj4AzsBVx8QsnavOnWdE0zKAxAFn0bNBkSB5seSyGM5uqLXmNXXdmxZYuzFxLsdGss9ZHqX2W0ZuLbhn+AAAAA","p13":"UklGRuQBAABXRUJQVlA4INgBAABwEQCdASpQAGQAPv1usU6rJq8prrMMMeAfiWcAz2QjM9p8SD9Fbkaqt5fb1YV96QRjSh+1a31qk3l/ibuhYuK51ruQsT7w8fZijxTvGtmNufIKJrMWyse31TIjg/yQZm2xaLWx9bWbBum4WnAaPXIMiWKOE8sLyU4TyDQJx5xMKi3pKrNqyaBMfeo9l/J3feEGLk/QAP7oVrpraRAAUdwBvyTHbuTrVUIDhxYdnXnbMjMc6/oOmzs/NvY04Us8GzZXm3/Xc5n8tnecfPITZLm553kX/6LKJSPt/B76UTYuJKU5w2doGqGWGOjU+SxBUNjzbYUtgDnQTjMX6932a5y9h4TobC+bL6vCkKUHSziD8Hgp/gw1yLmHRXuyDuOIt+obU3LMhgzccwT+t6bmpGiYWOdpXAVjQqotrnDDIJuxI7EOcEar3QtHcwf9M/TU0S8V+vSpwIyNq2ufj02ME/L0zN3jvPFjIClgF+KGHAdoFY1Idnjge6X0VbSPyfDNW6Xf/A2Gi1+tjHmCepPifFJs/JJbgk9FTkGPfTFyUpNorDEScGJozEGmHYCCv274LlxKKbU519Iy1cotjvQIV3D9AWrFJgXKhbpUeeIkSckG6wkt0gVL2gAA","p14":"UklGRmgBAABXRUJQVlA4IFwBAACQDQCdASpQAGQAPwF0r0+rJ6SjLNkrCWAgCWcAzcAq+PyTkGZOIp2V2/8tdEH7iAmbidki/dUI2cw7YvrFyJ8XQyCB5KXNuJJWgYzFl+S5oOcbeugi8nNMbAVgV3TbaGPpeiFf8gP9N7rFE6DKEWi7za93nAAA/t+HKv42l7NiNiMMhslweUOKZsQHBkUjyOHtMJUo8w/CpwyQaIOSj3WRrQynim8mOEQ/Yxv1IcqUw0fGeU90dlTKX1uwZWlfrVTlrdQsznqEp+/ch/JMcbsCXDnklYGBruhM/j9Dz53do8O1spLBN/CRIM1oNR22NVH3Pz2JTOSOA3eSIHjbUzK1ZCMfLHwaU3JWjJq/b3N0v8xAVIwYigDHTsIQdMR/Nzmqiop4cFQkvEwuy2To6lsMuj0KgdAcwoyebkIvtsabY2slizVd6ea5ylMMGkcgIXG1SHADwlviGt3AAAA=","room1":"UklGRpICAABXRUJQVlA4IIYCAAAQEwCdASpLAGQAPwFyrlIrJqQiqhRsqWAgCWc/Ew4jBoD6j9FSUHPSQMgfAItEgsOqPsh3mDoBxcVKvTbKxSBLyu9YVIR1++GPElf+DSalKoFbz7T0TwJH7OILhxQQM8CDxwg3fo4XkNfSV93helj/mLeKMedP2H/1uNamRqUTkOz/IMhxhNbpQEuiyJWh8Xqnm3AtMXRtExP+MxW50OWusAD+7ccEv6tH6uozXBWgzLuHQqvDKX/TbSj0iVCXoTND1gLTb0+y4PNIZc/E1BdpPzrEam4fL4cFVt6GzevtaTZ9AS9LvKut5asNx78piJXQ8aCuB7lwJV8h3mwkRaZuIhLJPGur3mbZPCj4ng8ohvzwDErfilHKr1mwdEuz3frUbg+hw7ikJbwplJSxaA3uVmWnshIRTWmz/I/yAfV7EpnsS0hC3wn1Nw2fCq9ne15qcE+jOnFGvmnko66OTUTkx0AeVyx+OehhkzZ6wrJN1yFVczvI2UjIOYtAr1ea5cxx8l2E+QPvvxJTLvIS0D4sP2ygoT9T2V/sv3T6+h9tAB1W7B4H22eL5ipSqyW7i0giTBaG5MzbxG3Y4XGxD2sB7BEErBaRGz8C0UX2SlGJB437Nz7Yh0vLYurAq/Woba+OOn1w6Gx2Q9kqPPRS3h5Xnj73dI/yX3609/ubLmgB14NPcSB7cDckpuJRLKSdzovuQmyMqvm9yuzUxNMac+yOYM+AGDM/A88iwC9TPzXhUlv32mfgyrxHj8TdAbEGzZaixAh5xomy7h5NFD6j0HjUE7E2AaFrRpeHNrGc9PFWgcTmQnJvT4xUjq/CA+f3T6Nf6H74D4Q7LCHgLSpiV/didKSoAAAA","room2":"UklGRh4CAABXRUJQVlA4IBICAADwEACdASpLAGQAPwFwsFCrJqUiqhXcqWAgCWkA0FePJX3OTc/OHhMZVLDaIt3AZBlGOUrSmqi9S9WMDLV/+AJhGVkgUO2DXCkHUSHHKEnjGn5GX4kuz/IUUxIZZr97347CjuYH7KwN7bqFAptVsbSu8y5BS1RtLFSFTIxj9q0eyTNnUK3zy5Dc6+b0c3EESmAA/u3UCClUjl54omNZ1fmllkJVB91zlUE17iDTJmFxsnkNHWwmKo/HGQTuuCNmR+UEAwm91ELFjyODXoAECBR7mdS33+vgHLY3xyLlFFb6HNvaGDxTHoMK+3pTXJufVYty9U7wYGLc99Psevm8zy0RngeBdqUplsTiw/5nzEVjfhgxAKvHgjIsjy3yNmCV7WgW3LRwSK+vV6Ah7aoYUF/LKQDG3R0mL/L5Kfqekj3WWf5pM26kkeUyPhY2XkwfkQmKpv5tTaXraRgtrcGiXuMaLc6vwdxEzuoluO5cJJ0O9MmSWGj3LLAbjDHfxzL00nejlgMBaCI4Is6IUlReAq1Hv+TG33T5yUpEdZK1GTFL43uVAOXONIdDRwc0kuTDTb//uNgmJNRj+WG/3qRyj0EBtBt3POERk7IkEXwEAxRbPAIKcT4k9miTZOzBE0v4finZoeVTz/gJOfLMEEQyujl+W8nPFxDk6XJa6FtdljG4/bC+6cdi1IfEsidP4G6074AAAA==","room3":"UklGRuoBAABXRUJQVlA4IN4BAAAwEQCdASpLAGQAPwF0slArJ6UxKvVb0iAgCWkA0JBBlHIT7hRNRm3tP0wfykyE22YC/4ODa4yvwgHxNxT7Ahb/Soskzm8luzazWV30qgc5bzwW3GqlNSDXRQqas2ZYf2MUvDu8n2qmwSbxo4uIDsB9oqoHoCO3mcSiXQQx7kmQPRCwUDsXaSq2n4UGoktUhaCEAAD+6FaBsPHPfc0QcNmxnW3FZAADtpr+C2aCF3i6q82erAQhFfpV5eDohl9e0r0hyKy5LU8xe5jF0Nwi4iEIioknwey5xDDgJCFdhAId1PmAMXVSwk8gusuMlnY5NcLHnMUzT5ilIpOtW8qw0ZHYiULaN+P1NCB2ZbS1gT8gjeS4AJqotPHfv8V1Ty1QPB2leWvAowVBpRQIoaGs7fxYNzJPrCa2yiSYebDV85x91UMYtKtvvU8wtnHzBOuRpL7sZKN7tmPbReaKaDfrylZxuzNw5dRTvj3C/aFwF4RhrRFRB3sX7yR+I4oL0evqpRVGiL/IewJbXY7oKQDtwFLiALG2uUEHC60DS/VanvaJG4xAc/f5Mb9jMRRSjVjYXuAHvSykDu7vlWFXEvIvJf4SQkM/nSRXpRIPsTLhmnYp6rC9ygbzBQD/j5aKAAAA","room4":"UklGRuYBAABXRUJQVlA4INoBAABQDgCdASpLAGQAPwFyslIrJqUjqhF8AWAgCWkA0fg97ch7MY1DiD75iT5f6hR9pb/ofTVPG/Acp/GGY3WTGm5K8bdThOE1VdXKcnkVqw3XEq1aKbGuilvQX8Xmu/KEO6mDcLw6gbbcKn36rS6Ehmhv/vGThNftvDaj2xAA/uhWgbDzRocfccLS6iRsjma2Xrs2oxQQCaFjbMtWUtLyzfBp37KyApXVyvynvrcgzpPEh0lnVsWe+TZu/WsCE2es5U92QTcNFu7YBbqMg0GbjBCwzh2tKLxUZ7WYlJx5YcM/G5aWw/D75L7EYvt32kbjpNuDWhQwzIR1Vk2sAWfrfhTCe0G6Q5Yr+3oHeGvpZdFBIegetWf0aEkCMTqXUW6QgSmWsIFDnvmMcvQasZoUY5Lbwazcmjr73bOFcr4/v/mFZUiArXOMvcRfBEyticgchdgMQnvvWNEtk2VrHtuDX37ijvizgYYX9QMtqKlXCGKA8Df0SR/zu7BFftWxBk9Bbietrp07ckFTATb9ygU+XTDenwhhGC+k1KJM6X3TOtLS2YjE95zXNTe043h93fbAbp73eUVlt1DkLfqqDh3VO8Onx8BHntlOm+4svlLwqZq9dGtwbWSI1k6byAA=","room5":"UklGRhwDAABXRUJQVlA4IBADAABwFQCdASpLAGQAPv1srU6rJiQpqvgOmWAfiWcAzB84coUTAQ5Ss7I5XFHurI20dgk3158XktobeBJYCHw8vcSmDqq+n7sr53n5RKEBII242Zn5smvNo/GBPZEDaJ3kiresya7tfIzovqVMcrcCMEAIoCZ2VzwMu1Xym6tlpX3xqay7nQ+q++fEfxdb6H5fOKoHe+jcrpd+95ekwWcucOcyZf6zVXnFi9gWROHj0j1aEFzBeAAA/vJnScRLrY/UZNZnfuCeROmcvc2QhxJtnMY8acXlKEXbUvSr4TFXMhX1N8TU/RG8tAedksSGXsQcphrQ0M3E/UeCPDRfQwiT6dlJv5cDtFofim/aRqvfg9pEpWSkF52yXewiff+8rQ0isBDid8m5qLzF2kPJhgbeHiPTIrOTGISrEPQw+6z693gr4wtu4Wu13NVkqp/5d2dhhgqJ+pwWiAPeQCgmnHN5HMAqpqTHuasumaGk4kroIz096CrztotPhEmcLcgfGxv7liTRBGXYU61WKZWGWIQ/fbzPu5S5Jpjz8W8wbCbaO19iL9BofaVAi/rVEOsIB3PalNPy/ulDt9onAgcJekytgi4wJqwr2EJQLRzF8mBX5jKN+9uaE/kia2jNKDicf+4GICYjHxxspiJ2lHzZ6ZBHBejttUjCWS3Qinvew66dM/K6HlMUvQrVrhQKiCRDAnmZ2iK2K+r89Ngp6QzLTZDZaDWARrtpiViCsr74AQ3I1J8D5qRcXX87dLZKyvQt0tv0GXalvoYlmv2PGhc2Gc6mqilzUfUeVcunqkbmGj8xjRt8oDrulMSHFPajZIYfsjIwX/UmOe54037qC7ZhGDtrUzyAX5QWBFaRwULu5pmfUl76vjsCvjxBriLhJMOEKRriJRSnVrTUD8sfC7bh84sLTeEFv6mO1yNpqSXaNNfhY6Fa0ofaCOL0z9aBQsp6eZpXPsnhgEHfG1d2q6jmjRBuzDMXogh7SRqhO9zhLOVohs9Q2tvKfJZFR/iIwnsHYIqcwBWWAMG5TwKCBMgUtYn8AAAA","room6":"UklGRpgCAABXRUJQVlA4IIwCAACwEwCdASpLAGQAPwFyrlErJyQiqTmdGWAgCWcAz2u2CixN5IGds+rz80/4DuOVe+cG0hr7SuA8IXpzebFWXXpHCqNgC6PkQSfvis/PXnHbvMBZt7XRdsYy/Rf9xr4/0Xx+l8B3mWWyJYzNjQ6T0Z0A3Mhh91IuxEdOqJGs+CVQoDenTKTM4NT5jNbWM+UmgiBsw3aSpGnZfSrksEmlhFi8Yi4TXhOAAP7tw12/4Fwb2EaS3DZVddxiXrP/4xAB7Fjkxf8twRd6zj/19FpvMwWCNV5auRcr++yVYH1PJkEiM6EINWwrzFrdoXdruPAjRX6x7SSFBPtavynaiZ8kMkcAP/3L5BuZS+ecYlHAUfCf0Pe+BEf9DEAQd0xG7k9TuBRxIZAuir4aryaFzYviLyssq0eEo6qGSjE/yjbhftMl+1G+blMDFgS2pRU1NQvxR3juD3N4ro/5zYnqwxSxAgSL/SEuOLUyQcgXdPB3Wd29n7KbYL0N56futeuWsCa9rgbKRikSBYIrQMZIKXqRIYCFQ5Xo32Dldb5LAELsCVBCtv1Rsc2nvy9bfjSVlQVqXK6uEbRXmPLFSG/R/JZV5bW2eCGjv+8VYY3M4iN8cow3vzsMZcURSQPJKn5rIO6sM48ugVOMaSqHCCvcfwC2INjXQu/Sd5rsB2UimbSs/G7Meg/ExGS7D1SnccZtSO06jjI+yujPcAz0SPKnEQ1GQdilq5p+1uTMYKs3z3AMvTkuETk5a7i4v0anxYvnvQ6pkIg4Cx090sDvVTc5dy+zGaGeIkNdC2vIAMMJbvJbbfH/syldWkgdkmSR6P4jrxjFPUgyWBc7/9JbHaKk8k+qUMf7ZbmsEr/9Kx0AAAAA","room7":"UklGRtACAABXRUJQVlA4IMQCAAAQFACdASpLAGQAPwFsrVArJaQtqhotqbAgCWczgAXjMhZymWtLamI6TPMOabztoyeDAHQRioh8Pvj3gXG03Enj9dmz15J6aOrQdKKuCZB0ANF0KnCDFXMBuYfMLwwfqcuXpZjvYr4nJ2bsPcY9FfycaoNMLdn10GRUURFX+KmjBdDFotle5GZmxY2S5TjpUy7xS4WfKX6T+vnpQCpoHlNZmoZgtTCtkeZAAP7wJ7eFUzg3yjMT3ACVfDl4d4ur//IoavikxgFYfNy6KRCnWTr9PfAA03oxjjqVIE7OnYzFJL8SQZpo8gJY0cQWiL1cLTrJQg9JIlSccIasnuOKrsWygTsjEOo7ViOObLMt5DdIMDKJNnBX/RH55LMQ9DTKBM1yFCeOzAK7vFEqkDpz8iCWp8U3eXwu/OAgEJZifyT3aStebshhjz41KF60DFWD39TEZsBSlhczgv9ap1gKvFCBSr/QreWBSkT0kaAJ+j/YQM8HyVXEV1kV3JLJFACSnnzn7tEdv22wWXZsJjvjFrcx0LwNLnNaCxVxhpsbx/adqgMkX8s386LzGJDWDkHM8S/5B4Ga2AXv9Bk1Xa0193xQBA/8GRFUIW6jb1tAiJAz+Jxi9qL8vKEtuN+lEq3hlDD3cKXGnd+RIRWAozOrkWqZfUmxv+rrqP4ozhRf9Mg0aWxzUO1wktElDebF0NHyiK7xgHfi86Hmf9peeWcwNoszwgaFDcdn9qLtYoGM23HRurAnLb4EbIpZAltJcbBXrhW520DlYA4PKXT39QkGur3Kr3q3jABVDco1giiCGtPqAGnjQ+QOiE9FtyUgl3gOdGczdPCKNS4W7ig5ATNz5AWAd1q2TJR6H1fA+gwcZz170eXVxV2paUm9f7GB0d+lWb+jG3KQBA+7dx2/AbaBLGlkbX5M3zTE0wcW6jMmUmeQ771cAAA=","room8":"UklGRowBAABXRUJQVlA4IIABAADwCwCdASpLAGQAPwGAtVUrKKSkItVbAWAgCWkA1UAtNizy0Amg/6PY8BLmUbn3dXC+Lp4Zsi0Cq/m/aC0gTNr+fVjHKJWobh3AgHBKVpf3+jAPeKwDEShgVGubrqR2Ot2ZOyQiAaUiAAD+5oYEVqYm2UL0SVkUlldRtg3UlMYuIYQAxS09GyES/B9E68eejR/OLqmlFQmaUrcMW0NtduOEAVx74Ynddw5Tdyst+OhSee5ydIJKS0rQaN8j9ih6n1g0wDxFztLP/ACS/MOWcbuYW+1egHkjMgSmXQSSV4it0596qikvTnkUxb/bwuVx9b4CIRkty/bUlsTXYK2JNJ1/irlGY0rOPS6j8WXdFkvA/O4A2IvKYGuKINLMVSgscihog4U+P5DE4vOzoS0xW92Emdw96MkH/wn9+Cq9IR1MtLv685Z3VCvuelpEJUptiv9SQEsHKPInyueT/EYIS3R+7QBZq2J4hiM29EuQvO8GTMhOEO4mklmr2ZIrfPTgAAA=","room9":"UklGRhQCAABXRUJQVlA4IAgCAABQEACdASpLAGQAPwF0sVGrJyUiqTZr0WAgCWkA0fg5rfWjHKo2grW+0+XgfsIesna8WDdlq36xBvXruxd1YVHfjMi/PyuOtJ/vVngNI81PKCsQphQrxEO6hfDsKnFyk/OqKfFmDzSyGtKNJvSfV36xIR4fz7J92pP+In5sb62uBqY9MdLH7X+jgLWAAP7oVoGw80Znu2VLqJGyEZuz//O9Yw/0tWnVdUSRqeTiVtGir90FhydypAy1LH2+Lh3MthHAgdMkXzzkVlEbWvWqOS34sRZ/6B3M6Y0AUApp5NbJJDwCc+7hmErlS6oG29XWKJ7Xvrl9TmvtjChHrYXdZQPtBaNJEoHIKMkn0XNpXiTh1bYVCO4te9dHoHUkbsGOvfF0mw9w2Egyh5hJVvzepGdlvxvMj8azmMRjnpI1DUFIVRl96TIbY7hVI0HbVAhWVEQJ1V0TAlABWtSI0e+6hUBNdV/GMofCCrovbxImHv9pmoXvv8lhyWcuxmeNso81aHcuNlWFAFYmXvANbzlqiyh6h+kBrT5ppvBch0B6WdP/nodAN5vYcxbABnp1nfAy1EtjQWUC5AzBXtpkjRlm+NvCPd2wrdQFuEecfFBfs+qRWYsN4DxMEVILoUCNmJ6x85LuSz3yKV4G/fCxg27RMKrLdlhYtsW8SMy6NOnOsl5kIW9I4KNigAAA"};
const frames=$('.frames',book),inside=$('.inside',book),darkroom=$('.darkroom',book);
const minifies=new Map();
const readable=im=>!!(im&&im.naturalWidth&&im.naturalHeight);
function proofFor(key){
 if(!key)return null;
 if(!minifies.has(key)){
  const im=new Image();im.src='data:image/webp;base64,'+contacts[key];minifies.set(key,im);
 }
 return minifies.get(key);
}
function developed(f){const img=f?.querySelector('img');return readable(img)?img:proofFor(f?.dataset.file)}
function plateFor(parent,cls,w,h){
 if(!w||!h)return null;
 const el=document.createElement('canvas'),c=el.getContext('2d');if(!c)return null;
 const d=Math.min(devicePixelRatio||1,1.65,Math.sqrt(1600000/(w*h)));
 el.width=Math.max(1,Math.round(w*d));el.height=Math.max(1,Math.round(h*d));el.className=cls;el.setAttribute('aria-hidden','true');
 c.scale(el.width/w,el.height/h);parent.append(el);return {c,el,w,h};
}
const rectOf=el=>{const r=el.getBoundingClientRect();return {x:r.left+r.width*.5,y:r.top+r.height*.5,w:r.width,h:r.height}};
function fitted(rect,key,scale=1,dx=0,dy=0){
 const [w,h]=photos[key];const ratio=Math.min(rect.w/w,rect.h/h)*scale;
 return {x:rect.x+dx,y:rect.y+dy,w:w*ratio,h:h*ratio};
}
function lay(c,im,w,h,scale=1){
 if(!readable(im))return false;
 const k=Math.max(w/im.naturalWidth,h/im.naturalHeight)*scale,a=im.naturalWidth*k,b=im.naturalHeight*k;
 c.drawImage(im,-a/2,-b/2,a,b);return true;
}
// Get the painted, rotated object instead of the larger axis-aligned click target.
function fromPrint(a){
 if(!a?.isConnected)return null;
 const soft=a.classList.contains('float'),scene=a.classList.contains('openlead');
 const box=scene?$('.vista img'):soft?$('img',a):$('.print',a);
 if(!box)return null;
 const front=box.tagName==='IMG'?box:$('img',box),other=$('img.second',box);
 const hover=readable(other)&&a.matches(':hover')&&matchMedia('(hover:hover)').matches&&getComputedStyle(other).display!=='none';
 const im=hover?other:front,b=rectOf(box);
 if(scene){
  const [sx,sy,sw,sh,iw,ih]=cuts[portrait.matches?'narrow':'wide'].box;
  return {node:null,scene:true,im:$('.pillow-a img'),cut:patternCuts[portrait.matches?'tall':'wide'],angle:0,
   x:b.x+((sx+sw*.5)/iw-.5)*b.w,y:b.y+((sy+sh*.5)/ih-.5)*b.h,w:sw*b.w/iw,h:sh*b.h/ih};
 }
 if(b.x+b.w/2<0||b.x-b.w/2>innerWidth||b.y+b.h/2<0||b.y-b.h/2>innerHeight||!b.w||!b.h)return null;
 let angle=0,wx=1,hy=1;
 for(let it=box;it&&it!==document.body;it=it.parentElement){
  const style=getComputedStyle(it);
  if(style.transform!=='none'&&window.DOMMatrixReadOnly){const m=new DOMMatrixReadOnly(style.transform);angle+=Math.atan2(m.b,m.a);wx*=Math.hypot(m.a,m.b);hy*=Math.hypot(m.c,m.d)}
  if(style.rotate.endsWith('deg'))angle+=parseFloat(style.rotate)*Math.PI/180;
 }
 const name=a.dataset.id==='meter'?(im.naturalWidth/im.naturalHeight<1.6?'tall':'wide'):a.dataset.id;
 const w=box.offsetWidth*wx,h=box.offsetHeight*hy;
 return {node:soft?box:a.querySelector('.photograph'),x:b.x,y:b.y,w:scene?b.w:w||b.w,h:scene?b.h:h||b.h,angle:scene?0:angle,im,cut:soft?patternCuts[name]:null,scene};
}
const outCubic=t=>1-(1-t)**3;
// A product stays attached to its own page element through Back, swipe and rotation.
// Only the initial placement reads layout. The browser composites the moving layers.
let entrance=null,originPrint=null,savedRestoration=null;
function suspendRestore(){
 if(savedRestoration===null&&'scrollRestoration' in history){savedRestoration=history.scrollRestoration;history.scrollRestoration='manual'}
}
function resumeRestore(){if(savedRestoration!==null){history.scrollRestoration=savedRestoration;savedRestoration=null}}
function finishEntrance(){entrance?.finish()}
function tracedEdge(cut,flat){
 const points=[];
 for(let i=0;i<128;i+=4){
  const u=(i%32)/32,side=i>>5;
  const x=flat?(side===0?u:side===1?1:side===2?1-u:0):cut[2*i]/1000;
  const y=flat?(side===0?0:side===1?u:side===2?1:1-u):cut[2*i+1]/1000;
  points.push(`${x*100}% ${y*100}%`);
 }
 return `polygon(${points.join(',')})`;
}
function flightHome(node){
 const live=fromPrint(node);if(live)return live;
 if(originPrint?.owner===node){
  const {frame,sx,sy,vw,vh}=originPrint;
  if(frame)return {...frame,x:frame.x*innerWidth/vw+sx-scrollX,y:frame.y*innerHeight/vh+sy-scrollY};
 }
 return null;
}
function liftAlbum(start,reverse,after,partial=1){
 const frameEl=slider.children[index];
 if(still()||document.hidden||!frameEl||!book.animate||!start){after();return}
 const landing=fitted(rectOf(frames),frameEl.dataset.file),a=start;
 if(Math.min(landing.w,landing.h,a.w,a.h)<1){after();return}
 // When the description has scrolled under the toolbar, pick up the print at its
 // visible edge instead of fading the dialog at the centre of the screen.
 if(reverse)landing.y=Math.max(landing.y,-landing.h*.32);
 const dir=a.x>innerWidth/2?-1:1,distance=Math.hypot(landing.x-a.x,landing.y-a.y);
 const duration=reverse?Math.max(110,334*partial):a.cut?455:408;
 const jobs=[];let done=false,main;
 const layer=document.createElement('div');layer.className='floating-print';layer.setAttribute('aria-hidden','true');
 // A top-layer surface is not clipped to a small desktop dialog's scrollport.
 if(layer.showPopover)layer.setAttribute('popover','manual');book.append(layer);
 if(layer.showPopover)try{layer.showPopover()}catch{layer.removeAttribute('popover')}
 const child=(parent,cls)=>{const el=document.createElement('div');el.className=cls;parent.append(el);return el};
 const carrier=child(layer,'fly-carrier');carrier.style.width=landing.w+'px';carrier.style.height=landing.h+'px';
 const fan=child(carrier,'fly-mat'),back=child(carrier,'fly-back'),front=child(carrier,'fly-front');
 const panel=(parent,source,fit)=>{
  if(!source)return;
  const img=new Image();img.alt='';img.draggable=false;img.style.objectFit=fit;
  img.src=source.currentSrc||source.src;parent.append(img);return img;
 };
 panel(back,a.im,a.cut?'fill':'cover');
 const real=$('img',frameEl),neg=developed(frameEl);
 if(neg)panel(front,neg,'cover');
 if(real&&neg!==real){const high=panel(front,real,'cover');high.style.visibility='hidden';
  const show=()=>{if(!done&&high.naturalWidth)high.style.visibility='visible'};
  if(high.complete)show();else high.onload=show;
 }
 const finish=()=>{
  if(done)return;done=true;entrance=null;
  for(const j of jobs){j.onfinish=j.oncancel=null;j.cancel()}
  if(a.node)a.node.classList.remove('lifted-away');
  layer.remove();book.removeAttribute('data-lift');after();
 };
 // Settle before removing the overlay: on a slow compositor the last displayed
 // frame must already coincide with the object rather than crossing the centre.
 const mode=t=>reverse?partial*(1-t)*(1-.46*t):t;
 const at=[0,.055,.12,.2,.3,.4,.5,.6,.7,.8,.88,.945,1];
 function play(el,render){const anim=el.animate(at.map(offset=>({...render(mode(offset)),offset})),{duration,fill:'both',easing:'linear'});jobs.push(anim);return anim}
 book.dataset.lift=reverse?'shut':'open';
 if(a.node&&readable(a.im))a.node.classList.add('lifted-away');
 try{
  const lift=Math.min(54,innerHeight*.069,distance*.14+13),bend=Math.min(43,innerWidth*.057,distance*.15);
  main=play(carrier,p=>{
   const r=reverse?norm(.045,1,p):p*(1.37-.37*p),k=reverse?smooth(r):.8*smooth(r)+.2*r,arc=Math.sin(Math.PI*k);
   const x=lerp(a.x,landing.x,k)+dir*bend*arc,y=lerp(a.y,landing.y,k)-lift*arc;
   const sx=lerp(a.w/landing.w,1,k)*(1+.038*arc),sy=lerp(a.h/landing.h,1,k)*(1+.025*arc);
   const angle=a.angle*(1-k)+dir*.071*arc;
   return {transform:`translate3d(${x}px,${y}px,0) rotate(${angle}rad) scale(${sx},${sy})`,opacity:1-phase(.895,.997,p)};
  });
  play(back,p=>({opacity:1-phase(.28,.54,p)}));
  play(fan,p=>{const f=Math.sin(Math.PI*phase(.1,.94,p));return {transform:`translate3d(${-5*dir*f}%,${3*f}%,0) rotate(${-7.8*dir*f}deg)`,opacity:f*.96}});
  play(front,p=>({transform:`perspective(1050px) rotateY(${-dir*19*Math.sin(Math.PI*p)}deg)`,opacity:phase(.15,.42,p)}));
  if(a.cut){
   const outline=tracedEdge(a.cut,false),flat=tracedEdge(a.cut,true);
   const shape=front.animate([{clipPath:outline},{clipPath:outline,offset:.10},{clipPath:flat,offset:.7},{clipPath:flat}],{duration:duration/Math.max(.001,reverse?partial:1),direction:reverse?'reverse':'normal',fill:'both',easing:'ease-in-out'});
   if(reverse&&partial<1)shape.currentTime=(1-partial)*duration/partial;jobs.push(shape);
  }
  play(darkroom,p=>({opacity:phase(.035,.79,p)}));
  play(inside,p=>({opacity:phase(.42,.83,p)}));
  play($('.description',inside),p=>{const k=1-phase(.45,.99,p);return {opacity:1-k,transform:`translate3d(${k*dir*16}px,${k*18}px,0)`}});
  play(slider,p=>({opacity:phase(.74,.905,p)}));
  for(const el of $$('.controls,.zoom,.authentic,.close',inside))play(el,p=>({opacity:phase(.68,.96,p)}));
  entrance={finish,reverse,get value(){return mode(clamp((main.currentTime||0)/duration))}};
  main.oncancel=finish;
  main.onfinish=()=>{
   if(!reverse||document.hidden){finish();return}
   // Commit the exact source frame once even if RAF skipped over the end time.
   requestAnimationFrame(finish);
  };
 }catch(error){finish();console.error(error)}
}

const slideNo=()=>clamp(Math.round(slider.scrollLeft/Math.max(1,slider.clientWidth)),0,slider.children.length-1);
let leaf=null,grip=null,lensMotion=null,exiting=false;
const ornate=()=>!still()&&!!window.Path2D&&!document.hidden;
function loadFrame(n){
 const fig=slider.children[n];if(!fig||fig.firstChild)return;
 const pic=new Image(),id=fig.dataset.file,[w,h,choices]=photos[id],tiny=proofFor(id);
 pic.alt=fig.getAttribute('aria-label');pic.width=w;pic.height=h;pic.draggable=false;pic.decoding='async';pic.fetchPriority=(n===index||!n)?'high':'auto';
 pic.sizes='(max-width:720px) 100vw, (min-width:1277px) 600px, 47vw';
 fig.style.backgroundImage=`url('${tiny.src}')`;fig.style.backgroundRepeat='no-repeat';fig.style.backgroundPosition='center';fig.style.backgroundSize='contain';
 pic.onload=()=>{
  if(!pic.isConnected||pic.dataset.sharp)return;pic.dataset.sharp='yes';
  const clear=()=>{fig.style.backgroundImage='';fig.style.backgroundSize=''};
  if(still()||!pic.animate||!book.open||index!==n){clear();return}
  const focus=pic.animate([{opacity:.12},{opacity:1}],{duration:235,easing:'ease-out'});focus.onfinish=focus.oncancel=clear;
 };
 pic.onerror=()=>{if(!fig.isConnected)return;
  fig.style.backgroundImage='none';const link=document.createElement('a');link.href=target.href;link.textContent='Альбом в Telegram';link.target='_blank';link.rel='noopener';fig.replaceChildren(link)
 };
 pic.srcset=choices.map(s=>`img/${id}-${s}.webp ${s}w`).join(', ');pic.src=`img/${id}-${choices[0]}.webp`;fig.appendChild(pic)
}
function displayIndex(n){
 index=n;countLabel.textContent=`${n+1} / ${slider.children.length}`;loadFrame(n);
 if(!navigator.connection?.saveData)[n-1,n+1].forEach(loadFrame);
}
function jumpSlide(n){slider.scrollTo({left:n*slider.clientWidth,behavior:'instant'});displayIndex(n)}
function stopLeaf(){grip=null;if(leaf)leaf.dispose()}
function stopLens(){if(lensMotion)lensMotion.cancel();lensMotion=null}
// Bend the loose edge of the outgoing photograph. Both sides are always painted,
// including the cyclic last-to-first turn and a cancelled finger drag.
function startLeaf(next,dir,point=.54){
 stopLeaf();stopLens();loadFrame(next);
 const old=slider.children[index],fresh=slider.children[next],w=slider.clientWidth,h=slider.clientHeight;
 if(!ornate()||!old||!fresh||old===fresh||!readable(developed(old)))return null;
 const sheet=plateFor(frames,'turn-print',w,h);if(!sheet)return null;
 const {el,c}=sheet;
 let progress=0,raf=0,last=0,ended=false;
 function page(fig,offset,mag){
  const photo=developed(fig),r=fitted({x:w/2,y:h/2,w,h},fig.dataset.file);
  c.fillStyle='#e6ded0';c.fillRect(0,0,w,h);
  if(readable(photo))c.drawImage(photo,r.x-r.w*.5*mag+offset,r.y-r.h*.5*mag,r.w*mag,r.h*mag);
 }
 function paint(t){
  progress=clamp(t);const q=Math.sin(progress*Math.PI),curl=Math.min(104,w*.205)*q;
  const x=(1-progress)*w,tip=x+(point-.5)*curl*1.3,bottom=x-(point-.5)*curl*1.3,delta=.56*curl;
  const edge=new Path2D();edge.moveTo(tip,0);edge.bezierCurveTo(x-delta,point*h*.64,x-delta,(point+.42*(1-point))*h,bottom,h);
  const oldClip=new Path2D(edge);oldClip.lineTo(-w,h);oldClip.lineTo(-w,0);oldClip.closePath();
  page(fresh,dir*w*.075*(1-progress),1+.075*(1-progress));
  c.save();if(dir<0){c.translate(w,0);c.scale(-1,1)}
  if(q>.003){
   const shade=c.createLinearGradient(x-curl*1.2,0,x+curl*1.1,0);
   shade.addColorStop(0,'#38231800');shade.addColorStop(.47,'#39241468');shade.addColorStop(1,'#39241400');c.fillStyle=shade;c.fillRect(x-curl*1.2,0,curl*2.3,h);
  }
  c.save();c.clip(oldClip);if(dir<0){c.translate(w,0);c.scale(-1,1)}page(old,-dir*w*.12*progress,1+.04*q);c.restore();
  if(q>.003){
   const fold=new Path2D(edge);fold.lineTo(bottom-curl*.45,h);fold.bezierCurveTo(x-1.56*curl,h*(point+.38*(1-point)),x-1.62*curl,h*point*.76,tip-curl*.56,0);fold.closePath();
   const linen=c.createLinearGradient(x-curl*1.37,0,x+curl*.48,0);
   for(const [at,col] of [[0,'#baa88d'],[.15,'#ddcfb8'],[.37,'#f8f1e3'],[.53,'#fff9ee'],[.82,'#b6a58e'],[1,'#887760']])linen.addColorStop(at,col);
   c.fillStyle=linen;c.fill(fold);c.save();c.clip(fold);c.translate(-Math.min(10,curl*.32),0);c.setLineDash([4.3,4.2]);c.lineDashOffset=-q*8;c.lineWidth=1.25;c.strokeStyle='#907c60';c.stroke(edge);c.restore();
   c.strokeStyle='#fff8ebc4';c.lineWidth=1;c.stroke(edge);
  }
  c.restore();
 }
 const tx={next,dir,paint,get t(){return progress},dispose(){if(ended)return;ended=true;cancelAnimationFrame(raf);el.remove();el.width=el.height=1;if(leaf===tx)leaf=null},
 settle(forward,ms){
  if(ended)return;
  const from=progress,to=forward?1:0;
  if(forward){jumpSlide(next);const ticket=$('#counter');if(ticket.animate)ticket.animate([{translate:`${dir*11}px 0`,opacity:.35},{translate:'0 0',opacity:1}],{duration:270,easing:'ease-out'})}
  function tick(now){
   if(ended)return;
   if(!ornate()||!book.open){tx.dispose();return}
   last=last||now;const t=clamp((now-last)/ms);const z=from===0?1-(1-t)**2.4*(1+1.9*t):outCubic(t);
   try{paint(lerp(from,to,z))}catch(e){tx.dispose();console.error(e);return}
   if(t<1)raf=requestAnimationFrame(tick);else tx.dispose()
  }
  raf=requestAnimationFrame(tick)
 }};
 leaf=tx;paint(0);return tx;
}
function positionSlide(n,animate=false){
 const size=slider.children.length;if(!size||exiting)return;const dir=n<index?-1:1;n=(n%size+size)%size;
 if(zz)zoom(false,null,false);
 if(!animate){if(leaf&&n!==index)stopLeaf();jumpSlide(n);return}
 finishEntrance();stopLeaf();stopLens();
 const turn=startLeaf(n,dir);if(turn)turn.settle(true,369);else jumpSlide(n)
}
slider.addEventListener('scroll',()=>{
 if(slideFrame)return;slideFrame=requestAnimationFrame(()=>{slideFrame=0;if(book.open&&!leaf&&!exiting&&slideNo()!==index)displayIndex(slideNo())})
},{passive:true});
$('.prev').onclick=()=>positionSlide(index-1,true);$('.next').onclick=()=>positionSlide(index+1,true);
// A fold follows a real horizontal gesture. Vertical movement belongs to the document.
let suppressTap=0;
function takeSheet(e){
 if(exiting||zz||!ornate()||e.button!==0||e.isPrimary===false||e.target.tagName!=='IMG')return;
 finishEntrance();stopLeaf();stopLens();suppressTap=0;
 grip={id:e.pointerId,x:e.clientX,y:e.clientY,time:performance.now(),height:clamp((e.clientY-frames.getBoundingClientRect().top)/slider.clientHeight,.08,.92),dir:0};
}
function pullSheet(e){
 if(!grip||grip.id!==e.pointerId||zz)return;
 const dx=grip.x-e.clientX,dy=grip.y-e.clientY;
 if(!grip.dir){
  if(Math.max(Math.abs(dx),Math.abs(dy))<7)return;
  if(Math.abs(dx)<Math.abs(dy)*1.15){grip=null;return}
  const g=grip,dir=Math.sign(dx);g.dir=dir;
  const size=slider.children.length;
  const turn=startLeaf((index+dir+size)%size,dir,g.height);if(!turn)return;
  grip=g;slider.setPointerCapture(e.pointerId);
 }
 if(!leaf)return;
 moved=true;suppressTap=performance.now()+450;
 leaf.paint(clamp(grip.dir*dx/(slider.clientWidth*.87),0,.998));
}
function releaseSheet(e){
 // Touch implicitly captures the image first. Its bubbled release is not the
 // end of the gesture when capture is being transferred to the reel.
 if(e.type==='lostpointercapture'&&e.target!==slider)return;
 if(!grip||grip.id!==e.pointerId)return;
 const g=grip;grip=null;if(!g.dir||!leaf)return;
 const speed=(g.x-e.clientX)*g.dir/Math.max(1,performance.now()-g.time);
 const finish=e.type==='pointerup'&&(leaf.t>.26||(speed>.32&&leaf.t>.042));
 suppressTap=performance.now()+470;moved=true;leaf.settle(finish,finish?Math.max(145,(1-leaf.t)*415):245);
}
slider.addEventListener('pointerdown',takeSheet);slider.addEventListener('pointermove',pullSheet);
for(const type of ['pointercancel','pointerup','lostpointercapture'])slider.addEventListener(type,releaseSheet);
let wheelDX=0,wheelLast=0,wheelTurn=0;
slider.addEventListener('wheel',e=>{
 if(zz||!ornate()||e.ctrlKey||Math.abs(e.deltaX)<=Math.abs(e.deltaY)||!e.deltaX)return;
 e.preventDefault();const now=performance.now();if(now-wheelLast>160)wheelDX=0;wheelLast=now;
 if(now-wheelTurn<490)return;wheelDX+=e.deltaX;
 if(Math.abs(wheelDX)>30){positionSlide(index+Math.sign(wheelDX),true);wheelDX=0;wheelTurn=now}
},{passive:false});
// WebKit can briefly report zero naturalWidth while sizes selects a sharper file.
// The original dimensions are present in the catalogue even during this switch.
function pan(x,y){
 if(!zz)return;
 const {im,mag}=zz,[iw,ih]=photos[im.parentElement.dataset.file];
 const a=im.clientWidth,b=im.clientHeight,scale=Math.min(a/iw,b/ih);
 const mx=Math.max(0,(iw*scale*mag-a)/2),my=Math.max(0,(ih*scale*mag-b)/2);
 zz.x=clamp(x,-mx,mx);zz.y=clamp(y,-my,my);
 im.style.transform=`translate(${zz.x}px,${zz.y}px) scale(${mag})`;
}
// Invert the change from a contained print to the enlarged crop, including the new mobile height.
function zoom(on,anchor=null,animated=true){
 if(exiting&&on)return;
 if(entrance&&!entrance.reverse)finishEntrance();stopLens();stopLeaf();
 const fig=slider.children[index],im=fig?.querySelector('img');if(on&&(!im||!readable(im)))return;
 const canAnimate=animated&&ornate()&&im?.animate&&book.open;
 const before=canAnimate?fitted(rectOf(frames),fig.dataset.file,zz?.mag||1,zz?.x||0,zz?.y||0):null;
 if(zz){zz.im.style.transform='';zz=null}gesture=null;
 book.classList.toggle('enlarge',on);zoomBtn.setAttribute('aria-pressed',String(on));zoomBtn.setAttribute('aria-label',on?'Свернуть фото':'Увеличить фото');
 if(on){
  book.scrollTop=0;zz={im,x:0,y:0,mag:2.3};
  const frame=rectOf(frames),where=before||frame;
  const px=anchor?(where.x-anchor.clientX)/where.w:0,py=anchor?(where.y-anchor.clientY)/where.h:0;
  const region=fitted(frame,fig.dataset.file,zz.mag);pan(px*region.w*.64,py*region.h*.64);
  const gains=photos[fig.dataset.file][2];im.sizes=gains[gains.length-1]+'px';
 }
 if(canAnimate){
  const newBox=rectOf(frames),rest=fitted(newBox,fig.dataset.file),dx=before.x-rest.x,dy=before.y-rest.y;
  const finish=im.style.transform||'translate(0px,0px) scale(1)';
  const track=im.animate([{transform:`translate(${dx}px,${dy}px) scale(${before.w/rest.w})`},{transform:finish}],{duration:on?530:445,easing:'cubic-bezier(.18,.76,.21,1)'});
  lensMotion=track;track.onfinish=track.oncancel=()=>{if(track===lensMotion)lensMotion=null};
  if(!on)$('.description',book).animate([{transform:'translateY(27px)',opacity:.18},{transform:'none',opacity:1}],{duration:360,easing:'ease-out'});
 }
}
zoomBtn.onclick=()=>zoom(!zz);let moved=false;slider.onclick=e=>{if(!exiting&&e.target.tagName==='IMG'&&!moved&&performance.now()>suppressTap)zoom(!zz,e)};
slider.onpointerdown=e=>{moved=false;if(!zz)return;stopLens();gesture={id:e.pointerId,x:e.clientX,y:e.clientY,dx:zz.x,dy:zz.y};zz.im.setPointerCapture(e.pointerId)};
slider.onpointermove=e=>{if(!gesture||!zz||gesture.id!==e.pointerId)return;let x=e.clientX-gesture.x,y=e.clientY-gesture.y;if(Math.abs(x)+Math.abs(y)>5)moved=true;pan(gesture.dx+x,gesture.dy+y)};
slider.onpointerup=slider.onpointercancel=()=>{gesture=null};
// Contact sheet. Every print comes out of this album, then the selected print is
// developed from its own crop. The image under the paper is already at its new index.
const overview=$('#overview');let spread=null;
function clearSheet(focus=false){
 const prior=spread;if(!prior)return;spread=null;
 for(const m of prior.box.getAnimations?.({subtree:true})||[])m.cancel();
 prior.box.remove();slider.inert=false;frames.classList.remove('has-prints');
 overview.setAttribute('aria-expanded','false');if(focus&&book.open)overview.focus({preventScroll:true})
}
function choosePrint(n){
 if(!spread||spread.picking)return;
 const local=spread,{box,tiles}=local;local.picking=true;
 const card=tiles[n],im=$('img',card),bounds=rectOf(card),crop=rectOf(im),file=slider.children[n].dataset.file;
 const activeArea=rectOf(frames),land=fitted(activeArea,file);
 jumpSlide(n);
 if(!ornate()||!box.animate||!readable(im)){clearSheet(true);return}
 const fly=new Image(),full=slider.children[n].querySelector('img');fly.alt='';
 // Prefer the already developed print to the tiny proxy while srcset is negotiating.
 fly.src=readable(full)?(full.currentSrc||full.src):(im.currentSrc||im.src);
 fly.className='picked-print';
 const fw=activeArea.w/2,fh=activeArea.h/2,dx=bounds.x-activeArea.x,dy=bounds.y-activeArea.y;
 fly.style.cssText=`width:${land.w}px;height:${land.h}px;left:${fw-land.w/2}px;top:${fh-land.h/2}px;`;
 box.append(fly);card.style.visibility='hidden';box.classList.add('picked');
 const k=Math.max(im.clientWidth/land.w,im.clientHeight/land.h),clipX=Math.max(0,(1-im.clientWidth/(land.w*k))*50),clipY=Math.max(0,(1-im.clientHeight/(land.h*k))*50);
 const departure=card.style.getPropertyValue('--twist');
 for(const [i,tile] of tiles.entries())if(i!==n){
  tile.animate([{opacity:1,translate:'0 0',scale:'1'},{opacity:0,translate:`${i%2?12:-12}% ${24+i*2}%`,rotate:`${i%2?7:-7}deg`,scale:'.76'}],{duration:206,delay:Math.min(62,i*9),easing:'ease-in',fill:'both'});
 }
 const flight=fly.animate([
  {clipPath:`inset(${clipY}% ${clipX}%)`,transform:`translate(${dx}px,${dy}px) rotate(${departure}) scale(${k})`,opacity:1,boxShadow:'0 7px 28px #3025134d'},
  {clipPath:'inset(0% 0%)',transform:`translate(${dx*.12}px,${dy*.1-9}px) rotate(-1.2deg) scale(1.014)`,offset:.72,opacity:1,boxShadow:'0 10px 33px #30251333'},
  {clipPath:'inset(0% 0%)',transform:'translate(0,0) rotate(0deg) scale(1)',opacity:0,boxShadow:'0 0 0 #30251300'}
 ],{duration:364,easing:'cubic-bezier(.24,.67,.27,1)',fill:'both'});
 flight.onfinish=()=>{if(spread===local)clearSheet(true)};
}
function spreadPhotos(){
 if(exiting||!book.open||zz)return;if(spread){choosePrint(index);return}
 finishEntrance();stopLeaf();stopLens();
 const box=document.createElement('div');box.className='print-drawer';box.setAttribute('role','group');box.setAttribute('aria-label','Все фотографии');
 const back=document.createElement('button');back.type='button';back.className='back-to-print';back.textContent='К фото';back.onclick=()=>choosePrint(index);box.append(back);
 const rack=document.createElement('div');rack.className='print-rack';box.append(rack);
 const n=slider.children.length,cols=n<=4?2:n===6&&frames.clientHeight>frames.clientWidth*1.18?2:3;
 box.style.setProperty('--cols',cols);box.style.setProperty('--rows',Math.ceil(n/cols));
 const tiles=Array.from(slider.children,(fig,i)=>{
  const key=fig.dataset.file,thumb=document.createElement('button'),im=new Image(),no=document.createElement('span');
  thumb.setAttribute('aria-label',`Фото ${i+1} из ${n}`);thumb.type='button';thumb.className='contact-print';thumb.style.setProperty('--twist',`${Math.sin((i+.5)*4.8)*4.1}deg`);
  if(i===index)thumb.setAttribute('aria-current','true');
  if(n===3&&i===2)thumb.classList.add('balanced');
  no.textContent=String(i+1).padStart(2,'0');no.setAttribute('aria-hidden','true');
  const tiny=proofFor(key);im.src=tiny.src;im.alt='';im.draggable=false;
  const original=fig.querySelector('img'),lead=readable(original)?original.currentSrc:`img/${key}-${photos[key][2][0]}.webp`;
  if(readable(original)||!navigator.connection?.saveData)cardImage(lead).then(high=>{if(high&&thumb.isConnected)im.src=high.src});
  thumb.append(im,no);thumb.onclick=()=>choosePrint(i);rack.append(thumb);return thumb;
 });
 frames.append(box);spread={box,tiles,picking:false};frames.classList.add('has-prints');overview.setAttribute('aria-expanded','true');
 slider.inert=true;tiles[index].focus({preventScroll:true});
 if(!ornate()||!box.animate)return;
 const center=rectOf(frames);const targets=tiles.map(rectOf);
 box.animate([{backgroundColor:'#e5dcc900'},{backgroundColor:'#e5dcc9'}],{duration:415,easing:'ease-out'});
 for(let i=0;i<n;i++){
  const tile=tiles[i],b=targets[i],k=i-index,angle=tile.style.getPropertyValue('--twist');
  const dx=center.x-b.x,dy=center.y-b.y;
  tile.animate([
   {transform:`translate(${dx}px,${dy}px) rotate(${k*3}deg) scale(.74)`,opacity:0},
   {transform:`translate(${dx+(i%2?12:-12)}px,${dy-16}px) rotate(${k*4}deg) scale(.94)`,opacity:1,offset:.18},
   {transform:`translate(${-dx*.035}px,${-dy*.035-6}px) rotate(${angle}) scale(1.016)`,opacity:1,offset:.75},
   {transform:`translate(0px,0px) rotate(${angle}) scale(1)`,opacity:1}
  ],{delay:Math.abs(k)*15,duration:366,easing:'cubic-bezier(.21,.62,.27,1)',fill:'backwards'});
 }
}
overview.addEventListener('click',spreadPhotos);

function showProduct(id,a){const k=data.findIndex(row=>row[0]===id);if(k<0)return;endStitch();clearSheet();finishEntrance();stopLens();stopLeaf();exiting=false;suppressTap=0;const clicked=$$('.product')[history.state?.slot];
 if(!a&&clicked?.dataset.id===id)a=clicked;
 if(!a)a=$$(`.product[data-id="${id}"]`).find(n=>!n.closest('[inert]')&&getComputedStyle(n).visibility!=='hidden'&&fromPrint(n));
 if(!a){
  a=$(`.piece[data-id="${id}"]`)||$(`.product[data-id="${id}"]`);
  if(a){a.scrollIntoView({block:'center',behavior:'instant'});backY=scrollY}
 }
 suspendRestore();opener=a||null;const source=fromPrint(opener);
 originPrint={owner:opener,frame:source,sx:scrollX,sy:scrollY,vw:innerWidth,vh:innerHeight};
 if(backY===null)backY=history.state?.fromY??scrollY;const model=data[k];if(zz)zoom(false);target=a||$(`[data-id="${id}"]`);const pics=model[6].split(' ');$('#title').textContent=model[1];$('#size').textContent=model[2];$('#copy').textContent=model[4];$('#make').hidden=id!=='line';
 $('#options').replaceChildren(...money[k].map(text=>{const [name,price]=text.split('|'),row=document.createElement('p'),val=document.createElement('b');val.textContent=price;row.append(name,val);return row}));
 slider.replaceChildren(...pics.map((n,i)=>{const fig=document.createElement('figure');fig.dataset.file=n;fig.setAttribute('aria-label',`${model[1]}. Интерьерная визуализация. Кадр ${i+1} из ${pics.length}`);return fig}));
 if(!book.open){book.showModal();$('.close').focus({preventScroll:true})}book.scrollTop=0;positionSlide(0);book.setAttribute('aria-busy','true');liftAlbum(source,false,()=>{if(book.open)book.removeAttribute('aria-busy')});
}
function closeBook(){
 if(exiting)return;if(zz)zoom(false,null,false);
 if(history.state?.album){exiting=true;history.back()}else{history.replaceState(null,'',location.pathname+location.search);hideBook()}
}
function hideBook(restore=true){
 if(!book.open||entrance?.reverse)return;
 clearSheet();const partial=entrance?.value??1,was=opener;
 finishEntrance();stopLeaf();stopLens();exiting=true;
 if(zz)zoom(false,null,false);
 const top=backY;
 function dismiss(){
  exiting=false;backY=null;originPrint=null;book.close();if(was?.isConnected)was.focus({preventScroll:true});opener=null;
  // Do not undo the visitor's next scroll in a delayed animation frame.
  if(restore&&Number.isFinite(top)&&Math.abs(scrollY-top)>1)scrollTo({top,behavior:'instant'});
  resumeRestore();
 }
 if(!restore||partial<.085||!ornate()){dismiss();return}
 if(Number.isFinite(top)&&Math.abs(scrollY-top)>1)scrollTo({top,behavior:'instant'});
 const seat=flightHome(was);
 liftAlbum(seat,true,dismiss,partial);
}
function routeAlbum(){
 const match=location.hash.match(/^#photo-(meter|cloud|fir|letter|line)$/);
 if(!match){hideBook();return}
 if(entrance?.reverse)finishEntrance();
 if(!book.open||target?.dataset.id!==match[1])showProduct(match[1]);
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
function route(){routeAlbum()}
for(const a of $$('.product'))a.addEventListener('click',e=>{if(e.shiftKey||e.metaKey||e.ctrlKey||!book.showModal)return;e.preventDefault();if(book.open)return;opener=a;backY=scrollY;suspendRestore();history.replaceState({...history.state,fromY:backY},'',location.href);history.pushState({album:true,fromY:backY,slot:$$('.product').indexOf(a)},'',`#photo-${a.dataset.id}`);showProduct(a.dataset.id,a)});
book.oncancel=e=>{e.preventDefault();if(spread){if(spread.picking)clearSheet(true);else choosePrint(index)}else if(zz)zoom(false);else closeBook()};$('.close').onclick=closeBook;book.addEventListener('click',e=>{if(e.target===book&&!exiting)closeBook()});
book.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();if(spread){const i=spread.tiles.indexOf(document.activeElement),n=spread.tiles.length;spread.tiles[(i+(e.key==='ArrowRight'?1:-1)+n)%n].focus({preventScroll:true});return}positionSlide(index+(e.key==='ArrowRight'?1:-1),true)}});$('#make').onclick=e=>{e.preventDefault();if(exiting)return;if(zz)zoom(false,null,false);hideBook(false);history.replaceState(null,'','#letters');toSection('#letters',true)};
window.addEventListener('popstate',route);window.addEventListener('hashchange',route);
// No alphabet or full-size fabric is downloaded before a visitor approaches it.
const warm=new IntersectionObserver(events=>{for(const e of events){if(!e.isIntersecting)continue;const key=e.target;if(key===selv)startZip();if(key===line)warmThread();warm.unobserve(key)}},{rootMargin:'125% 0px'});warm.observe(selv);warm.observe(line);
// The card opens from the edge where it was touched, as if the top print was lifted.
const sunPrint=$('.sky .daylight');
function preparePrint(img){
 if(!img.dataset.front)return;
 img.srcset=img.dataset.frontset;img.src=img.dataset.front;
 delete img.dataset.front;delete img.dataset.frontset;
}
const firstPrints=$$('.print img[data-front]');
if('IntersectionObserver' in window){
 const paperFeed=new IntersectionObserver(rows=>{for(const e of rows)if(e.isIntersecting){preparePrint(e.target);paperFeed.unobserve(e.target)}},{rootMargin:'0px 0px 48% 0px'});
 firstPrints.forEach(img=>paperFeed.observe(img));
}else firstPrints.forEach(preparePrint);
function develop(card){
 const img=$('img.second',card);if(!img?.dataset.src)return;
 img.srcset=img.dataset.srcset;img.src=img.dataset.src;delete img.dataset.src;delete img.dataset.srcset;
 img.onerror=()=>{img.hidden=true};
}
const negatives=new IntersectionObserver(rows=>{for(const e of rows)if(e.isIntersecting){if(matchMedia('(any-hover:hover)').matches)develop(e.target);negatives.unobserve(e.target)}},{rootMargin:'15%'});
for(const card of $$('.piece')){
 negatives.observe(card);card.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')develop(card)},{passive:true});
 let queued=0,x=.5,y=.5;
 function tilt(){queued=0;if(still())return;card.style.setProperty('--ry',((x-.5)*11).toFixed(2)+'deg');card.style.setProperty('--rx',((.5-y)*9).toFixed(2)+'deg')}
 function readPoint(e){let b=card.getBoundingClientRect();x=clamp((e.clientX-b.left)/b.width);y=clamp((e.clientY-b.top)/b.height)}
 card.addEventListener('pointerenter',e=>{if(still()||e.pointerType!=='mouse')return;readPoint(e);card.style.setProperty('--enter-x',Math.round(x*100)+'%');card.style.setProperty('--enter-y',Math.round(y*100)+'%')});
 card.addEventListener('pointermove',e=>{if(!still()&&e.pointerType==='mouse'){readPoint(e);if(!queued)queued=requestAnimationFrame(tilt)}},{passive:true});
 card.addEventListener('pointerleave',()=>{if(queued)cancelAnimationFrame(queued);queued=0;x=y=.5;tilt()});
}
for(const t of $$('.trinket,.knob,.pin')){
 let motion;function play(e){if(still()||!t.animate||(e.type==='pointerenter'&&e.pointerType!=='mouse'))return;
  motion?.cancel();const ico=t.matches('.knob')?$('img',t):t;
  const turn=t.matches('.photo-spool')?41:t.matches('.photo-thimble')?28:t.matches('.photo-heart')?13:18;
  motion=ico.animate([{rotate:'0deg'},{rotate:`${-turn}deg`,offset:.28},{rotate:`${turn*.55}deg`,offset:.56},{rotate:`${-turn*.14}deg`,offset:.78},{rotate:'0deg'}],{duration:820,easing:'ease-out'})}
 t.addEventListener('pointerenter',play);t.addEventListener('pointerdown',play,{passive:true});
}
// A printable name card never leaves this device. Generate it only by request.
const stationery=$('#keepsake'),saveCard=$('#save-card'),proof=$('#proof'),making=$('#making');
let savedBlob='',printing=0;
function cardImage(src){const im=new Image();im.src=src;return im.decode().then(()=>im).catch(()=>null)}
async function cardFor(design){
 const cord=yarnTints[trims.rope],lace=yarnTints[trims.tabs];
 const [sun,hearts,pearl,skyButton,cloud,mark,noise]=await Promise.all([
  ...['studio/paper-shadows.webp','studio/flax-heart.webp','studio/leaf-button.webp','studio/shell-button.webp','plush-540.webp','studio/flax-1380.webp','fleck.webp'].map(n=>cardImage('img/'+n)),
  document.fonts.ready,...[...new Set(design.map(i=>sheetCoords[i.ch][0]))].map(fetchKnit)]);
 const front=document.createElement('canvas');front.width=1600;front.height=1200;
 const c=front.getContext('2d');if(!c)throw Error('card');
 const wash=c.createLinearGradient(220,0,600,1200);wash.addColorStop(0,'#e8dfd0');wash.addColorStop(.42,'#f8f3e8');wash.addColorStop(1,'#e0d4c2');
 c.fillStyle=wash;c.fillRect(0,0,1600,1200);c.imageSmoothingQuality='high';
 if(sun){c.globalAlpha=.24;c.drawImage(sun,0,0,1600,1200)}
 if(noise){c.globalAlpha=.075;c.fillStyle=c.createPattern(noise,'repeat');c.fillRect(0,0,1600,1200)}c.globalAlpha=1;
 function prop(im,x,y,w,r){if(!im)return;c.save();c.translate(x,y);c.rotate(r);const h=w*im.naturalHeight/im.naturalWidth;c.shadowColor='#47302436';c.shadowBlur=12;c.shadowOffsetY=9;c.drawImage(im,-w/2,-h/2,w,h);c.restore()}
 c.save();c.lineWidth=3;c.strokeStyle='#90755c9e';c.setLineDash([15,14]);c.lineCap='round';c.strokeRect(29,29,1542,1142);c.restore();
 prop(cloud,75,145,452,-.19);prop(hearts,1410,162,188,.31);
 c.fillStyle='#554838';c.font='500 60px Pencil, cursive';c.textAlign='center';
 c.save();c.translate(800,182);c.rotate(-.046);c.fillText('Обнимаю!',0,0);c.restore();
 const span=design.reduce((n,i)=>n+i.width+.052,0),size=Math.min(468,1340/span),sag=185,origin=345+(390-size)*.35;
 function rope(color,width,dash){c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.moveTo(0,origin);c.quadraticCurveTo(800,origin+sag*2,1600,origin);c.stroke()}
 c.save();c.shadowColor='#67412736';c.shadowBlur=8;c.shadowOffsetY=9;rope(cord[0],15,[]);c.restore();rope(cord[1],12,[]);rope(cord[2],9,[3,5]);c.setLineDash([]);
 let x=(1600-span*size)/2;
 for(const [j,i] of design.entries()){
  const tile=textile(i.ch,i.shade,true);if(!tile)throw Error('texture');
  const advance=(i.width+.052)*size,m=x+advance/2,u=m/1600,angle=Math.atan((1-2*u)*4*sag/1600);
  c.save();c.translate(m,origin+4*u*(1-u)*sag);c.rotate(angle+.036*Math.sin(j*1.91));c.scale(size,size);
  for(const [xx,yy] of mounts[i.ch]){
   const l=xx/100-.5235;const loop=c.createLinearGradient(l,0,l+.047,0);loop.addColorStop(0,lace[0]);loop.addColorStop(.26,lace[1]);loop.addColorStop(.42,lace[2]);loop.addColorStop(.64,lace[1]);loop.addColorStop(1,lace[0]);c.fillStyle=loop;
   c.beginPath();c.moveTo(l,yy/100+.09);c.lineTo(l,0);c.bezierCurveTo(l,-.024,l+.047,-.024,l+.047,0);c.lineTo(l+.047,yy/100+.09);c.fill();
  }
  c.shadowOffsetX=6;c.shadowOffsetY=13;c.shadowBlur=16;c.shadowColor='#42242047';c.drawImage(tile,-.5,.018,1,.875);c.restore();x+=advance;
 }
 prop(pearl,214,1002,108,-.52);prop(skyButton,1336,1035,113,.27);
 if(mark){
  c.save();c.translate(800,1045);c.rotate(-.068);c.scale(.139,.139);c.translate(-1140,-438);
  for(const d of dots){const st=d.style,w=parseFloat(st.width)*22.8,h=parseFloat(st.height)*8.76;
   const [sw,sh]=st.getPropertyValue('--s').split(' ').map(parseFloat),[px,py]=st.getPropertyValue('--p').split(' ').map(parseFloat);
   const iw=mark.naturalWidth*100/sw,ih=mark.naturalHeight*100/sh;
   c.drawImage(mark,(mark.naturalWidth-iw)*px/100,(mark.naturalHeight-ih)*py/100,iw,ih,parseFloat(st.left)*22.8,parseFloat(st.top)*8.76,w,h)
  }c.restore();
 }
 return new Promise((resolve,reject)=>front.toBlob(blob=>blob?resolve(blob):reject(Error('png')),'image/png'));
}
function releaseCard(){printing++;if(savedBlob)URL.revokeObjectURL(savedBlob);savedBlob='';proof.removeAttribute('src');saveCard.removeAttribute('href');proof.hidden=saveCard.hidden=true}
stationery.onclose=releaseCard;stationery.onclick=e=>{
 if(e.target!==stationery)return;
 const rect=stationery.getBoundingClientRect();
 if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)stationery.close();
};
cardButton.onclick=async()=>{
 if(!items.length||stationery.open)return;releaseCard();const revision=printing,design=items.map(({ch,shade,width})=>({ch,shade,width}));
 making.hidden=false;making.textContent='Собираем открытку…';stationery.showModal();if(ornate()&&stationery.animate)stationery.animate([{transform:'perspective(960px) rotateX(22deg) rotate(-5deg) translateY(28%) scale(.58)',opacity:0},{transform:'none',opacity:1}],{duration:365,easing:'cubic-bezier(.2,.75,.18,1)'});
 try{
  const blob=await cardFor(design);if(revision!==printing||!stationery.open)return;
  savedBlob=URL.createObjectURL(blob);proof.alt=design.map(i=>`${i.ch}: ${colours[i.shade]}`).join(', ');proof.src=savedBlob;
  await proof.decode();if(revision!==printing||!stationery.open)return;
  saveCard.download=`Гирлянда - ${design.map(i=>i.ch).join('')}.png`;saveCard.href=savedBlob;
  proof.hidden=saveCard.hidden=false;making.hidden=true;openPostcard();
 }catch{if(revision===printing)making.textContent='Не получилось собрать открытку. Проверьте соединение и откройте её ещё раз.'}
};
// A row of little fabric hearts follows the oscillation of the rope.
function keepsakeWave(){
 if(still()||!items.length)return;
 kick(-1,2.05);squash($('.rock'),-1);
 $$('.flight-heart',line).forEach(s=>s.remove());
 for(const [j,item] of items.entries()){
  if(items.length>8&&j%2!==0)continue;
  const token=$('.photo-heart').cloneNode();token.removeAttribute('loading');token.className='flight-heart';token.style.left=item.x+'px';token.style.top=item.y+'px';
  line.append(token);const twist=j%2?1:-1;
  const bounce=token.animate([
   {transform:'translate(-50%,-45%) scale(.2) rotate(0)',opacity:0},
   {transform:`translate(-50%,-114%) scale(1) rotate(${twist*20}deg)`,opacity:1,offset:.3},
   {transform:`translate(${twist*30-50}%,-222%) scale(.92) rotate(${-twist*13}deg)`,opacity:1,offset:.64},
   {transform:`translate(${twist*65-50}%,-290%) scale(.5) rotate(${twist*27}deg)`,opacity:0}
  ],{duration:970,delay:Math.min(60*j,540),easing:'ease-out',fill:'both'});
  bounce.onfinish=bounce.oncancel=()=>token.remove();
 }
}
$('.rock').onclick=keepsakeWave;
let dyePass=null;
function endStitch(){if(dyePass)dyePass()}
function stitchSign(node,oldBase){
 endStitch();if(!ornate()||!node.animate||aperture>.14)return;
 const bounds=sky.getBoundingClientRect(),buttonRect=rectOf(node),sign=rectOf(openingArt);
 const w=bounds.width,h=bounds.height,sx=buttonRect.x-bounds.left,sy=buttonRect.y-bounds.top;
 const x=sign.x-bounds.left,y=sign.y-bounds.top,d=sx<x?1:-1;
 const patch=document.createElement('div');patch.className='dye-ground';patch.style.backgroundImage=oldBase;patch.setAttribute('aria-hidden','true');sky.prepend(patch);
 const r=Math.hypot(Math.max(sx,w-sx),Math.max(sy,h-sy))*1.02;
 const wash=patch.animate([{clipPath:`circle(${r}px at ${w-sx}px ${h-sy}px)`},{clipPath:`circle(0px at ${w-sx}px ${h-sy}px)`}],{duration:840,easing:'cubic-bezier(.42,.12,.16,1)',fill:'forwards'});
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.setAttribute('aria-hidden','true');svg.classList.add('needlework');
 const length=sign.w*.46,skew=sign.h*.18;
 const startX=x-d*length,startY=y-skew+d*sign.h*.077,finalX=x+d*length;
 const path=`M${sx} ${sy} C${sx-d*28} ${sy-24} ${startX-d*40} ${startY+66} ${startX} ${startY} C${x-d*length*.57} ${y-sign.h*.58} ${x+d*length*.55} ${y+sign.h*.06} ${finalX} ${y-skew-d*sign.h*.09} C${finalX+d*42} ${y-sign.h*.53} ${finalX-d*42} ${y-sign.h*.52} ${finalX} ${y-skew} S${finalX+d*20} ${y+sign.h*.115} ${finalX} ${y+skew-d*sign.h*.09} C${x+d*length*.55} ${y-sign.h*.12} ${x-d*length*.46} ${y+sign.h*.56} ${startX} ${y+skew+d*sign.h*.1}`;
 const thread=document.createElementNS(ns,'path');thread.setAttribute('fill','none');thread.setAttribute('stroke',getComputedStyle(sky).getPropertyValue('--accent').trim());thread.setAttribute('stroke-width',String(clamp(w*.0028,1.8,3.5)));thread.setAttribute('stroke-linecap','round');thread.setAttribute('d',path);
 const fib=thread.cloneNode();fib.setAttribute('stroke','#fff7e2');fib.setAttribute('stroke-width','.7');fib.setAttribute('transform','translate(0 -0.68)');
 const needle=document.createElementNS(ns,'path');needle.setAttribute('d','M-15 0 Q-16 -2 -12 -1.2 L17 0 L-12 1.2 Q-16 2 -15 0 Z M-12 0 L-7 0');needle.setAttribute('stroke','#776955');needle.setAttribute('stroke-width','.7');needle.setAttribute('fill','#f7f5ef');
 svg.append(thread,fib,needle);sky.append(svg);const full=thread.getTotalLength();let id=0,origin=performance.now();
 dyePass=()=>{cancelAnimationFrame(id);wash.cancel();patch.remove();svg.remove();dyePass=null};
 function stitch(now){
  const t=clamp((now-origin)/1060);
  if(t>=1||!ornate()||book.open||scrollY>h*.19){endStitch();return}
  const front=full*phase(0,.84,t),tail=full*phase(.13,1,t);
  const marks=`0 ${tail} ${Math.max(0,front-tail)} ${full+1}`;
  thread.setAttribute('stroke-dasharray',marks);fib.setAttribute('stroke-dasharray',marks);
  const pt=thread.getPointAtLength(front),near=thread.getPointAtLength(Math.max(0,front-2));
  needle.setAttribute('transform',`translate(${pt.x} ${pt.y}) rotate(${Math.atan2(pt.y-near.y,pt.x-near.x)*180/Math.PI})`);
  needle.style.opacity=String(1-phase(.75,.84,t));id=requestAnimationFrame(stitch)
 }
 stitch(origin)
}
function openPostcard(){
 if(!ornate()||!proof.animate)return;
 const print=proof.animate([
  {clipPath:'polygon(0 100%,100% 100%,100% 100%,0 100%)',transform:'perspective(980px) rotateX(26deg) rotate(-6deg) translateY(12%) scale(.78)'},
  {clipPath:'polygon(0 25%,100% 0,100% 100%,0 100%)',transform:'perspective(980px) rotateX(-8deg) rotate(2deg) translateY(-3%) scale(.975)',offset:.55},
  {clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)',transform:'perspective(980px) rotateX(0) rotate(0) translateY(0) scale(1)'}
 ],{duration:790,easing:'cubic-bezier(.2,.68,.26,1)'});
 saveCard.animate([{opacity:0,translate:'0 18px'},{opacity:1,translate:'0 0'}],{duration:425,delay:310,easing:'ease-out',fill:'backwards'});
 print.onfinish=()=>{if(stationery.open)proof.style.removeProperty('will-change')};
}

// Select the thread by tapping one of the real buttons. The new weave is fully
// decoded before the ripple, so a slow connection leaves the sign intact.
const notions=$$('.sky .knob');let dyeOrder=0,choice=Number(sky.dataset.thread);const waveMotions=new Set();
notions.forEach((node,n)=>node.addEventListener('click',async()=>{
 const order=++dyeOrder,to=choice===n?-1:n;
 const path=to<0?'':`img/studio/twist-${to}-${innerWidth<=660?1120:2140}.webp`;
 if(path){node.setAttribute('aria-busy','true');const next=await cardImage(path);node.removeAttribute('aria-busy');if(!next||order!==dyeOrder)return}
 const ground=getComputedStyle(sky).backgroundImage;choice=to;notions.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===to)));
 if(to<0)sky.removeAttribute('data-thread');else sky.dataset.thread=String(to);
 if(touchFlight)makeApron();stitchSign(node,ground);
 waveMotions.forEach(a=>a.cancel());waveMotions.clear();
 for(const [j,d] of dots.entries()){
  const k=j<6?j:12-j;
  const delay=(to===1?12-j:to===2?Math.abs(k-3)*1.6:j)*35;
  if(!still()&&aperture<.12){
   const a=d.animate([{scale:'1',translate:'0 0',rotate:'0deg'},
    {scale:'.93 1.08',translate:'0 -25%',rotate:`${j%2?-6:6}deg`,offset:.32},
    {scale:'1.12 .82',translate:'0 8%',rotate:'2deg',offset:.59},
    {scale:'1',translate:'0 0',rotate:'0deg'}],{duration:560,delay,easing:'cubic-bezier(.22,.68,.27,1)'});
   waveMotions.add(a);a.onfinish=()=>waveMotions.delete(a);
  }
  d.style.backgroundImage=path?`url('${path}')`:'';
 }
}));
document.addEventListener('visibilitychange',()=>{if(document.hidden){finishEntrance();stopLeaf();stopLens()}});
addEventListener('resize',()=>{if(book.open){if(spread?.picking)clearSheet(true);finishEntrance();stopLeaf();stopLens();if(zz)pan(zz.x,zz.y);else jumpSlide(index)}},{passive:true});
// Scroll supplies depth on a phone; mouse or finger motion adds a small local shift.
// No sensor permission, scroll interception, timers, or background render loop.
const depthRows=new Map(),ending=$('footer'),mail=$('.write',ending),plane=$('.post-plane',ending),
 routeInk=$('.post-ink',ending),sewnPath=$('.post-route',ending);
let driftRequest=0,mx=0,my=0,dxEye=0,dyEye=0,lastDepth=0,postRuns=[],sentOnce=false;
function wakeDepth(){if(!driftRequest&&!still()&&!document.hidden&&depthRows.size&&!book.open)driftRequest=requestAnimationFrame(depthFrame)}
function depthFrame(t){
 driftRequest=0;if(still()||document.hidden||book.open||!depthRows.size)return;
 const gain=1-Math.exp(-clamp(t-lastDepth,8,49)/95);lastDepth=t;
 dxEye=lerp(dxEye,mx,gain);dyEye=lerp(dyEye,my,gain);
 const H=innerHeight,factor=innerWidth<721?.61:1;
 for(const [el,row] of depthRows){
  const offset=clamp((scrollY+H*.5-row.y-row.h*.5)/((H+row.h)*.5),-1,1);
  const stepX=(factor*dxEye*14).toFixed(2),stepY=(factor*(dyEye*11+offset*30)).toFixed(2);
  if(stepX!==row.prevX){el.style.setProperty('--par-x',stepX+'px');row.prevX=stepX}
  if(stepY!==row.prevY){el.style.setProperty('--par-y',stepY+'px');row.prevY=stepY}
 }
 if(Math.abs(dxEye-mx)+Math.abs(dyEye-my)>.009)wakeDepth();
}
function restEye(){mx=my=0;wakeDepth()}
function readEye(e){if(still()||book.open||!depthRows.size||!e.isPrimary)return;
 mx=clamp(e.clientX/innerWidth*2-1,-1,1);my=clamp(e.clientY/innerHeight*2-1,-1,1);wakeDepth()}
addEventListener('pointermove',readEye,{passive:true});addEventListener('pointerdown',readEye,{passive:true});
for(const event of ['pointercancel','pointerup'])addEventListener(event,e=>{if(e.pointerType!=='mouse')restEye()},{passive:true});
document.addEventListener('pointerleave',restEye);addEventListener('scroll',wakeDepth,{passive:true});
function measureDepth(){for(const el of depthRows.keys())depthRows.set(el,place(el));wakeDepth()}
function stopPlane(){for(const a of postRuns)a.cancel();postRuns=[]}
function airMail(loop=false){
 if(still()||!plane.animate||document.hidden||!depthRows.has(ending))return;
 stopPlane();const w=ending.clientWidth,h=ending.clientHeight,small=w<=720,x=plane.offsetLeft,y=plane.offsetTop;
 const d=small?.68:1,curve=`M${x} ${y} c${w*.13} ${-h*.087*d} ${w*.245} ${-h*.03*d} ${w*.24} ${h*.061*d} s${-w*.25} ${h*.008} ${-w*.42} ${h*.035*d} s${-w*.10} ${-h*.123*d} ${-w*.018} ${-h*.11*d} Q${w*.445} ${y+h*.038*d} ${x} ${y}`;
 const intro=`M${-w*.09} ${h*.45} C${w*.05} ${h*.245} ${w*.306} ${y+h*.15} ${w*.335} ${y+h*.044} C${w*.36} ${y-h*.055} ${w*.20} ${y+h*.032} ${w*.264} ${y+h*.067} S${w*.426} ${y+h*.04} ${x} ${y}`;
 const path=loop?curve:intro;routeInk.setAttribute('d',path);sewnPath.setAttribute('d',path);
 const length=sewnPath.getTotalLength(),poses=[];let previous=0;
 for(let n=0;n<=60;n++){
  const q=n/60,at=q*length,here=sewnPath.getPointAtLength(at),to=sewnPath.getPointAtLength(Math.min(length,at+1)),from=sewnPath.getPointAtLength(Math.max(0,at-1));
  let yaw=Math.atan2(to.y-from.y,to.x-from.x)*180/Math.PI+18;
  while(yaw-previous>180)yaw-=360;while(yaw-previous< -180)yaw+=360;previous=yaw;
  const flight=Math.sin(q*Math.PI),scale=1+flight*(.12+.19*Math.sin(q*2*Math.PI));
  if(n===0&&loop)yaw=0;if(n===60)yaw=Math.round(yaw/360)*360;
  poses.push({offset:q,transform:`translate3d(${here.x-x}px,${here.y-y}px,0) rotate(${yaw}deg) scale(${scale})`});
 }
 const cfg={duration:loop?1420:1110,easing:'cubic-bezier(.25,.55,.36,1)'};
 const ride=plane.animate(poses,cfg),trail=routeInk.animate([{strokeDashoffset:'1'},{strokeDashoffset:'0'}],cfg);
 postRuns.push(ride,trail);
 if(loop)postRuns.push(sewnPath.animate([{opacity:1,offset:0},{opacity:1,offset:.7},{opacity:0}],{duration:cfg.duration+260,fill:'forwards'}));
}
plane.addEventListener('click',()=>airMail(true));
mail.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!postRuns.some(a=>a.playState==='running'))airMail(true)});
mail.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')airMail(true)},{passive:true});
mail.addEventListener('focus',()=>{if(mail.matches(':focus-visible'))airMail(true)});
const depthWatch=new IntersectionObserver(entries=>{
 for(const row of entries){const el=row.target;
  if(row.isIntersecting)depthRows.set(el,place(el));else{depthRows.delete(el);if(el===ending){stopPlane();sentOnce=false}}
  if(el===ending&&row.isIntersecting&&!sentOnce&&row.intersectionRatio>=.26&&!still()){
   sentOnce=true;airMail();
   for(const [i,span] of $$('span',mail).entries())postRuns.push(span.animate([{translate:`${i?1:-1}em .31em`,opacity:0,rotate:`${i?6:-6}deg`},{translate:'0 0',opacity:1,rotate:'0deg'}],{duration:540,delay:95+i*85,easing:'cubic-bezier(.18,.8,.23,1)',fill:'backwards'}));
  }
 }
 wakeDepth();
},{threshold:[0,.26]});
for(const el of $$('.folio,.clothin,.names,.care,footer'))depthWatch.observe(el);
book.addEventListener('close',restEye);
let mailWidth=0,mailHeight=0;
const mailSize=new ResizeObserver(()=>{
 const w=ending.clientWidth,h=ending.clientHeight;
 if(w===mailWidth&&h===mailHeight)return;mailWidth=w;mailHeight=h;
 if(sentOnce&&depthRows.has(ending)&&!still())airMail();measureDepth();
});mailSize.observe(ending);

const resizeWatch=new ResizeObserver(()=>{resize();measureDepth();if(book.open){if(zz)pan(zz.x,zz.y);else positionSlide(index)}});resizeWatch.observe(document.body);
addEventListener('resize',()=>{if(stage.clientWidth!==W||Math.abs(stage.clientHeight-H)>2)resize()},{passive:true});addEventListener('scroll',()=>{
 if(!menu.hidden)setNav(false);
 if(touchFlight&&inBrowser&&active&&scrollY>=home.y&&scrollY<=home.y+travel&&!lineVisible&&!seen.size&&gate.old===0&&!stage.classList.contains('asleep')){
  phoneFlight(norm(0,travel,scrollY-home.y));lastY=scrollY;return;
 }
 schedule();
},{passive:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden){last=0;schedule()}});
addEventListener('pageshow',()=>{resize();route()});$('main').addEventListener('toggle',e=>{if(e.target.tagName==='DETAILS'){resize();measureDepth()}},true);
nameUpdate(false);resize();route();
let interacted=false;
for(const action of ['pointerdown','wheel','keydown','touchstart'])addEventListener(action,()=>{interacted=true},{once:true,passive:true});
document.fonts.ready.then(()=>{resize();if(!interacted&&entryHash===location.hash&&!book.open)toSection(entryHash)});

})();