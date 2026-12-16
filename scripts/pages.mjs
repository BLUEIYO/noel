import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
await mkdir('docs',{recursive:true})
const text=path=>readFile(path,'utf8')
const page=await text('app/page.tsx')
const main=page.match(/<main>[\s\S]*?<\/main>/)?.[0]?.replace(/<canvas([^>]*)\/>/,'<canvas$1></canvas>')
if(!main) throw Error('Cannot find tree markup')
const css=(await text('app/globals.css')).replace('url(/script.woff2)','url(./script.woff2)')
const files=['pine.webp','photos.webp','mini.webp','snow-sm.webp','snow.webp',
 'moments.png','fir.png','valley.png','sound.js','world.js','tree.js','zip.js',
 'zip-license.txt','font-license.txt','script.woff2','favicon.svg']
for(const file of files) await copyFile('public/'+file,'docs/'+file)
await writeFile('docs/.nojekyll','')
await writeFile('docs/index.html',`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex,nofollow,noarchive">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#07162c">
<title>我们的圣诞树</title>
<meta name="description" content="一起在雪夜的圣诞树上，挂一张照片，留一句祝福。">
<link rel="icon" href="./favicon.svg">
<link rel="preconnect" href="https://noel-snow-7mq26.peachydell28.chatgpt.site" crossorigin>
<link rel="preload" as="image" href="./pine.webp">
<link rel="preload" as="image" href="./snow-sm.webp" media="(max-width:720px)">
<link rel="preload" as="image" href="./snow.webp" media="(min-width:721px)">
<link rel="modulepreload" href="./world.js?v=3">
<link rel="modulepreload" href="./sound.js">
<style>${css}</style>
</head>
<body>${main}<script type="module" src="./tree.js"></script></body>
</html>`)

