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
const stageIO=new IntersectionObserver(([e])=>{active=e.isIntersecting;sky.classList.toggle('offstage',!active||aperture>.91);if(active)schedule()});stageIO.observe(stage);
const place=(node)=>{let x=0,y=0,p=node;while(p){x+=p.offsetLeft;y+=p.offsetTop;p=p.offsetParent}return {x,y,w:node.offsetWidth,h:node.offsetHeight}};
let positions=[],signArea,home={},pathRows=[];

// One texture per moving surface. Sleep when off screen, keep the DOM stills as a fallback.
function surface(el,fragment,parameters) {
 const gl=el.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
 if(!gl)return null;
 function shader(kind,text){let s=gl.createShader(kind);gl.shaderSource(s,text);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);return null}return s}
 const vert=shader(gl.VERTEX_SHADER,`attribute vec4 point; varying highp vec2 uv;void main(){uv=point.zw;gl_Position=vec4(point.xy,0.,1.);}`);
 const frag=shader(gl.FRAGMENT_SHADER,'precision highp float;varying highp vec2 uv;uniform sampler2D photo;'+fragment);
 if(!vert||!frag)return null;
 const program=gl.createProgram();gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program);gl.deleteShader(vert);gl.deleteShader(frag);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
 gl.useProgram(program);let data=gl.createBuffer(),tex=gl.createTexture();gl.bindBuffer(gl.ARRAY_BUFFER,data);const i=gl.getAttribLocation(program,'point');gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,0,0);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
 for(const prop of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,prop,gl.CLAMP_TO_EDGE);
 for(const prop of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,prop,gl.LINEAR);
 const loc=parameters.map(x=>gl.getUniformLocation(program,x));gl.clearColor(0,0,0,0);
 return {gl,loc,upload(im){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im)},start(){gl.viewport(0,0,el.width,el.height);gl.clear(gl.COLOR_BUFFER_BIT)},strip(a,n){gl.bufferData(gl.ARRAY_BUFFER,a,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLE_STRIP,0,n)}};
}
const selv=$('.selvedge'),cloth=$('.cloth'),zip=$('.fastener'),zips=$$('.teeth',zip),folds=$$('.fold',zip),lock=$('.lock',zip),pendant=$('.pendant',zip),zone=$('#fabric'),track=$('.track',zip),spool=new Image();
let gate={},softRail=null,binding=null,hotZip=false,gettingZip=false,zipTouch=null,zipAngle=0,zipV=0,zipClock=0,zipRaf=0;
const woven=`uniform float light;void main(){vec4 c=texture2D(photo,vec2(uv.x,fract(uv.y)));float metal=smoothstep(.615,.66,uv.x);float beam=exp(-pow(abs(gl_FragCoord.y-light)*.008,2.));c.rgb*=.96+beam*metal*.32;gl_FragColor=c;}`;
function startZip(){if(gettingZip||still())return;gettingZip=true;zip.classList.add('warm');
 const tab=$('.pendant img',lock),head=$('.crown',lock);head.src='img/studio/crown.webp';tab.src='img/studio/charm.webp';
 spool.onload=()=>{hotZip=true;gate.old=-1;schedule()};spool.onerror=()=>{zip.classList.add('noTrack');gate.old=-1;schedule()};spool.src='img/studio/selvage.webp';
}
track.addEventListener('webglcontextlost',e=>{e.preventDefault();binding=null;hotZip=false;zip.classList.add('noTrack')});track.addEventListener('webglcontextrestored',()=>{hotZip=true;gate.old=-1;zip.classList.remove('noTrack');schedule()});
function showBinding(w,h,k,y){if(!hotZip)return;
 if(!binding&&!softRail){try{binding=surface(track,woven,['light']);if(binding){binding.upload(spool);const gl=binding.gl;gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}}catch{binding=null}
  if(!binding){softRail=track.getContext('2d');if(!softRail){hotZip=false;zip.classList.add('noTrack');return}}}
 const ratio=Math.min(devicePixelRatio||1,2.5,Math.sqrt(3340000/(w*h)));let rw=Math.round(w*ratio),rh=Math.round(h*ratio);if(track.width!==rw||track.height!==rh){track.width=rw;track.height=rh}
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
 const c=w*.5,k=clamp(Math.min(w/860,h/615),.70,1.4),head=h*(.109+1.235*f+1.88*phase(.56,.978,f)),incline=(.38+.88*f+.34*phase(.56,.91,f))*(w/h),bend=Math.max(115*k,.105*h)*Math.max(.52,incline),spread=phase(.02,1,f);
 if(hotZip)showBinding(w,h,k,head);
 const lower=h+6,upper=-8,diff=6*k,rows=Math.ceil((lower-upper)/diff);let length=0,prev=0;
 const seam=[];for(let j=0;j<=rows;j++){
  const yy=lower-(lower-upper)*j/rows,t=Math.max(0,head-yy),r=Math.sqrt(t*t+bend*bend),dx=incline*(r-bend),der=incline*t/r,theta=Math.atan(der),co=Math.cos(theta),si=Math.sin(theta);
  if(j)length+=Math.hypot(dx-prev,(lower-upper)/rows);prev=dx;seam.push([dx,yy,co,si,length]);
 }
 for(let idx=0;idx<2;idx++){
  const dir=idx?1:-1,end=idx?w:0;let a=0,pts=[`${end}px -9px`,`${end}px ${lower}px`];const verts=new Float32Array(seam.length*8);
  for(const [dx,yy,co,si,len] of seam){let x=c+dx*dir;
   pts.push(x.toFixed(2)+'px '+yy.toFixed(2)+'px');
   for(const v of [-78,22]){const q=v*k;verts[a++]=(x-dir*q*co)/w*2-1;verts[a++]=1-(yy-q*si)*2/h;verts[a++]=v<0?0:1;verts[a++]=(len/k+idx*6)/96}
  }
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
 if(typeof prepareLine==='function')prepareLine();aperture=-1;schedule();
}
function schedule(){if(!frame&&!document.hidden)frame=requestAnimationFrame(update)}
let lastY=-1;function update(ts){frame=0;const delta=Math.min(48,ts-(last||ts-16));last=ts;const y=scrollY;const vh=innerHeight,scrolled=y!==lastY||aperture===-1;lastY=y;zipFrame(y);const p=norm(0,travel,y-home.y);const frozen=still();if(scrolled)stage.classList.toggle('asleep',!frozen&&y>home.y+travel+H+40);const bias=1-Math.exp(-delta/100);ox=lerp(ox,tx,bias);oy=lerp(oy,ty,bias);
 if((active||p<1||aperture<1)&&(!frozen||aperture!==-2)){if(!frozen){drawCover(p)}else if(aperture!==-2){clearCover();aperture=-2}}
 for(const a of pathRows){if(!seen.has(a.el))continue;const track=frozen?1:phase(.06,.94,(y+vh-a.y)/(vh+a.h));if(Math.abs(track-a.old)<.00006)continue;a.old=track;
  const distance=track*a.len;const xy=a.thread.getPointAtLength(distance),to=a.thread.getPointAtLength(Math.min(distance+3,a.len)),from=a.thread.getPointAtLength(Math.max(0,distance-3));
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
function drawCover(p){if(aperture===1&&p===1)return;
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
function enableStill(s){root.classList.toggle('still',s);labelMotion();clearCover();resetPress();resize();if(s)restLine();else kick(-1,2.8)}
button.onclick=()=>{enableStill(!still());try{localStorage.ksMotion=still()?'off':'on'}catch{}};media.addEventListener('change',e=>enableStill(e.matches));labelMotion();
sky.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||still())return;tx=e.clientX/W*2-1;ty=e.clientY/H*2-1;schedule()},{passive:true});sky.addEventListener('pointerleave',()=>{tx=ty=0;schedule()});
const squash=(el,sign=1)=>{if(still()||!el.animate)return;el.animate([{scale:'1',rotate:'0deg'},{scale:'1.19 .73',rotate:`${sign*5}deg`,offset:.22},{scale:'.93 1.115',rotate:`${-sign*3}deg`,offset:.45},{scale:'1.04 .965',offset:.68},{scale:'1'}],{duration:630,easing:'ease-out'})};
let lastDot=-1;function bounce(e){if(still()||aperture>.1)return;const k=dots.findIndex(n=>{const r=n.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom});if(k===lastDot&&e.type==='pointermove')return;lastDot=k;if(k>=0)squash(dots[k],k%2===0?1:-1)}$('.signature').addEventListener('pointermove',bounce,{passive:true});$('.signature').addEventListener('pointerdown',bounce,{passive:true});

// The same source image is sampled at native device density both at rest and in motion.
// q is a local cloth coordinate. A moving thumb displaces the fibres towards the contact
// point. The outer roll, tiny creases and light across the lip follow that same point.
const sample=$('.pressable'),original=$('img',sample),canvas=$('canvas',sample),swatches=$$('.chips button'),colours=['Молочный','Бежевый','Карамельный','Графит','Розовый'];
const backgrounds=['#f0c1be','#bdd9e0','#efd79e','#e6cfdb','#ccdbc6'];
const thumb=`uniform vec4 press;uniform vec2 shear;
void main(){
 vec2 point=press.xy;float p=press.z;
 vec2 t=(uv-.5)*vec2(1.12,1.18)+.5;
 vec2 d=(t-point)*vec2(1.,.60);
 float a=dot(d,d);float contact=exp(-a*77.0),rim=exp(-a*33.0)-contact,body=exp(-a*12.);

 vec2 at=t;
 at.x-=p*(t.x-.5)*(.028+.102*body);
 at.y+=p*((t.y-.5)*(.045+.25*body)+.016*body);
 at+=p*(t-point)*(.49*contact-.27*rim);
 at-=shear*body*vec2(.36,.43);
 float dist=sqrt(a+.000001);
 float folds=(sin(77.*d.x+25.*d.y)+sin(63.*d.y-29.*d.x))*.5;
 float fold=(sin(atan(d.y,d.x)*12.+2.*sin(57.*dist)+12.*d.x)+sin(atan(d.y,d.x)*19.-17.*dist))*.5;
 float ripple=smoothstep(.025,.087,dist)*(1.-smoothstep(.09,.228,dist));
 at+=p*.007*vec2(fold,-fold)*ripple;
 at+=p*.006*folds*rim*vec2(1.,1.34);
 vec4 c=texture2D(photo,clamp(at,vec2(.0001),vec2(.9999)));
 float slope=(d.x*.57+d.y*.92)/(.082+dist*.2);
 float light=1.+p*(-.125*contact+.395*contact*slope+.082*rim+.09*rim*folds-.025*body+.063*ripple*fold);
 c.rgb*=light;c.rgb+=vec3(.074,.063,.049)*c.a*max(0.,p*rim*(slope+.6));
 gl_FragColor=c;
}`;
const quad=new Float32Array([-1,1,0,0,-1,-1,0,1,1,1,1,0,1,-1,1,1]);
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
function createPainter(){if(!thumbGPU&&!thumbCPU){if(canGPU)try{thumbGPU=surface(canvas,thumb,['press','shear'])}catch{canGPU=false}
  if(!thumbGPU){const ctx=canvas.getContext('2d');if(ctx)thumbCPU={ctx};else return false}}
 const v=original.currentSrc||original.src,ratio=Math.min(3,devicePixelRatio||1,(v.includes('-1920.')?1920:1120)/sample.offsetWidth,Math.sqrt((thumbGPU?2320000:1010000)/(sample.offsetWidth*sample.offsetHeight)));
 const w=Math.round(sample.offsetWidth*ratio*1.12),h=Math.round(sample.offsetHeight*ratio*1.18);
 if(w<2||h<2)return false;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;uploaded=''}
 if(uploaded!==v){if(thumbGPU)thumbGPU.upload(original);else{const g=thumbCPU.ctx;g.clearRect(0,0,w,h);g.imageSmoothingQuality='high';g.drawImage(original,w*.06/1.12,h*.09/1.18,w/1.12,h/1.18);thumbCPU.base=g.getImageData(0,0,w,h);thumbCPU.dest=g.createImageData(w,h)}uploaded=v}
 return true;
}
// Bilinear inverse sampling on a bounded area for clients without an accelerated canvas.
function softDent(){const {ctx,base,dest}=thumbCPU,w=base.width,h=base.height,src=base.data,out=dest.data;out.set(src);
 const cx=(px+.06)*w/1.12,cy=(py+.09)*h/1.18,r=w*.29;const y1=Math.min(h-1,Math.ceil(cy+r)),x1=Math.min(w-1,Math.ceil(cx+r)),x0=Math.max(1,Math.floor(cx-r));
 for(let y=Math.max(1,Math.floor(cy-r));y<y1;y++)for(let x=x0;x<x1;x++){
  const dx=(x-cx)/r,dy=(y-cy)/r,ds=dx*dx+dy*dy;if(ds>=1)continue;const b=(1-ds)**3,p=b*pressure,u=x+p*(dx*.39-(xp-px)*.81)*r,v=y+p*((dy*.39-(yp-py)*.7)*r+(py-.41)*h*.16);
  if(u<=0||u>=w-1||v<=0||v>=h-1)continue;const xi=u|0,yi=v|0,fx=u-xi,fy=v-yi,offset=(yi*w+xi)*4,bottom=offset+w*4,to=(y*w+x)*4,shade=1+p*(-.143+dx*.47+dy*.66);
  for(let n=0;n<4;n++)out[to+n]=(n===3?1:shade)*((src[offset+n]*(1-fx)+src[offset+n+4]*fx)*(1-fy)+(src[bottom+n]*(1-fx)+src[bottom+n+4]*fx)*fy);
 }ctx.putImageData(dest,0,0)
}
function dent(t){pressFrame=0;if(still()||!original.complete||!original.naturalWidth||document.hidden){resetPress();return}
 const dt=stampTime?clamp((t-stampTime)*.001,.004,.125):.016;stampTime=t;const f=1-Math.exp(-dt*25);px=lerp(px,xp,f);py=lerp(py,yp,f);
 const steps=Math.ceil(dt/.006);for(let s=0;s<steps;s++){const k=dt/steps;sp+=((goal-pressure)*(goal?368:296)-sp*(goal?30:21.4))*k;pressure+=sp*k}
 if(!goal&&Math.abs(pressure)<.0035&&Math.abs(sp)<.053){resetPress();return}
 if(canvas.hidden){if(!createPainter()){resetPress();return}dyeMoving?.cancel();canvas.hidden=false;original.style.opacity='0'}
 if(thumbGPU){const {gl,loc}=thumbGPU;thumbGPU.start();gl.uniform4f(loc[0],px,py,pressure,0);gl.uniform2f(loc[1],clamp(xp-px,-.105,.105)*pressure,clamp(yp-py,-.12,.12)*pressure);thumbGPU.strip(quad,4)}else softDent();
 if(Math.abs(sp)>.008||Math.abs(pressure-goal)>.001||Math.abs(px-xp)+Math.abs(py-yp)>.00016)pressFrame=requestAnimationFrame(dent)
}
function resetPress(){if(pressFrame)cancelAnimationFrame(pressFrame);pressFrame=0;canvas.hidden=true;original.style.opacity='';finger=null;pressure=sp=goal=stampTime=0;pressKey=false;sample.classList.remove('sunk')}
function deform(){if(!pressFrame&&!still()){stampTime=0;pressFrame=requestAnimationFrame(dent)}}
function position(e){const r=sample.getBoundingClientRect(),m=getComputedStyle(sample.parentNode).transform,mat=m==='none'?null:new DOMMatrixReadOnly(m).inverse();
 let dx=e.clientX-r.left-r.width*.5,dy=e.clientY-r.top-r.height*.5;
 xp=clamp(.5+(mat?mat.a*dx+mat.c*dy:dx)/sample.offsetWidth,.038,.962);yp=clamp(.5+(mat?mat.b*dx+mat.d*dy:dy)/sample.offsetHeight,.068,.94);
 if(canvas.hidden||pressure<.022){px=xp;py=yp}}
function release(e){if(finger===null||finger!==e.pointerId)return;finger=null;goal=0;sample.classList.remove('sunk');if(e.type!=='pointercancel'&&performance.now()-heldAt<105)sp=Math.max(6.9,sp);deform()}
sample.addEventListener('pointerdown',e=>{if(still()||e.button!==0||finger!==null)return;finger=e.pointerId;sample.setPointerCapture(e.pointerId);heldAt=performance.now();goal=1;sp=Math.max(sp,4.8);sample.classList.add('sunk');position(e);deform()});
sample.onpointermove=e=>{if(still())return;if(e.pointerId===finger){position(e);deform()}else if(e.pointerType==='mouse'&&finger===null&&e.buttons===0&&!pressKey){position(e);goal=.128;deform()}};
sample.onpointerleave=()=>{if(finger===null&&!pressKey){goal=0;deform()}};
sample.onpointerup=sample.onpointercancel=sample.onlostpointercapture=release;
sample.onkeydown=e=>{if(!still()&&[' ','Enter'].includes(e.key)){e.preventDefault();if(e.repeat)return;pressKey=true;px=xp=.5;py=yp=.54;goal=1;sp=4.2;deform()}};sample.onkeyup=sample.onblur=()=>{if(pressKey){pressKey=false;goal=0;deform()}};
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();resetPress();thumbGPU=null;uploaded='';canGPU=false});canvas.addEventListener('webglcontextrestored',()=>{canGPU=true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetPress()});
new IntersectionObserver(([e])=>{if(!e.isIntersecting&&finger===null&&!canvas.hidden)resetPress()}).observe(sample);
// No name or input string is posted to a server.
const sheetCoords={"Д":[0,2,0.0,0.0],"И":[0,2,100.0,0.0],"М":[0,2,0.0,100.0],"А":[0,2,100.0,100.0],"Б":[1,4,0.0,0.0],"В":[1,4,33.33333,0.0],"Г":[1,4,66.66667,0.0],"Е":[1,4,100.0,0.0],"Ё":[1,4,0.0,33.33333],"Ж":[1,4,33.33333,33.33333],"З":[1,4,66.66667,33.33333],"Й":[1,4,100.0,33.33333],"К":[1,4,0.0,66.66667],"Л":[1,4,33.33333,66.66667],"Н":[1,4,66.66667,66.66667],"О":[1,4,100.0,66.66667],"П":[1,4,0.0,100.0],"Р":[1,4,33.33333,100.0],"С":[1,4,66.66667,100.0],"Т":[1,4,100.0,100.0],"У":[2,4,0.0,0.0],"Ф":[2,4,33.33333,0.0],"Х":[2,4,66.66667,0.0],"Ц":[2,4,100.0,0.0],"Ч":[2,4,0.0,33.33333],"Ш":[2,4,33.33333,33.33333],"Щ":[2,4,66.66667,33.33333],"Ъ":[2,4,100.0,33.33333],"Ы":[2,4,0.0,66.66667],"Ь":[2,4,33.33333,66.66667],"Э":[2,4,66.66667,66.66667],"Ю":[2,4,100.0,66.66667],"Я":[2,4,0.0,100.0]};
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
  const [index,width,top]=alphabet[ch],el=document.createElement('i');el.className='felt';const [sheet,ncol,sx,sy]=sheetCoords[ch];el.style.setProperty('--glyph',`url('img/studio/letters-${sheet}.webp')`);el.style.setProperty('--gc',`${sx}% ${sy}%`);el.style.setProperty('--grid',ncol*100+'%');el.dataset.letter=ch;el.dataset.sheet=String(sheet);el.style.setProperty('--preview-at',`${index%6*20}% ${Math.floor(index/6)*20}%`);if(wovenSheets.has(sheet))el.classList.add('woven');else if(anim||lineVisible) getSheet(sheet);for(const [x,y] of mounts[ch]){const t=document.createElement('b');t.className='tab';t.style.setProperty('--x',x+'%');t.style.setProperty('--h',(y+10)+'%');el.append(t)}const cell=document.createElement('b');cell.className='soft-letter';cell.dataset.symbol=ch;el.append(cell);
  const i={el,width,a:old[k]?.a||0,v:old[k]?.v||0};items.push(i);hang.appendChild(el);
  el.onpointerdown=e=>{if(still()||hold)return;hold={item:i,ptr:e.pointerId,sx:e.clientX,sy:e.clientY,alpha:i.a,pull:0};el.setPointerCapture(e.pointerId);e.stopPropagation();kick(k,.95)};
  el.onpointermove=e=>{if(!hold||hold.item!==i||hold.ptr!==e.pointerId)return;hold.alpha=clamp((hold.sx-e.clientX)/(i.size*.57),-1.16,1.16);hold.pull=clamp((e.clientY-hold.sy)*.4,-rest*.56,rest*.4);schedule()};
  el.onpointerenter=e=>{if(!hold&&e.pointerType==='mouse')kick(k,e.movementX>0?-.75:.75)};
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(hold?.ptr===e.pointerId){hold=null;kick(k,i.a>0?-.98:.98)}};
  if(anim&&!still()&&old[k]?.el.dataset.letter!==ch)el.animate([{scale:'.32',opacity:0},{scale:'1.16',opacity:1,offset:.59},{scale:'1'}],{duration:525,easing:'ease-out'})
 }
 prepareLine();if(anim&&n)kick(n-1,.98)
}
field.addEventListener('input',e=>{if(!e.isComposing)nameUpdate()});field.addEventListener('compositionend',()=>nameUpdate());field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();field.blur()}};clear.onclick=()=>{field.value='';nameUpdate();field.focus()};
const watchLine=new IntersectionObserver(([e])=>{lineVisible=e.isIntersecting;line.classList.toggle('swinging',lineVisible);if(lineVisible){warmThread();if(!still())kick(-1,1.15);else restLine()}else restLine()},{threshold:.1});watchLine.observe(line);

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
const warm=new IntersectionObserver(events=>{for(const e of events){if(!e.isIntersecting)continue;const key=e.target;if(key===selv)startZip();if(key===line)warmThread();warm.unobserve(key)}},{rootMargin:'125% 0px'});warm.observe(selv);warm.observe(line);
// The card opens from the edge where it was touched, as if the top print was lifted.
const sunPrint=$('.sky .daylight');
for(const card of $$('.piece')){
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
$('.rock').onclick=()=>{if(!still()){kick(-1,2.1);squash($('.rock'),-1)}};
// The complete alphabet appears at once, even on a cold cache. Upgrade the texture
// of each sheet only after decoding it; never leave a gap between loops.
const textiles=new Map(),wovenSheets=new Set();
function getSheet(id){
 if(textiles.has(id))return;
 const im=new Image();textiles.set(id,im);im.decoding='async';im.fetchPriority=id<1?'auto':'low';
 im.onerror=()=>{textiles.delete(id)};
 im.onload=async()=>{
  try{await im.decode()}catch{if(!im.naturalWidth){textiles.delete(id);return}}
  if(id===-1){line.classList.add('quick-stitch');return}
  wovenSheets.add(id);for(const i of items)if(Number(i.el.dataset.sheet)===id)i.el.classList.add('woven');
 };
 im.src=id<0?'img/studio/first-stitches.webp':`img/studio/letters-${id}.webp`;
}
function warmThread(){line.classList.add('warm');getSheet(-1);getSheet(0)}
field.addEventListener('focus',()=>{warmThread();if(!navigator.connection?.saveData){getSheet(1);getSheet(2)}});
const resizeWatch=new ResizeObserver(()=>{resize();if(book.open){if(zz)pan(zz.x,zz.y);else positionSlide(index)}});resizeWatch.observe(document.body);
addEventListener('resize',()=>{if(stage.clientWidth!==W||Math.abs(stage.clientHeight-H)>2)resize()},{passive:true});addEventListener('scroll',()=>{if(!menu.hidden)setNav(false);schedule()},{passive:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden){last=0;schedule()}});
addEventListener('pageshow',()=>{resize();route()});$('main').addEventListener('toggle',e=>{if(e.target.tagName==='DETAILS')resize()},true);
nameUpdate(false);resize();route();
let interacted=false;
for(const action of ['pointerdown','wheel','keydown','touchstart'])addEventListener(action,()=>{interacted=true},{once:true,passive:true});
document.fonts.ready.then(()=>{resize();if(!interacted&&entryHash===location.hash&&!book.open)toSection(entryHash)});

})();