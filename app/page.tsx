"use client"
import {useEffect} from "react"
export default function Page(){
 useEffect(()=>{if(!document.getElementById("boot")){const s=document.createElement("script");s.id="boot";s.src="/tree.js?v=3";s.type="module";document.body.appendChild(s)}},[])
 return <main>
<canvas id="scene" aria-label="雪夜圣诞树，拖动环绕，双指缩放，轻触卡片查看祝福" />
<header><div>Merry Christmas</div><strong id="name">我们的圣诞树</strong></header>
<nav id="nav"></nav><footer id="bar"></footer>
<dialog id="panel"></dialog><aside role="status" id="notice"></aside>
</main>}

