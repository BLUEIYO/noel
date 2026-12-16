import {world,ready,slots,demos,sample} from './world.js?v=3'
import {setSound,ding} from './sound.js'
const $=id=>document.getElementById(id),panel=$('panel'),nav=$('nav'),bar=$('bar'),notice=$('notice')
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const pages=location.origin==='https://blueiyo.github.io'
const original='https://noel-snow-7mq26.peachydell28.chatgpt.site'
const endpoint=(pages?original:'')+'/api/tree'
const device=localStorage.noelDevice||(crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(18)),n=>n.toString(16).padStart(2,'0')).join(''))
localStorage.noelDevice=device
const styles=['拍立得','牛皮纸','红色信封','水晶球','星星吊牌','圣诞袜']
const modes=['所有访客可见','只给树主','凭口令打开','定时公开']
const icon=(path)=>'<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>'
const button=(id,s,primary=false)=>'<button id="'+id+'" '+(primary?'class="primary"':'')+'>'+s+'</button>'
const row=(...kids)=>'<div class="row">'+kids.join('')+'</div>'
const hint=s=>'<small>'+s+'</small>'
const password=(id,placeholder)=>'<input type="password" autocomplete="off" maxlength="80" id="'+id+'" placeholder="'+placeholder+'">'
const options=(arr,v=0)=>arr.map((s,i)=>'<option value="'+i+'" '+(i===v?'selected':'')+'>'+s+'</option>').join('')
const check=(id,s,on)=>'<label><input type="checkbox" id="'+id+'" '+(on?'checked':'')+'> '+s+'</label>'
const date=t=>new Date(t+28800000).toISOString().slice(0,16).replace('T',' ')
let cfg,cards=[],shown=[],yr,year,isAdmin=false,adminKey=pages?'':sessionStorage.noelKey||'',gate=sessionStorage.gate||'',count=0
let draft=null,slot=-1,pending=false,first=true,paused=false,music=localStorage.music==='1',ambient=localStorage.ambient!=='0',timer,serial=0
const scene=world($('scene'),{gift,open:read,pick(i){slot=i;render();ding(3)}})
function toast(s){
 clearTimeout(timer);(panel.open?panel:document.body).append(notice);notice.textContent=s
 timer=setTimeout(()=>notice.textContent='',3300)
}
function bind(id,fn){
 $(id).onclick=async e=>{
  const el=e.currentTarget
  if(el.disabled)return
  try{el.disabled=true;await fn(e)}catch(err){toast(err.message)}finally{el.disabled=false}
 }
}
function modal(title,html){
 if(panel.contains(notice))document.body.append(notice)
 notice.textContent=''
 panel.innerHTML='<button class="close" id="close" aria-label="关闭">×</button><h2>'+esc(title)+'</h2>'+html
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
 $('close').onclick=()=>panel.close()
}
panel.onclick=e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.x<r.left||e.x>r.right||e.y<r.top||e.y>r.bottom)panel.close()}}
async function api(op,data={}){
 const r=await fetch(endpoint,{method:'POST',headers:pages?{'Content-Type':'text/plain;charset=UTF-8'}:{'Content-Type':op==='song'?'audio/mpeg':'application/json','X-Tree':adminKey},body:op==='song'?data:JSON.stringify({op,device,yr,gate,...data})})
 if(op==='photo'&&r.ok)return r.blob()
 const a=await r.json()
 if(a.error)throw Error(a.error)
 if(a.locked&&op!=='list')throw Error('请重新输入访问密码')
 return a
}
function sound(){setSound(music,ambient,cfg?.music?endpoint+'?song='+cfg.music:'')}
document.addEventListener('pointerdown',sound,{once:true})
const controls=[
 ['share','分享',icon('M8 11L16 6M8 13l8 5M8 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 0 1 6 0'),share],
 ['music','音乐和环境音',icon('M9 18V5l12-2v13M9 8l12-2M9 18a3.5 2.5 0 1 1-7 0 3.5 2.5 0 0 1 7 0M21 16a3.5 2.5 0 1 1-7 0 3.5 2.5 0 0 1 7 0'),audio],
 ['menu','更多',icon('M4 6h16M4 12h16M4 18h16'),menu]]
nav.innerHTML=controls.map(([id,name,svg])=>'<button id="'+id+'" title="'+name+'" aria-label="'+name+'">'+svg+'</button>').join('')
for(const [id,,svg,fn] of controls)bind(id,()=>{scene.skip();if(!cfg)return start();return fn()})
function render(){
 const real=new Map(cards.map(k=>[k.slot,k]))
 shown=cards.concat(cfg?.demos&&yr===year?demos.filter(k=>!real.has(k.slot)):[])
 scene.set(shown.filter(k=>!draft?.moving||k.id!==draft.moving),!!draft,slot)
}
function actions(){
 nav.hidden=!!draft
 if(draft){
  bar.innerHTML=button('cancel','返回')+button('confirm',draft.moving?'移到这里':'挂在这里',true)+button('auto','自动选位')
  bind('cancel',()=>{const prev=draft;draft=null;render();actions();if(!prev.moving)compose(prev)})
  bind('auto',()=>{slot=free(true);scene.center(slot);render();ding(3)})
  bind('confirm',submit)
 }else{
  bar.innerHTML=button('hang',yr!==year?'回到今年':cfg?.closed?'查看祝福':'＋ 挂一张卡片',true)+button('skip','跳过')
  bind('skip',scene.skip)
  bind('hang',async()=>{scene.skip();if(!cfg){await start();if(!cfg)return}if(yr!==year){yr=year;first=true;return refresh()}if(cfg.closed)return wall();compose()})
 }
}
function unlock(){
 isAdmin=false;draft=null;cfg=null;shown=[];cards=[];scene.set([],false,-1)
 if(panel.open&&($('unlock')||$('key')))return
 modal('我们的圣诞树',password('gate','访问密码')+button('unlock','进入',true)+button('owner','树主管理'))
 bind('unlock',async()=>{gate=$('gate').value.trim();if(!(await refresh()))throw Error('访问密码不正确');sessionStorage.gate=gate;panel.close()})
 bind('owner',login)
}
async function refresh(auth=false){
 const id=++serial
 const known=cards.filter(k=>!k.locked&&k.body!==undefined).map(k=>k.id)
 const a=await api(auth?'admin':'list',{known})
 if(id!==serial)return false
 if(a.locked){unlock();return false}
 const old=cards,changed=!cfg||a.cfg.name!==cfg.name||yr!==a.yr||cfg.closed!==a.cfg.closed
 const newSong=cfg?.music!==a.cfg.music
 ;({cfg,yr,year,count,admin:isAdmin}=a)
 if(newSong&&navigator.userActivation?.hasBeenActive)sound()
 $('name').textContent=cfg.name+(yr!==year?' · '+yr:'')
 if(changed&&!pending)actions()
 const fresh=a.cards.filter(k=>!old.some(p=>p.id===k.id))
 cards=a.cards.map(k=>{
  const prev=old.find(p=>p.id===k.id&&!p.locked)
  const {thumb,...meta}=k
  const card=prev?Object.assign(prev,meta):meta
  if(thumb){
   const im=new Image();im.onload=()=>{card.im=im};im.src=thumb
  }
  return card
 })
 render()
 const latest=fresh.at(-1)
 if(!first&&latest&&!pending&&!draft){
  scene.arrive(latest);toast('一位朋友刚刚挂上了祝福')
 }
 first=false
 return true
}
let loading
function start(){
 if(!loading)loading=refresh().catch(()=>toast('连接暂时中断，稍后会自动重试')).finally(()=>{loading=null})
 return loading
}
actions();start().then(()=>{if(!pages&&location.hash==='#admin')login()});ready.catch(()=>toast('场景加载失败，请刷新重试'))
setInterval(()=>{if(!document.hidden&&!pending&&!(panel.open&&($('key')||$('unlock'))))start()},6500)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!pending)start()})
function audio(){
 modal('雪夜的声音',check('bg','钢琴曲 / 树主的音乐',music)+check('amb','风声、壁炉与铃铛',ambient)+hint('选择会保存在当前浏览器。')+button('done','完成',true))
 $('bg').onchange=$('amb').onchange=()=>{
  music=$('bg').checked;ambient=$('amb').checked
  localStorage.music=+music;localStorage.ambient=+ambient;sound();if(ambient)ding(3)
 }
 bind('done',()=>panel.close())
}
function share(){
 const url=new URL('./',location.href).href
 modal('邀请亲友', '<img class="qr" src="./share.png" alt="圣诞树二维码">'+hint('微信长按保存二维码，或复制链接发给朋友。')+'<input id="url" readonly value="'+esc(url)+'">'+button('copy','复制链接',true)+hint(cfg.gated?'请单独告诉朋友访问密码。':'拿到链接的人都可以访问，请只发给信任的亲友。'))
 bind('copy',async()=>{try{await navigator.clipboard.writeText(url);toast('链接已复制')}catch{$('url').select();toast('请长按所选链接复制')}})
}
function menu(){
 modal(cfg.name,row(button('wall','祝福墙'),button('mine','我的卡片'))+row(button('gifts','树下礼物'),button('audio','音乐和环境音'))+row(button('reset','还原视角'),button('pause',paused?'开启环绕':'暂停环绕'))+row(button('photo','纪念照片'),button('book','年度合集'))+button('owner','树主管理')+hint('左右拖动绕树看，双指或滚轮缩放。树身中心固定，不能上下拖动。试试轻触树顶的星星、彩球、小木屋和雪地。')+hint('免登录，卡片归属和数量按浏览器计算。'+(cfg.demos?'树上有示例卡，选择空位即可替换。':'')))
 bind('wall',()=>wall());bind('mine',()=>wall('mine'));bind('gifts',()=>gift());bind('audio',audio)
 bind('reset',()=>{scene.reset();panel.close()});bind('pause',()=>{paused=!paused;scene.pause(paused);panel.close()})
 bind('photo',()=>{const src=scene.photo();modal('雪夜留影','<img class="full" src="'+src+'">'+hint('在微信里长按照片即可保存。')+'<a class="action" href="'+src+'" download="圣诞夜.jpg">保存纪念照片</a>')})
 bind('book',book);bind('owner',()=>isAdmin?settings():login())
}
async function compress(file){
 if(!file)return {}
 if(file.size>24*1024**2)throw Error('请选 24 MB 以内的照片')
 const src=URL.createObjectURL(file),im=new Image()
 try{im.src=src;await im.decode()}catch{throw Error('无法读取，请选择 JPG 或 PNG')}finally{URL.revokeObjectURL(src)}
 function jpg(n,q,square){
  const c=document.createElement('canvas'),w=im.width,h=im.height,m=Math.min(w,h),f=Math.min(n/Math.max(w,h),1)
  c.width=square?n:Math.max(1,w*f);c.height=square?n:Math.max(1,h*f)
  const ctx=c.getContext('2d')
  ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height)
  if(square)ctx.drawImage(im,(w-m)/2,(h-m)/2,m,m,0,0,n,n)
  else ctx.drawImage(im,0,0,c.width,c.height)
  return c.toDataURL('image/jpeg',q)
 }
 let img=jpg(1440,.84)
 if(img.length>900000)img=jpg(1024,.72)
 if(img.length>900000)img=jpg(750,.68)
 return {img,thumb:jpg(148,.68,true)}
}
function compose(old={}){
 if(cards.filter(k=>k.mine).length>=cfg.limit)return toast('本浏览器最多挂 '+cfg.limit+' 张，管理已有卡片请打开菜单')
 modal('写下祝福', '<div id="paper" class="paper"><img id="preview" alt="照片预览" hidden><textarea placeholder="给亲友写一句祝福…" id="message" maxlength="320" rows="3">'+esc(old.body)+'</textarea></div>'+
 '<input type="file" accept="image/*" id="file" hidden>'+row(button('choose','添加照片'),button('remove','移除照片'))+
 row('<label>卡片样式<select id="style">'+options(styles,old.style)+'</select></label>','<label>谁能看<select id="mode">'+options(modes,old.mode)+'</select></label>')+
 '<div id="extra"></div>'+hint('匿名发布 · 文字或照片至少选一种 · 本浏览器最多 '+cfg.limit+' 张')+button('next','选择挂卡位置',true))
 let pic=old.img?{img:old.img,thumb:old.thumb}:{}
 function update(){
  $('remove').hidden=$('preview').hidden=!pic.img
  if(pic.img)$('preview').src=pic.img
  $('paper').className='paper s'+$('style').value
 }
 function extra(){
  $('extra').innerHTML=['',hint('发布后只有树主能查看内容。'),password('pass','设一个至少 6 位的口令')+hint('请单独分享口令，树主也需口令才能打开。'),'<label>北京时间<input id="opens" type="datetime-local"></label>'][$('mode').value]
  if($('pass'))$('pass').value=old.pass||''
  if($('opens'))$('opens').value=date(old.opens||Date.now()+86400000).replace(' ','T')
 }
 update();extra();$('mode').onchange=extra;$('style').onchange=update
 bind('choose',()=>$('file').click());bind('remove',()=>{pic={};$('file').value='';update()})
 $('file').onchange=async e=>{
  const next=$('next');next.disabled=true
  try{pic=await compress(e.target.files[0]);if(next.isConnected)update()}catch(e){toast(e.message)}finally{next.disabled=false}
 }
 bind('next',()=>{
  const body=$('message').value.trim(),mode=+$('mode').value,pass=$('pass')?.value.trim(),opens=Date.parse($('opens')?.value+':00+08:00')
  if(!body&&!pic.img)throw Error('请先写下祝福或添加照片')
  if(mode===2&&pass.length<6)throw Error('口令至少 6 位')
  if(mode===3&&!(opens>Date.now()))throw Error('请选择未来的时间')
  place({body,style:+$('style').value,mode,pass,opens,...pic})
 })
}
function free(random=false){
 const available=slots.map((_,i)=>i).filter(i=>!cards.some(k=>k.slot===i))
 if(!available.length)throw Error('树上暂时没有空位')
 if(random)return available[Math.floor(Math.random()*available.length)]
 return available.sort((a,b)=>Math.cos(slots[b].a)-Math.cos(slots[a].a))[0]
}
function place(data){
 slot=free();draft=data;panel.close();scene.center(slot);render();actions();toast('点 ＋ 选位置，拖动可绕到背面')
}
async function submit(){
 if(pending)return
 $('auto').disabled=$('cancel').disabled=true
 pending=true
 const saved=draft
 try{
  const res=await api(draft.moving?'move':'add',{...draft,id:draft.moving,slot})
  draft=null;await refresh()
  const k=cards.find(k=>k.id===(res.id||saved.moving))
  if(k)scene.arrive(k)
  toast('祝福已挂好')
 }catch(e){await refresh();throw e}
 finally{pending=false;actions();render()}
}
function wall(kind='all'){
 const list=cards.filter(k=>kind==='mine'?k.mine:kind==='album'?!k.locked&&k.im:true)
 modal(kind==='mine'?'我的卡片':kind==='album'?'回忆相册':'祝福墙',hint(kind==='album'?esc(cfg.album):yr+' 年 · '+list.length+' 张祝福')+
 (!list.length?'<div class="paper">'+(kind==='album'?'公开的照片将在这里相遇。':'等你挂上第一份祝福。')+'</div>':'<div class="list">'+list.map((k,i)=>button('c'+i,(k.im?'<img src="'+k.im.src+'">':'')+esc(k.locked?modes[k.mode]:k.body||styles[k.style]))).join('')+'</div>')+button('back','返回'))
 list.forEach((k,i)=>bind('c'+i,()=>read(k,()=>wall(kind))))
 bind('back',kind==='album'?()=>gift():menu)
}
async function read(k,back=null,pass=''){
 try{
  if(k.mode===2&&!pass){
   modal('密封的信',password('pass','输入卡片口令')+button('open','拆信',true)+manage(k))
   bind('open',()=>read(k,back,$('pass').value.trim()));return
  }
  if(k.locked&&((k.mode===1&&!isAdmin)||k.mode===3)){
   modal('密封的信','<div class="paper">'+(k.mode===3?'北京时间 '+date(k.opens)+' 开启':'只有树主可以拆开。')+'</div>'+manage(k));return
  }
  ding(4)
  const data={id:k.id,pass}
  const info=k.demo?k:await api('read',data)
  const src=k.demo?k.pic!=null?await sample(k.pic):'':info.thumb?URL.createObjectURL(await api('photo',data)):''
  if(src.startsWith('blob:'))setTimeout(()=>URL.revokeObjectURL(src),300000)
  modal(k.demo?'雪夜来信 · 示例':styles[k.style],'<div class="paper s'+k.style+'">'+(src?'<img src="'+src+'" alt="祝福照片">':'')+esc(info.body)+'</div>'+hint(k.demo?'示例卡片不计入祝福合集':date(k.created)+' · '+modes[k.mode])+manage(k)+(back?button('back','返回'):''));if(back)bind('back',back)
 }catch(e){toast(e.message)}
}
function manage(k){
 if(k.demo)return ''
 queueMicrotask(()=>{
  if($('locate'))bind('locate',()=>{panel.close();scene.center(k.slot)})
  if($('move'))bind('move',()=>place({moving:k.id}))
  if($('del'))bind('del',()=>{
   modal('移除这张卡片？',hint('删除后无法恢复。')+button('yes','确认移除',true))
   bind('yes',async()=>{await api('delete',{id:k.id});panel.close();await refresh();toast('卡片已移除')})
  })
 })
 return row(button('locate','定位'),isAdmin?button('move','移动'):'',isAdmin||k.mine?button('del','删除'):'')
}
function gift(i){
 ding(5)
 if(i===undefined){
  modal('树下的礼物',button('g0','一封信')+button('g1','回忆相册')+button('g2','圣诞惊喜'))
  for(let j=0;j<3;j++)bind('g'+j,()=>gift(j))
 }else if(i===1)wall('album')
 else{
  if(i===2&&cfg.unlocked)scene.stars()
  modal(i?'圣诞惊喜':'给亲友的信','<div class="paper">'+esc(i?cfg.unlocked?cfg.surprise:'北京时间 '+yr+' 年 12 月 25 日零点拆开':cfg.letter)+'</div>'+button('other','看看其他礼物'))
  bind('other',()=>gift())
 }
}
function book(){
 const years=Array.from({length:year-2025},(_,i)=>year-i)
 modal('圣诞纪念册','<label>选择年份<select id="yr">'+years.map(y=>'<option '+(yr===y?'selected':'')+'>'+y+'</option>').join('')+'</select></label>'+hint('这一年收到了 '+cards.length+' 份祝福。只收录已公开的卡片'+(isAdmin?'和给树主的信':'')+'，口令卡和未到期的卡片不导出。')+button('look','浏览祝福墙')+button('zip','下载图文合集 ZIP',true)+hint('微信若无法下载，请用系统浏览器打开。'))
 $('yr').onchange=async()=>{yr=+$('yr').value;first=true;await refresh();book()}
 bind('look',()=>wall())
 bind('zip',async()=>{
  const {zipSync,strToU8}=await import('./zip.js')
  const archive={},notes=[]
  for(const k of cards.filter(k=>!k.locked||isAdmin&&k.mode===1)){
   const data={id:k.id},o=await api('read',data)
   const title=String(notes.length+1).padStart(2,'0')
   notes.push(title+' · '+date(k.created)+' · '+modes[k.mode]+'\n'+o.body)
   if(o.thumb)archive[title+'.jpg']=new Uint8Array(await (await api('photo',data)).arrayBuffer())
  }
  archive['wishes.txt']=strToU8('\uFEFF'+cfg.name+' '+yr+'\n\n'+notes.join('\n\n'))
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([zipSync(archive,{level:0})],{type:'application/zip'}));a.download=yr+'-Christmas.zip';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 })
}
function login(){
 if(pages){location.assign(original+'/#admin');return}
 modal('树主管理',password('key','输入私人管理密钥')+button('enter','进入管理',true))
 bind('enter',async()=>{
  adminKey=$('key').value.trim()
  try{if(await refresh(true)){sessionStorage.noelKey=adminKey;settings()}}catch(e){adminKey='';throw e}
 })
}
function settings(){
 modal('树主管理',hint(yr+' 年 · '+count+' 个参与浏览器 · '+cards.length+' 张卡片')+row(button('manage','移动或删除卡片'),button('export','导出合集'))+
 '<label>树的名字<input id="title" maxlength="22" value="'+esc(cfg.name)+'"></label><label>每个浏览器的年度上限（1–40）<input id="limit" type="number" min="1" max="40" value="'+cfg.limit+'"></label>'+
 check('demos','显示示例卡片',cfg.demos)+check('closed','暂停挂卡',cfg.closed)+
 '<label>访问密码'+password('newgate',cfg.gated?'已设置，留空不修改':'默认无需密码')+'</label>'+(cfg.gated?check('clear','取消访问密码',false):'')+
 '<h3>礼物盒</h3>'+['letter','album','surprise'].map((k,i)=>'<label>'+['给亲友的信','相册寄语','12 月 25 日的惊喜'][i]+'<textarea id="'+k+'" rows="2" maxlength="600">'+esc(cfg[k])+'</textarea></label>').join('')+
 '<label>自定义音乐（MP3，最多 8 MB）<input type="file" accept="audio/mpeg" id="song"></label>'+(cfg.music?check('resetSong','恢复内置钢琴曲',false):'')+
 button('save','保存设置',true)+button('logout','退出管理'))
 bind('manage',()=>wall());bind('export',book)
 bind('logout',async()=>{adminKey='';sessionStorage.removeItem('noelKey');isAdmin=false;panel.close();await refresh()})
 bind('save',async()=>{
  const file=$('song').files[0]
  if(file&&(file.size>8388608||!/\.mp3$/i.test(file.name)))throw Error('请选择 8 MB 以内的 MP3')
  const data={name:$('title').value,limit:$('limit').value,closed:$('closed').checked,demos:$('demos').checked,letter:$('letter').value,album:$('album').value,surprise:$('surprise').value,gate:$('newgate').value,clear:$('clear')?.checked,reset:$('resetSong')?.checked}
  await api('settings',{data});if(file)await api('song',file)
  panel.close();await refresh();toast('设置已保存')
 })
}
