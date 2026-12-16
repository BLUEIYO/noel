import {ding} from './sound.js'
const tau=2*Math.PI,{sin,cos,min,max,abs,PI}=Math
let seed=392
const rand=()=> (seed=seed*16807%2147483647)/2147483647
const clamp=(v,a=0,b=1)=>min(b,max(a,v))
const mix=(a,b,t)=>a+t*(b-a)
function image(url){const im=new Image();im.src=url;return im}
const small=matchMedia('(max-width: 720px)').matches
const sky=image(small?'./snow-sm.webp':'./snow.webp'),fir=image('./pine.webp')
const album=new Image()
let originals
export const ready=Promise.all([sky.decode(),fir.decode()]).catch(async()=>{
 if(!sky.naturalWidth)sky.src='./valley.png'
 if(!fir.naturalWidth)fir.src='./fir.png'
 await Promise.all([sky.decode(),fir.decode()])
})
ready.then(()=>{album.src='./mini.webp'},()=>{})
function branch(ctx,u,v,w,h,x,y,width,height){
 const scale=fir.naturalWidth/1254
 ctx.drawImage(fir,u*scale,v*scale,w*scale,h*scale,x,y,width,height)
}
export const slots=[]
for(const [y,n,offset] of [[.28,4,.45],[.425,6,-.72],[.57,8,.18],[.71,10,-.45],[.843,12,.21]]){
 for(let i=0;i<n;i++)slots.push({y:y+.027*sin(i*8+offset*3),a:offset+i*tau/n,r:.035+.367*y})
}
export const demos=[0,4,11,17,20,27].map((slot,i)=>({id:'d'+i,slot,demo:true,style:[0,0,1,5,0,0][i],pic:[0,2,null,null,1,3][i],body:['愿你每天都被爱包围。','下雪了，一起堆雪人吧！','平安喜乐','新年快乐','想和你一起去看雪山。','天冷了，给你留了一杯热可可。'][i]}))
export async function sample(i){
 originals??=image('./photos.webp')
 try{await originals.decode()}catch{originals=image('./moments.png');await originals.decode()}
 const album=originals
 const c=document.createElement('canvas');c.width=c.height=540
 const w=album.width/2
 c.getContext('2d').drawImage(album,w*(i%2),w*Math.floor(i/2),w,w,0,0,540,540)
 return c.toDataURL('image/jpeg',.9)
}
const pieces=[]
for(let j=0;j<13;j++){
 const y=.094+j*.0605, r=.026+y*.318
 const n=6+Math.floor(j*.55)
 for(let k=0;k<n;k++){
  const a=(k+rand()*.36)*tau/n+j*2.4
  pieces.push({kind:'spray',y:y+rand()*.024,a,r:r*(.65+rand()*.17),size:(.065+.16*y)*(.85+rand()*.3),snow:rand()<.32,tilt:rand()*.32-.16})
  pieces.push({kind:'limb',y:y-.013,a:a+.04,r:r*.88,size:r*.74,tilt:rand()*.25-.15})
 }
}
for(let i=0;i<355;i++){
 const t=i/354,y=.104+.75*t
 pieces.push({kind:'light',y,a:tau*5.1*t+1,r:.031+y*.358,phase:rand()*tau})
}
for(let i=0;i<32;i++){
 const y=.195+((i*17)%32)/32*.63
 pieces.push({kind:'ball',y,a:i*2.4,r:.035+y*.374,phase:i})
}
const flakes=Array.from({length:160},()=>[rand(),rand(),rand(),rand()])
function shape(c,n,sz){
 c.beginPath()
 for(let i=0;i<2*n;i++){
  const a=i*PI/n,r=i%2?sz*.49:sz
  c.lineTo(sin(a)*r,-cos(a)*r)
 }
 c.closePath()
}
function stamp(){
 const s=document.createElement('canvas');s.width=s.height=96
 const c=s.getContext('2d'),g=c.createRadialGradient(48,48,0,48,48,48)
 for(let [v,color] of [[0,'#fffaea'],[.095,'#ffcd64'],[.24,'#ff911594'],[.5,'#ff841036'],[1,'#ff6a0000']])g.addColorStop(v,color)
 c.fillStyle=g;c.fillRect(0,0,96,96);return s
}
const glow=stamp()
export function world(canvas,events){
 const c=canvas.getContext('2d',{alpha:false})
 if(!c.roundRect)c.roundRect=c.rect
 let W,H,dpr,angle=0,target=null,speed=0,zoom=1,aim=1,dragAxis=null,last=0,touched=performance.now(),hits=[],cards=[],place=false,selected=-1
 let intro=localStorage.noelIntro||matchMedia('(prefers-reduced-motion: reduce)').matches?-10000:performance.now()
 const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
 let fly='',birth=-10000,meteor=-10000,lit=false,midnight=-60000,night='',snow=[],steps=[],pointers=new Map(),pinch=0,start=null
 let stop=false,started=false,stampStep=()=>{}
 function resize(){
  const box=canvas.getBoundingClientRect()
  W=box.width;H=box.height;dpr=min(2,devicePixelRatio||1)
  canvas.width=W*dpr;canvas.height=H*dpr
 }
 resize();window.addEventListener('resize',resize)
 function reset(){target=0;speed=0;aim=1;touched=performance.now()}
 function skip(){intro=-10000;localStorage.noelIntro=1}
 function center(slot){target=slots[slot].a;speed=0;aim=1;touched=performance.now()}
 function stars(){meteor=performance.now();ding(6)}
 function spot(x,y,w){c.drawImage(glow,x-w/2,y-w/2,w,w)}
 function disk(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
 function hit(x,y,r,run){hits.push({x,y,r,run})}
 function footprint(x,y,r){
  c.save();c.translate(x,y);c.rotate(.28);c.scale(.55,1)
  disk(0,2,r,'#a7b8d042');disk(0,0,r,'#08132e87');c.restore()
 }
 function draw(t,photo=false){
  const dt=clamp((t-last)/1000,0,.065)
  if(!photo){
   last=t
   zoom=abs(zoom-aim)<.0001?aim:mix(zoom,aim,dt*9)
   if(target!==null){
    const delta=Math.atan2(sin(target-angle),cos(target-angle))
    angle+=delta*dt*7
    if(abs(delta)<.002){angle=target;target=null}
   }else if(!pointers.size){
    angle+=speed*dt;speed*=Math.exp(-4*dt)
    if(!stop&&motion&&!place&&!document.querySelector('dialog').open&&t-touched>26000&&zoom<1.1)angle+=dt*.039
   }
  }
  if(!started){started=true;if(intro>=0)intro=t}
  const progress=photo?1:clamp((t-intro)/1650),ease=1-(1-progress)**3
  if(progress===1&&intro>=0)skip()
  document.body.classList.toggle('arrive',progress<.77)
  const mobile=W/H<.83, unit=min(H*(mobile?.59:.755),W*1.04),S=unit*zoom*(.42+.58*ease)
  // Fixed eye height. The trunk axis, ground props and footprints share this yaw transform.
  const X=W*.5,mid=H*(mobile?.523:.47),Y=mid-.5*S
  const floor=.968,ground=Y+S*floor
  const project=(a,r,y)=>{
   const z=cos(a-angle)*r,f=3.6/(3.6-z)
   return {x:X+sin(a-angle)*r*S*f,y:mid+S*(y-.5)*f,z,f}
  }
  const crown=y=>.05+(y-.05)*.935
  const onSnow=(x,z)=>project(Math.atan2(x,z),Math.hypot(x,z),floor)
  stampStep=(x,y)=>{
   const f=(y-mid)/(ground-mid)
   if(f<.76)return
   const z=3.6*(1-1/f),l=(x-X)/(S*f)
   steps.push([l*cos(angle)+z*sin(angle),z*cos(angle)-l*sin(angle)])
   if(steps.length>30)steps.shift()
  }
  c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#061127';c.fillRect(0,0,W,H)
  hits=[]
  const horizon=min(H*.69,ground-.075*S)
  const bh=max(H*1.06,W/2.55,(H-horizon)/.28)*(1+.09*max(0,zoom-1)),bw=bh*2.55,by=horizon-bh*.72
  const house=X-(mobile?W*.38:W*.31),left=house-bw*.219
  let shift=((-angle/tau*2*bw)%(bw*2)+bw*2)%(bw*2)
  for(let i=-1;i<4;i++){
   const x=left-shift+i*bw
   if(x>W||x+bw<0)continue
   c.save();c.translate(x+(i%2?bw:0),by);if(i%2)c.scale(-1,1)
   c.drawImage(sky,0,0,bw+1,bh);c.restore()
   const hx=x+bw*(i%2?.781:.219),hy=by+bh*.66
   if(lit)spot(hx,hy,bh*.29)
   hit(hx,hy,bh*.095,()=>{lit=!lit;ding(2)})
  }
  const shade=c.createLinearGradient(0,0,0,H)
  shade.addColorStop(0,'#030c22a1');shade.addColorStop(.46,'#030d2326');shade.addColorStop(1,'#02092078')
  c.fillStyle=shade;c.fillRect(0,0,W,H)
  for(let i=0;i<21;i++){
   const d=(i+1)*.079
   const p=onSnow(-.135*d+.032*sin(d*4)+.023*(-1)**i,d)
   if(p.y>horizon)footprint(p.x,p.y,.009*S*p.f)
  }
  for(const [x,z] of steps){
   const p=onSnow(x,z);if(p.y>horizon)footprint(p.x,p.y,.012*S*p.f)
  }
  // Soft bounced light on the snow, with an unlit contact patch under the canopy.
  function pool(x,y,w,h,color){
   c.save();c.translate(x,y);c.scale(w,h)
   const g=c.createRadialGradient(0,0,0,0,0,1)
   g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  pool(X,ground,S*.54,S*.101,'#ffcf8ee0')
  pool(X-S*.22,ground,S*.15,S*.035,'#ffbd6966')
  pool(X+S*.24,ground,S*.15,S*.035,'#ffbd6966')
  pool(X,ground,S*.325,S*.047,'#101327b0')
  pool(X,ground+S*.002,S*.139,S*.02,'#060b1aff')
  const nodes=pieces.map(p=>({...p,...project(p.a,p.r,crown(p.y)),level:p.y}))
  nodes.push({kind:'trunk',z:0})
  for(let i=0;i<3;i++){
   const pos=onSnow([.105,.211,.298][i],[.2,.137,.22][i])
   pool(pos.x,pos.y,S*.108*pos.f,S*.017*pos.f,'#0a0a16fa')
   nodes.push({...pos,kind:'gift',i})
  }
  let taken=new Set(cards.filter(k=>!k.demo).map(k=>k.slot))
  const front=[]
  slots.forEach(({a,r,y},i)=>{
   const card=cards.find(k=>k.slot===i)
   if(!card&&!place)return
   const p=project(a,r,crown(y))
   if(p.z<-.006)return
   if(place&&!taken.has(i))front.push({...p,kind:'plus',i})
   else if(card)front.push({...p,kind:'card',i,card})
  })
  const arrival=clamp((t-birth)/1450)
  for(const p of nodes.sort((a,b)=>a.z-b.z)){
   let {kind,x,y,f}=p
   if(kind==='trunk'){
    c.save();c.translate(X,ground);c.scale(S,S)
    const bark=c.createLinearGradient(-.05,0,.05,0)
    for(const [q,v] of [[0,'#241914'],[.3,'#764630'],[.46,'#583320'],[.88,'#2c1914'],[1,'#94613a']])bark.addColorStop(q,v)
    c.beginPath();c.moveTo(-.027,-.68);c.lineTo(-.039,-.066)
    c.quadraticCurveTo(-.041,-.016,-.078,.003)
    c.lineTo(.076,.003);c.quadraticCurveTo(.04,-.015,.039,-.074);c.lineTo(.027,-.68)
    c.fillStyle=bark;c.fill()
    c.save();c.clip()
    for(let j=-12;j<=12;j++){
     const x=j*.005+.002*sin(j*9+angle)
     c.beginPath();c.moveTo(x*1.36,.01);c.lineTo(x,-.048);c.lineTo(x+.003*sin(j),-.2)
     c.lineWidth=.001+abs(sin(j*4))*.002;c.strokeStyle=j%3?'#130c0975':'#ffce8644';c.stroke()
    }
    c.restore()
    const frost=c.createLinearGradient(0,-.017,0,.023)
    frost.addColorStop(0,'#ffe6bb');frost.addColorStop(.45,'#c9b9ad');frost.addColorStop(1,'#9aa4c000')
    c.beginPath();c.moveTo(-.154,.023)
    c.bezierCurveTo(-.083,.011,-.087,-.026,-.047,-.011)
    c.bezierCurveTo(-.02,-.009,-.024,.002,.008,-.004)
    c.bezierCurveTo(.046,-.01,.085,-.024,.148,.023)
    c.lineTo(.13,.027);c.lineTo(-.14,.027);c.fillStyle=frost;c.fill()
    for(let j=0;j<136;j++){
     const x=.126*sin(7.3*j),y=.014+.009*cos(j*32)-.012*cos(20*x)
     disk(x,y,.0008+.0005*sin(j),j%2?'#fff4d650':'#51659839')
    }
    c.restore();continue
   }
   if(kind==='gift'){
    const w=S*f*[.102,.133,.09][p.i]
    const gx=x-w/2,gy=y-.965*w
    c.save();if(p.i===2)c.filter='grayscale(1) brightness(1.85)';if(!p.i)c.filter='sepia(.88) brightness(1.5)'
    branch(c,680,678,530,533,gx,gy,w,w);c.restore()
    if(p.z>=0||abs(x-X)>.08*S)hit(x,gy+w/2,max(17,w*.46),()=>events.gift(p.i));continue
   }
   if(kind==='spray'||kind==='limb'){
    c.save();c.translate(x,y)
    let w=S*p.size*f
    const v=sin(p.a-angle)
    if(kind==='limb'){
     c.scale(v<0?-1:1,1);c.rotate(p.tilt-.03)
     branch(c,1,803,626,326,-w*.68,-w*.24,w*(.7+.45*abs(v)),w*.49)
    }else{
     c.rotate(p.tilt+.3*v)
     branch(c,p.snow?0:632,72,622,523,-w*.5,-w*.34,w,w*.78)
    }
    c.restore();continue
   }
   if(kind==='ball'){
    const r=S*.013*f
    const g=c.createRadialGradient(x-r*.35,y-r*.5,0,x,y,r)
    g.addColorStop(0,'#ffefd6');g.addColorStop(.23,'#ed5031');g.addColorStop(.7,'#89070a');g.addColorStop(1,'#3a0706')
    disk(x,y,r,g);if(p.z>0)hit(x,y,max(10,1.45*r),()=>{ding(p.phase%8);burst(x,y,14)})
   }else if(progress>.79-p.level*.62){
    const b=.82+.16*sin(t*.002+p.phase)+.65*(1-arrival)
    c.globalCompositeOperation='lighter';spot(x,y,S*.027*f*b);c.globalCompositeOperation='source-over'
    disk(x,y,S*.0028*f,'#fff4ca')
   }
  }
  let top=Y+.048*S
  c.save();c.translate(X,top)
  if(progress>.73){c.globalCompositeOperation='lighter';spot(0,0,S*(.29+.02*sin(t*.002)));c.globalCompositeOperation='source-over'}
  shape(c,5,S*.052);c.fillStyle='#ffbf48';c.fill();c.strokeStyle='#fff3c0';c.lineWidth=1.3;c.stroke()
  for(let i=0;i<5;i++){
   c.rotate(tau/5);c.fillStyle='#fff3bd';c.beginPath();c.moveTo(0,0);c.lineTo(0,-S*.05);c.lineTo(S*.014,-S*.019);c.fill()
  }
  c.restore();hit(X,top,max(22,S*.06),stars)
  for(const p of front.sort((a,b)=>a.z-b.z)){
   let {x,y,card:k,i}=p
   if(!k){
    const r=clamp(S*.034,16,24)
    disk(x,y,r,i===selected?'#ffc260':'#462206cc')
    c.strokeStyle='#ffeac1';c.beginPath();c.arc(x,y,r,0,tau);c.stroke()
    c.font='22px Arial';c.textAlign='center';c.fillStyle=i===selected?'#52210a':'#fff';c.fillText(i===selected?'✓':'+',x,y+7)
    hit(x,y,r+4,()=>events.pick(i));continue
   }
   const w=max(35,S*.112)*p.f
   if(k.id===fly&&arrival<1){x=mix(W*.75,x,arrival);y=mix(-w,y,arrival);spot(x,y,w*2.5)}
   c.save();c.translate(x,y);c.rotate(.135*sin(i*8+1)+.027*sin(t*.0015+i))
   c.scale(w/100,w/100)
   drawCard(c,k);c.restore();hit(x,y,w*.56,()=>events.open(k))
  }
  if(!photo){
   const date=new Date(Date.now()+28800000),key=date.toISOString().slice(0,10)
   if(!date.getUTCHours()&&!date.getUTCMinutes()&&key!==night){night=key;midnight=t}
   for(let j=0;j<13;j++){
    const a=(t-meteor-j*130)/900
    if(a>=0&&a<=1){
     const x=W*((j*.37)%1+.3-a*.49),y=H*(a*.39-.08)
     c.strokeStyle='#ffe7ac';c.beginPath();c.moveTo(x,y);c.lineTo(x+W*.04,y-H*.032);c.stroke();spot(x,y,26)
    }
   }
   if(t-midnight<15000&&rand()<.09)burst(W*rand(),H*.33*rand(),46,true)
   snow=snow.filter(p=>t-p.t<1550)
   for(const p of snow){
    const a=(t-p.t)*.001
    c.globalAlpha=clamp(1-a*.65);disk(p.x+p.u*a,p.y+p.v*a+82*a*a,2,p.color)
   }
   c.globalAlpha=1
   for(const [x,y,z,a] of flakes){
    c.globalAlpha=.16+z*.58;disk(x*W+sin(a*23+t*.0006)*17,((y+t*.000022*(1+z*3))%1)*H,.4+z**4*1.65,'#fff')
   }
   c.globalAlpha=1
  }
 }
 function burst(x,y,n,gold=false){
  for(let i=0;i<n;i++)snow.push({x,y,t:performance.now(),u:rand()*180-90,v:rand()*160-140,color:gold?'#ffca72':'white'})
 }
 function loop(t){if(!document.hidden&&t-last>=(pointers.size||target!==null?14:31))draw(t);requestAnimationFrame(loop)}
 ready.then(()=>requestAnimationFrame(loop),()=>{})
 const distance=()=>{let [a,b]=pointers.values();return Math.hypot(b.x-a.x,b.y-a.y)}
 canvas.onpointerdown=e=>{
  skip();canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);dragAxis=pointers.size===1?null:"pinch";start=pointers.size===1?e:null
  speed=0;target=null;touched=performance.now()
  if(pointers.size===2)pinch=distance()
 }
 canvas.onpointermove=e=>{
  const p=pointers.get(e.pointerId)
  if(!p){canvas.style.cursor=getHit(e)?'pointer':'grab';return}
  pointers.set(e.pointerId,e)
  if(pointers.size===2){const d=distance();aim=clamp(aim*d/max(pinch,1),.7,2.2);pinch=d;return}
  if(dragAxis==='pinch'||dragAxis==='vertical')return
  let dx=p.x-e.x
  if(start){
   dx=start.x-e.x
   const dy=start.y-e.y
   if(Math.hypot(dx,dy)<=6)return
   start=null
   if(abs(dy)>abs(dx)){dragAxis='vertical';return}
   dragAxis='horizontal'
  }
  const delta=dx*4/min(W,H)
  angle+=delta;speed=clamp(delta*22,-2,2)
 }
 function getHit(e){return hits.slice().reverse().find(h=>Math.hypot(h.x-e.x,h.y-e.y)<h.r)}
 canvas.onpointerup=e=>{
  touched=performance.now();pointers.delete(e.pointerId)
  if(start&&Math.hypot(e.x-start.x,e.y-start.y)<=6){
   speed=0;const h=getHit(e)
   if(h)h.run()
   else if(e.y>H*.71){stampStep(e.x,e.y)}
   else burst(e.x,e.y,32)
  }
  start=null
 }
 canvas.onpointercancel=()=>{pointers.clear();speed=0;start=null}
 canvas.onwheel=e=>{e.preventDefault();skip();aim=clamp(aim*Math.exp(-e.deltaY*.001),.7,2.2);touched=performance.now()}
 return {reset,skip,center,stars,set(items,picking,pick){cards=items;place=picking;selected=pick},
 pause(v){stop=v},arrive(k){birth=performance.now();fly=k.id;center(k.slot);stars()},
 photo(){
  const scale=min(3,3200/max(W,H));canvas.width=W*scale;canvas.height=H*scale;dpr=scale
  draw(performance.now(),true)
  const data=canvas.toDataURL('image/jpeg',.96);resize();return data
 }}
}
function drawCard(c,k){
 c.shadowColor='#170908ba';c.shadowBlur=7;c.shadowOffsetY=4
 const style=k.locked?2:k.style
 c.fillStyle=['#fff3da','#ffdda3','#a41623','#b2daf3','#ffd679','#bf2230'][style]
 if(style===3){diskLocal(0,0,50)}
 else if(style===4){shape(c,5,62);c.fill()}
 else if(style===5){c.beginPath();c.roundRect(-28,-44,58,83,15);c.roundRect(-48,10,75,35,16);c.fill()}
 else c.fillRect(-47,-44,94,style===2?72:96)
 c.shadowColor='transparent'
 function diskLocal(x,y,r){c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
 if(style===2){
  c.strokeStyle='#f3ab68';c.lineWidth=2;c.beginPath();c.moveTo(-47,-44);c.lineTo(0,0);c.lineTo(47,-44);c.stroke()
  c.fillStyle='#f7bd66';diskLocal(0,-3,10)
 }else if(k.im||k.pic!=null){
  c.save();if(style===3||style===4||style===5){c.beginPath();c.arc(0,-2,style===5?24:32,0,tau);c.clip()}
  if(k.im)c.drawImage(k.im,-41,-37,82,76)
  else if(album.naturalWidth){const w=album.width/2;c.drawImage(album,k.pic%2*w,Math.floor(k.pic/2)*w,w,w,-41,-37,82,76)}
  c.restore()
 }else{
  c.fillStyle=style===5?'white':'#4b2713';c.textAlign='center';c.font='bold 17px KaiTi,serif'
  const s=Array.from(k.body||'祝福').slice(0,8)
  c.fillText(s.slice(0,4).join(''),0,1,style<3?83:54);c.fillText(s.slice(4).join('')||'♡',0,22,style<3?83:54)
 }
 if(style===5){c.fillStyle='white';c.fillRect(-34,-49,70,16)}
 c.lineWidth=2;c.strokeStyle='#e6bb81';c.beginPath();c.moveTo(0,-43);c.lineTo(0,-72);c.stroke()
 for(const sign of [-1,1]){
  c.fillStyle='#93131a';c.beginPath();c.ellipse(10*sign,-46,13,5,-.38*sign,0,tau);c.fill();c.strokeStyle='#ef6850';c.lineWidth=.9;c.stroke()
 }
}
