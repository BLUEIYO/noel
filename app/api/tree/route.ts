import {env} from 'cloudflare:workers'
export const dynamic="force-dynamic"
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}})
const bad=(error:string)=>reply({error},400)
async function hash(s:string){
 const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))
 return Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('')
}
const txt=(v:unknown,n:number)=>typeof v==='string'?v.trim().slice(0,n):''
const nowYear=()=>new Date(Date.now()+28800000).getUTCFullYear()
const defaults={name:'我们的圣诞树',limit:3,closed:false,demos:true,letter:'谢谢你来。愿我们年年都有机会坐在一起，聊聊这一年，等第一场雪。',album:'那些一起走过的日子，都在发光。',surprise:'圣诞快乐！愿你心里惦记的事，都如愿以偿。',music:'',gate:''}
const media=(r:R2ObjectBody,mime:string)=>new Response(r.body,{headers:{'Content-Type':mime,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
export async function GET(req:Request){
 const id=new URL(req.url).searchParams.get('song')
 if(!id||!/^[0-9a-f-]{36}$/.test(id))return new Response(null,{status:404})
 const r=await env.BUCKET.get('music/'+id)
 return r?media(r,'audio/mpeg'):new Response(null,{status:404})
}
// Only the published GitHub Pages origin can access the guest API cross-origin.
const pagesOrigin='https://blueiyo.github.io'
export async function POST(req:Request){
 const pages=req.headers.get('Origin')===pagesOrigin
 if(pages&&req.headers.has('x-tree'))return bad('请在原站管理')
 const response=await handlePost(req,pages)
 if(pages){
  response.headers.set('Access-Control-Allow-Origin',pagesOrigin)
  response.headers.append('Vary','Origin')
 }
 return response
}
async function handlePost(req:Request,pages:boolean){
 const {DB,BUCKET,TREE_HASH}=env
 const sql=(s:string,...args:any[])=>DB.prepare(s).bind(...args)
 const admin=!!TREE_HASH&&await hash(req.headers.get('x-tree')||'')===TREE_HASH
 const type=req.headers.get('content-type')||''
 if(Number(req.headers.get('content-length'))> (admin?8500000:1050000))return bad('文件过大')
 const cfg={...defaults,...JSON.parse((await DB.prepare("SELECT data FROM settings WHERE id=1").first<string>('data'))||'{}')}
 const save=()=>sql('INSERT OR REPLACE INTO settings(id,data) VALUES(1,?)',JSON.stringify(cfg)).run()
 if(admin&&type==='audio/mpeg'){
  const bytes=await req.arrayBuffer()
  if(bytes.byteLength>8388608)return bad('音乐不能超过 8 MB')
  const prev=cfg.music
  cfg.music=crypto.randomUUID()
  await BUCKET.put('music/'+cfg.music,bytes);await save()
  if(prev)await BUCKET.delete('music/'+prev)
  return reply({ok:true})
 }
 if(!type.startsWith('application/json')&&!(pages&&type.startsWith('text/plain')))return bad('请求格式错误')
 const b=await req.json() as any
 if(typeof b?.device!=='string'||!/^[a-f0-9-]{36}$/.test(b.device))return bad('设备标识无效')
 const who=await hash(b.device),op=b.op,now=Date.now(),year=nowYear()
 const yr=Number.isInteger(b.yr)&&b.yr>=2026&&b.yr<=year?b.yr:year
 const pass=txt(b.pass,80)
 if(op==='admin'&&!admin)return bad('管理密钥不正确')
 if(!admin&&cfg.gate&&await hash(txt(b.gate,80))!==cfg.gate)return reply({locked:true})
 if(op==='settings'&&admin){
  const p=b.data
  cfg.name=txt(p.name,22)||defaults.name
  cfg.limit=Math.max(1,Math.min(40,Math.floor(Number(p.limit))||3))
  cfg.closed=!!p.closed;cfg.demos=!!p.demos
  for(const k of ['letter','album','surprise'] as const)cfg[k]=txt(p[k],600)||defaults[k]
  if(p.clear)cfg.gate=''
  else if(txt(p.gate,80))cfg.gate=await hash(txt(p.gate,80))
  if(p.reset&&cfg.music){await BUCKET.delete('music/'+cfg.music);cfg.music=''}
  await save();return reply({ok:true})
 }
 if(op==='list'||op==='admin'){
  // Return previews only for newly visible public cards, never for sealed cards.
  const known=Array.isArray(b.known)?b.known.slice(0,40).filter((s:unknown)=>typeof s==='string'&&s.length===36):[]
  const cards=(await sql(`SELECT id,slot,created,author,style,mode,opens,
    CASE WHEN (mode=0 OR (mode=3 AND opens<=?)) AND id NOT IN (SELECT value FROM json_each(?))
      THEN json_object('body',body,'thumb',thumb) END AS preview
    FROM cards WHERE yr=? ORDER BY created`,now,JSON.stringify(known),yr).all<any>()).results
  const {gate,surprise,...safe}=cfg
  const unlocked=now>=Date.UTC(yr,11,24,16)
  return reply({admin,year,yr,...(admin?{count:new Set(cards.map(x=>x.author)).size}:{}),cfg:{...safe,gated:!!gate,surprise:admin||unlocked?surprise:'',unlocked},
   cards:cards.map(({author,preview,...c})=>({...c,...(preview?JSON.parse(preview):{}),mine:who===author,locked:c.mode===3?c.opens>now:c.mode!==0}))})
 }
 const slot=b.slot
 const valid=Number.isInteger(slot)&&slot>=0&&slot<40
 if(op==='add'){
  if(cfg.closed||yr!==year)return bad('本年度暂不接收新卡片')
  const body=txt(b.body,320),img=txt(b.img,920000),thumb=txt(b.thumb,40000)
  if(!valid||![0,1,2,3,4,5].includes(b.style)||![0,1,2,3].includes(b.mode))return bad('请选择卡片和挂点')
  if(!body&&!img)return bad('写下祝福或选择照片')
  if(img&&(![img,thumb].every(x=>/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(x))||b.img.length>920000))return bad('请换一张较小的照片')
  if(b.mode===2&&pass.length<6)return bad('请设置至少 6 位口令')
  if(b.mode===3&&(!Number.isSafeInteger(b.opens)||b.opens<=now))return bad('请选择未来的时间')
  const id=crypto.randomUUID()
  if(img)await BUCKET.put('photos/'+id,Uint8Array.from(atob(img.split(',')[1]),c=>c.charCodeAt(0)))
  const res=await sql('INSERT OR IGNORE INTO cards(id,yr,slot,author,created,style,mode,secret,opens,body,thumb) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM cards WHERE yr=? AND author=?) < ?',id,yr,slot,who,now,b.style,b.mode,b.mode===2?await hash(id+pass):'',b.mode===3?b.opens:0,body,img?thumb:'',yr,who,cfg.limit).run()
  if(!res.meta.changes){
   if(img)await BUCKET.delete('photos/'+id)
   return bad('该挂点已被选走，或本设备已达到上限')
  }
  return reply({id})
 }
 if(typeof b.id!=='string')return bad('缺少卡片')
 const c=await sql('SELECT * FROM cards WHERE id=?',b.id).first<any>()
 if(!c)return bad('这张卡片已移除')
 if(op==='delete'&&(admin||c.author===who)){
  await sql('DELETE FROM cards WHERE id=?',b.id).run()
  if(c.thumb)await BUCKET.delete('photos/'+c.id)
  return reply({ok:true})
 }
 if(op==='move'&&admin&&valid){
  const r=await sql('UPDATE OR IGNORE cards SET slot=? WHERE id=?',slot,c.id).run()
  return r.meta.changes?reply({ok:true}):bad('该位置已有人使用')
 }
 if(c.mode===1&&!admin)return bad('这封信仅树主可读')
 if(c.mode===3&&now<c.opens)return bad('还没到拆信时间')
 if(c.mode===2){
  if(c.retry>now)return bad('请一分钟后再试')
  if(await hash(c.id+pass)!==c.secret){
   await sql('UPDATE cards SET failures=failures+1,retry=CASE WHEN (failures+1)%6=0 THEN ? ELSE retry END WHERE id=?',now+60000,c.id).run()
   return bad('口令不对')
  }
 }
 if(op==='photo'&&c.thumb){
  const r=await BUCKET.get('photos/'+c.id)
  return r?media(r,'image/jpeg'):bad('未找到图片')
 }
 return reply({body:c.body,thumb:c.thumb})
}
