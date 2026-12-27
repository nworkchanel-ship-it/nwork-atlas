(() => {
  "use strict";
  const get = id => document.getElementById(id);
  const data = window.Atlas?.data || JSON.parse(get("workflows").textContent);
  // A 780 KiB data: URL in an inherited var() is re-tokenized for every
  // background that uses it. Keep the original bytes in this HTML, but pass
  // short, document-local URLs through the cascade and into the canvases.
  // Their lifetime is the document's (including history/BFCache restores).
  function printURL(uri){
    if(!URL.createObjectURL)return uri;
    const comma=uri.indexOf(',');
    const type=uri.slice(5,uri.indexOf(';')),base64=uri.slice(comma+1);
    let bytes;
    if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(base64);
    else{
      const binary=atob(base64);
      bytes=new Uint8Array(binary.length);
      for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
    }
    return URL.createObjectURL(new Blob([bytes],{type}));
  }
  // External sheets (especially file: in WebKit) may not expose cssRules.
  let rules;
  try{rules=get('atlas-style')?.sheet?.cssRules;}catch{}
  for(const rule of rules||[]){
    if(!rule.style)continue;
    for(const name of ['--plates','--stage-sheet']){
      const match=rule.style.getPropertyValue(name).match(/^\s*url\(["']?(data:image\/[\w.+-]+;base64,[\w+/=]+)["']?\)\s*$/);
      if(match)rule.style.setProperty(name,'url("'+printURL(match[1])+'")');
    }
  }
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  const motion=new EventTarget(),still=get('still');
  let quiet=false;
  try{quiet=localStorage.getItem('atlas:quiet')==='1';}catch{}
  function syncMotion(){
    motion.matches=preference.matches||quiet;
    still.hidden=preference.matches;
    still.setAttribute('aria-pressed',String(motion.matches));
    document.documentElement.toggleAttribute('data-still',motion.matches);
    motion.dispatchEvent(new Event('change'));
  }
  syncMotion();preference.addEventListener('change',syncMotion);
  still.addEventListener('click',()=>{
    quiet=!quiet;
    try{localStorage.setItem('atlas:quiet',quiet?'1':'0');}catch{}
    syncMotion();
  });
  const number = n => String(n).padStart(2, "0");
  const elem = (tag, cls, value) => {
    const item = document.createElement(tag);
    if (cls) item.className = cls;
    if (value !== undefined) item.textContent = value;
    return item;
  };
  const add = (host, tag, cls, value) => host.appendChild(elem(tag, cls, value));
  function button(host, label, icon, cls, onClick) {
    const control = add(host, "button", cls, icon);
    control.type = "button";
    control.title = label;
    control.setAttribute("aria-label", label);
    control.addEventListener("click", onClick);
    return control;
  }
  const total = number(data.routes.length);
  const sections = [];
  const artNames = {
    topics:"Лупа и вырезки из газет",youtube:"Катушки киноплёнки",boosty:"Студийный микрофон",news:"Газета и рупор",
    coding_mid:"Чертёжная линейка и макетный нож поверх бумажного макета интерфейса",
    coding_hard:"Инженерный циркуль, микросхема и шестерёнка на архитектурном чертеже",
    coding_xl:"Стальной сейф с наборным замком на оранжевом чертеже"
  };
  let activePlayer = null;
  const contents=(()=>{
    const wrapper=get("contents"),toggle=get("contents-toggle"),panel=get("menu");
    const hover=matchMedia("(any-hover: hover)");
    let mode="",timer;
    function show(source){
      clearTimeout(timer);
      if(source!=="hover" || !mode)mode=source;
      panel.inert=false;
      wrapper.classList.add("expanded");toggle.setAttribute("aria-expanded","true");
    }
    function hide(returnFocus=false){
      clearTimeout(timer);mode="";
      if(returnFocus)toggle.focus({preventScroll:true});
      panel.inert=true;wrapper.classList.remove("expanded");toggle.setAttribute("aria-expanded","false");
    }
    // On return the close button can uncover the contents toggle under a
    // stationary cursor. A synthetic pointerenter must not steal the next tap.
    wrapper.addEventListener("pointermove",e=>{
      if(e.pointerType!=="mouse"||!hover.matches)return;
      clearTimeout(timer);
      if(!mode&&(e.movementX||e.movementY))show("hover");
    },{passive:true});
    wrapper.addEventListener("pointerleave",e=>{
      if(e.pointerType==="mouse" && mode==="hover")timer=setTimeout(()=>hide(),210);
    });
    toggle.addEventListener("click",()=>{if(mode==="pinned")hide();else show("pinned");});
    toggle.addEventListener("keydown",event=>{
      if(event.key==="ArrowDown"){event.preventDefault();show("pinned");panel.querySelector("a")?.focus();}
    });
    panel.addEventListener("focusin",e=>{if(e.target.matches(":focus-visible"))show("pinned");});
    wrapper.addEventListener("focusout",e=>{if(e.relatedTarget&&!wrapper.contains(e.relatedTarget))hide();});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&mode){e.preventDefault();hide(wrapper.contains(document.activeElement));}});
    document.addEventListener("pointerdown",e=>{if(mode&&!wrapper.contains(e.target))hide();},{passive:true});
    return {hide,select(link,event){
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button!==0)return;
      event.preventDefault(); hide();
      if(activePlayer)activePlayer();
      const target=get(decodeURIComponent(link.hash.slice(1)));
      if(!target)return;
      if(location.hash!==link.hash)history.pushState(null,"",link.hash);
      target.tabIndex=-1;target.focus({preventScroll:true});
      target.scrollIntoView({block:"start",behavior:"instant"});
    }};
  })();

  // A contact print can be examined on the strip, then physically carried
  // onto the spread. All navigation still uses the real link and hash.
  let airborne=null;
  function dropPrint(){
    if(!airborne)return;
    const f=airborne;airborne=null;
    cancelAnimationFrame(f.raf);f.anim?.cancel();f.cut.remove();
  }
  for(const key of ['wheel','touchstart','pointerdown','keydown','resize','hashchange'])window.addEventListener(key,dropPrint,{passive:true,capture:true});
  motion.addEventListener('change',dropPrint);
  function carryPrint(link,event){
    if(event.defaultPrevented||event.shiftKey||event.ctrlKey||event.altKey||event.metaKey||event.button!==0)return;
    const to=get(link.hash.slice(1))?.querySelector('.exhibit-image');
    if(!to||motion.matches||!link.animate){contents.select(link,event);return;}
    dropPrint();
    const floating=link.querySelector('.proof-peel');
    const from=(floating&&link.matches(':hover,:focus-visible')&&matchMedia('(hover:hover) and (min-width:960px)').matches?floating:link.querySelector('.thumb')).getBoundingClientRect();
    const cut=elem('div','carried-photo');cut.dataset.ink=link.dataset.ink;
    cut.setAttribute('aria-hidden','true');cut.inert=true;add(cut,'span','thumb');
    const left=from.left+from.width/2,top=from.top+from.height/2;
    Object.assign(cut.style,{left:left+'px',top:top+'px',width:from.width+'px',height:from.width+'px'});
    const f=airborne={cut};document.body.append(cut);contents.select(link,event);
    queue();
    f.raf=requestAnimationFrame(()=>{
      if(f!==airborne)return;
      const b=to.getBoundingClientRect();
      const tx=b.left+b.width*.5-left,ty=b.top+b.height*.5-top;
      const size=Math.max(1,b.width*.87/Math.max(1,from.width)),side=tx>=0?1:-1;
      const key=(q,up,s,tilt,roll,opacity,offset)=>({offset,opacity,transform:`translate(-50%,-50%) translate3d(${tx*q}px,${ty*q-up}px,0) perspective(900px) rotateY(${side*tilt}deg) rotateZ(${side*roll}deg) scale(${s})`});
      f.anim=cut.animate([key(0,0,1,0,-5,1,0),key(.33,58,1+(size-1)*.41,46,11,1,.32),key(.83,22,size*.93,-20,-11,1,.68),key(.99,3,size,-2,-4,.79,.84),key(1,0,size*.99,0,-3,0,1)],{duration:640,easing:'cubic-bezier(.32,.03,.2,1)',fill:'both'});
      f.anim.onfinish=()=>{if(airborne===f)dropPrint();};
    });
  }
  function mountProof(link,route,index){
    const slip=add(link,'span','proof-peel');slip.setAttribute('aria-hidden','true');
    add(slip,'span','thumb');add(slip,'strong','',route.output);
    link.addEventListener('click',e=>carryPrint(link,e));
  }
  function chapterLink(host, route, i, mini) {
    const link = add(host, "a");
    link.href = "#" + route.id;
    link.dataset.ink = route.id;
    const thumb = add(link,"span","thumb");
    thumb.setAttribute("aria-hidden","true");
    const copy = add(link,"span","contact-copy");
    add(copy,"small","",number(i + 1) + " / " + total);
    add(copy,"b","",mini&&route.id==='coding_xl'?'Кодинг: XL':route.nav);
    if(mini)mountProof(link,route,i);
    if(!mini){link.style.setProperty("--row",i);link.addEventListener("click",event=>contents.select(link,event));}
  }
  const panoramas = [];
  let rootTimeline=null;
  try{
    if(typeof ScrollTimeline==='function')rootTimeline=new ScrollTimeline({source:document.scrollingElement,axis:'block'});
  }catch{} // Partial implementations use the scroll-driven JS fallback.
  const clamp = (value,lo,hi) => Math.max(lo,Math.min(hi,value));
  const svgNS = "http://www.w3.org/2000/svg";
  function vector(tag,attrs,parent) {
    const part=document.createElementNS(svgNS,tag);
    for(const [name,value] of Object.entries(attrs))part.setAttribute(name,value);
    parent.appendChild(part);
    return part;
  }
  // Foreground type comes from the exact node, including currently wrapped lines.
  // Enlarged type stays registered to the original print on the board.
  const rolePrints=new WeakMap(), printSources='.graph-node,.station-title,.phase-art,.packet,.current-handoff,.outcome-sticker,.finish-card,.finish-photo,.contact-cell';
  let stageFilm; // Resolve the sprite only when the artwork is actually used.
  // The auxiliary triggers are printed from their own DOM. A title, stage
  // illustration and a finished print never borrow the nearest model label.
  function printTrigger(source){
    const b=source.getBoundingClientRect(),w=source.offsetWidth,h=source.offsetHeight;
    if(!w||!h||!b.width||!b.height)return null;
    const card=elem('canvas'),d=Math.min(6,1740/Math.max(w,h),Math.sqrt(1420000/(w*h)));
    card.width=Math.ceil(w*d);card.height=Math.ceil(h*d);
    const c=card.getContext('2d',{willReadFrequently:true});if(!c)return null;
    c.scale(d,d);const st=getComputedStyle(source),section=source.closest('.gallery-chapter');
    const colored=source.matches('.finish-card,.outcome-sticker,.contact-cell');
    const matte=colored?st.getPropertyValue('--accent'):source.matches('.packet,.phase-art,.finish-photo')?'#f4f1e5':st.getPropertyValue('--paper-local');
    c.fillStyle=matte||'#f4f1e5';c.fillRect(0,0,w,h);
    const art=source.matches('.phase-art')?source:source.querySelector('.cell-art');
    if(art&&!stageFilm)stageFilm=loadPlate(document.documentElement,'--stage-sheet');
    if(art&&stageFilm.naturalWidth){
      const index=Number(art.dataset.motif||0),p=art.getBoundingClientRect(),sx=stageFilm.naturalWidth/3,sy=stageFilm.naturalHeight/3;
      c.drawImage(stageFilm,sx*(index%3),Math.floor(index/3)*sy,sx,sy,art===source?0:(p.left-b.left)*w/b.width,art===source?0:(p.top-b.top)*h/b.height,art===source?w:p.width*w/b.width,art===source?h:p.height*h/b.height);
    }else if(source.matches('.finish-photo')){
      const img=rolePrints.get(section),q=inks[section.id]?.quad;
      if(img?.naturalWidth){const sw=img.naturalWidth/(q===undefined?1:2),sh=img.naturalHeight/(q===undefined?1:2);c.drawImage(img,q===undefined?0:q%2*sw,q===undefined?0:Math.floor(q/2)*sh,sw,sh,4,4,w-8,h-8);}
    }
    const r=document.createRange(),walk=document.createTreeWalker(source,NodeFilter.SHOW_TEXT);
    for(let text=walk.nextNode();text;text=walk.nextNode()){
      const el=text.parentElement,css=getComputedStyle(el);
      if(!el.getClientRects().length||!text.data.trim()||el.closest('[aria-hidden=true]'))continue;
      c.font=`${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;c.fillStyle=css.color;c.textBaseline='middle';
      if('letterSpacing' in c)c.letterSpacing=css.letterSpacing==='normal'?'0px':css.letterSpacing;
      for(const m of text.data.matchAll(/\S+/gu)){
        r.setStart(text,m.index);r.setEnd(text,m.index+m[0].length);const v=r.getBoundingClientRect();if(!v.width)continue;
        c.fillText(css.textTransform==='uppercase'?m[0].toUpperCase():m[0],(v.left-b.left)*w/b.width,(v.top+v.height*.5-b.top)*h/b.height,v.width*w/b.width+.5);
      }
    }
    return card;
  }
  function typesetNode(source){
    if(!source.matches('.graph-node'))return null;
    const w=source.offsetWidth,h=source.offsetHeight,bitmap=elem('canvas');
    if(!w||!h)return null;
    const dpr=Math.min(5,1440/w,Math.sqrt(750000/(w*h)));
    bitmap.width=Math.ceil(w*dpr);bitmap.height=Math.ceil(h*dpr);
    const c=bitmap.getContext('2d',{willReadFrequently:true});if(!c)return null;
    c.scale(dpr,dpr);c.fillStyle='#21211e';c.strokeStyle='#38382f';c.lineWidth=.92;c.strokeRect(.5,.5,w-1,h-1);
    const bounds=source.getBoundingClientRect(),sx=w/bounds.width,sy=h/bounds.height;
    const sym=source.querySelector('.node-symbol'),sr=sym.getBoundingClientRect();
    c.save();c.translate((sr.left+sr.width*.5-bounds.left)*sx,(sr.top+sr.height*.5-bounds.top)*sy);c.fillStyle=getComputedStyle(sym).backgroundColor;
    if(source.dataset.family.startsWith('gpt')){c.beginPath();c.arc(0,0,5,0,2*Math.PI);c.fill();c.stroke();}
    else if(source.dataset.family.startsWith('claude')){c.beginPath();c.moveTo(0,-5);c.lineTo(5,5);c.lineTo(-5,5);c.fill();}
    else{c.rotate(Math.PI/4);c.fillRect(-5,-5,10,10);c.strokeRect(-5,-5,10,10);}c.restore();
    const range=document.createRange();
    for(const block of source.querySelectorAll('.node-copy>*')){
      const text=block.firstChild;if(!text||text.nodeType!==3||!block.offsetHeight)continue;
      const st=getComputedStyle(block);c.font=`${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
      c.fillStyle=st.color;c.textBaseline='alphabetic';
      if('letterSpacing' in c)c.letterSpacing=st.letterSpacing==='normal'?'0px':st.letterSpacing;
      const font=c.measureText('Нирgj'),asc=font.fontBoundingBoxAscent||parseFloat(st.fontSize)*.8;
      const desc=font.fontBoundingBoxDescent||parseFloat(st.fontSize)*.2;
      // Use the browser's *actual* wraps and glyph bounds, not a second layout.
      for(const word of text.data.matchAll(/\S+/gu)){
        range.setStart(text,word.index);range.setEnd(text,word.index+word[0].length);
        const b=range.getBoundingClientRect();if(!b.width||!b.height)continue;
        const x=(b.left-bounds.left)*sx,base=(b.top+b.height*.5-bounds.top)*sy+(asc-desc)*.5;
        const v=st.textTransform==='uppercase'?word[0].toUpperCase():word[0];
        c.fillText(v,x,base,b.width*sx+.2);
      }
    }
    // Print the ink on the intact surface only; no white fills or lightning marks.
    return bitmap;
  }
  // A continuous push-in. The board and its printed ink share one optical axis;
  // the near plane blocks every corner before the far plane becomes visible.
  // The only transparency in the near plane is a fibre-edged puncture.
  const apertureStock=document.querySelector('.fibre-stock');
  const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a),0,1);return u*u*(3-2*u);};
  // Integrate the push in log magnification. The virtual shutter follows
  // projected travel per exposure, not time per frame or a fixed blur radius.
  function pulseAt(t){
    const s=clamp((t-.065)/.824,0,1);
    return 16*s*s*(1-s)*(1-s);
  }
  function opticalPath(f,t){
    const {W,H,x,y,cover,rect:r}=f;
    const u=clamp(t/.486,0,1),q=u*u*u*(10+u*(-15+u*6));
    const drive=u*u*(1.42-.42*u);
    const x0=x+q*(W*.5-x),y0=y+q*(H*.5-y);
    const limit=Math.log(cover),coast=Math.max(0,t-.486);
    const zoom=Math.exp(limit*drive)*(1+1.84*(1-Math.exp(-limit*1.58*coast/(.486*1.84))));
    return {x:x0,y:y0,z:zoom,l:x0-(x-r.left)*zoom,top:y0-(y-r.top)*zoom,w:r.width*zoom,h:r.height*zoom};
  }
  function landingFrames(f,start){
    const frames=[];
    // Closed-form damped spring: rest -> short overshoot -> one small
    // correction. The very same samples run backward on quick dismissal.
    for(let i=0;i<=52;i++){
      const t=i/52,s=clamp((t-start)/(1-start),0,1);
      const k=Math.exp(-6.5*s)*(Math.cos(10.3*s)+6.5/10.3*Math.sin(10.3*s))*(1-smooth(.72,1,s));
      const z=1-.136*k,dy=13*k,dx=9*f.hand*k;
      frames.push({offset:t,transform:`perspective(1450px) translate3d(${dx}px,${dy}px,0) scale(${z}) rotateX(${k*4.2}deg) rotateY(${-k*f.hand*6}deg)`});
    }
    return frames;
  }
  function measureAxis(f){
    const r=f.rect,W=f.W=innerWidth,H=f.H=innerHeight;
    // The optical axis is the input pixel, including edge hits. Bleed is
    // supplied by the surrounding stock; never move a hit toward the centre.
    f.x=f.hitX;f.y=f.hitY;
    f.cover=clamp(1.44*Math.max(W/r.width,H/r.height),5.1,24);
    f.hand=clamp((f.x-r.left)/r.width-.5,-.5,.5);
  }
  const binding=(()=>{
    // One full-screen triangle: the edge lives in continuous texture space,
    // independent of mesh density. Text and pulp bend around the same opening.
    const vertex=`#version 300 es
      precision highp float;
      out vec2 coord;
      void main(){
        vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
        coord=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);
      }`;
    const fragment=`#version 300 es
      precision highp float;
      in vec2 coord;out vec4 result;
      uniform sampler2D ink,fibre;
      uniform vec4 press,mouth;
      uniform vec4 past,slit;
      vec4 shutter(sampler2D img,vec2 center,vec2 stepUV,float bias){
        // Finite exposure along the projected displacement, not a uniform
        // gaussian filter. Only moving pixels acquire a trail.
        vec2 delta=stepUV*.082;
        vec4 mid=texture(img,center,bias)*.20;
        for(int i=1;i<=4;i++){
          float q=float(i),weight=(5.-q)*.04;
          mid+=(texture(img,center+q*delta,bias)+texture(img,center-q*delta,bias))*weight;
        }
        return mid;
      }
      uniform vec2 viewport;
      uniform float phase,hand,aperture;
      float noise(vec2 v){vec3 b=fract(v.xyx*vec3(.1157,.1033,.1117));b+=dot(b,b.yzx+17.17);return fract((b.x+b.z)*b.y);}
      void main(){
        vec2 pixel=coord*viewport;
        vec2 uv=(pixel-press.xy)/press.zw;
        vec2 outside=max(-uv,uv-1.)*press.zw;
        float crop=max(outside.x,outside.y);
        float rim=smoothstep(.222,.414,phase);
        float plume=max(1.,rim*max(viewport.x,viewport.y)*1.2);
        if(crop>plume)discard;
        float footprint=1.-smoothstep(-.5,.5+plume,crop);
        footprint=mix(footprint,1.,smoothstep(.382,.417,phase));
        vec2 drift=(pixel-past.xy)/max(past.zw,vec2(1.))-uv;
        vec2 vel=clamp(drift,vec2(-.117),vec2(.117));
        float stroke=smoothstep(.44,.66,phase),fly=smoothstep(.57,.88,phase);
        vec4 pulp=vec4(.954,.942,.893,1.);
        vec2 warp=uv;
        float arc=0.;
        // Until the fissure opens blend is identically zero, across the
        // entire frame. Skip the fibre math, not a sample of either shutter.
        if(phase>.465){
          vec2 axis=(pixel-mouth.xy)/mouth.zw;
          float a=(.155+hand*.25)*(1.-stroke)-.066*fly;
          vec2 d=mat2(cos(a),-sin(a),sin(a),cos(a))*axis;
          float edge=length(d*vec2(2.92,3.28));
          float activeRim=(1.-smoothstep(.85,1.55,edge))*smoothstep(.4,.94,edge);
          d+=vec2(sin(15.*d.y+phase*14.+hand),cos(13.*d.x-phase*11.))*activeRim*(.011+.018*(1.-stroke));
          float blend=(1.-smoothstep(.438,.498,max(abs(d.x),abs(d.y))))*smoothstep(.465,.493,phase);
          if(blend>.001){
            vec2 exposure=clamp((pixel-slit.xy)/max(slit.zw,vec2(1.))-axis,vec2(-.09),vec2(.09));
            pulp=mix(pulp,shutter(fibre,d+.5,exposure*aperture*.97,1.5*aperture+.14),blend);
          }
          arc=activeRim*blend;
          warp-=.056*arc*vec2(d.x*.52,d.y)*smoothstep(.45,.55,phase);
        }
        float opacity=pulp.a;
        if(opacity<.001){result=vec4(0.);return;}
        float sheet=smoothstep(.89,.999,opacity);

        float grit=noise(floor(gl_FragCoord.xy));
        vec4 paint=vec4(0.);
        if(crop<3.&&phase<.91)paint=shutter(ink,clamp(warp,0.,1.),vel*aperture*1.40,.26+aperture*1.8);
        paint.a*=1.-smoothstep(-.45,1.,crop);
        float coverage=paint.a*(1.-.25*stroke-.56*fly);
        coverage*=sheet*(1.-.73*arc)*(1.-stroke*.075*grit);
        vec3 tint=mix(pulp.rgb,paint.rgb,coverage);
        tint+=(grit-.5)*(.019+.027*stroke);
        float density=footprint*smoothstep(.182,.225,phase)*(1.-smoothstep(.847,.94,phase));
        result=vec4(tint*opacity*density,opacity*density);
      }`;
    let gl=null,screen=null,program=null,images=[],loc={},busy=false,disabled=false,active=null,raf=0,emergency=null,loaded=null;
    const healthy=()=>program&&gl&&!gl.isContextLost();
    const canWarm=()=>!active&&!disabled&&!motion.matches&&!document.hidden&&!document.querySelector('dialog[open]')&&!!document.querySelector('.pin-board.in-frame,.overture.onstage');
    function allocate(canvas,W,H){
      const d=Math.min(devicePixelRatio||1,1.5,Math.sqrt(960000/(W*H)));
      const w=Math.round(W*d),h=Math.round(H*d);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    }
    function upload(i,source){
      gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,images[i]);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);gl.generateMipmap(gl.TEXTURE_2D);
    }
    function init(){
      busy=false;if(!canWarm()||healthy()||!apertureStock.naturalWidth)return;
      if(!screen){
        screen=elem('canvas','macro-print');screen.width=screen.height=1;screen.setAttribute('aria-hidden','true');
        screen.addEventListener('webglcontextlost',e=>{
          e.preventDefault();disabled=true;program=loaded=null;
          if(active?.mode==='optical'){usePrint(active);draw();}
        });
        screen.addEventListener('webglcontextrestored',()=>{disabled=false;schedule();});
      }
      let g;
      try{g=screen.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,premultipliedAlpha:true,failIfMajorPerformanceCaveat:true});}catch{}
      if(!g){disabled=true;return;}
      const p=g.createProgram();
      if(!p){disabled=true;return;}
      try{
        for(const [type,code] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,fragment]]){
          const s=g.createShader(type);g.shaderSource(s,code);g.compileShader(s);
          g.attachShader(p,s);g.deleteShader(s);
        }
        g.linkProgram(p);
        if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
        g.useProgram(p);gl=g;images=[];
        for(const name of ['viewport','press','mouth','ink','fibre','phase','hand','past','slit','aperture'])loc[name]=g.getUniformLocation(p,name);
        for(let i=0;i<2;i++){
          images.push(g.createTexture());g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,images[i]);
          g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
          g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
        }
        g.uniform1i(loc.ink,0);g.uniform1i(loc.fibre,1);upload(1,apertureStock);
        // A 1px swatch exercises the shader without measuring an arbitrary
        // (usually invisible) chapter or synchronising the GPU on pointerdown.
        upload(0,Object.assign(elem('canvas'),{width:1,height:1}));
        g.uniform2f(loc.viewport,1,1);g.uniform4f(loc.press,0,0,1,1);g.uniform4f(loc.mouth,.5,.5,1,1);
        g.drawArrays(g.TRIANGLES,0,3);g.flush();
        program=p;
      }catch(e){
        for(const tex of images)g.deleteTexture(tex);
        g.deleteProgram(p);disabled=true;program=loaded=null;
        // file: images can be drawn by Canvas but forbidden as GL textures.
        if(e.name!=='SecurityError')console.warn('Paper surface:',e.message);
      }
    }
    function requestStock(){
      if(!document.hidden&&!motion.matches&&!apertureStock.getAttribute('src')&&apertureStock.dataset.src)apertureStock.src=apertureStock.dataset.src;
    }
    function schedule(){
      if(healthy()||busy||!canWarm())return;
      requestStock();
      if(!apertureStock.naturalWidth)return;
      busy=true;
      if('requestIdleCallback' in window)requestIdleCallback(init);
      else setTimeout(init,120);
    }
    apertureStock.addEventListener('load',schedule);
    function usePrint(a){
      if(!emergency)emergency=elem('canvas','macro-print');
      const {f}=a;allocate(emergency,f.W,f.H);a.ctx=emergency.getContext('2d');
      a.mode='print';a.visible=undefined;f.curtain.replaceChildren(emergency);emergency.dataset.renderer='print';
    }
    // Keep one immutable proof. A GPU readback here would block the input task.
    function stage(ink,W,H){
      if(active||!healthy())return false;
      try{
        allocate(screen,W,H);
        if(loaded!==ink){
          loaded=null;upload(0,ink);
          if(gl.isContextLost())return false;
          loaded=ink;
        }
        return true;
      }catch{return false;}
    }
    function mount(f,clock){
      const optical=stage(f.proof,f.W,f.H),a=active={f,clock,mode:'optical'};
      if(optical){
        gl.viewport(0,0,screen.width,screen.height);gl.useProgram(program);
        gl.uniform2f(loc.viewport,f.W,f.H);gl.uniform1f(loc.hand,f.hand);
        screen.dataset.renderer='optical';f.curtain.replaceChildren(screen);
      }else usePrint(a);
      draw();
    }
    function render2d(a,p,x,y,w,h,t,shutter){
      const {f,ctx:c}=a;if(!c)return;
      c.setTransform(emergency.width/f.W,0,0,emergency.height/f.H,0,0);c.clearRect(0,0,f.W,f.H);
      const bleed=smooth(.215,.412,t)*Math.max(f.W,f.H)*1.28;
      c.save();c.beginPath();c.rect(p.l-bleed,p.top-bleed,p.w+2*bleed,p.h+2*bleed);c.clip();
      c.fillStyle='#f3f0e4';c.fillRect(0,0,f.W,f.H);
      if(t>.467){c.clearRect(x-w*.5,y-h*.5,w,h);c.drawImage(apertureStock,x-w*.5,y-h*.5,w,h);}
      c.globalCompositeOperation='source-atop';c.globalAlpha=1-.22*smooth(.44,.62,t)-.6*smooth(.57,.86,t);
      const opacity=c.globalAlpha;
      for(const dt of [-.010,.010,-.005,.005,0]){
        const v=opticalPath(f,clamp(t+dt*shutter*1.45,0,1));c.globalAlpha=opacity*(dt===0?.56:.19);
        c.drawImage(f.proof,v.l,v.top,v.w,v.h);
      }
      c.restore();
      emergency.style.opacity=smooth(.182,.225,t)*(1-smooth(.847,.94,t));
    }
    function draw(){
      cancelAnimationFrame(raf);raf=0;if(!active)return;
      const {f,clock}=active,t=clamp((clock.currentTime||0)/f.duration,0,1);
      if(!document.hidden&&clock.playState==='running')raf=requestAnimationFrame(draw);
      if(active.mode==='optical'&&!healthy())usePrint(active);
      const optical=active.mode==='optical';
      // Clear exactly once on crossing either transparent tail, including an
      // interrupted return. A detached canvas may still contain its last frame.
      if(t<=.182||t>=.94){
        if(active.visible!==false){
          if(optical)gl.clear(gl.COLOR_BUFFER_BIT);
          else active.ctx?.clearRect(0,0,Math.max(f.W,emergency.width),Math.max(f.H,emergency.height));
          active.visible=false;
        }
        return;
      }
      active.visible=true;
      const p=opticalPath(f,t);
      const W=f.W,H=f.H;
      function hole(u){
        const a=smooth(.435,.928,u),v=clamp((u-.437)/.48,0,1),growth=v*v*(1.5+.66*v);
        return {x:W*(.5+(1-a)*f.hand*.135),y:H*(.5+.036*(1-a)-.029*Math.sin(a*3.14)),
          w:Math.max(2,W*(.39*smooth(.44,.574,u)+1.77*growth)),h:Math.max(2,H*(.04*smooth(.463,.584,u)+1.99*growth))};
      }
      const dt=(f.leaving?-.024:.018), prev=clamp(t-dt,0,1),before=opticalPath(f,prev),last=hole(prev);
      const speed=Math.abs(Math.log(p.z/before.z))+.95*Math.hypot((p.x-before.x)/W,(p.y-before.y)/H);
      const {x,y,w,h}=hole(t);
      const edgeSpeed=Math.hypot((w-last.w)/W,(h-last.h)/H);
      const shutter=pulseAt(t)*Math.tanh(8.5*speed+6.4*edgeSpeed);
      if(optical){
        gl.clear(gl.COLOR_BUFFER_BIT);
        // Conservative bounds for the shader's crop>plume discard. The
        // triangle, derivatives, grain coordinates and resolution stay intact.
        if(t<.414){
          const pad=2+smooth(.222,.414,t)*Math.max(W,H)*1.2;
          const sx=screen.width/W,sy=screen.height/H;
          const l=Math.floor((p.l-pad)*sx),b=Math.floor((H-p.top-p.h-pad)*sy);
          gl.enable(gl.SCISSOR_TEST);
          gl.scissor(l,b,Math.ceil((p.w+2*pad)*sx)+1,Math.ceil((p.h+2*pad)*sy)+1);
        }
        gl.uniform1f(loc.aperture,shutter);
        gl.uniform4f(loc.past,before.l,before.top,before.w,before.h);gl.uniform4f(loc.slit,last.x,last.y,last.w,last.h);
        gl.uniform4f(loc.press,p.l,p.top,p.w,p.h);gl.uniform4f(loc.mouth,x,y,w,h);gl.uniform1f(loc.phase,t);
        gl.drawArrays(gl.TRIANGLES,0,3);
        if(t<.414)gl.disable(gl.SCISSOR_TEST);
      }else render2d(active,p,x,y,w,h,t,shutter);
    }
    function end(){cancelAnimationFrame(raf);raf=0;active=null;screen?.remove();emergency?.remove();}
    return {schedule,requestStock,stage,mount,resume:draw,end};
  })();
  // A playable, illustrative decision for each frame. These are not run logs.
  // All addresses, transfers, role order and optional routes come from the atlas.
  function situation(question,yes,no,why,options={}){return {question,yes,no,why,...options};}
  const casesByRoute={
    topics:{
      collect:situation('Герой уже был в новостях Boosty. Можно брать его на YouTube?', 'Оставить в подборке','Вычеркнуть как повтор','Новости Boosty не закрывают героя для большого ролика.'),
      corpus:situation('Остались пересказы. В кадре почти ничего нет. Куда с этим?', 'Добрать живые сцены','Отдать стратегам','Сначала нужны сами сцены со звуком. Возвращаемся на сбор.',{branch:true}),
      strategies:situation('Тема набрала 14 из 30 за попадание в аудиторию. В топ?', 'Оставить за бортом','Поставить в топ','Порог для топа - 15 из 30.'),
      debate:situation('Двое поставили REJECT. Остальные за. Куда уходит заявка?', 'Назад на сбор','Сразу в арбитраж','Двух вето достаточно, чтобы вернуться за фактурой.',{branch:true}),
      delivery:situation('Арбитр забраковал все темы. Что выдаём?', 'Идём на добор','Публикуем лучшую','Даже у финального арбитра есть право вето.',{branch:true})
    },
    youtube:{
      collect:situation('Нашли цитату в нарезке. Вырезано полфразы. Что в архив?', 'Оригинал с таймкодом','Пересказ из нарезки','Для цитаты нужны оригинал, точные слова и время.'),
      corpus:situation('Все сцены уже проверены со звуком. Карта глав готова.', 'Сразу к авторам','Ещё один видеодобор','Когда материала хватает, видеодобор можно пропустить.',{branch:true}),
      video:situation('Нужна одна реплика из двухчасового подкаста. С чего начать?', 'Найти её в субтитрах','Смотреть всё целиком','Сначала находим фрагмент, потом слушаем его с контекстом.'),
      authors:situation('Первый автор закончил текст. Показать его двум остальным?', 'Оставить вслепую','Разослать образец','У авторов общий бриф, но три независимых черновика.'),
      assembly:situation('В банке шесть шуток. Одна уже звучит в основном тексте.', 'Заменить повтор','Оставить все шесть','К основной шутке нужны ещё шесть других вариантов.'),
      review:situation('Лимит Claude закончился. Что делать с проверкой?', 'Продолжить без Opus','Остановить выпуск','Opus участвует по квоте. Факты и читку всё равно проверяем.'),
      delivery:situation('Проверка канона нашла длинные реплики. Уже собирать DOCX?', 'Исправить и проверить','Собрать как есть','До сборки проверка должна пройти без нарушений.')
    },
    boosty:{
      collect:situation('Хорошая сцена пригодится и для YouTube. Брать её в Boosty?', 'Сохранить для обоих','Запретить повтор','У этих выпусков нет общего стоп-листа.'),
      corpus:situation('Выпуск строится на письмах. Ни одного ролика в плане.', 'Сразу к авторам','Обязать смотреть видео','Для текстового выпуска видеочек можно пропустить.',{branch:true}),
      video:situation('В кадре смотрят за дверь. Вся шутка в том, что слышно оттуда.', 'Проверить со звуком','Оставить стоп-кадр','На видеочеке важна и звуковая дорожка.'),
      authors:situation('В студии одна камера. Как выделить добивку?', 'Крупнее на Х2)','Снять сбоку','Для Boosty меняем крупность того же плана.'),
      assembly:situation('Три версии на столе. Кто собирает цельный выпуск Boosty?', 'Carbon High','Neon XHigh','Финальный текст ролика Boosty собирает Carbon High.'),
      review:situation('У Opus нет квоты. Кто сверит слова с записью?', 'Neon High','Никто до пополнения','Без Opus проверка остаётся на Neon High.'),
      delivery:situation('Финальный DOCX собран. Какой документ нужен в пару?', 'Редакторский с 6x','Копия без цвета','Редакторская версия содержит альтернативные шутки.')
    },
    news:{
      collect:situation('Один ролик попал в ленту под четырьмя заголовками.', 'Сохранить оригинал','Завести четыре новости','Один повод оставляем один раз, оригинал кладём в архив.'),
      select:situation('В заголовке скандал, в источнике нет ни клипа, ни цитаты.', 'Снять с отбора','Поставить первым','Для реакции нужна сама сцена или яркая реплика.'),
      authors:situation('В сценарии два клипа подряд. Чего не хватает между ними?', 'Реакции ведущего','Ещё одного клипа','Не ставим подряд две вставки без реакции.'),
      assembly:situation('Три автора написали выпуск. Кто сводит его в один текст?', 'Carbon High','Astra XHigh','Цельный выпуск собирает Carbon High.'),
      review:situation('Клип длится 14 секунд. Смысл помещается в последние восемь.', 'Оставить восемь','Взять все четырнадцать','В новостях клип длится не больше десяти секунд.'),
      delivery:situation('Оба документа готовы. Что ещё положить рядом?', 'Архив оригиналов','Только список тем','К выпуску прикладываем локальные исходники.')
    },
    coding_mid:{
      recon:situation('Нужно исправить системный баг. Внешний вид не меняется.', 'Оставить у Neon','Заказать новый UI','В лёгком режиме без интерфейса Neon High работает сам.'),
      design_ui:situation('Astra заметила проблему в соседнем модуле за пределами задачи.', 'Передать Neon на проверку','Сразу править модуль','Выходить за границы оговорённых файлов нельзя.'),
      integrate:situation('Сборка прошла. Новую кнопку ещё ни разу не нажимали.', 'Запустить и нажать','Сдать по логу сборки','Нужна проверка работающего интерфейса, а не только компиляции.'),
      visual_fix:situation('Отступ исправили по скриншоту. Что теперь?', 'Снова запустить','Закрыть без проверки','После правки нужно проверить новый кадр в приложении.',{branch:true}),
      ship:situation('Приложение прошло проверку. Как человек найдёт результат?', 'Дать путь или ссылку','Написать «готово»','Вместе с результатом передаём точный путь или ссылку.')
    },
    coding_hard:{
      facts:situation('Есть только описание задачи. Отправлять его архитектору?', 'Сначала сверить среду','Сразу звать Astra Max','Neon проверяет реальные ограничения и готовит точку отката.'),
      plan_debate:situation('Чертёж готов. Кто сверит его с железом и определит границы файлов?', 'Neon XHigh','Ещё раз Astra Max','У Astra Max один проход без правок. Дальше чертёж сверяет Neon XHigh.'),
      parallel_build:situation('Меняется только ядро. Экранов и 3D в задаче нет.', 'Всё пишет Neon XHigh','Разделить код с Astra','Astra XHigh подключается к реализации только для UX, UI или 3D.'),
      merge_probe:situation('Сборка прошла, но на первом запуске приложение упало.', 'Вернуть в сборку','Отправить на сдачу','Критический сбой возвращает код в работу.',{branch:true}),
      blind_audit:situation('В отчёте Astra отмечен P0. На живом запуске сбоя пока нет.', 'Проверить по коду','Сразу внести правку','Neon перепроверяет находки до исправления.'),
      polish_ship:situation('После правки нужно проверить сборку ещё раз. Куда вернуться?', 'На склейку и пробы','К новому архитектору','Повторная сборка идёт на пробы, а не на новый круг архитектуры.',{branch:true})
    },
    coding_xl:{
      xl_dossier:situation('Состояние системы снято. До любых правок осталось сделать…','Точку отката','Чистовую сборку','Сначала нужен способ вернуть прежнее состояние.'),
      xl_architect:situation('Чертежи Opus 5.6 и Astra Max спорят по узлу. Что запустить на разбор?', 'Кросс-спор Astra --resume','Повторить Opus 5.6','Спор архитектуры снимает бесплатный Astra Max --resume в Hermes 1.1; 2-й вызов Opus 5.6 на Шаге 4 нужен только для ядра и безопасности.'),
      xl_build:situation('Astra Persistent в реализации упёрлась в соседний модуль за границами плана.', 'Остановить и сверить план','Расширить задачу самой','Границы «что меняем / что НЕ трогаем» из PLAN_FINAL.md обязательны даже для Astra Persistent.'),
      xl_audit:situation('На живом тесте подтвердился критический сбой. Куда теперь?', 'Вернуть в сборку','Выпустить как есть','Подтверждённый критический сбой возвращает модуль в работу.',{branch:true}),
      xl_ship:situation('Поправили последний P0 после приёмки. Что обязательно сделать перед сдачей?', 'Повторный live-гейт + E2E','Сдать сразу после коммита','Железный live-гейт (перечек diff, установка сборки, E2E и 0 новых .ips) обязателен ПОСЛЕ последнего коммита.')
    }
  };
  // A darkroom belongs to the open spread. The state is per frame, not a
  // second copy of the workflow and not a stream of simulated model calls.
  const darkroom=(()=>{
    const d=get('notes'),q=s=>d.querySelector(s),rail=q('.room-rail'),rack=q('.darkroom');
    const lens=q('.lens-frame'),glass=q('.lightwell'),scale=q('.lens-scale'),gate=q('.print-gate');
    const aperture=q('.iris-leaves'),guide=q('.lab-guide'),auto=q('.lab-auto'),live=q('.lab-announce');
    const badge=q('.lab-number'),expand=q('.lab-open'),back=q('.lab-back'),spread=q('.room-spread');
    const indicators=Array.from(q('.lock-meter').children),memory=new Map();
    const narrow=matchMedia('(max-width: 759px), (max-aspect-ratio: 4/5)');
    const step=30, tau=Math.PI*2;
    let frame=null,drag=null,swallow=null,shutter=null;
    const glint=q('.optical-glint');
    // One clock for the barrel and the reflection. Retargeting two CSS
    // transitions on every mousemove used to cancel both almost every frame.
    const tilt={x:0,y:0,tx:0,ty:0,last:0,raf:0};
    function holdTilt(){
      cancelAnimationFrame(tilt.raf);tilt.raf=tilt.last=0;
      tilt.tx=tilt.x;tilt.ty=tilt.y;
    }
    function followTilt(now){
      tilt.raf=0;
      if(d.dataset.journey!=='reading'||!d.open||motion.matches||drag||document.hidden)return;
      const k=1-Math.exp(-(tilt.last?Math.min(now-tilt.last,48):16)/62);
      const dx=tilt.tx-tilt.x,dy=tilt.ty-tilt.y;
      if(Math.max(Math.abs(dx),Math.abs(dy))<.00065){
        tilt.x=tilt.tx;tilt.y=tilt.ty;tilt.last=0;
      }else{
        tilt.x+=dx*k;tilt.y+=dy*k;tilt.last=now;
        tilt.raf=requestAnimationFrame(followTilt);
      }
      const {x,y}=tilt;
      lens.style.transform=x||y?`perspective(1600px) rotateX(${-y*4.3}deg) rotateY(${x*5}deg)`:'';
      glint.style.translate=x||y?`${x*21}% ${y*20}%`:'';
    }
    function aimTilt(x,y){
      tilt.tx=x;tilt.ty=y;
      if(!tilt.raf&&(x!==tilt.x||y!==tilt.y))tilt.raf=requestAnimationFrame(followTilt);
    }
    function label(b,v){b.textContent=v;b.setAttribute('aria-label',v);b.title=v;}
    function goFocus(node){node?.focus({preventScroll:true});}
    function msg(text){live.textContent=text;}
    const pulses=new Map();let swingTimer=0,lastSwing=0;
    function pulse(node,kf,ms,ease='cubic-bezier(.21,.72,.16,1)'){
      if(motion.matches||!node.animate)return;
      pulses.get(node)?.cancel();
      const a=node.animate(kf,{duration:ms,easing:ease});
      pulses.set(node,a);
      const clear=()=>{if(pulses.get(node)===a)pulses.delete(node);};
      a.addEventListener('finish',clear);a.addEventListener('cancel',clear);return a;
    }
    // Typeset the witness marks and serial on opposite arcs of the bezel.
    const ns='http://www.w3.org/2000/svg';
    function svg(host,name,attrs){const node=document.createElementNS(ns,name);for(const [attr,value] of Object.entries(attrs))node.setAttribute(attr,value);return host.appendChild(node);}
    const engraving=svg(scale,'svg',{viewBox:'0 0 600 600',focusable:'false'});
    for(const [id,path,text] of [['top','M 52 300 A248 248 0 0 1 548 300','N W O R K     /     О П Т И К А'],['bottom','M 38 300 A262 262 0 0 0 562 300','35  ММ      •      1 : 1.8      •      СЕРИЯ  06']]){
      svg(engraving,'path',{d:path,id:'inscription-'+id,fill:'none'});
      const type=svg(engraving,'text',{'text-anchor':'middle'});
      svg(type,'textPath',{href:'#inscription-'+id,startOffset:'50%'}).textContent=text;
    }
    // Three compound paths instead of a DOM node for each engraved tick.
    const strokes=['','',''];
    for(let i=0;i<120;i++){
      const a=i*tau/120,k=!i?2:i%5===0?1:0;
      const point=r=>(300+Math.sin(a)*r).toFixed(2)+' '+(300-Math.cos(a)*r).toFixed(2);
      strokes[k]+='M'+point(235)+'L'+point(k?225:231);
    }
    strokes.forEach((path,i)=>svg(engraving,'path',{d:path,stroke:i===2?'var(--pink)':i?'#fff7dd':'#b9b7a7','stroke-width':i===2?5:i?2:1}));
    for(let i=0;i<10;i++)add(aperture,'i').style.setProperty('--n',i);
    const names=['Внешнее','Среднее','Внутреннее'];
    const discs=names.map((name,n)=>{
      const ring=button(glass,name+' кольцо','','glass-ring',e=>{
        if(e.detail&&swallow===ring){swallow=null;return;}
        if(!playable(n))return;
        // A short press advances one detent towards the index, no precision required.
        detent(n,frame.state.dials[n]-Math.sign(frame.state.dials[n]));
      });
      ring.setAttribute('aria-describedby','lab-guide');ring.dataset.ring=n;
      const rot=add(ring,'span','rotor'),art=add(rot,'i','gel');
      const pin=add(rot,'span','witness');pin.setAttribute('aria-hidden','true');
      ring.addEventListener('pointerdown',e=>{
        if(e.button!==0||e.isPrimary===false||drag||!playable(n))return;
        holdTilt();swallow=null;const b=glass.getBoundingClientRect(),cx=b.left+b.width/2,cy=b.top+b.height/2;
        drag={id:e.pointerId,n,cx,cy,x:e.clientX,y:e.clientY,a:Math.atan2(e.clientY-cy,e.clientX-cx),turn:frame.state.dials[n]*step,moved:false};
        ring.setPointerCapture(e.pointerId);
      });
      ring.addEventListener('pointermove',e=>{
        const g=drag;if(!g||g.id!==e.pointerId||n!==g.n)return;
        if(!g.moved&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<4)return;
        const x=e.clientX-g.cx,y=e.clientY-g.cy;
        if(Math.hypot(x,y)<7)return;
        const a=Math.atan2(y,x),diff=a-g.a;g.a=a;g.moved=true;
        g.turn+=Math.atan2(Math.sin(diff),Math.cos(diff))*360/tau;
        rot.style.transition='none';rot.style.transform=`rotate(${g.turn}deg)`;
        ring.toggleAttribute('data-near',Math.abs(g.turn-360*Math.round(g.turn/360))<step*.62);
      });
      function release(e){
        const g=drag;if(!g||g.id!==e.pointerId||n!==g.n)return;drag=null;
        ring.removeAttribute('data-near');rot.style.transition='';
        if(!g.moved)return;
        if(e.type!=='pointerup'){paint(n);return;}
        swallow=ring;const turns=Math.round(g.turn/360);
        const tick=Math.abs(g.turn-turns*360)<step*.62?turns*12:Math.round(g.turn/step);
        detent(n,tick);
      }
      for(const type of ['pointerup','lostpointercapture','pointercancel'])ring.addEventListener(type,release);
      ring.addEventListener('keydown',e=>{
        if(!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','Home'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return;
        e.stopPropagation();e.preventDefault();if(!playable(n))return;
        detent(n,e.key==='Home'?0:frame.state.dials[n]+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1));
      });
      return {ring,rot,art};
    });
    function playable(n){return frame&&d.dataset.journey!=='return'&&!shutter&&!frame.state.exposed&&frame.state.dials[n]!==0&&(!narrow.matches||d.dataset.lab==='open');}
    function paint(n){
      const disc=discs[n],tick=frame.state.dials[n],fixed=tick===0;
      // Stay on the same revolution when the pointer crosses the 12 o'clock mark.
      disc.rot.style.transform=`rotate(${(tick+frame.turns[n]*12)*step}deg)`;
      const text=names[n]+' кольцо. '+(fixed?'Совмещено':`До метки: ${Math.abs(tick)}. ${tick>0?'Против часовой стрелки':'По часовой стрелке'}`);
      disc.ring.setAttribute('aria-label',text);disc.ring.removeAttribute('title');
      disc.ring.setAttribute('aria-disabled',String(fixed));indicators[n].classList.toggle('lit',fixed);
    }
    function detent(n,raw){
      const k=Math.round(raw/12);frame.turns[n]+=k;frame.state.dials[n]=raw-12*k;
      paint(n);const count=frame.state.dials.filter(v=>!v).length;
      if(!frame.state.dials[n]){
        pulse(indicators[n],[{scale:1.8},{scale:1}],240);
        msg('Совмещено колец: '+count+' из трёх.');
        if(document.activeElement===discs[n].ring&&count<3)goFocus(discs[frame.state.dials.findIndex(Boolean)].ring);
      }
      if(count===3)expose();
    }
    function setArt(node,art){
      node.classList.toggle('test-photo',!!art);
      if(art)node.dataset.art=art;else delete node.dataset.art;
    }
    function plate(stage,route){
      if(!stage)return '';
      const override=route.id==='topics'?'':route.id==='news'?'research':route.id==='boosty'?'asr-gigaam':'video';
      return ({collect:override,corpus:'research',video:'montage_video',select:'humor',authors:'long_script',strategies:'long_script',debate:'hermes_vs_codex',assembly:'montage',review:'research',recon:'research',integrate:'hermes_vs_codex',visual_fix:'images',facts:'research',parallel_build:'images',merge_probe:'montage',blind_audit:'hermes_vs_codex',xl_dossier:'research',xl_build:'images',xl_audit:'hermes_vs_codex'})[stage.id]||'';
    }
    function collected(route,s){
      if(!s)return false;
      const key=route.id+':'+s.id;
      return !!(memory.get(key)?.passed||memory.get(key+':scope')?.passed);
    }
    let railRoute=null,unlockFrame=0;
    function markRail(){
      const {route,index}=frame,build=route!==railRoute;
      if(build){railRoute=route;rail.replaceChildren();}
      for(let i=0;i<=route.stages.length;i++){
        const s=route.stages[i],done=collected(route,s);
        const jump=rail.children[i]||button(rail,'',s?number(i+1):'Итог','frame-stop',()=>{if(i!==frame.index)travel(i);});
        const title=(s?number(i+1)+' · '+s.name:'Итог')+(done?' · пройдено':'');
        if(jump.title!==title){jump.setAttribute('aria-label',title);jump.title=title;}
        if(i===index)jump.setAttribute('aria-current','step');else jump.removeAttribute('aria-current');
        jump.classList.toggle('punched',!!done);
      }
    }
    function mobile(open,focus=true,fit=true){
      const split=narrow.matches,show=split&&open;
      d.dataset.lab=show?'open':'closed';
      q('.note-content').inert=show;
      for(const el of [q('.exposure'),q('.rig-head'),q('.rig-foot')])el.inert=split&&!show;
      if(!d.open)return;
      if(!show&&fit)flightDeck.fit(false);
      if(focus)goFocus(show?back:split?expand:q('.close'));
      if(show)pulse(q('.exposure'),[{scale:'.78',translate:'0 12%'},{scale:'1.014',translate:'0 0',offset:.8},{scale:'1'}],345);
    }
    function travel(index,person){
      if(!frame||d.dataset.journey==='return')return;
      const route=frame.route,forward=index>=frame.index;
      openNotes(route,index,person);
      if(narrow.matches)goFocus(expand);
      const now=performance.now(),swing=()=>{
        if(d.open&&!document.hidden&&d.dataset.journey!=='return')pulse(lens,[{transform:`rotate(${forward?22:-22}deg) scale(.85)`,opacity:.42},{transform:'rotate(-1deg) scale(1.01)',opacity:1,offset:.8},{transform:'none'}],420);
      };
      if(!motion.matches){if(now-lastSwing<200)swingTimer=setTimeout(swing,100);else swing();}
      lastSwing=now;
      msg((route.stages[index]?.name||route.output)+(person?' / '+data.people[person].name:''));
    }
    function preview(){
      const {state,stage}=frame;
      q('.lab-open span').textContent=!stage?'Смотреть отпечаток':state.passed?'Смотреть оттиск':state.exposed?'Решить задачу':'В фотолабораторию';
      badge.textContent=stage?(narrow.matches?'Кадр ':'Фотолаборатория  /  Кадр ')+number(frame.index+1)+' / '+number(frame.route.stages.length):'Отпечаток';
      guide.replaceChildren();label(auto,'Автофокус');
      add(guide,'b','','Сведи метки на 12 часов');add(guide,'span','',stage?'Крути кольца или нажимай на них, чтобы проявить задачу.':'Собери снимок, чтобы увидеть итог связки.');
    }
    function reset(){
      if(!frame)return;
      if(shutter)finishShutter();
      const {route,index,person,key}=frame;
      memory.delete(key);mount(route,index,person,true);
      if(narrow.matches)mobile(true,false);
      goFocus(discs[0].ring);msg('Кольца сброшены.');
    }
    function sendNext(to,person,branch){
      if(branch)frame.state.sentBack=true;
      const ghost=!motion.matches&&!narrow.matches&&gate.animate?gate.cloneNode(true):null;
      travel(to,person);
      if(ghost){
        ghost.inert=true;ghost.setAttribute('aria-hidden','true');ghost.className='print-gate lab-ghost';
        for(const c of ghost.querySelectorAll('[id]'))c.removeAttribute('id');
        gate.parentNode.appendChild(ghost);
        const fly=pulse(ghost,[{transform:'rotate(-2deg)'},{transform:'translateY(-7%) rotate(3deg)',offset:.29},{transform:'translateY(130%) rotate(11deg) scale(.8)',opacity:0}],390,'cubic-bezier(.4,.01,.77,.62)');
        fly.onfinish=fly.oncancel=()=>ghost.remove();
      }
    }
    function showProof(focus=false){
      const {route,index,stage,state,job,art,key}=frame;
      rack.dataset.exposed='yes';glass.inert=true;gate.hidden=false;gate.replaceChildren();
      guide.replaceChildren();label(auto,'Сначала');auto.title='Заново проявить этот кадр';auto.setAttribute('aria-label',auto.title);
      // A newly added step with no quiz is complete once its print is exposed.
      if(stage&&!job&&!state.passed){state.passed=true;markRail();}
      const end=!stage,passed=state.passed||end;
      gate.dataset.result=passed?'pass':'pick';
      const head=add(gate,'div','ticket-line');add(head,'span','',end?'NWORK / ТИРАЖ':passed?'NWORK / ОТТИСК':'NWORK / ПРОБА');add(head,'span','',end?number(route.stages.length)+' КАДР.':'№ '+number(index+1));
      const photo=add(gate,'div','paper-shot');setArt(add(photo,'i','gel'),art);
      add(photo,'span','ticket-stamp',end?'ФИНАЛ':passed?'ПРИНЯТО':'');
      const body=add(gate,'div','ticket-copy');
      if(end){
        const passedCount=route.stages.filter(s=>collected(route,s)).length;
        add(body,'strong','',route.output);add(body,'p','',route.title+' · Решено: '+passedCount+' из '+route.stages.length);
        const first=route.stages.findIndex(s=>!collected(route,s));
        if(first>=0)button(body,'Перейти на этап '+route.stages[first].name,'К кадру '+number(first+1),'forward-print',()=>sendNext(first));
        else {
          q('.ticket-stamp').textContent=passedCount+' / '+route.stages.length;
          button(body,'Вернуться к исходной схеме','К схеме','forward-print',()=>flightDeck.leave());
        }
        add(guide,'b','',first<0?'Вся плёнка проявлена':'Итог связки');
        add(guide,'span','',first<0?'Собраны все оттиски.':'Можно вернуться к любому кадру.');
      }else if(passed){
        const nextPerson=frame.follow,branch=job?.branch&&!state.sentBack&&stage.branches?.[0];
        let to=nextPerson?index:branch?route.stages.findIndex(s=>s.id===branch.to):index+1;
        if(to<0)to=index+1;
        const name=nextPerson?data.people[nextPerson].name:route.stages[to]?.name||'Результат';
        const tip=nextPerson?'Передать: '+name:branch?'Кадр '+number(to+1)+' · '+name:to===route.stages.length?'Проявить итог':'Дальше: '+name;
        add(body,'strong','',nextPerson?'Чертёж Astra Max':branch?branch.label:stage.packet);
        add(body,'p','',job?.why||stage.handoff);
        button(body,tip,tip,'forward-print',()=>sendNext(to,nextPerson,branch));
        add(guide,'b','',branch?'Сработало условие':'Оттиск готов');add(guide,'span','',nextPerson?'Сверка ограничений в том же этапе.':branch?'Следуем по ветке схемы.':'Передай материал дальше.');
      }else{
        add(body,'strong','',job.question);
        const actions=add(body,'div','ticket-answers');
        const answer=(v,ok)=>button(actions,v,v,'ticket-option',e=>{
          if(key!==frame?.key||state.passed)return;
          if(!ok){
            const btn=e.currentTarget;btn.disabled=true;
            gate.dataset.result='miss';q('.ticket-stamp').textContent='ВОЗВРАТ';
            guide.replaceChildren();add(guide,'b','','Не прошло');add(guide,'span','',job.why);msg('Не прошло. '+job.why);
            pulse(gate,[{translate:'0'},{translate:'-5px',offset:.25},{translate:'4px',offset:.52},{translate:'0'}],230);
            goFocus(actions.querySelector('button:enabled'));return;
          }
          state.passed=true;markRail();showProof(true);msg('Принято. '+job.why);
          pulse(q('.ticket-stamp'),[{scale:2.6,opacity:0},{scale:.91,opacity:1,offset:.68},{scale:1}],290);
        });
        if(state.flip){answer(job.yes,true);answer(job.no,false);}else{answer(job.no,false);answer(job.yes,true);}
        add(guide,'b','','Как поступишь?');add(guide,'span','','Выбери действие на отпечатке.');
      }
      q('.lab-open span').textContent=end?'Смотреть отпечаток':passed?'Смотреть оттиск':'Решить задачу';
      if(focus)goFocus(gate.querySelector('button:enabled'));
    }
    function finishShutter(){
      if(!shutter)return;
      for(const a of shutter){a.onfinish=null;a.cancel();}shutter=null;
      rack.removeAttribute('data-shutter');
    }
    function expose(){
      if(!frame||shutter||frame.state.exposed)return;
      const f=frame;f.state.exposed=true;holdTilt();
      if(motion.matches||!aperture.animate){showProof(true);return;}
      rack.dataset.shutter='closing';shutter=[];
      for(const blade of aperture.children){
        const a=Number(blade.style.getPropertyValue('--n'))*36;
        const shut=blade.animate([{transform:`rotate(${a}deg) translateY(-90%) skewX(-24deg)`},{transform:`rotate(${a+39}deg) translateY(0%) skewX(-24deg)`}],{duration:216,delay:235,easing:'cubic-bezier(.66,.01,.44,1)',fill:'both'});
        shutter.push(shut);
      }
      shutter[0].onfinish=()=>{
        finishShutter();if(frame!==f||!d.open)return;showProof(!narrow.matches||d.dataset.lab==='open');
        pulse(gate,[{transform:'translateY(37%) rotate(7deg) scale(.52)',opacity:0},{opacity:1,offset:.3},{transform:'translateY(-1%) rotate(-3deg) scale(1.01)',offset:.78},{transform:'rotate(-1.4deg)'}],470);
      };
    }
    function stop(){
      finishShutter();drag=null;swallow=null;holdTilt();tilt.x=tilt.y=tilt.tx=tilt.ty=0;
      rack.querySelectorAll('.lab-ghost').forEach(c=>c.remove());
      clearTimeout(swingTimer);cancelAnimationFrame(unlockFrame);unlockFrame=0;
      for(const a of pulses.values())a.cancel();pulses.clear();
      for(const {rot,ring} of discs){rot.style.transition='';ring.removeAttribute('data-near');}
      lens.style.removeProperty('transform');glint.style.removeProperty('translate');
    }
    function mount(route,index,person,replay=false){
      const stage=route.stages[index],id=stage?.id||'output';
      const second=id==='plan_debate'&&person==='neon_xhigh';
      const key=route.id+':'+id+(second?':scope':'');
      // Switching author normally changes only the copy, not the optics,
      // solved state, shutter, film or controls. The scope quiz is a distinct key.
      if(!replay&&d.open&&frame?.key===key){
        frame.person=person;
        if(d.dataset.lab==='open')mobile(false,false,false);
        return;
      }
      stop();
      const job=second?situation('Макет не меняется. Кому отдать реализацию ядра?', 'Оставить у Neon XHigh','Отдать Astra XHigh','Astra XHigh берёт только UX, UI и 3D.'):casesByRoute[route.id]?.[id];
      const follow=id==='plan_debate'&&!second?stage.people.find(a=>a.phase>1)?.person:undefined;
      if(!memory.has(key)){
        const shift=(data.routes.indexOf(route)+index)%3;
        const dials=[-1-shift,2+shift%2,shift===1?-1:-2];
        memory.set(key,{dials,exposed:false,passed:false,sentBack:false,flip:Math.random()<.5});
      }
      const state=memory.get(key),art=plate(stage,route);
      frame={key,stage,job,follow,index,route,person,state,art,turns:[0,0,0]};
      rail.setAttribute('aria-label',route.title+' · Кадры');markRail();preview();msg('');
      rack.dataset.exposed='no';gate.hidden=true;gate.replaceChildren();glass.inert=false;
      discs.forEach(({rot,art:img},n)=>{
        setArt(img,art);rot.style.transition='none';paint(n);
      });
      const current=frame;
      if(!motion.matches&&!document.hidden)unlockFrame=requestAnimationFrame(()=>{unlockFrame=0;if(frame===current&&!drag)for(const {rot} of discs)rot.style.transition='';});
      else for(const {rot} of discs)rot.style.transition='';
      if(state.exposed)showProof();
      if(!replay)mobile(false,false,false);
    }
    function resize(){
      if(!frame||!d.open)return;
      if(shutter){finishShutter();showProof();}
      if(drag){const n=drag.n;drag=null;discs[n].rot.style.transition='';discs[n].ring.removeAttribute('data-near');paint(n);}
      mobile(d.dataset.lab==='open',false);
      if(document.activeElement?.closest('[inert]')||!document.activeElement?.getClientRects().length)goFocus(q('.close'));
    }
    auto.addEventListener('click',()=>{
      if(!frame||shutter)return;
      if(frame.state.exposed){reset();return;}
      drag=null;
      for(const [n] of discs.entries())if(frame.state.dials[n])detent(n,0);
    });
    back.addEventListener('click',()=>mobile(false));expand.addEventListener('click',()=>mobile(true));
    rack.addEventListener('pointermove',e=>{
      if(drag||motion.matches||e.pointerType!=='mouse'||frame?.state.exposed||d.dataset.journey!=='reading')return;
      const b=rack.getBoundingClientRect();
      if(b.width&&b.height)aimTilt((e.clientX-b.left)/b.width-.5,(e.clientY-b.top)/b.height-.5);
    });
    rack.addEventListener('pointerleave',()=>aimTilt(0,0));
    document.addEventListener('visibilitychange',()=>{if(document.hidden)holdTilt();});
    motion.addEventListener('change',()=>{stop();if(d.open&&frame?.state.exposed)showProof();});
    return {mount,stop,resize};
  })();
  const flightDeck=(()=>{
    const dialog=get('notes'),stock=dialog.querySelector('.note-stock'),page=dialog.querySelector('.note-page');
    const curtain=dialog.querySelector('.macro-layer'),veil=dialog.querySelector('.note-dark');
    const shade=dialog.querySelector('.note-content'),photo=dialog.querySelector('.note-photo');
    const close=dialog.querySelector('.close');let flight=null,turn=null,lastTurn=0,turnTimer=0;
    const leaf=dialog.querySelector('.note-leaf');
    // A page has a deterministic fit until the viewport or font changes.
    // The transfer leaf may overflow independently, so it is not a new fit.
    const fits=new Map(),tabs=[];
    function fitSlip(reset=true){
      if(!dialog.open||document.hidden||dialog.dataset.lab==='open')return;
      const wasNext=!reset&&dialog.dataset.leaf==='next';
      const key=dialog.dataset.ink+':'+get('note-label').textContent+':'+dialog.dataset.role;
      let size=fits.get(key);
      const crowded=()=>shade.scrollHeight>shade.clientHeight+1;
      if(!size){
        dialog.dataset.fit='full';dialog.dataset.leaf='main';leaf.hidden=true;
        if(crowded()){
          dialog.dataset.fit='compact';
          if(crowded()){
            if(shade.querySelector('.note-transfer')){
              dialog.dataset.fit='book';leaf.textContent='Передача и условия';leaf.hidden=false;
            }
            if(leaf.hidden||crowded())dialog.dataset.fit='pocket';
          }
        }
        size=dialog.dataset.fit;fits.set(key,size);
      }
      const two=(size==='book'||size==='pocket')&&!!shade.querySelector('.note-transfer');
      const next=two&&wasNext;
      dialog.dataset.fit=size;dialog.dataset.leaf=next?'next':'main';leaf.hidden=!two;
      if(two)leaf.textContent=next?'К задаче':'Передача и условия';
      if(next&&crowded())dialog.dataset.fit='pocket';
      shade.scrollTop=0;
    }
    function imprint(){
      for(const a of tabs)a.cancel();tabs.length=0;
      if(motion.matches)return;
      const row=shade.querySelector('.note-roles');
      for(const [j,b] of [...row.children].entries()){
        tabs.push(b.animate([{translate:'0 5px',opacity:.55},{translate:'0 0',opacity:1}],{id:'tab-in',delay:j*14,duration:158,easing:'ease-out',fill:'backwards'}));
      }
    }
    leaf.addEventListener('click',()=>{
      const next=dialog.dataset.leaf!=='next';dialog.dataset.leaf=next?'next':'main';
      leaf.textContent=next?'К задаче':'Передача и условия';page.scrollTop=shade.scrollTop=0;
      if(shade.scrollHeight>shade.clientHeight+1)dialog.dataset.fit='pocket';
      if(!motion.matches){const section=get('note-body');section.animate([
        {transform:'perspective(1100px) rotateX(9deg) translateY(6px)',opacity:.25},
        {transform:'perspective(1100px) rotateX(0) translateY(0)',opacity:1}],{duration:206,easing:'ease-out'});}
    });
    let lastProof=null,prepareTimer=0;
    function prepare(source){
      if(!source?.matches(printSources)||motion.matches||document.hidden||!apertureStock.naturalWidth)return null;
      if(lastProof?.node===source&&lastProof.w===source.offsetWidth&&lastProof.h===source.offsetHeight&&lastProof.key===source.textContent)return lastProof.ink;
      const ink=source.matches('.graph-node')?typesetNode(source):printTrigger(source);if(!ink)return null;
      lastProof={node:source,w:source.offsetWidth,h:source.offsetHeight,key:source.textContent,ink};return ink;
    }
    // No canvas work in pointerdown/focusin. Those events also fire for drags,
    // cancelled taps and focus restoration; warm only a stationary visible hit.
    function inkTray(e){
      if(flight||motion.matches||document.hidden||e.pointerType==='touch')return;
      const s=e.target.closest?.(printSources);
      if(!s||s.contains(e.relatedTarget))return;
      clearTimeout(prepareTimer);
      prepareTimer=setTimeout(()=>{
        if(flight||motion.matches||document.hidden||!s.isConnected||!s.matches(':hover,:focus-visible'))return;
        const b=s.getBoundingClientRect();
        if(b.bottom<=0||b.top>=innerHeight||b.right<=0||b.left>=innerWidth)return;
        try{const ink=prepare(s);if(ink)binding.stage(ink,innerWidth,innerHeight);}catch{lastProof=null;}
      },85);
    }
    document.addEventListener('pointerover',inkTray,{passive:true});
    document.addEventListener('focusin',inkTray);
    function invalidate(){lastProof=null;fits.clear();}
    document.fonts.addEventListener('loadingdone',()=>{invalidate();fitSlip(false);});

    function clean(f){
      clearTimeout(f.guard);clearTimeout(turnTimer);lastTurn=0;binding.end();
      for(const a of f.clips){a.onfinish=null;a.cancel();}f.clips.length=0;
      if(f.host)f.host.style.transformOrigin=f.origin;
      f.source?.classList.remove('note-origin');curtain.replaceChildren();
    }
    function land(f){
      if(flight!==f)return;
      clean(f);turn?.cancel();turn=null;darkroom.stop();
      if(dialog.open)dialog.close();
      if(f.returnTo&&!f.destination)f.returnTo();
      else if(Math.abs(scrollY-f.scroll)>1)window.scrollTo({top:f.scroll,behavior:'instant'});
      delete dialog.dataset.journey;
      if(f.source?.isConnected)f.source.focus({preventScroll:true});
      flight=null;queue();binding.schedule();
      if(f.destination)f.destination();
    }
    function settle(f){
      if(flight!==f)return;
      if(f.leaving){land(f);return;}
      clearTimeout(f.guard);dialog.dataset.journey='reading';
      // Finished fill:both effects otherwise retain a scaled copy of the rail
      // and the entire lens behind every role change. Keep the reversible
      // keyframes but release those compositor layers while reading.
      f.parked=f.clips.length>0;
      if(f.parked)for(const a of f.clips)a.cancel();
    }
    function leave(destination){
      const f=flight;if(!f)return;
      if(f.leaving)return land(f);
      f.leaving=true;f.destination=destination;dialog.dataset.journey='return';
      clearTimeout(turnTimer);turn?.cancel();turn=null;
      const t=f.parked?f.duration:Number(f.clips[0]?.currentTime||0);
      if(!t||t<38||motion.matches||document.hidden||!f.source?.isConnected)return land(f);
      // Reverse the SAME trajectory, even on a rapid Escape in mid flight.
      for(const a of f.clips){a.playbackRate=-1.32;a.currentTime=Math.min(t,f.duration);a.play();}
      clearTimeout(f.guard);
      f.guard=setTimeout(()=>land(f),Math.ceil(t/1.32)+160);
      binding.resume();
    }
    function interrupt(){
      const f=flight;if(!f)return;
      clean(f);turn?.cancel();turn=null;settle(f);
    }
    function arrive(route,stageIndex,origin,event){
      clearTimeout(prepareTimer);binding.requestStock();
      const source=origin?.isConnected?origin:null;
      const rect=!event?.returnTo&&!motion.matches&&!document.hidden?source?.getBoundingClientRect():null;
      const pin=source?.closest('.pin-board');
      const host=pin||source?.closest('.overture');
      const bounds=rect&&host?.getBoundingClientRect();
      const cx=rect?rect.left+rect.width*.5:innerWidth*.5,cy=rect?rect.top+rect.height*.5:innerHeight*.5;
      const animate=!!(!motion.matches&&rect&&host&&rect.width>0&&rect.height>0&&rect.bottom>0&&rect.top<innerHeight&&rect.right>0&&rect.left<innerWidth&&stock.animate);
      // The UI never waits for the texture, shader, decode or web fonts.
      let proof=null;
      if(animate&&apertureStock.complete&&apertureStock.naturalWidth){
        try{proof=prepare(source);}catch{lastProof=null;}
      }
      const pointer=event?.detail&&Number.isFinite(event.clientX)&&Number.isFinite(event.clientY);
      const f=flight={source,rect,proof,curtain,clips:[],duration:proof?510:275,leaving:false,scroll:scrollY,returnTo:event?.returnTo,
        hitX:pointer?event.clientX:cx,hitY:pointer?event.clientY:cy};
      dialog.dataset.journey=animate?'enter':'reading';
      // Fixed full-bleed dialog with a focus trap. Inerting the complete atlas
      // in Chromium on each frame change forces a full layout of every rail.
      dialog.dataset.fit='full';dialog.dataset.leaf='main';leaf.hidden=true;
      dialog.show();fitSlip();
      if(document.activeElement!==close)close.focus({preventScroll:true});
      if(!animate)return;
      const play=(target,frames)=>{
        const anim=target.animate(frames,{duration:f.duration,fill:'both',easing:'linear'});
        f.clips.push(anim);return anim;
      };
      const bar=document.querySelector('.topbar');
      try{
        measureAxis(f);
        const clock=play(veil,[{offset:0,opacity:0},{offset:.22,opacity:0},{offset:.44,opacity:.24},{offset:.78,opacity:0},{offset:1,opacity:0}]);
        const ox=f.x-bounds.left,oy=f.y-bounds.top;
        // The pivot is constant. Animating transform-origin alongside
        // transform would keep the entire magnified board on the main thread.
        f.host=host;f.origin=host.style.transformOrigin;host.style.transformOrigin=`${ox}px ${oy}px`;
        const near=[];
        // WAAPI handles the map. The same projection is evaluated per-pixel
        // in the foreground. No card ever detaches or rotates towards the eye.
        for(let i=0;i<=48;i++){
          const t=i/100,p=opticalPath(f,t);
          const z=proof?Math.min(p.z,2.15):1+smooth(.01,.47,t)*.37;
          const dx=(p.x-f.x)*(proof?1:.21),dy=(p.y-f.y)*(proof?1:.21);
          near.push({offset:t,transform:`translate3d(${dx}px,${dy}px,0) scale(${z})`});
        }
        // Restore the board while occluded. The spread stays fully opaque.
        near.push({offset:.49,transform:'translate3d(0,0,0) scale(1)'},{offset:1,transform:'translate3d(0,0,0) scale(1)'});play(host,near);
        play(bar,[{offset:0,transform:'translateY(0)'},{offset:.045,transform:'translateY(0)',easing:'cubic-bezier(.43,.08,.41,1)'},{offset:.237,transform:'translateY(-105%)'},{offset:1,transform:'translateY(-105%)'}]);
        if(proof){
          source.classList.add('note-origin');binding.mount(f,clock);
        }
        // Keep real type legible on the first frame. The paper tear is a
        // foreground effect, never a loading curtain or a visibility gate.
        play(stock,[{opacity:.92,offset:0},{opacity:1,offset:.2},{opacity:1,offset:1}]);
        const start=proof?.29:0;
        play(shade.querySelector('.note-copy'),landingFrames(f,.015));
        play(shade.querySelector('h2'),[{opacity:.85,transform:'translateY(7px)'},{offset:.58,opacity:1,transform:'translateY(0px)'},{opacity:1,transform:'none'}]);
        play(photo,[{offset:0,transform:'scale(.72) rotate(-22deg)'},
          {offset:start,transform:'scale(.72) rotate(-22deg)',easing:'cubic-bezier(.28,.12,.28,1)'},
          {offset:.835,transform:'scale(1.016) rotate(1.2deg)',easing:'ease-in-out'},
          {offset:1,transform:'scale(1) rotate(0deg)'}]);
        // All clips enter the same pending play batch. Backdating them to
        // the previous vsync would skip the start after a slow input task.
        clock.onfinish=()=>{if(clock.playState==='finished')settle(f);};
        f.guard=setTimeout(()=>{if(flight===f)interrupt();},f.duration+180);
      }catch(error){interrupt();console.warn('Print transition:',error.message);}
    }
    function turnSheet(){
      if(dialog.dataset.journey==='enter')interrupt();
      clearTimeout(turnTimer);turn?.cancel();fitSlip();
      const now=performance.now(),burst=lastTurn&&now-lastTurn<145;
      lastTurn=now;
      const animate=()=>{
        if(!dialog.open||motion.matches||document.hidden||flight?.leaving)return;
        imprint();
        turn=shade.animate([
          {transform:'translate3d(0,9px,0)',opacity:.82},
          {transform:'translate3d(0,0,0)',opacity:1}],{duration:230,easing:'cubic-bezier(.19,.67,.27,1)'});
      };
      // During a burst the latest copy and focus are synchronous. Only the
      // finishing flourish is coalesced; there is never a queue of old turns.
      if(!motion.matches){if(burst)turnTimer=setTimeout(animate,92);else animate();}
      const current=shade.querySelector('[aria-pressed=true]');
      (current||close).focus({preventScroll:true});
    }
    // Trap input in the top layer. Changing root overflow here would repaginate
    // every rail and rerasterize the complete document at the instant of impact.
    function hold(e){
      if(e.ctrlKey||e.touches?.length>1)return;
      const ticket=e.target.closest('.print-gate');if(ticket&&ticket.scrollHeight>ticket.clientHeight)return;
      if(!shade.contains(e.target)||shade.scrollHeight<=shade.clientHeight){if(e.cancelable)e.preventDefault();}
    }
    dialog.addEventListener('touchmove',hold,{passive:false});
    dialog.addEventListener('wheel',hold,{passive:false});
    // WebKit may skip buttons in sequential navigation. Resolve every Tab
    // against the live role, including after a person or branch has changed.
    function stepWithin(e){
      if(!flight||!dialog.open)return;
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();leave();return;}
      if(e.key!=='Tab'||e.altKey||e.ctrlKey||e.metaKey)return;
      const buttons=Array.from(page.querySelectorAll('button:not(:disabled),a[href]')).filter(el=>el.getClientRects().length&&!el.closest('[inert]'));
      if(!buttons.length)return;
      e.preventDefault();e.stopPropagation();
      const index=buttons.indexOf(document.activeElement),move=e.shiftKey?-1:1;
      const next=buttons[index<0?0:(index+move+buttons.length)%buttons.length];
      next.focus({preventScroll:true});
      if(next===close){shade.scrollTop=0;return;}
      if(shade.contains(next)){
        const b=next.getBoundingClientRect(),r=shade.getBoundingClientRect();
        if(b.bottom>r.bottom-4)shade.scrollTop+=b.bottom-r.bottom+5;
        else if(b.top<r.top+4)shade.scrollTop+=b.top-r.top-5;
      }else if(next.closest('.print-gate'))next.scrollIntoView({block:'nearest',behavior:'instant'});
    }
    document.addEventListener('keydown',stepWithin,true);
    dialog.addEventListener('keydown',e=>{
      if(e.target.closest('button')&&e.key===' ')return;
      const box=e.target.closest('.print-gate')||shade;
      const step={ArrowUp:-46,ArrowDown:46,PageDown:box.clientHeight*.86,PageUp:-box.clientHeight*.86,Home:-box.scrollHeight,End:box.scrollHeight,' ':(e.shiftKey?-1:1)*box.clientHeight*.86}[e.key];
      if(typeof step==='number'&&!e.metaKey&&!e.ctrlKey&&!e.altKey){e.preventDefault();box.scrollTop+=step;}
    });
    close.addEventListener('click',()=>leave());
    dialog.addEventListener('click',e=>{
      // The whole right half is a working instrument, including its dead space.
      if(!flight||flight.leaving||e.defaultPrevented||e.target.closest('button,a,[role=button],.darkroom,.dialog-bar'))return;
      if(!page.contains(e.target)){leave();return;}
      if(!getSelection()?.isCollapsed)return;
      const walker=document.createTreeWalker(e.target,NodeFilter.SHOW_TEXT),range=document.createRange();
      for(let n=walker.nextNode();n;n=walker.nextNode()){
        if(!n.data.trim())continue;range.selectNodeContents(n);
        for(const b of range.getClientRects())if(e.clientX>=b.left-3&&e.clientX<=b.right+3&&e.clientY>=b.top-3&&e.clientY<=b.bottom+3)return;
      }
      leave();
    });
    dialog.addEventListener('cancel',e=>{e.preventDefault();leave();});
    document.addEventListener('focusin',e=>{
      if(flight&&dialog.open&&!dialog.contains(e.target))close.focus({preventScroll:true});
    });
    dialog.addEventListener('close',()=>{if(flight&&!dialog.open)land(flight);});
    window.addEventListener('resize',()=>{invalidate();interrupt();darkroom.resize();});
    motion.addEventListener('change',interrupt);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt();else if(dialog.open)fitSlip(false);});
    return {arrive,leave,turnSheet,fit:fitSlip,get active(){return Boolean(flight);}};
  })();
  function layDossier(route,stageIndex,personId){
    const dialog=get('notes'),stage=route.stages[stageIndex],host=get('note-body');
    const pan=panoramas.find(p=>p.id===route.id);
    const sameStage=dialog.dataset.ink===route.id&&dialog.dataset.stage===String(stageIndex);
    if(dialog.dataset.ink!==route.id)dialog.dataset.ink=route.id;
    dialog.dataset.stage=String(stageIndex);host.replaceChildren();
    const slot=stage?.people.find(item=>item.person===personId);
    const roles=dialog.querySelector('.note-roles');if(!sameStage)roles.replaceChildren();
    roles.hidden=!stage?.people.length;
    dialog.querySelector('.press-kicker').textContent=slot?(data.people[slot.person].family+(slot.optional?' / По условию':'')):stage?'Весь этап':'Результат связки';
    get('note-label').textContent=route.title+' / '+(stage?number(stageIndex+1)+' · '+stage.name:'Результат');
    get('note-heading').textContent=slot?data.people[slot.person].name:stage?stage.name:route.output;
    if(!stage)add(host,'p','note-deck',route.result);
    else {
      add(host,'h3','',slot?slot.role:stage.title);
      add(host,'p','note-deck',slot?slot.detail:stage.text);
      const transfer=add(host,'div','note-transfer');
      add(transfer,'small','small','Что передают дальше');add(transfer,'p','',stage.handoff);
      if(stage.rule){add(transfer,'small','small','Условие');add(transfer,'p','',stage.rule);}
      for(const branch of stage.branches||[]){
        const target=route.stages.findIndex(item=>item.id===branch.to);
        if(target>=0)button(transfer,'Перейти на этап '+route.stages[target].name,branch.label+' · '+route.stages[target].name,'note-branch',()=>flightDeck.leave(()=>pan.go(target)));
      }
      if(stage.people.length&&!sameStage){
        roles.setAttribute('aria-label','Роли: '+stage.name);
        const row=(id,title,hint)=>{
          const link=button(roles,hint,title,'',()=>openNotes(route,stageIndex,id));
          link.dataset.role=id||'all';
        };
        row(undefined,'Весь этап',stage.name+' целиком');
        for(const who of stage.people){const label=data.people[who.person].name;row(who.person,label,label+' · '+who.role);}
      }
    }
    dialog.dataset.result=String(!stage);
    dialog.dataset.role=slot?slot.person:'all';
    for(const b of roles.children)b.setAttribute('aria-pressed',String(b.dataset.role===dialog.dataset.role));
    dialog.dataset.long=String(get('note-heading').textContent.length>15);
    darkroom.mount(route,stageIndex,slot?.person);
  }
  let usedRoom=false;
  function openNotes(route,stageIndex,personId,event){
    const d=get('notes');
    if(d.dataset.journey==='return')flightDeck.leave();
    if(d.open&&d.dataset.ink===route.id&&d.dataset.stage===String(stageIndex)&&d.dataset.role===(personId||'all'))return;
    if(activePlayer)activePlayer();
    panoramas.find(p=>p.id===route.id)?.cancelWheel();
    const changing=get('notes').open;usedRoom=true;
    layDossier(route,stageIndex,personId);
    if(changing)flightDeck.turnSheet();
    else flightDeck.arrive(route,stageIndex,event?.currentTarget,event);
  }

  const costPrints=new WeakMap();
  // Crack the complete mount, including the white border and its typeset caption.
  // Every piece is rasterized once into its own tight rectangle. During flight
  // there are no path clips, canvas readbacks or per-frame geometry queries.
  function breakMount(figure,screen,texture,point,reverse){
    if(motion.matches||!texture?.width||!figure.animate)return null;
    const w=figure.clientWidth,h=figure.clientHeight;
    if(w<12||h<12)return null;
    const left=screen.offsetLeft,top=screen.offsetTop,dw=screen.clientWidth,dh=screen.clientHeight;
    const cx=clamp(left+point.x*dw,w*.042,w*.958),cy=clamp(top+point.y*dh,h*.042,h*.958);
    const scale=Math.min(devicePixelRatio,1.25,810/w);
    const source=elem('canvas'),c=source.getContext('2d',{willReadFrequently:true});
    if(!c)return null;
    source.width=Math.ceil(w*scale);source.height=Math.ceil(h*scale);
    c.scale(scale,scale);c.fillStyle='#f8f6ed';c.fillRect(0,0,w,h);
    c.drawImage(texture,left,top,dw,dh);
    const caption=figure.querySelector('figcaption');
    c.fillStyle='#191916';c.font=(w<400?'bold 7px':'bold 9px')+' monospace';c.textBaseline='middle';
    c.fillText(caption.firstChild.textContent,left,(h+top+dh)/2);
    c.textAlign='right';c.fillText(caption.lastChild.textContent,w-left,(h+top+dh)/2);
    const small=w<390||matchMedia('(pointer:coarse)').matches;
    let seed=33+Math.round(cx*101+cy*7);
    const random=()=>{seed=(Math.imul(seed,1664525)+0x3c6ef35f)>>>0;return seed/4294967296;};
    const sides=small?3:4,perimeter=[];
    for(let i=0;i<4;i++)for(let k=0;k<sides;k++){
      const t=(k+(k?(random()-.5)*.52:0))/sides;
      perimeter.push(i===0?[w*t,0]:i===1?[w,h*t]:i===2?[w*(1-t),h]:[0,h*(1-t)]);
    }
    const ring=(radius,variation)=>perimeter.map(([x,y])=>{
      const q=radius+(random()-.5)*variation;
      return [cx+(x-cx)*q,cy+(y-cy)*q];
    });
    const inner=ring(.205,.20),rim=ring(.565,.27),faces=[];
    for(let n=0;n<perimeter.length;n++){
      const next=(n+1)%perimeter.length;
      faces.push([[cx,cy],inner[n],inner[next]]);
      for(const [a,b] of [[inner,rim],[rim,perimeter]]){
        if(!small&&random()>.79)faces.push([a[n],b[n],a[next]],[b[n],b[next],a[next]]);
        else faces.push([a[n],b[n],b[next],a[next]]);
      }
    }
    const layer=elem('div','emulsion');layer.setAttribute('aria-hidden','true');
    const parts=[];
    for(const poly of faces){
      const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]);
      const x=Math.max(0,Math.floor(Math.min(...xs))-1),y=Math.max(0,Math.floor(Math.min(...ys))-1);
      const sw=Math.min(w,Math.ceil(Math.max(...xs))+1)-x,sh=Math.min(h,Math.ceil(Math.max(...ys))+1)-y;
      const tile=add(layer,'canvas','chip');tile.width=Math.ceil(sw*scale);tile.height=Math.ceil(sh*scale);
      const ctx=tile.getContext('2d',{willReadFrequently:true});if(!ctx)return null;
      tile.style.cssText=`left:${x}px;top:${y}px;width:${sw}px;height:${sh}px`;
      ctx.scale(scale,scale);ctx.translate(-x,-y);ctx.beginPath();
      poly.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.closePath();
      ctx.clip();ctx.drawImage(source,x*scale,y*scale,sw*scale,sh*scale,x,y,sw,sh);
      ctx.lineJoin='round';ctx.strokeStyle='#25201299';ctx.lineWidth=3;ctx.stroke();
      ctx.strokeStyle='#fffce9ee';ctx.lineWidth=1.65;ctx.stroke();
      const dx=x+sw/2-cx,dy=y+sh/2-cy,len=Math.max(3,Math.hypot(dx,dy));
      const power=1.12+random()*.67,rz=(random()-.5)*232;
      const tx=w*(dx/len*.49+(random()-.5)*.28)*power,ty=h*(dy/len*.54-.32)*power;
      const z=60+random()*260,rx=(random()-.5)*370,ry=(random()-.5)*398;
      const fly=(t,drop,opacity,offset)=>({opacity,offset,transform:`perspective(850px) translate3d(${tx*t}px,${ty*t+drop*h}px,${z*t}px) rotateX(${rx*t}deg) rotateY(${ry*t}deg) rotate(${rz*t}deg)`});
      const start=.085+.098*len/Math.max(w,h)+random()*.066;
      const keys=[fly(0,0,1,0),fly(.008,0,1,start),fly(.19,-.04,1,.35),fly(.60,.055,.94,.61),fly(1,.69,0,1)];
      parts.push([tile,keys,Math.round((reverse?450:770)*(1+random()*.25))]);
    }
    figure.append(layer);
    const flights=[];
    const remove=()=>{for(const f of flights)f.cancel();layer.remove();};
    try{
      for(const [tile,keys,duration] of parts)flights.push(tile.animate(keys,{duration,fill:'both',direction:reverse?'reverse':'normal',easing:'cubic-bezier(.22,.04,.38,1)'}));
    }catch{remove();return null;}
    return {remove,ended:Promise.allSettled(flights.map(a=>a.finished))};
  }

  function installReceipt(section,work,mount,art,trigger,index){
    const gate=section.querySelector('.overture'),figure=art.parentElement;
    const front=add(mount,'div','price-slip');front.id=section.id+'-cost';
    front.setAttribute('role','region');front.setAttribute('aria-label','Стоимость: '+work.title);
    front.inert=true;front.setAttribute('aria-hidden','true');
    const receipt=add(front,'div','bill-stock');
    const mast=add(receipt,'div','bill-mast');
    add(mast,'b','','NWORK.');add(mast,'span','','№ '+number(index+1)+' / '+data.lab.costs.date);
    const close=button(mast,'Собрать иллюстрацию','×','bill-close',()=>set(false,true));
    const ticket=add(receipt,'div','bill-main');
    const parts=(work.apiCost||'').split(' (');
    if(parts[0])add(ticket,'strong','bill-sum',parts[0]);
    add(ticket,'span','bill-stamp','Оценка API\nза прогон');
    if(parts.length>1)add(receipt,'p','bill-extra',parts.slice(1).join(' (').replace(/\)$/,''));
    const lines=add(receipt,'dl','bill-lines');
    for(const pool of data.lab.costs.pools){
      const measure=work.shares.find(o=>o.pool===pool.id);if(!measure)continue;
      const row=add(lines,'div');
      const term=add(row,'dt','',pool.title);add(term,'small','',' / '+pool.period);
      const details=measure.display.split(/ (?=\(|Opus\b)/);
      add(row,'dd','',details[0]);
      if(details.length>1){row.title=measure.display;row.querySelector('dd').setAttribute('aria-label',measure.display);}
    }
    if(work.tokens)add(receipt,'p','bill-tokens',work.tokens);
    const foot=add(receipt,'div','bill-foot');
    add(foot,'i','bill-code').setAttribute('aria-hidden','true');
    const full=add(foot,'a','cost-all-link','Весь расчёт');full.href='#limits';
    full.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.button!==0)return;pickReceipt?.(work.id);contents.select(full,e);});
    const toggle=trigger.querySelector('span');
    let open=false,transition=null,origin={x:.46,y:.48},opener=trigger;
    for(const control of [trigger,art]){
      control.setAttribute('aria-controls',front.id);control.setAttribute('aria-expanded','false');
    }
    const finish=()=>{
      transition?.remove();transition=null;
      gate.classList.remove('rupturing','restoring');
      if(!open){
        costPrints.get(section)?.resume();
        if(opener===art&&document.activeElement===trigger&&gate.matches(':focus-within'))art.focus({preventScroll:true});
      }
    };
    function set(next,focus,source,event){
      if(open===next)return;
      const controller=costPrints.get(section);
      if(transition)finish();
      if(next){
        opener=source||trigger;
        origin=source===art&&event?.detail?{x:event.offsetX/Math.max(1,art.clientWidth),y:event.offsetY/Math.max(1,art.clientHeight)}:{x:index%2?.61:.39,y:.48};
      }
      open=next;
      const material=controller?.pause();
      if(!motion.matches&&material){
        try{transition=breakMount(figure,art,material,origin,!next);}catch{figure.querySelector('.emulsion')?.remove();transition=null;}
      }
      gate.classList.toggle('is-open',next);
      gate.classList.toggle('rupturing',Boolean(transition));
      gate.classList.toggle('restoring',Boolean(transition)&&!next);
      for(const control of [trigger,art])control.setAttribute('aria-expanded',String(next));
      toggle.textContent=next?'Собрать обратно':'Цена связки';
      art.inert=next;
      mount.querySelector('.outcome-sticker').inert=next;
      if(!next&&focus){
        const target=transition&&opener===art?trigger:opener;
        target.focus({preventScroll:true});
      }
      front.inert=!next;front.setAttribute('aria-hidden',String(!next));
      if(next)close.focus({preventScroll:true});
      if(next){
        const rect=mount.getBoundingClientRect();
        // Only reposition if the receipt would be obscured, never scroll a full
        // document from a stale or offscreen programmatic click.
        const shown=rect.top<innerHeight&&rect.bottom>0;
        if((shown||source===trigger)&&(rect.bottom>innerHeight-4||rect.top<53)){
          mount.scrollIntoView({behavior:motion.matches?'instant':'smooth',block:'center'});
        }
      }
      if(transition){
        const current=transition;
        current.ended.then(()=>{if(current===transition)finish();});
      }else finish();
      queue();
    }
    trigger.addEventListener('click',e=>set(!open,e.detail===0,trigger,e));
    art.addEventListener('click',e=>set(true,e.detail===0,art,e));
    gate.addEventListener('keydown',e=>{if(open&&e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();set(false,true);}});
    motion.addEventListener('change',()=>{if(transition)finish();});
    window.addEventListener('resize',()=>{if(transition)finish();});
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&transition)finish();});
  }

  function makeChapter(route,index) {
    chapterLink(get("contact"),route,index,true);
    chapterLink(get("menu-list"),route,index,false);
    const section=add(get("chapters"),"section","chapter gallery-chapter");
    section.id=route.id;section.dataset.ink=route.id;
    section.setAttribute("aria-labelledby",route.id+"-title");sections.push(section);
    const overture=add(section,"div","overture");
    const spread=add(overture,"div","spread frame");
    const copy=add(spread,"div","spread-copy");
    add(copy,"div","spread-id small","Связка "+number(index+1)+" / "+total);
    const title=add(copy,"h2","",route.title);title.id=route.id+"-title";
    add(title,"i","",".").setAttribute("aria-hidden","true");
    add(copy,"p","deck",route.intro);
    const costId=route.id==='youtube'?'yt':route.id;
    const costCase=data.lab?.costs?.cases?.find(c=>c.id===costId);
    const actions=add(copy,'div','spread-actions');
    let trigger;
    if(costCase){
      trigger=add(actions,'button','cost-toggle');trigger.type='button';
      const punch=vector('svg',{viewBox:'0 0 26 26','aria-hidden':'true'},trigger);
      vector('path',{d:'M13 1L14 10L20 5L16 12L25 13L16 14L21 21L14 16L13 25L12 16L4 22L10 14L1 13L10 12L4 5L12 10Z',fill:'currentColor'},punch);
      add(trigger,'span','','Цена связки');
    }
    button(actions,'Перейти к схеме','К схеме','enter-diagram',()=>pan.go(0));
    const mount=add(spread,"div","exhibit");
    add(mount,'span','register-no',number(index+1)).setAttribute('aria-hidden','true');
    add(mount,'span','stage-cut').setAttribute('aria-hidden','true');
    const backing=add(mount,"div","backprint");backing.setAttribute("aria-hidden","true");
    const artwork=add(mount,"figure","exhibit-print");
    const art=add(artwork,costCase?'button':'div','exhibit-image');
    if(route.id==='coding_xl')art.dataset.art='coding-xl';
    if(costCase)art.type='button';else art.setAttribute('role','img');
    art.setAttribute('aria-label',(artNames[route.id]||route.title)+(costCase?'. Расколоть отпечаток и узнать цену связки':''));
    const fx=add(art,"canvas","fragment-canvas");fx.setAttribute("aria-hidden","true");
    const caption=add(artwork,"figcaption");
    add(caption,"b","","NWORK / "+number(index+1));add(caption,"span","",route.nav);
    const outcome=button(mount,'Результат: '+route.output,'','outcome-sticker',e=>openNotes(route,route.stages.length,undefined,e));
    outcome.setAttribute('aria-haspopup','dialog');
    add(outcome,"small","small","На выходе");add(outcome,"b","",route.output);
    if(costCase)installReceipt(section,costCase,mount,art,trigger,index);
    const edge=add(overture,"div","chapter-splice");edge.setAttribute("aria-hidden","true");
    const stageNames=route.stages.map(s=>s.name).join("     /     ")+"     /     "+route.output+"     /     ";
    for(let i=0;i<2;i++)add(edge,"span","",stageNames.repeat(2));
    const pan=makePanorama(section,route,index);
    panoramas.push(pan);
    installLoupe(copy,mount,pan.cam,route);
  }
  function installLoupe(copy,mount,cam,route){
    // A contact print of the actual stations. A drag inspects, a click
    // goes through the selected image, and arrow keys advance the gate.
    const box=add(copy,'div','contact-sheet'),strip=add(box,'div','contacts');
    strip.setAttribute('role','group');strip.setAttribute('aria-label','Раскадровка: '+route.title);
    const label=add(box,'div','contact-legend');
    add(label,'b','','Кадры');const key=add(label,'span','','');
    const glass=add(mount,'div','print-loupe');glass.setAttribute('aria-hidden','true');
    const ring=add(glass,'div','loupe-ring'),lens=add(ring,'i','loupe-art');
    const slate=add(glass,'div','loupe-slate');
    const contact=Array.from(cam.querySelectorAll('.phase-art'));
    let index=-1,drag=null,skip=false;
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&index>=0)hide();});
    const cells=route.stages.map((step,i)=>{
      const cell=button(strip,'Кадр '+number(i+1)+'. '+step.name,'','contact-cell',e=>{
        if(skip&&e.detail){skip=false;e.preventDefault();return;}
        hide();openNotes(route,i,undefined,e);
      });
      cell.setAttribute('aria-haspopup','dialog');
      const art=add(cell,'i','cell-art');art.dataset.motif=contact[i].dataset.motif;
      art.style.backgroundPosition=contact[i].style.backgroundPosition;
      add(cell,'span','',number(i+1));cell.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!drag&&(e.movementX||e.movementY))show(i);});
      cell.addEventListener('focus',()=>{if(cell.matches(':focus-visible')&&!get('notes').open)show(i);});
      cell.addEventListener('keydown',e=>{
        if(e.key==='Escape'){hide();return;}
        if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
        e.preventDefault();e.stopPropagation();const n=e.key==='Home'?0:e.key==='End'?cells.length-1:(i+(e.key==='ArrowLeft'?-1:1)+cells.length)%cells.length;
        cells[n].focus({preventScroll:true});show(n);
      });return cell;
    });
    function hide(){index=-1;glass.classList.remove('viewing');strip.classList.remove('developing');cells.forEach(n=>n.classList.remove('in-gate'));key.textContent=matchMedia('(hover:hover)').matches?'Наведи на плёнку':'Проведи по плёнке';}
    function show(i){
      if(i===index||!cells[i]||get('notes').open)return;index=i;
      cells.forEach((n,k)=>n.classList.toggle('in-gate',k===i));
      const q=i/Math.max(1,cells.length-1);
      const note=number(i+1)+' / '+route.stages[i].name;key.textContent=note;slate.textContent=note;
      glass.style.setProperty('--scan-x',(19+q*57)+'%');glass.style.setProperty('--scan-y',(49-13*Math.sin(q*Math.PI))+'%');
      glass.style.setProperty('--angle',(13-25*q)+'deg');
      strip.classList.add('developing');glass.classList.add('viewing');
      lens.style.backgroundPosition=contact[i].style.backgroundPosition;
      if(motion.matches)return;
      for(const a of lens.getAnimations())a.cancel();
      lens.animate([{transform:'translateY(-19%) scale(1.32)',filter:'blur(4px)',opacity:.44},{offset:.68,transform:'translateY(1%) scale(.97)',filter:'blur(0px)'},{transform:'none',filter:'blur(0px)',opacity:1}],{duration:235,easing:'cubic-bezier(.18,.66,.23,1)'});
    }
    strip.addEventListener('pointerdown',e=>{if(e.button!==0)return;skip=false;drag={x:e.clientX,y:e.clientY,id:e.pointerId};});
    strip.addEventListener('pointermove',e=>{
      if(!drag||drag.id!==e.pointerId)return;
      if(!skip&&Math.abs(e.clientY-drag.y)>Math.abs(e.clientX-drag.x)+6){drag=null;return;}
      if(!skip&&Math.abs(e.clientX-drag.x)>6){skip=true;strip.setPointerCapture(e.pointerId);}
      if(skip){const r=strip.getBoundingClientRect();show(clamp(Math.floor((e.clientX-r.x)*cells.length/r.width),0,cells.length-1));}
    });
    strip.addEventListener('pointerup',e=>{drag=null;if(strip.hasPointerCapture(e.pointerId))strip.releasePointerCapture(e.pointerId);});
    strip.addEventListener('pointercancel',()=>{drag=null;hide();});
    strip.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!drag&&!strip.contains(document.activeElement))hide();});
    strip.addEventListener('focusout',e=>{if(!strip.contains(e.relatedTarget))hide();});
    document.addEventListener('pointerdown',e=>{if(index>=0&&!strip.contains(e.target))hide();},{passive:true});
    motion.addEventListener('change',()=>{if(motion.matches){lens.getAnimations().forEach(a=>a.cancel());hide();}});hide();
  }
  // Guilloché engraving printed directly on the stock. Only a visible board
  // owns a large bitmap; the ink under a dialog or a held frame is frozen.
  function wakeEngraving(camera,lens,index,readPan) {
    const plate=add(lens,'canvas','engraving');plate.setAttribute('aria-hidden','true');
    let ctx=null,dirty=true,until=0;
    const TAU=2*Math.PI,seed=index*1.739,board=camera.closest('.pin-board');
    let visible=false,id=0,w=0,h=0,pixel=1,ink='',accent='',clock=0,last=0,aim=false;
    let mx=0,my=0,x=0,y=0,px=0,py=0,force=0,fast=0;
    const bands=[],cuts=[],swells=[];
    function size(){
      dirty=false;ctx=ctx||plate.getContext('2d');if(!ctx)return;
      w=camera.clientWidth;h=camera.clientHeight;
      pixel=Math.max(1,Math.min(devicePixelRatio||1,1.65,Math.sqrt(2550000/(w*h||1))));
      plate.width=Math.ceil(w*pixel);plate.height=Math.ceil(h*pixel);
      ctx.setTransform(pixel,0,0,pixel,0,0);ctx.lineJoin=ctx.lineCap='round';
      const st=getComputedStyle(camera);ink=st.getPropertyValue('--label').trim();accent=st.getPropertyValue('--pulse').trim();
      const pitch=w>1000?12:8,n=Math.ceil((w+360)/pitch)+1;
      bands.length=0;
      for(let j=0;j<3;j++)bands.push({n,pitch,centre:new Float32Array(n),scale:new Float32Array(n),curl:new Float32Array(n)});
    }
    function touch(e){
      if(!visible||motion.matches)return;
      const r=camera.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top;
      if(!aim&&force<.04){x=px=mx;y=py=my;}
      aim=true;wake(1000);
      if(e.type==='pointerdown'&&!(e.target.closest('button'))){
        swells.push({x:mx,y:my,time:clock});if(swells.length>3)swells.shift();
      }
    }
    function release(){if(aim){aim=false;wake(1250);}}
    function tick(now){
      id=0;if(!visible||document.hidden||windowPaused||board.classList.contains('held')||document.querySelector('dialog[open]')){last=0;return;}
      if(dirty)size();
      if(!ctx||!w||!h)return;
      const calm=motion.matches,dt=clamp(now-last,0,68);
      if(!calm&&last&&dt<(fast>.018||Math.abs(force-Number(aim))>.02||swells.length?14:32)){wake();return;}
      if(!calm&&last)clock+=dt*.001;last=now;
      const t=calm?0:clock,pan=calm?0:readPan()*.17;
      force=calm?0:force+((aim?1:0)-force)*(1-Math.exp(-dt/(aim?100:310)));
      const follow=1-Math.exp(-dt/58);
      x+=(mx-x)*follow;y+=(my-y)*follow;px+=(x-px)*follow*.46;py+=(y-py)*follow*.46;
      fast+=(Math.min(1,Math.hypot(x-px,y-py)/112)-fast)*follow;
      const reach=Math.min(235,w*.36,Math.max(120,h*.41)),rs=reach*reach;
      while(swells.length&&t-swells[0].time>1.23)swells.shift();
      ctx.clearRect(0,0,w,h);cuts.length=0;
      const striking=board.classList.contains('projecting'),alpha=striking?.60:1;
      // Three families of curves with different pitches, breathing at different
      // rates. Vary line separation, not the position of the sheet or its trim.
      for(let k=0;k<bands.length;k++){
        const b=bands[k],{n,pitch,centre,scale,curl}=b;
        const anchor=[.32,.68,.94][k],count=(w<600||h<325?[9,11,6]:[14,17,9])[k];
        const direction=k===1?-1:1,lane=seed+k*2.26;
        const dim=Math.min(730,h),freq=TAU/clamp(w*.83,550,1430);
        for(let j=0;j<n;j++){
          const u=(j*pitch-180+pan)*freq,l=u+lane;
          centre[j]=h*anchor+dim*((k===2?.06:.122)*Math.sin(l+t*.285*direction)+.052*Math.sin(1.94*u-lane-t*.313)+.037*Math.cos(3.12*u+lane+t*.12));
          scale[j]=Math.max(1.65,dim*(.0119+.007*Math.cos(l*1.47-t*.33)+.0022*Math.sin(l*3+t*.63)));
          curl[j]=dim*.044*Math.cos(l*2.01-t*.4+lane);
        }
        const arc=(.5+.5*Math.sin(t*.31+lane))*w,marked=Math.round((.5+.33*Math.sin(t*.27+lane))*count);
        for(let i=0;i<count;i++){
          const a=i-(count-1)*.5,c=a*a/(count*count)*3.7,bold=i%5===0;
          const burn=[];ctx.beginPath();
          for(let j=0;j<n;j++){
            let u=j*pitch-180,v=centre[j]+scale[j]*a+c*curl[j];
            if(force>.006&&Math.abs(u-x)<reach+Math.abs(x-px)){
              const dx=u-x,dy=v-y,q=(dx*dx+dy*dy)/rs;
              if(q<1){const f=force*(1-q)**3,spin=.32+fast*.52;
                u+=f*(dx*.72-dy*spin+(x-px)*.22);v+=f*(dy*.72+dx*spin+(y-py)*.22);
              }
              const ex=u-px,ey=v-py,q2=(ex*ex+ey*ey)/rs;
              if(q2<1){const f=fast*force*(1-q2)**3*.41;u-=ey*f;v+=ex*f;}
            }
            for(const s of swells){const d=t-s.time,dx=u-s.x,dy=v-s.y,r=Math.sqrt(dx*dx+dy*dy)||1,q=(r-260*d)/48;
              if(Math.abs(q)<1){const amp=(1-d/1.23)*18*(1-q*q)**2/r;u+=dx*amp;v+=dy*amp;}}
            if(j===0)ctx.moveTo(u,v);else ctx.lineTo(u,v);
            if(i===marked&&Math.abs(u-arc)<(k===1?67:43))burn.push([u,v]);
          }
          ctx.lineWidth=bold?1.04:.79;ctx.strokeStyle=bold&&k!==2?accent:ink;
          ctx.globalAlpha=alpha*(bold?.215:.122)*(k===2?.8:1);ctx.stroke();
          if(burn.length>2)cuts.push(burn);
        }
      }
      for(const line of cuts){
        ctx.globalAlpha=alpha*.49;ctx.strokeStyle=accent;ctx.lineWidth=1.35;ctx.beginPath();
        line.forEach(([u,v])=>ctx.lineTo(u,v));ctx.stroke();
        const [a,b]=line[Math.floor(line.length*.5)];
        ctx.beginPath();ctx.arc(a,b,4.2,0,TAU);ctx.stroke();
      }
      // Sparse printer's register marks. A passing lens rotates and pulls the
      // four blades into alignment, then lets the cross settle into the paper.
      const pitch=w<600?79:106,shift=pan%pitch;
      for(let j=0;j*pitch<h+pitch;j++)for(let i=0;i*pitch<w+pitch*2;i++){
        const u=i*pitch-shift+31+(j%2)*pitch*.45,v=j*pitch+42;
        const dx=u-x,dy=v-y,q=force*Math.max(0,1-(dx*dx+dy*dy)/(rs*1.36))**2;
        const spin=q*2.9,cs=Math.cos(spin),sn=Math.sin(spin),arm=2.4+4*q;
        const a=u+q*(dx*.38-dy*.41),b=v+q*(dy*.38+dx*.41);
        ctx.globalAlpha=(.165+.44*q)*alpha;ctx.strokeStyle=q>.1?accent:ink;ctx.lineWidth=.85+q*.45;
        ctx.beginPath();ctx.moveTo(a-arm*cs,b-arm*sn);ctx.lineTo(a+arm*cs,b+arm*sn);
        ctx.moveTo(a+arm*sn,b-arm*cs);ctx.lineTo(a-arm*sn,b+arm*cs);ctx.stroke();
      }
      if(force>.01){
        ctx.globalAlpha=force*.37;ctx.lineWidth=1;ctx.strokeStyle=accent;
        for(let j=0;j<4;j++){
          const start=t*.48+j*TAU/4;ctx.beginPath();ctx.arc(x,y,reach*(.35+.06*fast),start,start+.48);ctx.stroke();
        }
      }
      // Freeze the engraving at rest, including when the pointer stays over
      // the map. Pan, detents, ripples and an actual movement wake it again.
      if(!calm&&(now<until||swells.length||fast>.018||Math.abs(force-Number(aim))>.02))wake();
      else last=0;
    }
    function wake(ms=0){
      if(!visible||document.hidden||windowPaused||get('notes').open)return;
      if(typeof ms==='number'&&ms>0)until=performance.now()+ms;
      if(!id)id=requestAnimationFrame(tick);
    }
    function sync(){
      cancelAnimationFrame(id);id=0;last=until=force=fast=0;aim=false;swells.length=0;
      if(visible)wake();
    }
    new IntersectionObserver(entries=>{
      const entry=entries[entries.length-1];
      visible=entry.isIntersecting&&entry.intersectionRect.height>0;
      if(visible){dirty=true;wake(670);}
      else{sync();plate.width=plate.height=1;bands.length=0;}
    },{threshold:[0,.001]}).observe(camera);
    new ResizeObserver(()=>{dirty=true;if(visible)wake();}).observe(camera);
    camera.addEventListener('pointermove',touch,{passive:true});camera.addEventListener('pointerdown',touch,{passive:true});
    camera.addEventListener('pointerleave',release);camera.addEventListener('pointercancel',release);
    camera.addEventListener('pointerup',e=>{if(e.pointerType==='touch')release();});
    motion.addEventListener('change',sync);window.addEventListener('blur',sync);window.addEventListener('focus',wake);
    document.addEventListener('visibilitychange',sync);
    new MutationObserver(()=>{if(visible&&!board.classList.contains('held'))wake();}).observe(board,{attributes:true,attributeFilter:['class']});
    const refresh=new MutationObserver(()=>{if(!motion.matches)wake();});
    refresh.observe(document.body,{attributes:true,attributeFilter:['class']});
    document.querySelectorAll('dialog').forEach(d=>refresh.observe(d,{attributes:true,attributeFilter:['open']}));
    return wake;
  }

  function makePanorama(section,route,index) {
    const steps=route.stages;
    const run=add(section,"div","runway"), pin=add(run,"div","pin-board");
    const head=add(pin,"div","board-head");
    const mini=add(head,"span","board-print");mini.setAttribute("aria-hidden","true");
    const heading=add(head,"div","board-heading");
    add(heading,"small","small","Связка "+number(index+1)+" / "+total);
    add(heading,"h3","",route.title);
    const tools=add(head,"div","board-tools");
    const overview=button(tools,"Обзор всех этапов","Обзор","open-map",()=>{
      stop();showMap(route,(i,person)=>{
        go(i,!person);if(!person)return;
        requestAnimationFrame(()=>{
          const target=groups[i]?.nodes.find(n=>n.dataset.person===person);
          openNotes(route,i,person,{currentTarget:target});
        });
      });
    });
    overview.setAttribute("aria-haspopup","dialog");
    const prev=button(tools,"Предыдущий этап","","prev",()=>advance(-1));
    const play=button(tools,"Прогон по этапам","▶","run",togglePlay);
    const next=button(tools,"Следующий этап","","next",()=>advance(1));
    play.setAttribute("aria-pressed","false");
    const cam=add(pin,"div","camera");
    cam.tabIndex=0;cam.setAttribute("role","region");
    cam.setAttribute("aria-label",route.title+". Блок-схема. Стрелки влево и вправо переключают этапы.");
    const lens=add(cam,"div","optical-plane");
    const grid=add(lens,"i","camera-grid");grid.setAttribute("aria-hidden","true");
    const engrave=wakeEngraving(cam,lens,index,()=>x);
    const world=add(lens,"div","graph-world");
    const svg=vector("svg",{"class":"ink-wires","aria-hidden":"true",focusable:"false"},world);
    const defs=vector("defs",{},svg);
    for(const type of ["main","branch"]){
      const marker=vector("marker",{id:route.id+"-"+type,viewBox:"0 0 10 8",refX:9,refY:4,markerUnits:"userSpaceOnUse",markerWidth:9,markerHeight:8,orient:"auto"},defs);
      vector("path",{d:"M0,0 L10,4 L0,8 L2,4 Z","class":"tip-"+type},marker);
    }
    const wires=vector("g",{},svg);
    const row=add(world,"div","graph-row"), groups=[];
    const stops=[];
    steps.forEach((step,i)=>{
      const column=add(row,"article","station");
      const crown=add(column,"div","station-crown");
      const artIndex=({collect:0,corpus:1,video:2,strategies:3,authors:3,debate:4,assembly:5,review:6,arbitrage:7,delivery:8,selection:7})[step.id]??i%9;
      const art=button(crown,"Открыть этап: "+step.name,"","phase-art",e=>openNotes(route,i,undefined,e));
      art.dataset.motif=String(artIndex);art.setAttribute('aria-haspopup','dialog');
      art.style.backgroundPosition=(artIndex%3*50)+"% "+(Math.floor(artIndex/3)*50)+"%";
      const titleBtn=button(crown,"Подробнее об этапе "+step.name,"","station-title",e=>openNotes(route,i,undefined,e));
      add(titleBtn,"span","station-no",number(i+1));add(titleBtn,"b","",step.name);
      add(crown,"p","station-intent",step.title);
      const rack=add(column,"div","node-rack");
      const phaseMap=new Map();
      step.people.forEach(slot=>{
        const phase=slot.phase||1;
        if(!phaseMap.has(phase))phaseMap.set(phase,[]);
        phaseMap.get(phase).push(slot);
      });
      const phases=[];
      const nodes=[];
      [...phaseMap.keys()].sort((a,b)=>a-b).forEach(phase=>{
        const set=add(rack,"div","node-set");
        const members=phaseMap.get(phase).map(slot=>{
          const person=data.people[slot.person];
          const node=button(set,person.name+" · "+slot.role,"","graph-node",e=>{if(!consumeClick)openNotes(route,i,slot.person,e);});
          node.dataset.person=slot.person;node.dataset.family=person.family.split(" ")[0].toLowerCase();
          if(slot.optional)node.classList.add("optional");
          const badge=add(node,"span","node-symbol");badge.setAttribute("aria-hidden","true");
          const words=add(node,"span","node-copy");
          add(words,"em","node-family",person.family);
          add(words,"b","",person.name);add(words,"small","",slot.role);
          if(slot.optional)add(node,"i","node-open").setAttribute("aria-hidden","true");
          nodes.push(node);return node;
        });
        phases.push({set,members});
      });
      const packet=button(column,"Что передают после этапа "+step.name,"","packet",e=>openNotes(route,i,undefined,e));
      add(packet,"small","small","На выходе");add(packet,"span","",step.packet||step.name);
      if(step.branches?.length){
        const branch=step.branches[0],target=steps.findIndex(s=>s.id===branch.to);
        if(target>=0)add(packet,"span","branch-note",branch.label+" · "+number(target+1));
      }
      groups.push({column,rack,nodes,phases,packet,crown,art});
    });
    const finish=add(row,"article","finish-station");
    const finishCard=button(finish,"Результат: "+route.output,"","finish-card",e=>openNotes(route,steps.length,undefined,e));
    add(finishCard,"small","small","Результат связки");
    add(finishCard,"strong","",route.output);
    add(finishCard,"span","finish-caption",route.result);
    const print=button(finish,'Открыть результат: '+route.output,'','finish-photo',e=>openNotes(route,steps.length,undefined,e));
    for(const el of [print,finishCard])el.setAttribute('aria-haspopup','dialog');
    const image=add(print,'span','print-image');image.setAttribute('aria-hidden','true');
    const edition=add(print,'span','print-edition','NWORK / '+number(index+1));edition.setAttribute('aria-hidden','true');
    const back=add(finish,'i','finish-carbon');back.setAttribute('aria-hidden','true');
    const rays=add(finish,'i','finish-flash');rays.setAttribute('aria-hidden','true');
    const folds=[];
    // A set of matching fibre edges, in the photograph's own coordinates.
    // At rest there is one intact print. No seam or permanent clipping mask.
    const cut=(u,sign)=>Array.from({length:73},(_,i)=>{
      const y=i*100/72;
      const x=u+(y-50)*.094+1.9*Math.sin(y*.19+u)+.7*Math.sin(y*.82)+.62*Math.sin(y*2.17)+sign*.34;
      return `${x.toFixed(2)}% ${y.toFixed(2)}%`;
    });
    for(let j=0;j<3;j++){
      const strip=add(image,'i','print-fibre');folds.push(strip);
      const left=j?cut(j*100/3,-1):['0% 0%','0% 100%'];
      const right=j===2?['100% 0%','100% 100%']:cut((j+1)*100/3,1);
      strip.style.clipPath=`polygon(${[...left,...right.reverse()].join(',')})`;
    }
    const strike=[];let atEnd=false;
    function clearStrike(){for(const effect of strike)effect.cancel();strike.length=0;finish.classList.remove('registering');}
    function printResult(){
      clearStrike();if(motion.matches||document.hidden||get('notes').open)return;
      finish.classList.add('registering');
      const fly=(el,frames,duration,delay=0)=>{
        const a=el.animate(frames,{duration,delay,fill:'backwards',easing:'cubic-bezier(.21,.61,.21,1)'});
        strike.push(a);return a;
      };
      fly(back,[{transform:'translate3d(-11%,8%,0) rotate(-4deg)',opacity:.25},{transform:'translate3d(3%,3%,0) rotate(3deg)',offset:.6},{transform:'translate3d(0,0,0) rotate(1.5deg)',opacity:1}],496);
      fly(finishCard,[{transform:'perspective(1200px) translate3d(-9%,3%,-120px) rotateY(-16deg) rotate(-5deg)'},{transform:'perspective(1200px) translate3d(1%,0,15px) rotateY(2deg) rotate(.3deg)',offset:.62},{transform:'perspective(1200px) translate3d(0,0,0) rotateY(0deg) rotate(-1deg)'}],554);
      fly(finishCard.querySelector('strong'),[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}],365,63);
      fly(print,[{transform:'translate3d(-26%,24%,0) rotate(-14deg) scale(.8)'},{offset:.63,transform:'translate3d(4%,-5%,0) rotate(12deg) scale(1.065)'},{transform:'translate3d(0,0,0) rotate(7deg) scale(1)'}],628,36);
      for(const [j,strip] of folds.entries()){
        const k=j-1;
        fly(strip,[{transform:'translate3d(0,0,0)'},{offset:.39,transform:`perspective(620px) translate3d(${k*23}%,${k?8*k:-17}%,${k?8:42}px) rotate(${k*8}deg)`,easing:'cubic-bezier(.54,0,.22,1)'},{transform:'translate3d(0,0,0)'}],500,j*27);
      }
      fly(rays,[{opacity:0,transform:'scale(.48)'},{offset:.23,opacity:.93},{opacity:0,transform:'scale(1.13)'}],382,305);
      fly(edition,[{opacity:0,transform:'scale(1.65) rotate(-4deg)'},{offset:.57,opacity:1,transform:'scale(.96) rotate(1deg)'},{opacity:1,transform:'scale(1) rotate(0deg)'}],246,456).onfinish=()=>{finish.classList.remove('registering');strike.length=0;};
    }
    finish.addEventListener('pointerdown',clearStrike,{capture:true});
    function setFinale(viewWidth,h,gap){
      const cardW=finishCard.offsetWidth,cardH=finishCard.offsetHeight,side=(finish.offsetWidth-cardW)/2;
      // Shorten the actual rail, not just its painted wire. End-stop and wire
      // junctions are computed afterwards, from the new physical positions.
      const reduction=route.id.startsWith('coding_')?.30:.40;
      finish.style.marginInlineStart=`${-Math.round((gap+side)*reduction)}px`;
      finish.classList.toggle('tight-print',h<360);
      const phone=viewWidth<720,room=Math.max(0,h-cardH-36);
      const size=Math.max(48,Math.min(phone?viewWidth*.35:viewWidth*.195,room*.77+12,312));
      const edge=phone?Math.min(18,size*.125):Math.min(24,size*.15);
      const dx=Math.min(size*.67,Math.max(0,side-8));
      const lift=Math.min(room*.43,Math.max(0,size*.96-edge-room*.45));
      const top=(h-cardH)*.5+lift, left=side+cardW+dx-size;
      for(const [k,v] of Object.entries({fw:cardW,fh:cardH,fy:top,fx:side,raise:lift,pw:size,px:left,py:Math.max(8,top-size+edge+size*.05)}))finish.style.setProperty('--'+k,v+'px');
    }

    const foot=add(pin,"div","board-foot");
    const timeline=add(foot,"div","board-timeline"), marks=[];
    const readout=add(foot,"div","board-readout");
    const meter=add(readout,"span","board-counter");
    const transfer=button(readout,"Подробности текущего этапа","","current-handoff",e=>openNotes(route,active,undefined,e));
    const name=add(transfer,"b"), hint=add(transfer,"span");
    const readingKey=add(readout,"span","wire-key");
    add(readingKey,"span","","Передача");add(readingKey,"span","","По условию");
    [...steps.map(s=>s.name),"Результат"].forEach((label,i)=>{
      marks.push(button(timeline,"Перейти: "+label,"","ruler-mark",()=>go(i)));
    });
    let active=-1,x=0,travel=0,topBar=60,ratio=1.14,bend=0,camWidth=0,origin=0,stickyH=0;
    let autoplay=0,consumeClick=false,drag=null;
    let sizeKey="",visibleBoard=false,timelineKey="",cameraAnimations=[];
    let reserved=0,dirty=true;
    // Reserve document space from the route, not from seven live node trees.
    // At exposure we calibrate travel to the actual rail, never move the next
    // anchor as a side effect of scrolling or receiving a late font.
    function reserve(width,height,bar){
      dirty=true;topBar=bar;
      const gap=clamp(width*.055,48,100),lane=clamp(width*.238,225,324);
      const side=clamp(width*.052,16,78),gate=Math.max(lane,width-2*side);
      const rows=Math.max(1,Math.floor((height-bar-(height<=620?225:402))/(height<=620?43:65)));
      const lanes=groups.reduce((n,g)=>n+Math.max(...g.phases.map(p=>Math.ceil(p.members.length/Math.max(1,Math.floor(rows/g.phases.length))))),0);
      const card=Math.min(gate*(width<=720?.89:.66),610);
      const inset=(gap+(gate-card)/2)*(route.id.startsWith('coding_')?.30:.40);
      reserved=Math.max(1,(lanes*lane+(lanes-groups.length)*26+groups.length*gap-inset)/(width<720?1:1.18));
      run.style.setProperty('--bar-height',bar+'px');
      run.style.height=`calc(100svh - ${bar}px + ${reserved}px)`;
    }
    function ensure(){
      if(viewportDirty)reservePages();
      if(dirty||!sizeKey)layout();
      locate(scrollRange);
    }
    let wheelFrame=0,wheelGoal=0,wheelTime=0,wheelSign=0,wheelEase=30,wheelLast=NaN;
    function cancelWheel(){
      cancelAnimationFrame(wheelFrame);wheelFrame=0;wheelSign=0;
    }
    function jumpX(target,animated,snap=false){
      // Pointer deltas follow the curved runway. Discrete chapter stops must
      // stay inside the pinned range, or the first/last toolbar gets cropped.
      const delta=scrollForX(target);
      const dest=origin+(snap?clamp(delta,0,travel/ratio):delta);
      window.scrollTo({top:dest,behavior:animated && !motion.matches?"smooth":"instant"});
    }
    function go(i,animated=true){
      cancelWheel();stop();ensure();jumpX(stops[clamp(i,0,stops.length-1)]||0,animated,true);
    }
    // The projection is a close-up of one real station. Slot.phase determines
    // fan-out / fan-in; an optional contribution never becomes a required one.
    const spool=add(foot,'div','spool');spool.setAttribute('aria-hidden','true');
    const film=add(spool,'i'),table=add(cam,'div','exposure-table');table.hidden=true;
    const scrub=add(foot,'div','take-seek');
    add(scrub,'span','','Перемотка');
    const rail=add(scrub,'div','take-rail');rail.append(spool);
    const ticks=add(rail,'div','take-ticks');ticks.setAttribute('aria-hidden','true');
    const seek=add(rail,'input');seek.type='range';seek.min='0';seek.max='1000';seek.step='1';seek.value='0';
    seek.setAttribute('aria-label','Перемотка текущего этапа');seek.title='Перетащи, чтобы рассмотреть момент';
    const elapsedLabel=add(scrub,'output');elapsedLabel.setAttribute('aria-hidden','true');elapsedLabel.setAttribute('aria-live','off');
    function cueTime(t){return number(Math.floor(t/60000))+':'+number(Math.floor((t%60000)/1000));}
    function seekShot(){
      if(!reel)return;hold(true);
      const r=reel,at=Math.min(r.duration-1,Number(seek.value)/1000*r.duration);
      if(at<r.roll&&r.elapsed>=r.roll)jumpX(stops[r.i],false,true);
      r.elapsed=at;r.frameTime=0;exposeShot(r,at);
    }
    seek.addEventListener('pointerdown',()=>hold(true));
    seek.addEventListener('input',seekShot);
    seek.addEventListener('keydown',e=>{
      if(!reel)return;
      if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key)){
        e.preventDefault();const sign=['ArrowLeft','ArrowDown'].includes(e.key)?-1:1;
        seek.value=String(clamp(Number(seek.value)+sign*500000/reel.duration,0,1000));seekShot();
      }
    });
    const rates=[1,1.5,2],startTempo=rates.indexOf(1.5);
    let tempo=startTempo,reel=null;
    const gearbox=add(tools,'div','tempo');
    gearbox.setAttribute('role','group');gearbox.setAttribute('aria-label','Скорость прогона');
    const rateStep=delta=>{
      const back=delta<0;
      const key=button(gearbox,back?'Предыдущая скорость':'Следующая скорость','',back?'speed-back':'speed-forward',()=>shiftSpeed(delta));
      const icon=vector('svg',{viewBox:'0 0 16 16',width:16,height:16,'aria-hidden':'true',focusable:'false'},key);
      vector('path',{d:back?'M10.5 2.7 5 8l5.5 5.3':'M5.5 2.7 11 8l-5.5 5.3',stroke:'currentColor','stroke-width':2,fill:'none'},icon);
      return key;
    };
    const slower=rateStep(-1),rate=button(gearbox,'Скорость прогона','','speed',()=>shiftSpeed(1)),faster=rateStep(1);
    const leave=button(tools,'Завершить прогон и вернуться к схеме','×','leave-reel',()=>{stop();play.focus({preventScroll:true});});
    const announcer=add(pin,'span','take-live');announcer.setAttribute('role','status');announcer.setAttribute('aria-atomic','true');
    const mix=(a,b,t)=>a+(b-a)*t;
    function phaseName(phase,stage,k){
      const several=phase.members.length>1;
      const order=stage.phases.length===1?'':k===0?'Сначала':k===stage.phases.length-1?'Затем':'Фаза '+number(k+1);
      return [order,several?'Параллельно':''].filter(Boolean).join(' · ')||'Исполнитель';
    }
    // Charge the time before a click at the old rate. A slow drawing frame
    // must not turn 1.5× into 1×. Only bound long stalls (e.g. a sleeping Mac);
    // hiding the tab already freezes the reel in the visibility handler.
    function advanceClock(r,now){
      if(now<=r.frameTime)return;
      if(r.frameTime)r.elapsed+=Math.min(400,now-r.frameTime)*rates[tempo];
      r.frameTime=now;
    }
    function shiftSpeed(delta){
      if(delta&&reel&&!reel.paused&&reel.frameTime)advanceClock(reel,performance.now());
      const offset=d=>(tempo+d+rates.length)%rates.length;
      const label=n=>String(rates[n]).replace('.',',')+'×';
      tempo=delta?offset(delta):startTempo;
      const value=label(tempo),prev=label(offset(-1)),next=label(offset(1));
      rate.textContent=value;gearbox.dataset.gear=String(tempo);
      for(const [key,title] of [[slower,'Предыдущая скорость: '+prev],[rate,'Скорость: '+value+'. Переключить на '+next],[faster,'Следующая скорость: '+next]]){
        key.title=title;key.setAttribute('aria-label',title);
      }
      if(delta)announcer.textContent='Скорость: '+value;
    }
    shiftSpeed(0);
    function transport(){
      const playing=reel&&!reel.paused;
      play.textContent=playing?'Ⅱ':'▶';play.dataset.caption=playing?'Пауза':reel?'Дальше':'Прогон';
      play.title=playing?'Пауза':reel?'Продолжить с этого места':'Прогон по этапам';
      play.setAttribute('aria-label',play.title);play.setAttribute('aria-pressed',String(Boolean(playing)));
      pin.classList.toggle('held',Boolean(reel?.paused));pin.classList.toggle('projecting',!!reel);
      gearbox.hidden=leave.hidden=table.hidden=scrub.hidden=!reel;
      world.inert=!!reel;
    }
    transport();
    function stop(){
      if(!reel)return;
      cancelAnimationFrame(autoplay);autoplay=0;reel=null;
      if(activePlayer===stop)activePlayer=null;
      world.classList.remove('dormant');world.style.removeProperty('opacity');
      transport();pin.style.removeProperty('--take-head');delete pin.dataset.send;delete pin.dataset.cue;film.style.transform='scaleX(0)';
      const restore=active;active=-1;activate(restore);
      table.replaceChildren();table.className='exposure-table';announcer.textContent='';
      for(const g of groups)g.column.classList.remove('sending');
      for(const w of wires.children)w.classList.remove('sending');
      queue();
    }
    function hold(value){
      if(!reel||reel.paused===value)return;
      reel.paused=value;reel.frameTime=0;transport();
      if(value){cancelAnimationFrame(autoplay);autoplay=0;}else autoplay=requestAnimationFrame(project);
    }
    stop.hold=()=>hold(true);
    function boundsOf(node,root){
      let l=0,t=0;
      for(let p=node;p&&p!==root;p=p.offsetParent){l+=p.offsetLeft;t+=p.offsetTop;}
      const w=node.offsetWidth,h=node.offsetHeight;
      return {x:l+w/2,y:t+h/2,l,t,w,h,r:l+w,b:t+h};
    }
    // One registration seal, drawn once and carried by the same folder all the way.
    function binderySeal(host,stepNumber){
      const seal=add(host,'div','file-seal');seal.setAttribute('aria-hidden','true');
      const art=vector('svg',{viewBox:'0 0 244 68',focusable:'false'},seal);
      const shape=(d,fill,stroke='none',weight=1,target=art)=>vector('path',{d,fill,stroke,'stroke-width':weight,'stroke-linejoin':'round'},target);
      const stock='#fff9df',key='#1d1b18',foil='var(--accent)';
      const die='M33 7H229L231 9Q231 16 240 17V51Q231 52 231 59L229 61H33Z';
      shape(die,key,stock,2.6);shape(die,'none',key,1.15);
      shape('M38 11H227Q229 18 236 20V48Q229 50 227 57H38','none',stock,1.35);
      const collar=vector('g',{fill:foil},art);
      for(let k=0;k<6;k++)vector('path',{d:`M${63+5*k} 14 l4 0 -3 5 h-4Z M${201+5*k} 14 l4 0 -3 5 h-4Z`},collar);
      const caption=(s,x,y,cls,fill)=>{const el=vector('text',{x,y,class:cls,fill,'text-anchor':'middle'},art);el.textContent=s;return el;};
      caption('NWORK   /   '+number(index+1)+'·'+number(stepNumber),145,20,'die-index',foil);
      const mark=caption('СОБРАНО',143,49,'die-word',stock);
      mark.setAttribute('textLength','154');mark.setAttribute('lengthAdjust','spacingAndGlyphs');
      shape('M63 53H221','none',foil,1.4);
      const wheel=vector('g',{class:'die-wheel'},art);
      const polar=(n,phase,r)=>{const a=(n+phase)*Math.PI/12;return [(34+Math.cos(a)*r).toFixed(2),(34+Math.sin(a)*r).toFixed(2)].join(',')};
      let edge='',petals='',teeth='';
      for(let i=0;i<24;i++){
        edge+=(i?'L':'M')+polar(i,0,30.2)+'L'+polar(i,.39,33)+'L'+polar(i,.62,33);
        petals+='M'+polar(i,0,24.7)+'Q'+polar(i,.47,30)+' '+polar(i,1,24.7);
        teeth+='M'+polar(i,0,20.3)+'L'+polar(i,0,23.8);
      }
      shape(edge+'Z',foil,key,1.7,wheel);shape(petals,'none',key,1.1,wheel);
      for(const [radius,fill,stroke,sw] of [[25,'none',key,1.4],[20.2,key,key,1],[17,'none',foil,.9]])vector('circle',{cx:34,cy:34,r:radius,fill,stroke,'stroke-width':sw},wheel);
      shape(teeth,'none',key,1.2,wheel);
      const check=shape('M23.5 33.6L31.4 41.5L45.4 26.6','none',foil,5.3);check.setAttribute('stroke-linejoin','miter');
      const rays=vector('g',{class:'die-rays',stroke:'var(--label)','stroke-width':1.6,fill:'none'},art);
      for(const i of [10,12,14,16,18,20,22])shape('M'+polar(i,0,36)+'L'+polar(i,0,i%4===0?46:42),'none','var(--label)',1.6,rays);
      return {seal,wheel,rays};
    }
    function placeShot(r){
      const {desk,out,rack,cabinet,dial,players,header}=r;
      const W=table.clientWidth,H=table.clientHeight;
      const portrait=W<=660&&H>=330;
      function crowded(){
        const gap=portrait?out.offsetTop:desk.offsetHeight;
        return rack.offsetHeight>gap-(portrait?H*.052:4)||rack.offsetTop<0||rack.offsetTop+rack.offsetHeight>gap+1;
      }
      if(crowded())table.classList.add('condensed');
      if(crowded())table.classList.add('single');
      if(crowded()||out.offsetHeight>desk.offsetHeight-6||desk.offsetHeight<132)table.classList.add('micro');
      const single=table.classList.contains('single');
      const rect=n=>boundsOf(n,table),source=n=>boundsOf(n,world);
      const ring=rect(dial),paper=rect(cabinet),end=source(groups[r.i+1]?.nodes[0]||finishCard);
      const from=source(r.g.packet);
      const face=rect(r.front.querySelector('b')),slug=rect(r.front.querySelector('.file-tag'));
      const sealW=clamp(paper.w*.49,Math.min(104,paper.w*.55),232),sealH=sealW*68/244;
      const sealX=paper.r-sealW*.475;
      const headroom=slug.w&&slug.r>sealX-sealW*.5-3?slug.t:face.t;
      const sealY=Math.min(paper.t+paper.h*.044,headroom-sealH*.63-2);
      r.imprint={x:sealX-paper.l,y:sealY-paper.t,w:sealW,h:sealH};
      // The berth keeps the layout stable as the actual folder lifts out.
      const size=getComputedStyle(cabinet);
      r.dispatch.style.width=size.width;r.dispatch.style.height=r.berth.style.height=size.height;
      const cap=rect(header);
      Object.assign(r,{W,H,portrait,single,ring,paper,end,from,cap,stamp:source(r.g.art),heading:source(r.g.crown)});
      for(const p of players){p.box=rect(p.el);p.origin=source(p.node);}
      const tracks=vector('svg',{class:'transfer-lines',width:W,height:H,viewBox:`0 0 ${W} ${H}`,'aria-hidden':true},table);
      const curve=(a,b,c,d,t)=>{const s=1-t;return s*s*s*a+3*s*s*t*b+3*s*t*t*c+t*t*t*d;};
      function rail(a,b,c,d,optional,start,span,hasSheet=true){
        const path=`M${a} C${b} ${c} ${d}`;
        const line=vector('path',{d:path,class:'etch-base'+(optional?' etch-conditional':'')},tracks);
        const dash=vector('path',{d:path,class:'etch-mark',pathLength:100,'stroke-dasharray':'100 101'},tracks);
        const leaf=hasSheet?add(table,'i','ink-leaf'):null;
        if(leaf){leaf.setAttribute('aria-hidden','true');leaf.style.setProperty('--icon',r.g.art.style.backgroundPosition);}
        const link={line,dash,leaf,start,span,optional,dx:t=>curve(a[0],b[0],c[0],d[0],t),dy:t=>curve(a[1],b[1],c[1],d[1],t)};
        r.tracks.push(link);return link;
      }
      for(const p of players){
        const o=p.box,next=players.find(q=>q.phase===p.phase+1);
        const a=[o.r-2,o.y],elbow=portrait?Math.min(W-8,o.r+W*.057):mix(o.r,ring.x,.35);
        if(next&&!single){
          const z=next.box;
          rail(a,[elbow,o.y],[elbow,z.y],[z.r-1,z.y],p.optional,p.send,p.span);
        }else if(portrait){
          const base=rect(rack).b+Math.min(H*.039,23);
          rail(a,[elbow+6,o.y],[elbow+4,base],[mix(ring.x,elbow,.9),base],p.optional,p.send,p.span*.36,false);
          rail([mix(ring.x,elbow,.9),base],[mix(ring.x,elbow,.68),base+3],[ring.x,base-12],[ring.x,ring.y],p.optional,p.send+p.span*.34,p.span*.66);
        }else{
          rail(a,[mix(o.r,ring.x,.53),o.y],[mix(o.r,ring.x,.34),ring.y],[ring.x,ring.y],p.optional,p.send,p.span);
        }
      }
      const cx=ring.x,cy=ring.y,tx=paper.x,ty=paper.y;
      rail([cx,cy],[mix(cx,tx,.54),cy],[mix(cx,tx,.56),ty],[tx,ty],false,r.press+180,730,false);
      for(const [k,leaf] of r.liners.entries()){
        const top=Math.max(paper.t-Math.min(48,H*.092),H*.15);
        const flight=rail([cx,cy],[cx+ring.w*.51,cy-ring.h*.57],[tx-paper.w*.15,top-(portrait?0:38)],[tx,ty],false,r.press+160+k*120,780);
        flight.line.remove();flight.dash.remove();flight.flyOnly=true;
      }
      r.paths=tracks;
      r.inset=clamp(cameraX(clamp(scrollForX(stops[r.i]),0,travel/ratio)),0,travel);
      r.outset=clamp(cameraX(clamp(scrollForX(stops[r.i+1]),0,travel/ratio)),0,travel);
    }
    function startShot(i,paused=false){
      cancelAnimationFrame(autoplay);autoplay=0;cancelWheel();
      if(i>=steps.length){
        stop();jumpX(travel,false,true);activate(steps.length);queue();return;
      }
      i=clamp(i,0,steps.length-1);
      const step=steps[i],g=groups[i];
      if(!reel){inspectNode(null,null,true);pin.style.setProperty('--take-head',head.getBoundingClientRect().height+'px');}
      if(table.contains(document.activeElement))play.focus({preventScroll:true});
      jumpX(stops[i],false,true);clearStrike();atEnd=false;activate(i);
      const r=reel={i,g,step,tracks:[],players:[],liners:[],blades:[],paused,elapsed:0,frameTime:0};
      activePlayer=stop;pin.dataset.send=String(i);transport();
      for(const [k,col] of groups.entries())col.column.classList.toggle('sending',k===i);
      for(const edge of wires.children)edge.classList.toggle('sending',Number(edge.dataset.from)===i&&Number(edge.dataset.to)===i+1&&!edge.classList.contains('branch'));
      table.replaceChildren();table.className='exposure-table';
      const frame=r.frame=add(table,'div','take-frame');
      const header=r.header=add(frame,'div','take-caption');
      add(header,'span','take-count',number(i+1));
      const caption=add(header,'div','take-title');add(caption,'b','',step.name);add(caption,'small','',step.title);
      if(i){const input=add(header,'div','take-in');add(input,'small','','На входе');add(input,'span','',steps[i-1].packet);}
      const desk=r.desk=add(frame,'div','worktable'),rack=r.rack=add(desk,'div','crew');
      let trackTime=900;
      for(const [k,phase] of g.phases.entries()){
        const band=add(rack,'div','crew-group'),label=phaseName(phase,g,k);
        add(band,'div','crew-tag',label);
        const part=[];
        for(const [j,node] of phase.members.entries()){
          const id=node.dataset.person,actor=data.people[id],slot=step.people.find(s=>s.person===id);
          const el=button(band,actor.name+': '+slot.role+(slot.optional?' (по условию)':''),'','take-role',()=>{
            stop();jumpX(stops[i],false,true);activate(i);
            requestAnimationFrame(()=>{if(!reel&&!get('notes').open)openNotes(route,i,id,{currentTarget:node});});
          });
          el.removeAttribute('title');el.dataset.person=id;el.dataset.family=node.dataset.family;
          if(slot.optional)el.classList.add('conditional');
          el.append(node.querySelector('.node-symbol').cloneNode(true));
          const card=add(el,'span','actor-card');card.dataset.actor=label+(phase.members.length>1?' · '+(j+1)+'/'+phase.members.length:'');
          const name=add(card,'b','actor-name',actor.name),ink=add(name,'i');
          if(slot.optional)add(card,'span','actor-maybe','По условию');
          add(card,'span','actor-job',slot.role);
          const dwell=clamp(1010+(actor.name.length+slot.role.length)*23,1690,3020)+(slot.optional?280:0);
          const rule=add(el,'i','actor-line');
          const p={el,node,phase:k,ink,rule,slot,actor,optional:!!slot.optional,start:trackTime,end:trackTime+dwell,label,j};
          trackTime+=dwell;r.players.push(p);part.push(p);
        }
        part.forEach((p,j)=>{p.send=trackTime+j*95;p.span=1100;});
        trackTime+=1180+95*(part.length-1);
      }
      r.press=trackTime;
      const dial=r.dial=add(desk,'div','drive');
      r.etch=add(dial,'i','drive-etch');add(dial,'i','drive-gauge');r.rim=add(dial,'i','drive-rim');
      const gate=add(dial,'i','drive-cover');r.art=add(gate,'i','drive-art');r.art.style.backgroundPosition=g.art.style.backgroundPosition;
      r.light=add(gate,'i','drive-glint');
      for(let n=0;n<8;n++)r.blades.push(add(gate,'i','drive-blade'));
      r.signal=add(dial,'div','drive-state');
      const out=r.out=add(desk,'div','out-rack'),berth=r.berth=add(out,'div','file-berth');
      const cabinet=r.cabinet=add(berth,'div','file-cabinet');
      add(cabinet,'i','file-board');r.tab=add(cabinet,'small','file-tab','На выходе');
      for(let j=0;j<Math.min(3,r.players.length);j++)r.liners.push(add(cabinet,'i','file-liner'));
      r.front=add(cabinet,'div','file-front');add(r.front,'small','file-tag',route.nav+' / '+number(i+1));
      add(r.front,'b','',step.packet);Object.assign(r,binderySeal(cabinet,i+1));
      const after=steps[i+1];
      r.sendTo=add(out,'div','relay-note');add(r.sendTo,'small','',after?'Дальше '+number(i+2)+' →':'Итог →');
      add(r.sendTo,'span','',after?.name||route.output);
      r.alts=(step.branches||[]).map(b=>{
        const target=steps.findIndex(t=>t.id===b.to),line=add(out,'div','route-other');
        add(line,'span','',b.label+' → ');add(line,'b','',number(target+1)+' '+steps[target].name);return line;
      });
      r.dispatch=add(table,'div','dispatch-card');r.inFlight=false;
      r.destination=after?'В этап '+number(i+2)+' →':'К итогу →';
      // Show the handoff and branches during binding, not in a static wait
      // after it. At the exact frame the die lands, the carrier takes over.
      r.arrival=r.press+1070;r.depart=r.press+1440;r.roll=r.depart+780;
      r.duration=motion.matches?r.depart+400:r.roll+clamp(1850+(stops[i+1]-stops[i])*.84,2100,3200);
      placeShot(r);table.dataset.duration=String(Math.round(r.duration));
      ticks.replaceChildren();
      for(const at of [...r.players.map(p=>p.start),r.press,r.arrival,r.depart]){
        if(at<r.duration-30)add(ticks,'i').style.left=(100*at/r.duration)+'%';
      }
      seek.setAttribute('aria-label','Перемотка: '+step.name);
      announcer.textContent=number(i+1)+'. '+step.name+'. '+step.title+'. '+r.players.map(p=>p.el.getAttribute('aria-label')).join('. ')+'. На выходе: '+step.packet;
      exposeShot(r,paused?Math.min(1040,r.duration):0);
      if(paused)r.elapsed=1040;else autoplay=requestAnimationFrame(project);
    }
    // One clock drives focus, print, hand-off and scroll. Pausing never resets
    // a take. Distances are measured once on entry, never inside the frame loop.
    function exposeShot(r,t){
      const quiet=motion.matches;
      const {players,tracks,i,press,arrival,depart,roll,duration,ring,paper,W,H}=r;
      const enter=quiet?1:smooth(0,810,t),retire=quiet?0:smooth(depart,roll,t),spread=enter*(1-retire);
      const move=quiet?0:smooth(roll,duration,t);
      const collect=quiet?Number(t>=press):smooth(press-400,press+440,t);
      const bind=quiet?Number(t>=arrival):smooth(press+690,depart-115,t);
      const printed=quiet?Number(t>=depart):smooth(arrival,depart,t);
      const hit=quiet?0:Math.sin(Math.PI*smooth(depart-65,depart+155,t));
      const focused=players.findLast(p=>t>=p.start)||players[0];
      const cue=t<press?(t<focused.end?'role':'merge'):t<arrival?'print':t<depart?'stamp':'send';
      if(pin.dataset.cue!==cue)pin.dataset.cue=cue;
      const nextPhase=players.find(p=>p.phase>focused.phase);
      const title=cue==='role'?(focused.optional?'По условию':r.g.phases[focused.phase].members.length>1?'Параллельно':r.g.phases.length>1?'Фаза '+number(focused.phase+1):'В работе'):cue==='merge'?(nextPhase?'Передача':'Сведение'):cue==='print'?'Сборка':cue==='stamp'?'Печать':'Передача';
      if(r.lastTitle!==title||r.lastFocus!==focused||r.lastCue!==cue){
        r.signal.textContent=title;r.lastTitle=title;r.lastFocus=focused;r.lastCue=cue;
        const next=steps[i+1]?.name||route.output;
        const lead=cue==='role'?focused.actor.name+(focused.optional?' · по условию':''):cue==='merge'&&nextPhase?'Дальше: '+nextPhase.actor.name:cue==='send'?'Передача → '+next:r.step.name+' → '+r.step.packet;
        const text=cue==='role'?focused.slot.role:cue==='merge'&&nextPhase?nextPhase.slot.role:r.step.handoff;
        name.textContent=lead;hint.textContent=text;
        transfer.setAttribute('aria-label','Этап '+number(i+1)+'. '+lead+'. '+text);
      }
      const show=quiet?1:smooth(.1,.29,enter)*(1-smooth(.60,.93,retire));
      const map=quiet?0:1-smooth(.02,.18,spread);
      world.style.opacity=String(map);world.classList.toggle('dormant',map===0);
      r.frame.style.opacity=String(show);r.paths.style.opacity=String(smooth(.6,.99,spread));
      r.frame.style.visibility=show===0?'hidden':'visible';
      r.header.style.opacity=String(smooth(.26,.78,spread));
      const opening=1-enter;
      function match(el,source,dest,zoom=1,angle=0){
        const dx=(source.x-r.inset-dest.x)*opening,dy=(source.y-dest.y)*opening;
        el.style.transform=`translate3d(${dx.toFixed(2)}px,${dy.toFixed(2)}px,0) rotate(${angle.toFixed(2)}deg) scale(${mix(zoom,source.w/dest.w,opening).toFixed(4)},${mix(zoom,source.h/dest.h,opening).toFixed(4)})`;
      }
      match(r.header,r.heading,r.cap,1-retire*.04);
      match(r.dial,r.stamp,ring,1+.042*Math.sin(Math.PI*bind)-retire*.18,-opening*16);
      match(r.out,r.from,paper,1-retire*.09,quiet?0:-2.4*Math.sin(Math.PI*collect));
      r.out.style.opacity=String(1-smooth(0,.63,retire));
      for(const p of players){
        const now=p===focused,started=t>=p.start,settled=p.phase<focused.phase;
        const lift=quiet?0:smooth(p.start-80,p.start+315,t)*(1-smooth(p.end-215,p.end+180,t));
        const ink=quiet?Number(started||now):smooth(p.start-90,p.start+490,t);
        const activeGroup=focused.phase===p.phase;
        if(r.single){
          if(p.el.inert===now){p.el.inert=!now;p.el.setAttribute('aria-hidden',String(!now));p.el.style.visibility=now?'visible':'hidden';}
          if(!now){p.el.classList.remove('reading-role');continue;}
        }
        p.el.classList.toggle('reading-role',now&&cue==='role');
        p.el.style.opacity=String((r.single||activeGroup?1:settled?.83:.62)*(1-retire));
        p.ink.style.transform=`scaleX(${(ink*(now?1:.82)).toFixed(3)})`;
        p.ink.style.opacity=now?'1':'.48';
        p.rule.style.transform=`scaleX(${quiet?0:clamp((t-p.start)/(p.end-p.start),0,1)})`;
        p.rule.style.opacity=now&&cue==='role'?'1':'0';
        match(p.el,p.origin,p.box,1+lift*(r.portrait?.026:.048),lift*(p.j%2?.8:-.83));
      }
      for(const k of tracks){
        const f=quiet?Number(t>=k.start):smooth(k.start,k.start+k.span,t);
        if(!k.flyOnly){
          k.dash.setAttribute('stroke-dashoffset',String(100*(1-f)));
          k.dash.style.opacity=String(f*(k.optional?.5:1)*(1-smooth(.85,1,f)*.65));
        }
        if(k.leaf){
          const opacity=f>0&&f<1?smooth(.01,.23,f)*(1-smooth(.73,1,f)):0;
          k.leaf.style.opacity=String(opacity*(k.optional?.71:1));
          if(opacity>0){
            const curve=Math.sin(Math.PI*f),z=curve*(k.flyOnly?1.18:.88)+.19;
            k.leaf.style.transform=`translate3d(${k.dx(f).toFixed(1)}px,${k.dy(f).toFixed(1)}px,0) translate(-50%,-50%) rotate(${(f*32-17).toFixed(1)}deg) scale(${z.toFixed(2)})`;
          }
        }
      }
      if(!quiet){
        const aperture=smooth(press-345,press+2,t)-smooth(press+85,press+510,t);
        const spin=smooth(-80,1040,t)*38+collect*93+bind*44+retire*30;
        r.rim.style.transform=`rotate(${spin+t*.006}deg)`;r.etch.style.transform=`rotate(${-spin*.74-t*.009}deg)`;
        r.art.style.transform=`scale(${1+Math.sin(Math.PI*collect)*.24+.055*Math.sin(t*.0013)}) rotate(${(1-spread)*10+collect*6}deg)`;
        r.light.style.transform=`translateX(${(smooth(press+295,press+1240,t)*2.12-1.08)*100}%)`;
        for(const [k,blade] of r.blades.entries())blade.style.transform=`rotate(${k*45+aperture*43}deg) translateY(${(-62*(1-aperture)).toFixed(2)}%)`;
        r.front.style.transform=`rotateX(${(-17*(1-bind)*enter).toFixed(2)}deg)`;
        r.cabinet.style.transform=`translateY(${(hit*4).toFixed(1)}px) rotate(${(-.8*hit).toFixed(2)}deg)`;
        for(const [j,liner] of r.liners.entries()){
          const stuff=smooth(press+520+j*125,press+930+j*125,t);
          const a=stuff*(1-bind);
          liner.style.transform=`translateY(${-a*21-4*stuff}%) rotate(${(j-1)*a*6+stuff*1.8}deg)`;
        }
      }else{
        for(const b of r.blades)b.hidden=true;r.light.hidden=true;
      }
      // Keep the seal attached through the handoff; no duplicate badge or
      // independent CSS timer. The effect must reverse on every seek.
      const imprint=r.imprint;
      let sx=imprint.x,sy=imprint.y,sw=imprint.w,angle=-8,alpha=quiet?printed:smooth(.04,.63,printed);
      if(printed>0&&!quiet){
        const gap=1-printed;
        sy-=gap*gap*imprint.h*.43;sw*=1+gap*gap*.39-hit*.045;angle-=gap*6;
        r.wheel.style.transform=`rotate(${(-23*gap).toFixed(2)}deg)`;
        const burst=smooth(depart-38,depart+330,t);
        r.rays.style.opacity=String(Math.sin(Math.PI*burst)*.85);
        r.rays.style.transform=`scale(${.92+burst*.45})`;
      }
      r.sendTo.style.opacity=String(.8+.2*bind);for(const alt of r.alts)alt.style.opacity=String(.86+.14*printed);
      const progress=t/duration;
      film.style.transform=`scaleX(${progress.toFixed(5)})`;
      const notch=Math.round(progress*1000);
      if(notch!==r.notch){seek.value=String(notch);r.notch=notch;}
      const second=Math.floor(t/1000);
      if(second!==r.second||title!==r.say){
        const place=cueTime(t)+' / '+cueTime(duration);
        elapsedLabel.textContent=place;seek.setAttribute('aria-valuetext',title+', '+place);r.second=second;r.say=title;
      }
      // There is only one physical folder. Detach it from the page at
      // contact, and put it back if the playhead crosses the cut in reverse.
      const airborne=!quiet&&t>=depart;
      if(airborne!==r.inFlight){
        (airborne?r.dispatch:r.berth).append(r.cabinet);
        r.tab.textContent=airborne?r.destination:'На выходе';r.inFlight=airborne;
        r.dispatch.style.opacity=airborne?'1':'0';
      }
      if(airborne){
        const rail=mix(r.inset,r.outset,move);
        if(t>=roll)jumpX(rail,false,true);
        const launch=retire,dwell=1-smooth(.77,1,move);
        const travel=smooth(.04,.96,move),rise=Math.sin(Math.PI*travel);
        const left=clamp(r.from.x-r.inset,paper.w*.48,W-paper.w*.48);
        const right=clamp(r.end.x-r.outset,paper.w*.48,W-paper.w*.48);
        const bend=Math.max(0,Math.min(W*.31,510,W-paper.w*.48-Math.max(left,right)-10));
        const scale=mix(1,(r.portrait?.86:.69)+.14*rise,launch)*(.54+.46*dwell);
        const tilt=-8*launch+11*travel;
        const edgeX=Math.min(W/2,(paper.w*.52+paper.h*.065)*scale+1);
        const edgeY=Math.min(H/2,(paper.h*.5+paper.w*.064+imprint.h*.52)*scale+4);
        const x=mix(paper.x,clamp(mix(left,right,travel)+bend*rise,edgeX,W-edgeX),launch);
        const y=mix(paper.y,clamp(mix(r.from.y,r.end.y,travel)-H*.38*rise,edgeY,H-edgeY),launch);
        r.dispatch.style.transform=`translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) translate(-50%,-50%) rotate(${tilt.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        r.dispatch.style.opacity=String(dwell);
      }
      if(r.seal.hidden===(alpha>0))r.seal.hidden=alpha===0;
      r.seal.style.opacity=String(alpha);
      if(alpha>0)r.seal.style.transform=`translate3d(${sx.toFixed(2)}px,${sy.toFixed(2)}px,0) translate(-50%,-50%) rotate(${angle.toFixed(2)}deg) scale(${(sw/244).toFixed(5)})`;
    }
    function project(now){
      autoplay=0;const r=reel;if(!r||r.paused)return;
      if(document.hidden){hold(true);return;}
      advanceClock(r,now);
      if(r.elapsed>=r.duration){startShot(r.i+1);return;}
      if(!motion.matches||Math.floor(r.elapsed/100)!==r.lastT){
        exposeShot(r,r.elapsed);r.lastT=Math.floor(r.elapsed/100);
      }
      autoplay=requestAnimationFrame(project);
    }
    function togglePlay(){
      if(reel){hold(!reel.paused);return;}
      if(document.hidden)return;
      ensure();if(!travel||!stops.length)return;
      if(activePlayer)activePlayer();
      if(!pin.contains(document.activeElement))play.focus({preventScroll:true});
      shiftSpeed(0);
      startShot(active<0||active>=steps.length?0:active);
    }
    function advance(delta){if(reel)startShot(reel.i+delta,reel.paused);else go(active+delta);}
    pin.addEventListener('pointerdown',e=>{
      if(reel&&!tools.contains(e.target)&&!cam.contains(e.target)&&!scrub.contains(e.target))stop();
    },{capture:true,passive:true});
    cam.addEventListener('click',e=>{if(reel&&!consumeClick&&!e.target.closest('button'))hold(!reel.paused);});
    pin.addEventListener('keydown',e=>{
      if(!reel||e.altKey||e.metaKey||e.ctrlKey)return;
      if(e.key==='Escape'){e.preventDefault();stop();play.focus({preventScroll:true});return;}
      if(gearbox.contains(e.target)&&['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key)){
        e.preventDefault();e.stopPropagation();shiftSpeed(e.key==='ArrowLeft'||e.key==='ArrowDown'?-1:1);return;
      }
      if(e.target!==seek&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
        e.preventDefault();e.stopPropagation();advance(e.key==='ArrowLeft'?-1:1);return;
      }
      if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();if(!e.repeat)hold(!reel.paused);}
      if(e.key==='Tab')hold(true);
    },true);
    motion.addEventListener('change',()=>{stop();clearStrike();});
    function activate(i){
      if(i===active)return;
      active=i;const current=steps[i];
      meter.textContent=number(Math.min(i+1,steps.length))+" / "+number(steps.length);
      name.textContent=current?current.name:route.output;
      hint.textContent=current?current.handoff:'Открыть результат';
      transfer.setAttribute('aria-label',current?current.name+': '+current.handoff:'Открыть результат: '+route.output);
      groups.forEach((g,n)=>g.column.classList.toggle("is-current",n===i));
      finish.classList.toggle("is-current",!current);
      marks.forEach((m,n)=>{m.classList.toggle("now",n===i);m.classList.toggle("past",n<i);if(n===i)m.setAttribute("aria-current","step");else m.removeAttribute("aria-current");});
      for(const edge of wires.children){
        const src=Number(edge.dataset.from), dst=Number(edge.dataset.to);
        edge.classList.toggle("lit",src===i || dst===i);
      }
      prev.disabled=i===0;next.disabled=i===steps.length;
      pin.dataset.step=String(i);
    }
    function render(scroll,viewHeight,top,bottom){
      const visible=top<scroll+viewHeight&&bottom>scroll+topBar+1;
      if(!visible&&!visibleBoard&&!reel)return;
      if(visible){
        if(dirty||!sizeKey)layout();
        origin=top-topBar;updateTrack(scrollRange);
      }
      const delta=scroll-origin;
      const moving=visible && delta>=-stickyH*.9 && delta<=travel/ratio+bend+stickyH*.5;
      if(moving!==visibleBoard){
        visibleBoard=moving;pin.classList.toggle('in-frame',moving);
        if(moving)binding.schedule();
        updateTrack(scrollRange);
      }
      if(reel&&(!moving||delta< -24||delta>travel/ratio+24))stop();
      if(!visible){cancelWheel();if(atEnd){atEnd=false;clearStrike();}return;}
      const nextX=cameraX(delta);
      if(nextX!==x){x=nextX;if(!motion.matches)engrave(220);}
      if(!cameraAnimations.length){
        world.style.transform="translate3d("+(-x)+"px,0,0)";
        lens.style.transform=pose(delta);
        grid.style.transform=stock(delta);
      }
      let i=0;
      for(let j=1;j<stops.length;j++)if(x>=(stops[j-1]+stops[j])/2)i=j;
      activate(reel?reel.i:i);
      const closeToEnd=!reel&&moving&&travel>0&&x>=travel-Math.min(camWidth*.23,(travel-stops[steps.length-1])*.52);
      if(closeToEnd!==atEnd){atEnd=closeToEnd;if(atEnd)printResult();else clearStrike();}
      // Title cut-outs sit on a higher focal plane than the wired nodes. Work
      // only with rail coordinates cached by layout, never transformed rects.
      if(moving&&!motion.matches){
        for(const g of groups){
          const q=clamp((g.mid-x-camWidth*.5)/camWidth,-.74,.74);
          if(q===g.lastParallax)continue;
          g.lastParallax=q;
          g.crown.style.transform=`translate3d(${(q*Math.min(camWidth*.018,15)).toFixed(1)}px,0,0)`;
          g.art.style.translate=(q*8).toFixed(1)+'px 0px';
        }
      }
    }
    function layout(){
      dirty=false;
      stickyH=pin.offsetHeight;
      const viewWidth=cam.clientWidth, h=cam.clientHeight;
      const signature=[viewWidth,h,stickyH,topBar,reserved,motion.matches,fontEpoch].join("/");
      if(!viewWidth||!h){dirty=true;return;}
      if(sizeKey===signature)return;
      if(reel&&sizeKey&&sizeKey!==signature)stop();
      sizeKey=signature;
      const side=clamp(viewWidth*.052,16,78);
      const gap=clamp(viewWidth*.055,48,100);
      const width=clamp(viewWidth*.238,225,324);
      const compact=innerHeight<=620;
      const crownHeight=compact?49:clamp(h*.22,82,150);
      const packetHeight=compact?45:clamp(h*.105,56,80);
      const lineHeight=compact?43:h<500?53:65;
      row.style.setProperty("--crown-h",crownHeight+"px");
      row.style.setProperty("--packet-h",packetHeight+"px");
      const available=Math.max(65,h-crownHeight-packetHeight-(compact?36:64));
      const maxRows=Math.max(1,Math.floor((available+6)/lineHeight));
      row.style.setProperty("--side",side+"px");row.style.setProperty("--gap",gap+"px");
      const checks=[];
      for(const g of groups){
        const phaseCount=g.phases.length;
        const phaseRows=Math.max(1,Math.floor((available-(phaseCount-1)*12)/Math.max(1,phaseCount)/lineHeight));
        const sideBySide=phaseCount>1 && phaseCount*(lineHeight+10)>available;
        g.rack.classList.toggle("wide-phases",sideBySide);
        let rowLimit=sideBySide?maxRows:phaseCount===1?maxRows:phaseRows;
        function arrange(rowsPerLane,sideways){
          let maxLanes=1,totalLanes=0;
          g.rack.classList.toggle("wide-phases",sideways);
          for(const phase of g.phases){
            const lanes=Math.ceil(phase.members.length/rowsPerLane);
            const rows=Math.ceil(phase.members.length/lanes);
            maxLanes=Math.max(maxLanes,lanes);totalLanes+=lanes;
            phase.set.style.gridTemplateRows="repeat("+rows+",auto)";
            phase.set.style.gridTemplateColumns="repeat("+lanes+",minmax(0,1fr))";
          }
          const lanes=sideways?totalLanes:maxLanes;
          g.column.style.width=(width*lanes+Math.max(0,lanes-1)*26+(sideways?(phaseCount-1)*14:0))+"px";
        }
        function fits(){
          // Layout coordinates, not transformed rectangles during a hover,
          // scroll-timeline zoom or shutter return. One read pass per tier.
          const available=g.rack.clientHeight;
          const heights=g.phases.map(p=>p.set.offsetHeight);
          if(sideBySide)return Math.max(...heights)<=available+1;
          const gaps=phaseCount>1?parseFloat(getComputedStyle(g.rack).rowGap)*(phaseCount-1):0;
          return heights.reduce((a,b)=>a+b,0)+gaps<=available+1;
        }
        g.column.classList.remove('dense');
        arrange(rowLimit,sideBySide);
        checks.push({g,fits,shrink(){
          if(rowLimit>1){arrange(--rowLimit,sideBySide);return true;}
          if(!sideBySide&&phaseCount>1)arrange(1,true);
          return false;
        }});
      }
      finish.style.width=Math.max(width,viewWidth-side*2)+'px';
      let crowded=checks.filter(c=>!c.fits());
      for(const c of crowded)c.g.column.classList.add('dense');
      while(crowded.length)crowded=crowded.filter(c=>!c.fits()).filter(c=>c.shrink());
      setFinale(viewWidth,h,gap);
      world.style.width="max-content";
      const worldWidth=world.offsetWidth;
      travel=Math.max(0,worldWidth-viewWidth);
      ratio=travel&&reserved?travel/reserved:1;
      camWidth=viewWidth;
      bend=motion.matches?0:Math.min(travel/ratio/5,clamp(stickyH*.21,70,154),side*1.95);
      const base=groups[0].column.offsetLeft;
      for(const g of groups){
        g.mid=g.column.offsetLeft+g.column.offsetWidth*.5;g.lastParallax=NaN;
        if(motion.matches){g.crown.style.transform='';g.art.style.translate='';}
      }
      stops.length=0;
      const centerCorrection=viewWidth<720?Math.max(0,(viewWidth-width)/2-side):0;
      for(const group of groups)stops.push(clamp(group.column.offsetLeft-base-centerCorrection,0,travel));
      stops.push(travel);
      drawWires();
      const old=active;active=-1;activate(Math.max(0,old));
    }
    // Integrate a linear change of direction: both velocities agree with the
    // straight paths at either end. Undo native sticky travel only inside the bend.
    function cameraX(d){
      const length=travel/ratio,r=bend;
      if(!r)return clamp(d*ratio,0,travel);
      if(d<=-r)return 0;
      if(d<r)return ratio*(d+r)*(d+r)/(4*r);
      if(d<=length-r)return ratio*d;
      if(d<length+r)return travel-ratio*(length+r-d)*(length+r-d)/(4*r);
      return travel;
    }
    function scrollForX(px){
      const v=clamp(px,0,travel)/ratio,length=travel/ratio,r=bend;
      if(!r)return v;
      if(v<r)return 2*Math.sqrt(v*r)-r;
      if(v>length-r)return length+r-2*Math.sqrt((length-v)*r);
      return v;
    }
    // The ruled stock travels behind the ink at a fraction of rail speed.
    function stock(d){
      const t=travel?cameraX(d)/travel:0;
      return motion.matches?'none':`translate3d(${(-Math.min(camWidth*.34,travel*.21)*t).toFixed(2)}px,${(t*5).toFixed(2)}px,0)`;
    }
    function pose(d){
      if(motion.matches)return 'none';
      // A short forward dolly over the *whole* rail. No tilt, return spring,
      // or alternating banking by station. The grid extends beyond the crop.
      const u=travel?clamp(cameraX(d)/travel,0,1):0;
      const s=u*u*(3-2*u),size=camWidth<670?.0045:.007;
      return `translate3d(0,${(-s*(camWidth<670?1.6:3.2)).toFixed(3)}px,0) scale(${(1+s*size).toFixed(6)})`;
    }
    function locate(range){
      origin=window.scrollY+run.getBoundingClientRect().top-topBar;
      updateTrack(range);
    }
    function updateTrack(range){
      if(!rootTimeline)return;
      if(!visibleBoard||motion.matches||!range){
        for(const a of cameraAnimations)a.cancel();
        cameraAnimations=[];timelineKey='';
        return;
      }
      const length=travel/ratio,r=bend;
      const key=[origin,range,travel,r,ratio,motion.matches].join("/");
      if(key===timelineKey)return;timelineKey=key;
      for(const a of cameraAnimations)a.cancel();
      cameraAnimations=[];
      const samples=[];
      for(const start of [-r,length-r])for(let k=0;k<=16;k++)samples.push(start+2*r*k/16);
      for(let j=0;j<=24;j++)samples.push(length*j/24);
      const times=[...new Set(samples)].sort((a,b)=>a-b);
      try{
        for(const [target,draw] of [
          [world,d=>"translate3d("+(-cameraX(d))+"px,0,0)"],
          [grid,stock],
          [lens,pose]
        ]){
          const frames=times.map(d=>({offset:clamp((origin+d)/range,0,1),transform:draw(d)}));
          frames.unshift({offset:0,transform:frames[0].transform});
          frames.push({offset:1,transform:frames.at(-1).transform});
          cameraAnimations.push(target.animate(frames,{timeline:rootTimeline,fill:"both"}));
        }
      }catch{for(const a of cameraAnimations)a.cancel();cameraAnimations=[];}
    }

    function drawWires(){
      const paths=document.createDocumentFragment();
      const w=world.offsetWidth,h=cam.clientHeight;
      svg.setAttribute("viewBox","0 0 "+w+" "+h);
      svg.setAttribute("width",w);svg.setAttribute("height",h);
      const rect=node=>{
        let l=0,t=0;
        for(let el=node;el&&el!==world;el=el.offsetParent){l+=el.offsetLeft;t+=el.offsetTop;}
        const w=node.offsetWidth,h=node.offsetHeight;
        return {pid:node.dataset.person||"",optional:node.classList.contains("optional"),l,r:l+w,t,b:t+h,x:l+w/2,y:t+h/2};
      };
      function line(d,source,destination,type="main",arrow=false,fromRole="",toRole=""){
        const container=vector("g",{class:"wire "+type,"data-from":source,"data-to":destination,"data-source-model":fromRole,"data-target-model":toRole},paths);
        const attrs={d,class:"wire-base",fill:"none"};
        if(arrow)attrs["marker-end"]="url(#"+route.id+"-"+(type==="branch"?"branch":"main")+")";
        vector("path",attrs,container);
        vector("path",{d,class:"wire-flow",fill:"none"},container);
        if(type!=="branch"&&type!=="receipt"&&type!=="return-entry"){
          const tracer=vector("circle",{r:3.1,class:"ink-runner"},container);
          tracer.style.offsetPath='path("'+d+'")';
        }
        return container;
      }
      // Multi-column racks have a clear corridor underneath their outputs and above their inputs.
      // Route along these gutters instead of running a curve through a neighbouring card.
      function orth(points,i,j,kind,arrow=false,source="",target=""){
        const vertices=points.filter(([x,y],n)=>n===0 || x!==points[n-1][0] || y!==points[n-1][1]);
        if(vertices.length<2)return;
        let d="M "+vertices[0].join(" ");
        for(let k=1;k<vertices.length-1;k++){
          const [x,y]=vertices[k],[ax,ay]=vertices[k-1],[bx,by]=vertices[k+1];
          const a=Math.hypot(ax-x,ay-y),b=Math.hypot(bx-x,by-y);
          const r=Math.min(5,a/2,b/2);
          d+=" L "+(x+(ax-x)*r/a)+" "+(y+(ay-y)*r/a)+" Q "+x+" "+y+" "+(x+(bx-x)*r/b)+" "+(y+(by-y)*r/b);
        }
        const path=line(d+" L "+vertices.at(-1).join(" "),i,j,kind,arrow,source,target);
        if(vertices.length===2 && Math.hypot(vertices[0][0]-vertices[1][0],vertices[0][1]-vertices[1][1])<20)path.classList.add("short-wire");
        return path;
      }
      function columns(nodes){
        const bins=new Map();
        for(const node of nodes){
          const key=Math.round(node.l);
          if(!bins.has(key))bins.set(key,[]);
          bins.get(key).push(node);
        }
        return [...bins.values()].sort((a,b)=>a[0].l-b[0].l);
      }
      function outputBus(lanes,y,i,j,kind){
        const clearance=lanes.length>1?9:16;
        for(const lane of lanes){
          const x=Math.max(...lane.map(n=>n.r))+clearance;
          const first=Math.min(...lane.map(n=>n.y));
          for(const n of lane)orth([[n.r+1,n.y],[x,n.y]],i,j,n.optional?"conditional":kind,false,n.pid);
          orth([[x,first],[x,y]],i,j,kind);
        }
        const left=Math.max(...lanes[0].map(n=>n.r))+clearance;
        const right=Math.max(...lanes.at(-1).map(n=>n.r))+clearance;
        orth([[left,y],[right,y]],i,j,kind);
        return right;
      }
      function inputBus(lanes,y,i,j,kind){
        for(const lane of lanes){
          const x=lane[0].l-13;
          orth([[x,y],[x,Math.max(...lane.map(n=>n.y))]],i,j,kind);
          for(const n of lane)orth([[x,n.y],[n.l-1.5,n.y]],i,j,n.optional?"conditional":kind,true,"",n.pid);
        }
        const left=lanes[0][0].l-13,right=lanes.at(-1)[0].l-13;
        orth([[left,y],[right,y]],i,j,kind);
        return left;
      }
      function transfer(exit,entry,i,j,kind="main"){
        const exRight=Math.max(...exit.map(o=>o.r)),enLeft=Math.min(...entry.map(o=>o.l));
        const hx=(exRight+enLeft)/2;
        const hy=(Math.min(...exit.concat(entry).map(o=>o.y))+Math.max(...exit.concat(entry).map(o=>o.y)))/2;
        if(exit.length===1 && entry.length===1){
          const a=exit[0],b=entry[0];
          line("M "+(a.r+1)+" "+a.y+" C "+hx+" "+a.y+" "+hx+" "+b.y+" "+(b.l-1.5)+" "+b.y,i,j,a.optional||b.optional?"conditional":kind,true,a.pid,b.pid);
          return {x:hx,y:(a.y+b.y)/2};
        }
        const outLanes=columns(exit),inLanes=columns(entry);
        if(outLanes.length>1){
          const y=Math.max(...exit.map(o=>o.b))+7,x=outputBus(outLanes,y,i,j,kind);
          orth([[x,y],[hx,y],[hx,hy]],i,j,kind);
        }else{
          for(const a of exit){
            const bend=Math.max(3,(hx-a.r)*.54);
            line("M "+(a.r+1)+" "+a.y+" C "+(a.r+bend)+" "+a.y+" "+(hx-bend*.5)+" "+hy+" "+hx+" "+hy,i,j,a.optional?"conditional":kind,false,a.pid);
          }
        }
        if(inLanes.length>1){
          const y=Math.min(...entry.map(o=>o.t))-7,x=inputBus(inLanes,y,i,j,kind);
          orth([[hx,hy],[hx,y],[x,y]],i,j,kind);
        }else{
          for(const b of entry){
            const bend=Math.max(3,(b.l-hx)*.58);
            line("M "+hx+" "+hy+" C "+(hx+bend*.55)+" "+hy+" "+(b.l-bend)+" "+b.y+" "+(b.l-1.5)+" "+b.y,i,j,b.optional?"conditional":kind,true,"",b.pid);
          }
        }
        vector("circle",{cx:hx,cy:hy,r:2.8,class:"junction"},svgJunction(i));
        return {x:hx,y:hy};
      }
      function nextPhase(before,after,i){
        const bottom=Math.max(...before.map(n=>n.b)),top=Math.min(...after.map(n=>n.t));
        const mid=(bottom+top)/2,lead=before[0],next=after[0];
        if(before.length===1 && after.length===1){
          orth([[lead.x,lead.b+1],[lead.x,mid],[next.x,mid],[next.x,next.t-1.5]],i,i,"internal",true,lead.pid,next.pid);
          return;
        }
        const lanes=columns(before);
        const outX=before.length===1?lead.x:outputBus(lanes,mid,i,i,"internal");
        if(before.length===1)orth([[outX,lead.b+1],[outX,mid]],i,i,"internal",false,lead.pid);
        if(after.length===1){
          const port=next.r-Math.min(28,(next.r-next.l)*.15);
          // Enter this card from above; its right centre is reserved for the next stage.
          orth([[outX,mid],[port,mid],[port,next.t-1.5]],i,i,"internal",true,"",next.pid);
        }else{
          const inX=inputBus(columns(after),mid,i,i,"internal");
          orth([[outX,mid],[inX,mid]],i,i,"internal");
        }
      }
      const entries=[];
      groups.forEach((g,i)=>{
        const phases=g.phases.map(phase=>phase.members.map(rect));
        for(let k=1;k<phases.length;k++){
          if(g.rack.classList.contains("wide-phases"))transfer(phases[k-1],phases[k],i,i,"internal");
          else nextPhase(phases[k-1],phases[k],i);
        }
        const exit=phases.at(-1);
        const packetBox=rect(g.packet),lower=exit.reduce((a,b)=>a.b>b.b?a:b);
        if(packetBox.t>lower.b+7){
          const bend=(lower.b+packetBox.t)/2;
          line("M "+lower.x+" "+(lower.b+2)+" C "+lower.x+" "+bend+" "+packetBox.x+" "+bend+" "+packetBox.x+" "+(packetBox.t-3),i,i,"receipt",true,lower.pid);
        }
        const entry=i+1<groups.length?groups[i+1].phases[0].members.map(rect):[rect(finishCard)];
        entries[i+1]=transfer(exit,entry,i,i+1);
      });

      function svgJunction(i){return vector("g",{"data-from":i,"data-to":i+1},paths);}
      let branchIndex=0;
      const firstTargets=groups[0].phases[0].members.map(rect);
      const first={x:Math.min(...firstTargets.map(r=>r.l))-15,y:firstTargets.reduce((a,r)=>a+r.y,0)/firstTargets.length};
      entries[0]=first;
      let firstFan=false;
      steps.forEach((step,i)=>(step.branches||[]).forEach(branch=>{
        const j=steps.findIndex(s=>s.id===branch.to);if(j<0)return;
        const a=rect(groups[i].packet),dest=entries[j];
        const y=h-9-(branchIndex++%3)*9;
        const x1=a.x+(j<i?-8:8),x2=dest.x,dir=Math.sign(x2-x1);
        const curve=6;
        const d="M "+x1+" "+(a.b+1)+" V "+(y-curve)+" Q "+x1+" "+y+" "+(x1+dir*curve)+" "+y+" H "+(x2-dir*curve)+" Q "+x2+" "+y+" "+x2+" "+(y-curve)+" V "+(dest.y+4);
        const layer=line(d,i,j,"branch",true);
        vector("title",{},layer).textContent=branch.label+" · "+steps[j].name;
        if(j===0 && !firstFan){
          firstFan=true;
          for(const target of firstTargets){
            const mid=first.x+7;
            line("M "+first.x+" "+first.y+" C "+mid+" "+first.y+" "+mid+" "+target.y+" "+(target.l-3)+" "+target.y,i,j,"return-entry",true);
          }
        }
      }));
      wires.replaceChildren(paths);
    }
    let pointed=null;
    function traceNode(node){
      if(node===pointed)return;pointed=node;
      cam.classList.toggle("tracing",Boolean(node));
      const i=node?groups.findIndex(g=>g.column.contains(node)):-1;
      const id=node?.dataset.person;
      for(const graphNode of row.querySelectorAll(".graph-node")){
        graphNode.classList.toggle("same-model",Boolean(id) && graphNode.dataset.person===id);
      }
      for(const path of wires.children){
        const tag=path.dataset;
        const from=(Number(tag.from)===i && (!tag.sourceModel||tag.sourceModel===id));
        const to=(Number(tag.to)===i && (!tag.targetModel||tag.targetModel===id));
        path.classList.toggle("on-route",Boolean(node)&&(from||to));
      }
    }
    // Registration proof. The real button remains the hit area and the camera
    // origin. Neither the paper stack nor its shadows can steal a neighbouring hit.
    let proof=null,tiltFrame=0,pointerX=0,pointerY=0;
    const listenForProof='.graph-node,.station-title,.phase-art,.packet,.finish-card,.finish-photo';
    for(const b of row.querySelectorAll(listenForProof))b.removeAttribute('title');
    function putAway(hard=false){
      cancelAnimationFrame(tiltFrame);tiltFrame=0;
      if(proof){
        const {shell,base}=proof;proof=null;
        if(hard||motion.matches){shell.remove();}
        else{
          const a=shell.animate([{transform:'none',opacity:1},{transform:base,opacity:0}],{duration:185,easing:'cubic-bezier(.43,0,.42,1)',fill:'forwards'});
          a.onfinish=a.oncancel=()=>shell.remove();
        }
      }
      if(hard)world.querySelectorAll('.proof-pull').forEach(n=>n.remove());
    }
    function bendProof(){
      tiltFrame=0;if(!proof)return;
      const {face,rect,light,photo}=proof;
      const u=clamp((pointerX-rect.left)/rect.width,0,1)-.5,v=clamp((pointerY-rect.top)/rect.height,0,1)-.5;
      face.style.transform=`perspective(930px) translate3d(${u*6}px,${v*4}px,0) rotateX(${-v*12}deg) rotateY(${u*10}deg) rotate(${u*2-.65}deg)`;
      light.style.transform=`translateX(${u*86}%) skewX(-18deg)`;
      photo.style.translate=`${u*15}px ${v*8}px`;
    }
    function aimProof(e){
      if(!proof||e.pointerType==='touch')return;
      pointerX=e.clientX;pointerY=e.clientY;
      if(!tiltFrame)tiltFrame=requestAnimationFrame(bendProof);
    }
    function pullProof(node,e){
      const rect=node.getBoundingClientRect(),room=cam.getBoundingClientRect(),rail=world.getBoundingClientRect();
      if(rect.width<12||room.height<120||rect.right<room.left||rect.left>room.right)return;
      const station=node.closest('.station'),g=groups.find(item=>item.column===station);
      const sx=rail.width/world.offsetWidth,sy=rail.height/world.offsetHeight;
      const w=rect.width/sx,h=rect.height/sy,span=room.width/sx;
      const width=Math.min(span-38,Math.max(287,w*1.32)),pic=width>=350&&room.height>245;
      const shell=add(world,'div','proof-pull');shell.setAttribute('aria-hidden','true');
      shell.style.width=width+'px';shell.classList.toggle('has-proof-art',pic);
      shell.dataset.family=node.dataset.family;
      const face=add(shell,'div','proof-plane');
      add(face,'i','proof-carbon');add(face,'i','proof-plate');
      const paper=add(face,'div','proof-stock');
      if(node.classList.contains('optional'))paper.classList.add('proof-optional');
      paper.append(node.querySelector('.node-symbol').cloneNode(true));
      const type=add(paper,'div','proof-type');
      const phase=g.phases.findIndex(p=>p.members.includes(node)),slot=g.phases[phase];
      const rule=node.classList.contains('optional')?'По условию':slot.members.length>1?'Параллельно':g.phases.length>1?'Фаза '+number(phase+1):'Самостоятельно';
      add(type,'small','',data.people[node.dataset.person].family+'  /  '+rule);
      const name=add(type,'b');add(name,'span','',node.querySelector('.node-copy b').textContent);
      add(type,'span','',node.querySelector('.node-copy small').textContent);
      const light=add(paper,'i','proof-sheen');
      const photo=add(face,'i','proof-picture');
      photo.style.backgroundPosition=g.art.style.backgroundPosition;
      add(photo,'i');add(face,'i','proof-register');
      const height=shell.offsetHeight;
      const left=clamp((rect.left-rail.left)/sx+(w-width)*.5,(room.left-rail.left)/sx+15,(room.right-rail.left)/sx-width-15);
      const top=clamp((rect.top-rail.top)/sy+(h-height)*.5-3,12,Math.max(12,room.height/sy-height-12));
      shell.style.left=left+'px';shell.style.top=top+'px';
      const ox=(rect.left+rect.width*.5-rail.left)/sx-left-width*.5,oy=(rect.top+rect.height*.5-rail.top)/sy-top-height*.5;
      const base=`translate3d(${ox}px,${oy}px,0) scale(${w/width},${h/height})`;
      proof={shell,base,face,rect,photo,light};
      shell.animate([{transform:base,opacity:.32},{offset:.44,transform:'translateY(-4px) scale(1.042)',opacity:1},{offset:.75,transform:'translateY(1.5px) scale(.992)'},{transform:'none'}],{duration:520,easing:'cubic-bezier(.14,.71,.28,1)'});
      if(e&&e.type.startsWith('pointer'))aimProof(e);
    }
    function inspectNode(node,event,hard=false){
      if(reel||motion.matches||drag?.moving||flightDeck.active||get('notes').open)node=null;
      if(node===proof?.source&&!hard)return;
      putAway(hard);traceNode(node?.matches('.graph-node')?node:null);
      if(node?.matches('.graph-node')){pullProof(node,event);if(proof)proof.source=node;}
    }
    // A return from a full-screen exposure also fires pointerover beneath a
    // stationary pointer. Don't reopen the floating print until the hand moves.
    const hoverDevice=matchMedia('(any-hover: hover)');
    cam.addEventListener('pointermove',e=>{
      if(reel||e.buttons||e.pointerType==='touch'||(!hoverDevice.matches&&e.pointerType!=='pen'))return;
      const hit=e.target.closest(listenForProof);
      if(hit!==proof?.source&&(hit||proof))inspectNode(hit,e);
      aimProof(e);
    },{passive:true});
    cam.addEventListener('pointerleave',()=>inspectNode(null));
    cam.addEventListener('focusin',e=>{if(e.target.matches('button:focus-visible'))inspectNode(e.target);});
    cam.addEventListener('focusout',()=>inspectNode(null));
    cam.addEventListener('pointerdown',()=>inspectNode(null,null,true),{capture:true,passive:true});
    cam.addEventListener('click',()=>inspectNode(null,null,true),true);
    motion.addEventListener('change',()=>inspectNode(null,null,true));
    window.addEventListener('scroll',()=>{if(proof)inspectNode(null,null,true);},{passive:true});
    window.addEventListener('blur',()=>{if(proof)inspectNode(null,null,true);});
    cam.addEventListener("keydown",event=>{
      if(event.key==="ArrowRight" || event.key==="ArrowLeft"){event.preventDefault();go(active+(event.key==="ArrowRight"?1:-1));}
    });
    const actualX=()=>cameraX(window.scrollY-origin);
    function flushWheel(now){
      const at=actualX(),remaining=wheelGoal-at;
      const elapsed=clamp(now-wheelTime,1,50);
      wheelTime=now;
      if(document.hidden||get('notes').open){cancelWheel();return;}
      if(motion.matches||Math.abs(remaining)<1||at===wheelLast){
        jumpX(wheelGoal,false);wheelFrame=0;return;
      }
      wheelLast=at;
      const stride=Math.max(.95,Math.abs(remaining)*(1-Math.exp(-elapsed/wheelEase)));
      jumpX(at+Math.sign(remaining)*Math.min(stride,Math.abs(remaining)),false);
      wheelFrame=requestAnimationFrame(flushWheel);
    }
    cam.addEventListener("wheel",event=>{
      const dx=event.shiftKey && !event.deltaX?event.deltaY:event.deltaX;
      if(event.ctrlKey||!dx||(!event.shiftKey && Math.abs(dx)<=Math.abs(event.deltaY))){cancelWheel();return;}
      const delta=dx*(event.deltaMode===1?16:event.deltaMode===2?cam.clientWidth:1);
      const at=actualX(),sign=Math.sign(delta);
      if((sign<0 && at<=0)||(sign>0 && at>=travel))return;
      event.preventDefault();stop();
      if(!wheelFrame||wheelSign!==sign)wheelGoal=at;
      wheelSign=sign;wheelGoal=clamp(wheelGoal+delta,0,travel);
      wheelEase=Math.abs(delta)>=60?45:20;
      if(!wheelFrame){wheelLast=NaN;wheelTime=performance.now()-12;wheelFrame=requestAnimationFrame(flushWheel);}
    },{passive:false});
    cam.addEventListener("pointerdown",event=>{
      if(event.button!==0)return;
      cancelWheel();
      drag={id:event.pointerId,x:event.clientX,y:event.clientY,start:x,moving:false};
    });
    cam.addEventListener("pointermove",event=>{
      if(!drag||event.pointerId!==drag.id)return;
      const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
      if(!drag.moving && Math.abs(dy)>12 && Math.abs(dy)>Math.abs(dx)){drag=null;return;}
      if(!drag.moving && Math.abs(dx)>7 && Math.abs(dx)>Math.abs(dy)){
        drag.moving=true;stop();cam.setPointerCapture(event.pointerId);cam.classList.add("dragging");
      }
      if(drag.moving)jumpX(drag.start-dx,false);
    });
    function release(){
      if(drag?.moving){consumeClick=true;setTimeout(()=>{consumeClick=false;},30);}
      cam.classList.remove("dragging");drag=null;
    }
    cam.addEventListener("pointerup",release);cam.addEventListener("pointercancel",release);
    cam.addEventListener("click",event=>{if(consumeClick){event.preventDefault();event.stopImmediatePropagation();}},true);
    cam.addEventListener("focusin",event=>{
      if(reel||flightDeck.active||!event.target.matches("button:focus-visible"))return;
      if(event.target.matches('.graph-node')){
        const a=event.target.getBoundingClientRect(),b=cam.getBoundingClientRect();
        if(a.left<b.left+5||a.right>b.right-5){
          jumpX(clamp(x+(a.left+a.right-b.left-b.right)*.5,0,travel),false);return;
        }
      }
      const group=event.target.closest(".station");
      const i=group?groups.findIndex(item=>item.column===group):steps.length;
      if(i>=0 && Math.abs((stops[i]||0)-x)>cam.clientWidth*.8)go(i,false);
    });
    activate(0);
    return {id:route.id,run,pin,cam,reserve,render,go,stop,cancelWheel,invalidate(){dirty=true;}};
  }

  function showMap(route,jump) {
    const dialog=get("map"), filter=get("map-filter"), stages=get("map-stages");
    dialog.dataset.ink=route.id;
    get("map-h").textContent=route.title+".";
    const forms = {"one":"этап","few":"этапа","many":"этапов","other":"этапа"};
    get("map-kicker").textContent="Схема целиком / "+route.stages.length+" "+forms[new Intl.PluralRules("ru").select(route.stages.length)];
    filter.replaceChildren(); stages.replaceChildren();
    filter.add(new Option("Все участники",""));
    const ids=new Set(route.stages.flatMap(stage=>stage.people.map(slot=>slot.person)));
    Array.from(ids).forEach(id=>filter.add(new Option(data.people[id].name,id)));
    const score=get("score");
    score.replaceChildren();
    score.style.setProperty("--cols",route.stages.length);
    const grid=add(score,"div","score-grid");
    add(grid,"span","score-axis","Модель / этап");
    route.stages.forEach((stage,i)=>{
      const column=button(grid,stage.name,number(i+1),"score-head",()=>{dialog.close();jump(i);});
      column.title=stage.name;
    });
    const lines=[];
    ids.forEach(id=>{
      const person=data.people[id];
      const row=add(grid,"div","score-row");
      row.dataset.person=id;
      lines.push(row);
      button(row,"Подсветить "+person.name,person.name,"score-label",()=>{
        filter.value=filter.value===id?"":id;
        filter.dispatchEvent(new Event("change"));
      });
      const active=route.stages.map(s=>s.people.some(slot=>slot.person===id));
      const first=active.indexOf(true),last=active.lastIndexOf(true);
      route.stages.forEach((stage,i)=>{
        const cell=add(row,"span","score-cell");
        if(i>=first && i<=last)cell.classList.add("track");
        if(i===first)cell.classList.add("start");
        if(i===last)cell.classList.add("end");
        if(active[i]) {
          const point=button(cell,person.name+" · "+stage.name,"","score-dot",()=>{dialog.close();jump(i,id);});
          point.title=person.name+" · "+stage.name;
        }
      });
    });
    const rows=route.stages.map((stage,i)=>{
      const row=add(stages,"li","map-stage");
      const step=button(row,"Открыть этап "+stage.name,"","map-step",()=>{dialog.close();jump(i);});
      add(step,"small","",number(i+1));add(step,"b","",stage.name);
      const content=add(row,"div","map-content");
      add(content,"p","",stage.title);
      const slots=add(content,"div","map-slots");
      stage.people.forEach(slot=>{
        const model=button(slots,data.people[slot.person].name+" · "+slot.role,data.people[slot.person].name,"map-person",()=>{
          dialog.close();jump(i,slot.person);
        });
        model.dataset.person=slot.person;
      });
      return row;
    });
    filter.onchange=()=>{
      lines.forEach(line=>{
        line.classList.toggle("muted",Boolean(filter.value) && line.dataset.person!==filter.value);
        line.classList.toggle("focused",Boolean(filter.value) && line.dataset.person===filter.value);
      });
      rows.forEach(row=>{
      let found=false;
      row.querySelectorAll(".map-person").forEach(node=>{
        const match=filter.value===node.dataset.person;found ||=match;
        node.classList.toggle("highlight",match);
      });
      row.classList.toggle("muted",Boolean(filter.value) && !found);
    });
    };
    dialog.showModal();
    dialog.scrollTop=0;
  }
  data.routes.forEach(makeChapter);
  const referenceSections=[];
  let pickReceipt=null;
  // The index of the stack is the actual selected test, not a second navigation state.
  function contactDeck(stage,items,select){
    const deck=add(stage,'div','negative-deck');
    const turns=add(deck,'div','deck-turns');
    button(turns,'Предыдущий тест','Назад','deck-arrow',()=>move(-1));
    const num=add(turns,'output','deck-counter');num.setAttribute('aria-live','polite');
    button(turns,'Следующий тест','Далее','deck-arrow',()=>move(1));
    const rig=add(deck,'div','deck-rig');
    const stack=button(rig,'Листать тесты','', 'deck-stack',()=>{if(!suppress)move(1);suppress=false;});
    const sheets=Array.from({length:Math.min(3,items.length)},()=>{
      const card=add(stack,'span','negative');card.setAttribute('aria-hidden','true');
      const print=add(card,'span','test-photo'),caption=add(card,'span','negative-caption');
      const id=add(caption,'small',''),title=add(caption,'b','');
      return {card,print,id,title};
    });
    let index=-1,drag=null,suppress=false,toss=null;
    const warmer=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting))return;
      warmer.disconnect();
      const gallery=add(deck,'div','contact-proofs');
      gallery.setAttribute('aria-hidden','true');gallery.inert=true;
      for(const item of items.flatMap(t=>t.parts||[t]))add(gallery,'i','test-photo').dataset.art=item.id;
    },{rootMargin:'65% 0px'});
    warmer.observe(deck);
    function move(step){select((index+step+items.length)%items.length);}
    stack.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowRight'?1:-1);}});
    stack.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      suppress=false;drag={x:e.clientX,y:e.clientY,pid:e.pointerId};
      stack.setPointerCapture(e.pointerId);
    });
    stack.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.pid)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){cancel();suppress=true;return;}
      if(Math.abs(dx)>7)suppress=true;
      if(!suppress||motion.matches)return;
      const x=clamp(dx,-150,150);const card=sheets[0].card;
      card.style.translate=x+'px '+Math.abs(x)*.08+'px';card.style.rotate=x*.08+'deg';
    },{passive:true});
    function cancel(){drag=null;sheets[0].card.style.translate='';sheets[0].card.style.rotate='';}
    stack.addEventListener('pointerup',e=>{
      if(!drag||e.pointerId!==drag.pid)return;
      const dx=e.clientX-drag.x;cancel();
      if(Math.abs(dx)>32){suppress=true;move(dx>0?-1:1);}
    });
    for(const type of ['lostpointercapture','pointercancel'])stack.addEventListener(type,()=>{if(drag)cancel();});
    stack.addEventListener('keydown',()=>{suppress=false;});
    return i=>{
      if(i===index)return;
      const prev=index;
      const dir=(i-prev+items.length)%items.length<=items.length/2?1:-1;
      index=i;cancel();
      if(toss){toss.anim.cancel();toss.node.remove();toss=null;}
      if(prev>=0&&!motion.matches){
        const scrap=sheets[0].card.cloneNode(true);stack.append(scrap);scrap.classList.add('flying');
        const anim=scrap.animate([{transform:'rotate(-5deg)'},{transform:`perspective(900px) translate3d(${-48*dir}%,-10%,80px) rotateY(${dir*26}deg) rotate(${-18*dir}deg)`,opacity:.95,offset:.54},{transform:`perspective(900px) translate3d(${-86*dir}%,26%,5px) rotateY(${dir*60}deg) rotate(${-42*dir}deg)`,opacity:0}],{duration:430,easing:'cubic-bezier(.32,.02,.2,1)',fill:'forwards'});
        toss={node:scrap,anim};anim.oncancel=anim.onfinish=()=>{scrap.remove();if(toss?.anim===anim)toss=null;};
      }
      // Batch writes. Avoid getAnimations() here: it forced a style flush per print.
      sheets.forEach((sheet,n)=>{
        const {card,print,id,title}=sheet;
        const j=(i+n)%items.length;
        print.dataset.art=items[j].parts?.[0].id||items[j].id;id.textContent='№ '+number(j+1);title.textContent=items[j].title;
        if(prev!==-1&&!motion.matches){
          sheet.movement?.cancel();
          sheet.movement=card.animate([{scale:'.9',translate:(6*dir)+'% 4%',rotate:(dir*7)+'deg'},{scale:'1',translate:'0 0',rotate:'0deg'}],{duration:470+50*n,easing:'cubic-bezier(.13,.8,.18,1)'});
        }
      });
      num.textContent=number(i+1)+' / '+number(items.length);
      stack.setAttribute('aria-label',items[i].title+'. Следующий тест: '+items[(i+1)%items.length].title);
    };
  }
  // This till counts API estimates only. Subscription shares have different
  // windows; neither they nor any separate paid-service lines are summed.
  function makeTill(host,press,cases){
    const counts=new Map(),ranges=new Map();let selected=null;
    const pennies=s=>{const [whole,part='']=s.replace(',','.').split('.');return Number(whole)*100+Number(part.padEnd(2,'0'));};
    const money=cents=>(cents/100).toLocaleString('ru-RU',{maximumFractionDigits:2});
    for(const row of cases){
      const m=/^\s*[~≈]?\s*\$\s*(\d+(?:[.,]\d{1,2})?)\s*(?:[-–]\s*\$?\s*(\d+(?:[.,]\d{1,2})?))?(?=\s*\(|\s*$)/.exec(row.apiCost||'');
      if(!m)continue;
      const lo=pennies(m[1]),hi=pennies(m[2]||m[1]);
      if(Number.isSafeInteger(lo)&&Number.isSafeInteger(hi)&&hi>=lo)ranges.set(row.id,[lo,hi]);
    }
    const till=add(host,'section','counter-press');till.setAttribute('aria-label','Калькулятор оценки по API');
    const face=add(till,'div','register-type'),hdr=add(face,'div','register-kicker');
    add(hdr,'span','small','Свой тираж');add(hdr,'i','', 'API');
    const pick=add(face,'b','picked-title');
    const keys=add(face,'div','count-keys');
    const minus=button(keys,'Убрать один из чека','−','till-minus',()=>change(-1));
    const digit=add(keys,'output','count-display');digit.setAttribute('aria-label','Количество выбранной связки');
    const plus=button(keys,'Добавить в чек','+ В чек','till-plus',()=>change(1));
    add(face,'p','till-tip','Добавляй разные связки. В сумме только оценка по API, без подписок и отдельных списаний.');
    const bay=add(till,'div','bill-slot');const bill=add(bay,'div','calc-bill');
    const head=add(bill,'div','bill-head');add(head,'b','','NWORK.');const total=add(head,'span');
    const lines=add(bill,'div','calculated-lines');
    const foot=add(bill,'div','calculated-foot');add(foot,'small','','Итого / API');
    const amount=add(foot,'output','calculated-sum');amount.setAttribute('aria-live','polite');amount.setAttribute('aria-atomic','true');
    const reset=button(bill,'Оторвать чек и начать заново','Оторвать чек','rip-bill',()=>{
      if(!counts.size)return;
      if(!motion.matches){
        const copy=bill.cloneNode(true);copy.setAttribute('aria-hidden','true');copy.inert=true;copy.classList.add('departure');bay.append(copy);
        const a=copy.animate([{transform:'rotate(-1deg)'},{offset:.21,transform:'translate3d(2px,-4px,0) rotate(2deg)'},{offset:.66,opacity:1,transform:'perspective(660px) translate3d(10%,30%,45px) rotate(-11deg) rotateX(-13deg)'},{opacity:0,transform:'perspective(660px) translate3d(25%,112%,30px) rotate(-25deg) rotateX(-39deg)'}],{duration:534,easing:'cubic-bezier(.27,.12,.38,1)'});
        a.oncancel=a.onfinish=()=>copy.remove();
      }
      counts.clear();update(true);plus.focus({preventScroll:true});
    });
    // Pull the perforation to tear off the current estimate. A short,
    // cancelled tug springs back. No gesture listener is placed on the page.
    let grip=null,swallow=false;
    function releaseGrip(cancel=false){
      if(!grip)return;
      const {id,dx,dy}=grip;grip=null;
      if(reset.hasPointerCapture(id))reset.releasePointerCapture(id);
      const drag=Math.hypot(dx,dy),last=bill.style.transform;bill.style.removeProperty('transform');
      if(cancel||drag>5)swallow=true;
      if(!cancel&&drag>=45){reset.click();return;}
      if(last&&!motion.matches)bill.animate([{transform:last},{transform:'rotate(-1deg)'}],{duration:204,easing:'cubic-bezier(.17,.7,.26,1.34)'});
    }
    reset.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||reset.disabled)return;swallow=false;
      grip={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};reset.setPointerCapture(e.pointerId);
    });
    reset.addEventListener('pointermove',e=>{
      if(!grip||e.pointerId!==grip.id)return;
      grip.dx=e.clientX-grip.x;grip.dy=e.clientY-grip.y;
      if(!motion.matches)bill.style.transform=`translateY(${clamp(grip.dy*.31,-5,19)}px) rotate(${clamp(-1-grip.dx*.065,-9,9)}deg)`;
    });
    reset.addEventListener('pointerup',e=>{if(e.pointerId===grip?.id)releaseGrip();});
    for(const name of ['lostpointercapture','pointercancel'])reset.addEventListener(name,e=>{if(e.pointerId===grip?.id)releaseGrip(true);});
    reset.addEventListener('click',e=>{if(e.detail&&swallow){e.preventDefault();e.stopImmediatePropagation();swallow=false;}},true);
    reset.title='Нажми или потяни за край, чтобы начать новый чек';
    const band=add(press,'span','press-handle','Следующий расчёт');band.setAttribute('aria-hidden','true');
    function change(delta){
      if(!selected||!ranges.has(selected.id))return;
      const id=selected.id,n=clamp((counts.get(id)||0)+delta,0,99);
      if(n)counts.set(id,n);else counts.delete(id);update(true);
      if(!motion.matches){const el=delta>0?plus:minus;el.animate([{translate:'0 0'},{offset:.3,translate:'0 3px'},{translate:'0 0'}],{duration:168});}
      if(minus.disabled&&document.activeElement===minus)plus.focus({preventScroll:true});
    }
    function update(printing){
      const n=counts.get(selected.id)||0,can=ranges.has(selected.id);
      digit.textContent=String(n).padStart(2,'0');plus.disabled=!can||n>=99;minus.disabled=!n;
      pick.textContent=selected.title;plus.setAttribute('aria-label','Добавить: '+selected.title);minus.setAttribute('aria-label','Убрать: '+selected.title);
      plus.title=can?'Добавить в чек':'Для этой связки нет диапазона API';
      let lo=0,hi=0,size=0;
      const fragment=document.createDocumentFragment();
      for(const item of cases){
        const qty=counts.get(item.id)||0,tab=get('quota-current-'+item.id);
        if(tab){const tag=tab.querySelector('b');if(qty)tag.dataset.qty=String(qty);else delete tag.dataset.qty;}
        if(!qty)continue;
        const [a,b]=ranges.get(item.id);lo+=a*qty;hi+=b*qty;size+=qty;
        const row=add(fragment,'div','bill-line');add(row,'b','',qty+'×');add(row,'span','',item.title);
        add(row,'em','','$'+money(a*qty)+(b===a?'':'-'+money(b*qty)));
      }
      if(!size)add(fragment,'span','empty-bill','Выбери связку и нажми «+ В чек»');
      lines.replaceChildren(fragment);total.textContent='× '+String(size).padStart(2,'0');
      const sum=(size?'≈ ':'')+'$'+money(lo)+(lo===hi?'':'-'+money(hi));
      if(amount.textContent!==sum)amount.textContent=sum;
      reset.disabled=!size;bill.classList.toggle('printed',!!size);
      if(!motion.matches&&printing){
        bill.getAnimations().forEach(a=>a.cancel());amount.getAnimations().forEach(a=>a.cancel());
        bill.animate([{transform:'translateY(-20px) rotate(-2deg)'},{offset:.68,transform:'translateY(2px) rotate(-.5deg)'},{transform:'rotate(-1deg)'}],{duration:285,easing:'ease-out'});
        amount.animate([{opacity:.32,transform:'translateY(-35%)'},{opacity:1,transform:'translateY(0)'}],{duration:238,easing:'ease-out'});
      }
    }
    motion.addEventListener('change',()=>{if(motion.matches)for(const a of till.getAnimations({subtree:true}))a.cancel();});
    return work=>{
      const changed=selected!==null;selected=work;update(false);
      if(changed&&!motion.matches){
        pick.getAnimations().forEach(a=>a.cancel());pick.animate([{opacity:.4,transform:'translateX(-9px)'},{opacity:1,transform:'translateX(0)'}],{duration:238});
      }
    };
  }
  function buildLab(){
    const lab=data.lab;
    if(!lab)return;
    const root=get("lab-appendix");
    function part(id,title,art){
      const section=add(root,"section","lab-section");
      section.id=id;section.setAttribute("aria-labelledby",id+"-heading");referenceSections.push(section);
      const link=add(get("menu-list"),"a","lab-index");
      link.href="#"+id;link.dataset.ink=id;link.style.setProperty("--row",data.routes.length+referenceSections.length-1);
      const tile=add(link,"span","lab-index-tile "+art);tile.setAttribute("aria-hidden","true");
      add(link,"b","",title);
      link.addEventListener("click",e=>contents.select(link,e));
      return section;
    }
    function fold(parent,title,cls=""){
      const box=add(parent,"details","lab-fold "+cls);
      add(box,"summary","",title);
      return add(box,"div","fold-inside");
    }
    function heading(parent,id,eyebrow,title){
      add(parent,"div","lab-kicker small",eyebrow);
      const h=add(parent,"h2","lab-title",title);h.id=id+"-heading";add(h,"i","","." );return h;
    }
    function picker(host,items,label,render,artwork=false){
      const bar=add(host,"div",artwork?"assay-tabs":"receipt-tabs");bar.setAttribute("role","tablist");bar.setAttribute("aria-label",label);
      const receipt=artwork?null:makeTill(host,host.querySelector('.press-print'),items);
      const panel=add(host,"div",artwork?"assay-panel":"quota-panel");
      panel.id=artwork?"assay-current":"quota-current";panel.setAttribute("role","tabpanel");
      const controls=items.map((item,i)=>{
        const tab=button(bar,item.title,"","",()=>select(i));
        tab.id=panel.id+"-"+item.id;tab.setAttribute("role","tab");tab.setAttribute("aria-controls",panel.id);
        if(artwork)add(tab,'span','assay-no',number(i+1)).setAttribute('aria-hidden','true');
        add(tab,"b","",item.title);
        tab.addEventListener("keydown",e=>{
          let n;
          if(e.key==="ArrowRight")n=(i+1)%items.length;
          else if(e.key==="ArrowLeft")n=(i-1+items.length)%items.length;
          else if(e.key==="Home")n=0;
          else if(e.key==="End")n=items.length-1;
          else return;
          e.preventDefault();select(n);controls[n].focus();
        });
        return tab;
      });
      const flip=artwork?contactDeck(host.querySelector('.lab-heading'),items,select):null;
      let selectedIndex=-1;
      function select(i){
        if(i===selectedIndex)return;
        selectedIndex=i;
        flip?.(i);receipt?.(items[i]);
        controls.forEach((t,n)=>{t.tabIndex=n===i?0:-1;t.setAttribute("aria-selected",String(i===n));});
        panel.dataset.active=items[i].id;panel.setAttribute("aria-labelledby",controls[i].id);
        const sheet=document.createDocumentFragment();render(sheet,items[i],i);
        panel.replaceChildren(sheet);
      }
      select(0);
      return id=>{const i=items.findIndex(o=>o.id===id);if(i!==-1)select(i);};
    }
    const tests=part("benchmark","Тесты моделей","test-thumb");
    const bench=add(tests,"div","frame lab-frame");
    const head=add(bench,"div","lab-heading");
    const type=add(head,'div','bench-type');
    const tally=lab.tests.reduce((count,t)=>count+t.rows.filter(r=>!r.aggregate).length,0);
    const title=heading(type,'benchmark','Протокол NWORK  /  '+lab.date,'');
    title.replaceChildren(document.createTextNode('Тесты '));
    const second=add(title,'span','','моделей');add(second,'i','','.');
    const slash=vector('svg',{viewBox:'0 0 440 33','aria-hidden':'true',preserveAspectRatio:'none'},second);
    vector('path',{d:'M4 25 Q126 1 432 8 Q291 4 148 26 Q252 11 389 18',stroke:'currentColor','stroke-width':'6','stroke-linejoin':'round',fill:'none'},slash);
    const info=add(type,'div','bench-info');
    add(info,'span','',lab.sections.length+' разделов');add(info,'span','',tally+' замеров');
    const toBill=add(info,'a','','Расход связок');toBill.href='#limits';
    picker(bench,lab.sections,"Выбрать испытание",(panel,section,i)=>{
      const specimen=add(panel,"div","specimen");
      const name=add(specimen,'h3','assay-title',section.title);
      add(name,'i','',number(i+1));
      Atlas.testSwitch(specimen,section,(test,changed)=>{
        if(changed){
          specimen.querySelector('.method').remove();
          specimen.parentNode.querySelectorAll('.summary-table-wrap,.score-sheet').forEach(el=>el.remove());
          head.querySelector('.negative .test-photo').dataset.art=test.id;
        }
        renderAssay(specimen.parentNode,specimen,test);
      });
    },true);
    function renderAssay(panel,specimen,test){
      const method=add(specimen,"div","method");
      add(method,"small","small","Как проверяли");add(method,"p","",test.protocol);
      if(test.summaryTable && test.summaryTable.columns && test.summaryTable.rows){
        const swrap=add(panel,"div","rate-scroll summary-table-wrap");
        const stab=add(swrap,"table","prices");
        const str=add(add(stab,"thead"),"tr");
        test.summaryTable.columns.forEach(col=>add(str,"th","",col).scope="col");
        const stbody=add(stab,"tbody");
        test.summaryTable.rows.forEach(r=>{
          const tr=add(stbody,"tr");
          r.forEach((cell,ci)=>{
            if(ci===0)add(tr,"th","",cell).scope="row";
            else add(tr,"td","",cell);
          });
        });
      }
      const sheet=add(panel,"div","score-sheet");
      const labels=add(sheet,"div","score-labels small");add(labels,"span","","Модель");add(labels,"span","",test.metric);
      for(const [rank,row] of test.rows.entries()){
        const line=add(sheet,"details","assay-row");line.dataset.family=row.family;
        line.style.setProperty('--rank',Math.min(8,rank));
        const summary=add(line,"summary");
        const m=Atlas.measure(row),tag=add(summary,"span","assay-who");
        const position=add(tag,"i","assay-place",m.place);
        position.setAttribute('aria-label',row.rank===null?'Среднее':`Место ${m.place}`);
        add(tag,"b","",row.name);
        const metric=add(summary,"strong","assay-value",row.value);
        if(["humor","long_script","montage","montage_video","video","images"].includes(test.id)){
          const values=(row.value.match(/\d+(?:[,.]\d+)?/g)||[]).slice(0,test.id==="video"?2:1);
          const ink=add(metric,"span","metric-ink");ink.setAttribute("aria-hidden","true");
          values.forEach((v,n)=>{const tick=add(ink,"i");tick.style.setProperty("--score",Math.max(0,Math.min(1,Number(v.replace(",","."))/10)));tick.dataset.band=n;});
        }
        const sub=add(tag,"small","assay-sub",[row.group,'Время: '+m.time,'API: '+m.price].filter(Boolean).join(' · '));
        sub.title=m.reason+'. '+m.basis;
        add(summary,"span","assay-more","+").setAttribute("aria-hidden","true");
        const body=add(line,"div","assay-inside");
        add(body,"p","",m.reason+'. '+m.basis);
        add(body,"p","",row.note);
        const facts=add(body,"dl","fact-grid");
        for(const pair of row.facts){const fact=add(facts,"div");add(fact,"dt","",pair.label);add(fact,"dd","",pair.value);}
      }
    }

    const cost=part("limits","Расход и лимиты","cost-thumb");
    const page=add(cost,"div","frame lab-frame");
    const costHead=add(page,"div","cost-heading");
    const lead=add(costHead,"div");
    heading(lead,"limits","Калибровка NWORK · "+lab.costs.date,"Расход связок");
    add(lead,'p','lab-intro','В долларах показана оценка по API, а не счёт за выпуск. Проценты показывают, сколько лимита уходит за неделю или за пять часов.');
    const press=button(costHead,'Напечатать следующий расчёт','','press-print',()=>{
      const i=lab.costs.cases.findIndex(c=>c.id===get('quota-current').dataset.active);
      pickReceipt(lab.costs.cases[(i+1)%lab.costs.cases.length].id);
    });
    const feed=add(press,'span','press-feed');feed.setAttribute('aria-hidden','true');
    // Querying animations while the rest of the book is being assembled
    // flushes styles for every chapter. Only these two tracks are ours.
    let strike,feedMotion;
    pickReceipt=picker(page,lab.costs.cases,"Выбрать сценарий расхода",(panel,work)=>{
      feed.replaceChildren();
      add(feed,'small','',work.title+' / API');
      add(feed,'b','',(work.apiCost||'').split(' (')[0]);
      if(!motion.matches){
        strike?.cancel();feedMotion?.cancel();
        strike=press.animate([{translate:'0 0'},{offset:.16,translate:'0 4px'},{offset:.42,translate:'0 -2px'},{translate:'0 0'}],{duration:360,id:'strike',easing:'ease-out'});
        feedMotion=feed.animate([{transform:'translateY(84%) rotate(2deg)',opacity:0},{transform:'translateY(42%) rotate(-4deg)',opacity:1,offset:.44},{transform:'translateY(0) rotate(-7deg)'}],{duration:480,easing:'cubic-bezier(.17,.81,.3,1)'});
      }
      const header=add(panel,"div","quota-heading");
      add(header,"h3","",work.title);
      const metaCol=add(header,"div","quota-meta");
      add(metaCol,'small','small','Состав на дату замера · '+lab.costs.date);
      add(metaCol,'p','',work.note);
      if(work.apiCost||work.tokens){
        const line=add(metaCol,"div","quota-api-line");
        if(work.apiCost)add(line,"b","","API: "+work.apiCost);
        if(work.tokens)add(line,"span","",work.tokens);
      }
      const metrics=add(panel,"div","quota-meters");
      for(const pool of lab.costs.pools){
        const share=work.shares.find(s=>s.pool===pool.id);
        if(!share)continue;
        const box=add(metrics,"article","quota-meter");
        box.dataset.pool=pool.id;
        add(box,"small","small",pool.period);
        add(box,"strong",share.display.length>12?"quota-value long":"quota-value",share.display);
        const track=add(box,"div","quota-track");track.setAttribute("aria-hidden","true");
        const fill=add(track,"i");fill.style.setProperty("--fill",clamp(share.percent,0,100)/100);
        add(box,"h4","",pool.title);add(box,"p","",pool.detail);
      }
      if(work.phases.length){
        const inside=fold(panel,"Этапы и команды запуска","phase-receipt");
        const ol=add(inside,"ol","cost-phases");
        for(const phase of work.phases){const li=add(ol,"li");add(li,"b","",phase.title);add(li,"code","",phase.cmd);}
      }
    });
    const prices=lab.costs.rates||[];
    if(prices.length){
      const inside=fold(page,"Ставки API из протокола","rates");
      add(inside,"p","rates-note","Доллары за миллион токенов. Актуальные ставки на 24 декабря 2026 года (сверены с agy-task-usage.py и OpenRouter).");
      const wrap=add(inside,"div","rate-scroll"),table=add(wrap,"table","prices");
      const tr=add(add(table,"thead"),"tr");
      ["Модель","Вход","Кэш","Выход"].forEach(txt=>add(tr,"th","",txt).scope="col");
      const tbody=add(table,"tbody");
      prices.forEach(row=>{const r=add(tbody,"tr");add(r,"th","",row.name).scope="row";for(const k of ["input","cache","output"])add(r,"td","",row[k]);});
    }
    const canon=part("canon","Правила выпуска","canon-thumb");
    const files=add(canon,"div","frame lab-frame canon-layout"),chapter=add(files,"div");
    heading(chapter,"canon","Редакционный регламент","Правила выпуска");
    const rules=add(files,"div","rules-file");
    lab.rules.forEach((rule,i)=>{
      const detail=add(rules,"details","rule-item");
      if(!i)detail.open=true;
      const summary=add(detail,"summary");add(summary,"b","",rule.title);add(summary,"i","","+").setAttribute("aria-hidden","true");
      add(detail,"p","",rule.body);
    });
    // Local edition links to the working protocol. A web visitor gets the same figures inline.
    if(location.protocol!=="file:")return;

  }
  buildLab();
  // Low-res contact prints are cached by the cover. Full chapter art is
  // requested only as the corresponding spread approaches the viewport.
  const develop=section=>{
    if(!section||section.hasAttribute('data-developed'))return;
    section.setAttribute('data-developed','');
    pressAhead.unobserve(section);
  };
  const pressAhead=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting)develop(e.target);
  },{rootMargin:'0px'});
  const printSections=[...sections,...referenceSections];
  for(const s of printSections){
    if('#'+s.id===location.hash)develop(s);else pressAhead.observe(s);
  }
  document.addEventListener('click',ev=>{
    const href=ev.target.closest('a[href^="#"]')?.hash;
    if(href)develop(printSections.find(s=>'#'+s.id===href));
  },{capture:true,passive:true});
  window.addEventListener('beforeprint',()=>printSections.forEach(develop));
  // Do not block the deep link with a splash. Land directly in its darkroom.
  const benchEntry=document.querySelector('#benchmark .lab-heading');
  const firstVisit=new IntersectionObserver(entries=>{
    if(!entries.some(e=>e.isIntersecting))return;
    firstVisit.disconnect();
    if(motion.matches||!benchEntry.animate)return;
    const rise=(node,frames,duration,delay)=>{
      const anim=node.animate(frames,{duration,delay,fill:'backwards',easing:'cubic-bezier(.17,.78,.18,1)'});
      const end=()=>anim.cancel();motion.addEventListener('change',end);
      anim.finished.catch(()=>{}).finally(()=>motion.removeEventListener('change',end));
    };
    rise(benchEntry,[{transform:'perspective(1450px) rotateX(8deg) rotateY(-8deg) scale(.9) translateY(29px)'},{transform:'perspective(1450px) rotateX(0deg) rotateY(0deg) scale(1) translateY(0)'}],850,0);
    [...benchEntry.querySelectorAll('.negative')].reverse().forEach((card,i)=>{
      rise(card,[{rotate:(i-1)*-23+'deg',translate:`${39-i*11}% ${6-i*13}%`,opacity:.25,scale:'.83'},{rotate:'0deg',translate:'0% 0%',opacity:1,scale:'1'}],635,75*i);
    });
    [...document.querySelectorAll('.assay-tabs button')].forEach((tab,i)=>{
      rise(tab,[{translate:'0 19px',opacity:.42},{translate:'0 0',opacity:1}],430,34*i);
    });
  },{threshold:.05});
  if(benchEntry)firstVisit.observe(benchEntry);

  data.leads.forEach(lead=>{
    const row=add(get("team-list"),"div","team-row");
    const person=data.people[lead.person];
    add(row,"h3","",person.family+" "+person.name);
    add(row,"small","small",lead.role);
    add(row,"p","",lead.detail);
  });
  data.launch.forEach(item=>{
    const row=add(get("launch-list"),"div","launch-row");
    add(row,"h4","",item.title);add(row,"p","",item.text);
  });
  document.querySelectorAll("[data-dialog]").forEach(control=>control.addEventListener("click",()=>{
    if(activePlayer) activePlayer();
    if(control.closest('#menu'))contents.hide(true);
    get(control.dataset.dialog).showModal();
  }));
  for(const dialog of [get("map"),get("team")]){
    dialog.querySelector(".close").addEventListener("click",()=>dialog.close());
    dialog.addEventListener("click",event=>{
      if(event.target!==dialog)return;
      const b=dialog.getBoundingClientRect();
      if(event.clientX<b.left || event.clientX>b.right || event.clientY<b.top || event.clientY>b.bottom) dialog.close();
    });
  }
  document.addEventListener("visibilitychange",()=>{if(document.hidden && activePlayer)activePlayer.hold();});
  const shell = document.documentElement;
  function grain() {
    const tile = document.createElement("canvas");tile.width=tile.height=96;
    const ctx=tile.getContext("2d");if(!ctx)return;
    const im=ctx.createImageData(96,96);
    let seed=9473;
    for(let i=0;i<im.data.length;i+=4) {
      seed=(seed*1664525+1013904223)>>>0;
      const v=(seed>>>24)%2?245:24;im.data[i]=v;im.data[i+1]=v;im.data[i+2]=v;im.data[i+3]=(seed>>>10)%12;
    }
    ctx.putImageData(im,0,0);

    shell.style.setProperty("--grain",'url("'+printURL(tile.toDataURL())+'")');
  }
  grain();
  const introLens=document.querySelector('.camera-shot');
  function exposeFilm(){
    const rig=get('cover-art'),roll=get('proof-film'),tray=get('instant-print');
    const pulse=rig.querySelector('.glass-eye b');
    for(const route of data.routes){const still=add(roll,'i');still.dataset.ink=route.id;still.className='thumb';}
    let frame=0,flight=[];
    const clear=()=>{flight.forEach(a=>a.cancel());flight=[];};
    const advance=()=>{
      clear();
      const route=data.routes[frame];
      frame=(frame+1)%data.routes.length;
      const photo=elem('a');photo.dataset.ink=route.id;photo.href='#'+route.id;
      photo.setAttribute('aria-label','К связке: '+route.nav);
      add(photo,'span','thumb');add(photo,'b','',route.id==='coding_xl'?'Кодинг: XL':route.nav);
      rig.querySelector('.shoot-label').firstChild.nodeValue='Ещё кадр ';
      photo.addEventListener('click',e=>carryPrint(photo,e));
      tray.replaceChildren(photo);rig.classList.add('has-shot');
      roll.append(roll.firstElementChild);
      if(motion.matches)return;
      const shoot=(el,keys,length,ease='cubic-bezier(.16,.78,.21,1)')=>flight.push(el.animate(keys,{duration:length,easing:ease}));
      shoot(introLens,[{transform:'none'},{transform:'scale(.953) rotate(2.4deg)',offset:.17},{transform:'scale(1.033) rotate(-1deg)',offset:.45},{transform:'none'}],520);
      shoot(pulse,[{opacity:0},{opacity:.91,offset:.22},{opacity:0}],330,'linear');
      shoot(roll,[{translate:(100/data.routes.length)+'% 0'},{translate:'0 0'}],520);
      shoot(tray,[{opacity:0,transform:'translate(38%,-90%) rotate(20deg) scale(.16)'},{opacity:1,transform:'translate(-3%,5%) rotate(-4deg) scale(1.035)',offset:.65},{opacity:1,transform:'none'}],710);
    };
    introLens.addEventListener('click',advance);
    rig.addEventListener('keydown',event=>{if(event.key==='Escape'){clear();tray.replaceChildren();rig.classList.remove('has-shot');rig.querySelector('.shoot-label').firstChild.nodeValue='Щёлкни ';introLens.focus({preventScroll:true});}});
    motion.addEventListener('change',()=>{if(motion.matches)clear();});
  }
  exposeFilm();
  // Pause decorative work while the document is in the background.
  const printControllers=[];
  let windowPaused=document.hidden||!document.hasFocus();
  let blurWakeTimer=0;
  function setWindowPaused(next){
    if(windowPaused===next)return;
    windowPaused=next;
    document.body.classList.toggle("window-paused",windowPaused);
    for(const ctrl of printControllers)if(windowPaused)ctrl.sleep();else ctrl.wake();
  }
  document.body.classList.toggle("window-paused",windowPaused);
  window.addEventListener("blur",()=>{clearTimeout(blurWakeTimer);setWindowPaused(true);});
  window.addEventListener("focus",()=>{clearTimeout(blurWakeTimer);setWindowPaused(document.hidden);});
  document.addEventListener("visibilitychange",()=>{clearTimeout(blurWakeTimer);setWindowPaused(document.hidden||!document.hasFocus());});
  window.addEventListener("wheel",()=>{
    if(windowPaused&&!document.hidden){
      setWindowPaused(false);
      clearTimeout(blurWakeTimer);
      blurWakeTimer=setTimeout(()=>{if(!document.hasFocus())setWindowPaused(true);},1800);
    }
  },{passive:true,capture:true});
  // Reuse the printed originals; each jagged piece has a spring and an exposed underprint.
  function enablePrint(surface,canvas,img,options) {
    if(!canvas)return;
    const paint=canvas.getContext("2d");
    if(!paint)return;
    const source=document.createElement("canvas"), under=document.createElement("canvas");
    let w=0,h=0,pieces=[],visible=false,frame=0,last=0,entered=0,dirty=false;
    let aim=null,oldScroll=window.scrollY,panUntil=0,coasting=false;
    let paused=false;
    function clearCanvas(){if(dirty&&w&&h){paint.clearRect(0,0,w,h);dirty=false;}}
    function sleep(){
      if(frame){cancelAnimationFrame(frame);frame=0;}

      aim=null;last=0;
      clearCanvas();
    }
    function makePlate(explicit=false){
      if(document.hidden||motion.matches||!img.naturalWidth||(!explicit&&(!visible||windowPaused||document.querySelector('dialog[open]'))))return;
      const b=surface.getBoundingClientRect();
      const width=Math.min(960,Math.max(2,Math.round(surface.clientWidth)));
      const height=Math.max(2,Math.round(width*surface.clientHeight/Math.max(1,surface.clientWidth)));
      if(!img.naturalWidth||!b.width||!b.height || (w===width&&h===height))return;
      w=canvas.width=source.width=under.width=width;
      h=canvas.height=source.height=under.height=height;
      const ctx=source.getContext('2d',{willReadFrequently:true}),base=under.getContext('2d');
      if(options.sprite){
        const quad=options.quad, sw=img.naturalWidth/2,sh=img.naturalHeight/2;
        const zoom=Math.max(w/sw,h/sh),cw=w/zoom,ch=h/zoom;
        const sx=(quad%2)*sw+(sw-cw)*.5,sy=Math.floor(quad/2)*sh+(sh-ch)*.5;
        ctx.drawImage(img,sx,sy,cw,ch,0,0,w,h);
        // The DOM and offscreen plate use the same crop of the original embedded sprite.
        const cssScale=zoom*surface.clientWidth/w;
        surface.style.backgroundSize=(img.naturalWidth*cssScale)+"px "+(img.naturalHeight*cssScale)+"px";
        surface.style.backgroundPosition=(-sx*cssScale)+"px "+(-sy*cssScale)+"px";
      } else {
        const z=Math.max(w/img.naturalWidth,h/img.naturalHeight);
        const dw=img.naturalWidth*z,dh=img.naturalHeight*z;
        ctx.drawImage(img,(w-dw)/2,(h-dh)/2,dw,dh);
      }
      base.fillStyle=options.ink;base.fillRect(0,0,w,h);
      base.globalCompositeOperation="multiply";base.filter="grayscale(1) contrast(1.55)";
      base.drawImage(source,-w*.027,-h*.018,w*1.05,h*1.05);
      base.filter="none";base.globalCompositeOperation="source-over";
      const dots=elem('canvas');dots.width=6;dots.height=12;
      const ink=dots.getContext('2d');ink.fillStyle='#f5e9c354';
      ink.fillRect(0,0,1.6,1.6);ink.fillRect(3,6,1.6,1.6);
      base.fillStyle=base.createPattern(dots,'repeat');base.fillRect(0,0,w,h);
      const cols=Math.max(8,Math.round(w/55)),rows=Math.max(5,Math.round(h/50));
      const cw=w/cols,ch=h/rows;
      let seed=4507;
      const random=()=>{seed=(Math.imul(seed,1664525)+0x3c6ef35f)>>>0;return seed/4294967296;};
      const points=Array.from({length:rows+1},(_,y)=>Array.from({length:cols+1},(_,x)=>[
        x*cw+(x && x<cols?(random()-.5)*cw*.75:0),
        y*ch+(y && y<rows?(random()-.5)*ch*.76:0)
      ]));
      pieces=[];
      function piece(vertices){
        const path=new Path2D();vertices.forEach(([x,y],i)=>{if(i)path.lineTo(x,y);else path.moveTo(x,y);});path.closePath();
        const xs=vertices.map(p=>p[0]),ys=vertices.map(p=>p[1]);
        const l=Math.max(0,Math.floor(Math.min(...xs))-1),t=Math.max(0,Math.floor(Math.min(...ys))-1);
        const rw=Math.min(w,Math.ceil(Math.max(...xs))+1)-l,rh=Math.min(h,Math.ceil(Math.max(...ys))+1)-t;
        pieces.push({path,l,t,rw,rh,x:l+rw/2,y:t+rh/2,dx:0,dy:0,vx:0,vy:0,spin:(random()-.5)*1.8,seed:random()});
      }
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
        const a=points[y][x],b=points[y][x+1],c=points[y+1][x+1],d=points[y+1][x];
        if(random()>.53){piece([a,b,c]);piece([a,c,d]);}else piece([a,b,c,d]);
      }
    }
    function draw(now){
      frame=0;
      if(paused||!visible||document.hidden||windowPaused||motion.matches||document.querySelector("dialog[open]")){clearCanvas();return;}
      const dt=last?clamp((now-last)/33,.16,1.65):1,damping=Math.pow(.65,dt);last=now;
      if(!w)makePlate();if(!w)return;
      const scroll=window.scrollY,delta=scroll-oldScroll;oldScroll=scroll;
      if(Math.abs(delta)>.5)panUntil=now+80;
      // During a scroll the composited poster carries the camera motion. Rebuild
      // the local paper cutouts when the pointer and image are back in the same frame.
      if(now<panUntil){
        if(!coasting)clearCanvas();
        coasting=true;frame=requestAnimationFrame(draw);return;
      }
      if(coasting){coasting=false;for(const p of pieces)p.dx=p.dy=p.vx=p.vy=0;}
      const age=now-entered,sweep=clamp((age-260)/1150,0,1);
      const ambient=age<1450?Math.sin(Math.PI*sweep):0;
      const sourceX=w*(-.12+1.24*sweep),sourceY=h*(.44+.11*Math.sin(sweep*5));
      const radius=Math.max(80,Math.min(w*.32,h*.44));
      let velocity=0;
      const moving=[];
      for(const p of pieces){
        let tx=0,ty=0;
        function repel(px,py,strength,reach=radius){
          const dx=p.x-px,dy=p.y-py,dist=Math.hypot(dx,dy),fall=Math.max(0,1-dist/reach);
          if(!fall)return;
          const f=fall*fall*reach*strength;
          tx+=dx/Math.max(5,dist)*f;ty+=dy/Math.max(5,dist)*f;
        }
        if(aim)repel(aim.x,aim.y,1.9);
        if(ambient>.015)repel(sourceX,sourceY,ambient*.46);
        p.vx=(p.vx+(tx-p.dx)*.19*dt)*damping;p.vy=(p.vy+(ty-p.dy)*.19*dt)*damping;
        p.dx+=p.vx*dt;p.dy+=p.vy*dt;
        velocity=Math.max(velocity,Math.abs(p.vx)+Math.abs(p.vy));
        const magnitude=Math.abs(p.dx)+Math.abs(p.dy);
        if(magnitude<.48)continue;
        moving.push(p);
      }
      if(!moving.length){
        clearCanvas();
        if(age>=1450)return;
        frame=requestAnimationFrame(draw);
        return;
      }
      paint.clearRect(0,0,w,h);
      dirty=true;
      for(const p of moving){
        paint.save();paint.clip(p.path);
        paint.drawImage(under,p.l,p.t,p.rw,p.rh,p.l,p.t,p.rw,p.rh);paint.restore();
      }
      for(const p of moving){
        paint.save();paint.translate(p.x+p.dx,p.y+p.dy);
        paint.rotate(clamp((p.dx+p.dy)*p.spin*.006,-.48,.48));paint.translate(-p.x,-p.y);
        paint.clip(p.path);paint.drawImage(source,p.l,p.t,p.rw,p.rh,p.l,p.t,p.rw,p.rh);
        if(Math.abs(p.dx)+Math.abs(p.dy)>4){paint.lineWidth=1.6;paint.strokeStyle="#f8f2d9d0";paint.stroke(p.path);}
        paint.restore();
      }
      if(age<1450||velocity>.085||(!aim&&age<2400))frame=requestAnimationFrame(draw);
      else if(!aim)clearCanvas();
    }
    function wake(){
      if(!paused&&visible&&!document.hidden&&!windowPaused&&!motion.matches&&!frame&&!document.querySelector('dialog[open]')){
        last=0;
        frame=requestAnimationFrame(draw);
      }
    }
    printControllers.push({wake,sleep});
    function point(event){
      if(!visible||paused||document.hidden||motion.matches)return;
      const b=surface.getBoundingClientRect();
      if(b.width && b.height){aim={x:(event.clientX-b.left)*w/b.width,y:(event.clientY-b.top)*h/b.height};wake();}
    }
    surface.addEventListener("pointermove",point,{passive:true});surface.addEventListener("pointerdown",point,{passive:true});
    const relax=()=>{aim=null;wake();};
    surface.addEventListener('pointerleave',relax);surface.addEventListener('pointercancel',relax);
    surface.addEventListener('pointerup',event=>{if(event.pointerType!=='mouse')relax();});
    const observer=new IntersectionObserver(([item])=>{
      visible=item.isIntersecting;
      if(visible){entered=performance.now();oldScroll=window.scrollY;makePlate();wake();}
      else sleep();
    });
    observer.observe(surface);
    new ResizeObserver(()=>{if(visible){makePlate();wake();}}).observe(surface);
    img.addEventListener("load",()=>{if(visible){makePlate();wake();}},{once:true});
    document.querySelectorAll("dialog").forEach(d=>d.addEventListener("close",wake));
    motion.addEventListener("change",()=>{if(motion.matches)sleep();else wake();});
    return {
      pause(){paused=true;sleep();if(!w&&!motion.matches)makePlate(true);return w?source:null;},
      resume(){paused=false;aim=null;for(const p of pieces)p.dx=p.dy=p.vx=p.vy=0;entered=performance.now()-2000;clearCanvas();}
    };
  }
  const coverScene=document.querySelector('.cover');
  // Finish the folios before the first computed-style read of their art.
  bindSurfaces();
  function loadPlate(element,name="--plates"){
    const img=new Image();
    img.src=getComputedStyle(element).getPropertyValue(name).trim().replace(/^url\(["']?|["']?\)$/g,"");
    return img;
  }
  let sprite;

  const inks={
    topics:{ink:"#dcf421",quad:0},youtube:{ink:"#6d8fff",quad:1},
    boosty:{ink:"#ff66ab",quad:2},news:{ink:"#ff7a37",quad:3},
    coding_mid:{ink:"#2ed39a",sprite:false},coding_hard:{ink:"#bc9dff",sprite:false},coding_xl:{ink:"#ff9466",sprite:false}
  };
  // The same four images are already used by the cover. Keep the sources
  // ready for an immediate exposure, not seven sets of canvas controllers.
  const pendingPrints=new WeakMap();
  const ahead=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting)pendingPrints.get(e.target)?.();
  });
  data.routes.forEach((route,i)=>{
    const section=sections[i],image=section.querySelector('.exhibit-image');
    const plate=inks[route.id]||{quad:i%4,ink:'#dcf421'};
    function install(){
      develop(section);
      const source=plate.sprite===false?loadPlate(image):(sprite??=loadPlate(document.documentElement));
      rolePrints.set(section,source);
      ahead.unobserve(image);pendingPrints.delete(image);
      const controller=enablePrint(image,image.querySelector('canvas'),source,{sprite:true,...plate});
      costPrints.set(section,controller);
      return controller;
    }
    // Keyboard, fragment jumps and scripted clicks can beat IntersectionObserver.
    costPrints.set(section,{pause:()=>install()?.pause()});
    pendingPrints.set(image,install);ahead.observe(image);
  });
  // Each spread stores its untransformed page bounds. Only draw visible spreads,
  // and stop requesting frames once the lens and mouse have come to rest.
  const visibleSpreads=new Set(), sets=new Map();
  const narrow=matchMedia('(max-width:700px)');
  let scheduled=0,scrollRange=1,selected=-2;
  const readLine=document.querySelector('.reading i'),badge=get('location');
  const coverLocation=badge.textContent;
  const menuLinks=[...get('menu-list').children],fast=[...document.querySelectorAll('.fast-nav a')];
  const bounds=[],sizes=new Map();
  let fontEpoch=0,reliefDirty=true,metricsDirty=true,viewportDirty=true;
  const node=(host,q)=>host.querySelector(q);
  const rig=({host,kind,dir=1,pieces})=>{
    if(!host)return;
    const members=pieces.map(q=>node(host,q));
    const entry={kind,host,dir,members,top:0,h:0};
    sets.set(host,entry);
  };
  rig({host:coverScene,kind:'hero',pieces:['.cover-scene','.cut-disc','.film-path','.lift-camera','.glass-eye i','.cut-flare','h1 span','h1 span+span','.cover-lede']});
  sections.forEach((s,i)=>rig({host:node(s,'.overture'),kind:'spread',dir:i%2?-1:1,
    pieces:['.spread','.exhibit-print','.backprint','h2','.outcome-sticker','.register-no','.stage-cut']}));
  rig({host:document.querySelector('#benchmark .lab-heading'),kind:'bench',pieces:['.bench-type','.deck-rig','.bench-type .lab-title span']});
  rig({host:document.querySelector('.cost-heading'),kind:'press',pieces:['div','.press-print']});
  rig({host:document.querySelector('.canon-layout'),kind:'canon',pieces:['.lab-title','.rules-file']});
  const presence=new IntersectionObserver(entries=>{
    for(const e of entries){
      e.target.classList.toggle('onstage',e.isIntersecting);
      const s=sets.get(e.target);
      if(e.isIntersecting){visibleSpreads.add(s);if(s.kind==='spread')binding.schedule();}else{
        visibleSpreads.delete(s);
        clearPose(s);
      }
    }
    reliefDirty=true;queue();
  });
  for(const target of sets.keys())presence.observe(target);
  const mouse={x:0,y:0,toX:0,toY:0};
  let lastMove=0,arrival=null,firstPaint=!motion.matches && (!location.hash||location.hash==='#top') && scrollY<8;
  const moveLens=e=>{
    if(e.pointerType!=='mouse'||motion.matches||document.hidden||windowPaused||get('notes').open||!visibleSpreads.size)return;
    mouse.toX=clamp(e.clientX/innerWidth*2-1,-1,1);mouse.toY=clamp(e.clientY/innerHeight*2-1,-1,1);queue();
  };
  window.addEventListener('pointermove',moveLens,{passive:true});
  const center=()=>{mouse.toX=mouse.toY=0;queue();};
  document.documentElement.addEventListener('pointerleave',center);
  window.addEventListener('blur',center);window.addEventListener('focus',queue);
  function clearPose(s){for(const el of s.members)if(el)el.style.transform='';}
  function updateRelief(){
    const origin=window.scrollY;
    reliefDirty=false;
    for(const s of visibleSpreads){
      if(motion.matches)clearPose(s);
      if(s.kind==='hero'||s.kind==='spread'){
        const box=s.host.getBoundingClientRect();s.top=origin+box.top;s.h=box.height;
      }else{
        let top=0;for(let el=s.host;el;el=el.offsetParent)top+=el.offsetTop;
        s.top=top;s.h=s.host.offsetHeight;
      }
    }
  }
  const pose3=(x=0,y=0,rx=0,ry=0,z=0,r=0,s=1)=>
    `perspective(1450px) translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)})`;
  function shootSpreads(y,vh){
    if(motion.matches||document.hidden||windowPaused||get('notes').open){firstPaint=false;return;}
    if(!visibleSpreads.size)return;
    const now=performance.now();
    const pace=1-Math.exp(-clamp(now-lastMove,6,32)/76);lastMove=now;
    function follow(key,to){const d=mouse[to]-mouse[key];if(Math.abs(d)<.002)mouse[key]=mouse[to];else{mouse[key]+=d*pace;queue();}}
    follow('x','toX');follow('y','toY');
    if(firstPaint&&y>vh*.25)firstPaint=false;
    const mobile=narrow.matches,amp=mobile?.57:1;
    const mx=mouse.x*amp,my=mouse.y*amp;
    for(const scene of visibleSpreads){
      const {kind,dir:d,top,h,members}=scene;
      const [scenePlane,art,back,caption,label,issue,offcut,line,copy]=members;
      const u=clamp((y+vh*.49-top-h*.5)/(.5*(h+vh)),-1,1),p=u*amp;
      if(kind==='hero'){
        if(arrival===null)arrival=now;
        const t=firstPaint?clamp((now-arrival)/1150,0,1):1;
        const a=(1-t)**3*amp;
        if(t<1)queue();else firstPaint=false;
        const k=clamp(y/Math.min(h,Math.max(vh*.8,380)),0,1)*amp;
        // The scene has a fixed matte. Its principal plane moves at most
        // a few pixels, with faster movement confined to the print and film.
        scenePlane.style.transform=pose3(0,5*a-7*k,0,0,0,0,1+.005*k);
        art.style.transform=pose3(-10*mx+14*a,-8*my+52*k,0,0,0,12*a-13*k-1.5*mx);
        back.style.transform=pose3(12*mx+43*a-83*k,-7*my+18*k,0,0,0,-19+2*a+3*k+.7*my);
        caption.style.transform=pose3(9*mx+20*a+8*k,6*my-14*a-36*k,-1.35*my+1.1*a+.6*k,1.8*mx-3*a-1.2*k,24*k,-1*a+1.6*k+.54*mx,1-.015*a);
        label.style.transform=`translate3d(${-14*mx}%,${-12*my}%,0)`;
        issue.style.transform=pose3(9*mx-22*k,8*my-11*k-19*a,0,0,0,8*mx+62*k-31*a);
        offcut.style.transform=pose3(-21*a-20*k-2*mx,-6*a+15*k,0,0,0,-2-1.2*k-.8*a);
        line.style.transform=pose3(14*a+12*k+3*mx,7*a+10*k,0,0,0,-4+1.35*k+2*a);
        copy.style.transform=pose3(0,4*a+7*k);
      }else if(kind==='spread'){
        const s=scene.host.classList.contains('is-open')?p*.16:p;
        const yaw=scene.host.classList.contains('is-open')?0:mx;
        scenePlane.style.transform=pose3(0,-7*s,0,0,0,0,1+.004*(s+amp));
        art.style.transform=pose3(8*d*s+5*yaw,-25*s+5*my,2*s-1.35*my,d*-2*s+2*yaw,5-5*s*s,-3*d+1.3*s);
        back.style.transform=pose3(9*d-14*s*d-5*yaw,8+25*s-6*my,0,0,0,d*5-2.7*s);
        caption.style.transform=pose3(-(mobile?3:7)*s*d,5*s);
        label.style.transform=pose3(5*d*s+3*yaw,-20*s+3*my,.85*my,0,0,-4+3*s-yaw);
        if(issue)issue.style.transform=pose3(17*s*d-9*mx,47*s-8*my,0,0,0,-9*d+1.8*s);
        if(offcut)offcut.style.transform=pose3(7*mx+14*s,-24*s+6*my,0,0,0,-5+3*s);
      }else if(kind==='bench'){
        scenePlane.style.transform=pose3(-3*p,-7*p,0,0,0,0,1+.003*(amp+p));
        art.style.transform=pose3(6*mx+15*p,6*my-26*p,-1.5*my+2*p,2*mx-2.2*p,1-5*p*p,1.8*p+mx*.65);
        back.style.transform=pose3(9*p,0,0,0,0,-1+.5*p);
      }else {
        scenePlane.style.transform=pose3(-2*p,-6*p,0,0,0,0,1+.003*(amp+p));
        art.style.transform=kind==='press'?pose3(5*mx,-18*p+5*my,-1.2*my+2*p,1.4*mx-2*p,0,3+2.4*p):pose3(0,-6*p);
      }
    }
  }

  // The trim is always the viewport. Paper, the fixed header and all anchor
  // bearings stay in document space. Only ink, objects and the inner rail move.
  function bindSurfaces(){
    function leaf(host,kind){
      const skin=elem('div','folio '+kind);
      while(host.firstChild)skin.appendChild(host.firstChild);
      host.appendChild(skin);
    }
    leaf(coverScene,'front-sheet');
    panoramas.forEach((p,i)=>{
      leaf(sections[i].querySelector('.overture'),'title-sheet');
      leaf(p.pin,'map-sheet');
    });
    for(const s of referenceSections)leaf(s,'lab-sheet');
    leaf(document.querySelector('footer'),'back-sheet');
  }
  const bar=document.querySelector('.topbar'),chapters=get('chapters');
  function reservePages(){
    viewportDirty=false;
    const w=shell.clientWidth,h=innerHeight,barH=bar.offsetHeight;
    if(!w||!h||!barH){viewportDirty=true;return;}
    for(const p of panoramas)p.reserve(w,h,barH);
    metricsDirty=reliefDirty=true;
  }
  function measure(){
    // The stack has no margins. ResizeObserver supplies borderless page sizes;
    // a single common origin locates all anchors without touching hidden scenes.
    const y=scrollY;
    let top=chapters.getBoundingClientRect().top+y;
    bounds.length=0;
    for(const section of [...sections,...referenceSections]){
      const end=top+(sizes.get(section)||0);
      bounds.push([top,end]);top=end;
    }
    scrollRange=Math.max(1,shell.scrollHeight-innerHeight);
    metricsDirty=false;reliefDirty=true;
  }
  function position(){
    scheduled=0;
    if(document.hidden||document.querySelector('dialog[open]'))return;
    if(viewportDirty)reservePages();
    if(metricsDirty)measure();
    if(reliefDirty)updateRelief();
    const y=window.scrollY,vh=innerHeight;
    readLine.style.transform="scaleX("+clamp(y/scrollRange,0,1)+")";
    shootSpreads(y,vh);
    panoramas.forEach((p,i)=>{
      const bottom=bounds[i][1];
      if(sizes.get(p.run))p.render(y,vh,bottom-sizes.get(p.run),bottom);
    });
    const where=bounds.findIndex(([start,end])=>start<=y+vh*.4 && end>y+vh*.4);
    if(where!==selected){
      selected=where;
      const active=where<0?'':where<data.routes.length?'#chapters':'#'+referenceSections[where-data.routes.length].id;
      for(const link of fast)if(link.hash===active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
      badge.textContent=where<0?coverLocation:where<data.routes.length?number(where+1)+" / "+data.routes[where].nav:menuLinks[where].querySelector("b").textContent;
      menuLinks.forEach((link,i)=>{if(i===where)link.setAttribute("aria-current","location");else link.removeAttribute("aria-current");});
    }
  }
  function queue(){
    if(!scheduled&&!document.hidden&&!get('notes').open)scheduled=requestAnimationFrame(position);
  }
  function reflow(){viewportDirty=true;queue();}
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){cancelAnimationFrame(scheduled);scheduled=0;interruptPan();}
    else{metricsDirty=true;queue();binding.schedule();}
  });
  document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',queue));
  window.addEventListener("wheel",event=>{
    if(activePlayer)activePlayer();
    for(const pan of panoramas)if(!pan.cam.contains(event.target))pan.cancelWheel();
  },{passive:true,capture:true});
  function interruptPan(){for(const pan of panoramas)pan.cancelWheel();}
  window.addEventListener("pointerdown",interruptPan,{passive:true,capture:true});
  window.addEventListener("keydown",interruptPan,{capture:true});
  window.addEventListener('touchstart',event=>{
    // The play button owns the tap. Otherwise touchstart stops a running tour
    // and the following click immediately restarts it on a phone.
    if(activePlayer&&!event.target.closest?.('.projecting .board-tools,.projecting .camera,.projecting .take-seek'))activePlayer();
  },{passive:true});
  window.addEventListener("scroll",queue,{passive:true});
  window.addEventListener("resize",reflow);
  motion.addEventListener('change',()=>{
    if(!motion.matches)binding.schedule();
    if(motion.matches){
      if(activePlayer)activePlayer();
      mouse.x=mouse.y=mouse.toX=mouse.toY=0;
      for(const a of document.getAnimations())if(a.effect?.target?.closest?.('.negative-deck,.press-feed,.press-print'))a.cancel();
    }
    reflow();
  });
  const ro=new ResizeObserver(entries=>{
    for(const e of entries)sizes.set(e.target,e.contentRect.height);
    metricsDirty=true;
    if(document.hidden||document.querySelector('dialog[open]'))return;
    // RO runs before paint: prepare only the intersecting board on first view.
    cancelAnimationFrame(scheduled);position();
  });
  for(const el of [coverScene,...sections,...referenceSections,...panoramas.map(p=>p.run)])ro.observe(el);
  document.fonts.addEventListener('loadingdone',()=>{
    fontEpoch++;metricsDirty=true;
    for(const p of panoramas)p.invalidate();
    queue();
  });
  const initialHash=location.hash,anchor=get(initialHash.slice(1));
  const initialNavigation=new AbortController();
  if(anchor){
    for(const event of ["wheel","touchstart","keydown","pointerdown"]){
      window.addEventListener(event,()=>initialNavigation.abort(),{capture:true,passive:true,signal:initialNavigation.signal});
    }
  }
  // The script may be activated after DOMContentLoaded. Neither layout nor a
  // direct URL waits for fonts, image decode or the first WebGL compilation.
  reservePages();queue();
  function navigate(){
    if(anchor && location.hash===initialHash && !initialNavigation.signal.aborted)anchor.scrollIntoView({behavior:"instant"});
    // A shared URL may point at one actual exposure. Never interpret its
    // parts as CSS selectors or let an incomplete link open another role.
    const needle=new URLSearchParams(location.search).get('room');
    if(!needle&&initialHash===location.hash&&!initialNavigation.signal.aborted&&new URLSearchParams(location.search).get('view')==='scheme'){
      const pan=panoramas.find(p=>'#'+p.id===initialHash);
      if(pan){
        // WebKit can still restore the bare fragment after the font promise.
        // Do not steal scroll if the visitor has already interacted.
        pan.go(0,false);
        const land=()=>{
          if(!initialNavigation.signal.aborted&&location.hash===initialHash&&!document.querySelector('dialog[open]'))pan.go(0,false);
        };
        const settle=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{land();initialNavigation.abort();}));
        const loaded=document.readyState==='complete'?Promise.resolve():new Promise(resolve=>window.addEventListener('pageshow',resolve,{once:true}));
        Promise.all([document.fonts.ready,loaded]).then(settle);
        return;
      }
    }
    if(!initialNavigation.signal.aborted&&needle&&initialHash===location.hash){
      const parts=needle.split('.'),route=data.routes.find(r=>'#'+r.id===initialHash);
      const pan=panoramas.find(p=>p.id===route?.id);
      const i=route?.stages.findIndex(s=>s.id===parts[0])??-1,who=parts[1];
      if(pan&&i>=0&&parts.length<=2&&(parts.length===1||route.stages[i].people.some(a=>a.person===who))){
        // On slow pages the browser can reapply the bare fragment well after
        // DOMContentLoaded. Remember the semantic stop, not a stale pixel offset.
        const column=pan.cam.querySelectorAll('.station')[i];
        const node=who?[...column.querySelectorAll('.graph-node')].find(n=>n.dataset.person===who):column.querySelector('.station-title');
        initialNavigation.abort();
        if(node&&!document.querySelector('dialog[open]'))openNotes(route,i,who,{currentTarget:node,returnTo:()=>pan.go(i,false)});
        return;
      }
    }
    if(anchor){
      document.fonts.ready.then(()=>{
        if(!initialNavigation.signal.aborted&&location.hash===initialHash&&!document.querySelector('dialog[open]'))anchor.scrollIntoView({behavior:'instant'});
        initialNavigation.abort();
      });
    }else initialNavigation.abort();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',navigate,{once:true});
  else navigate();
})();
