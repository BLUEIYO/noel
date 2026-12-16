import "./globals.css"
export const metadata={title:"我们的圣诞树",description:"一起在雪夜的圣诞树上，挂一张照片，留一句祝福。",icons:{icon:"/favicon.svg"}}
export const viewport={width:"device-width",initialScale:1,viewportFit:"cover",themeColor:"#07162c"}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="zh-CN"><head>
<meta name="robots" content="noindex,nofollow,noarchive"/>
<link rel="preload" as="image" href="/pine.webp" fetchPriority="high"/>
<link rel="preload" as="image" href="/snow-sm.webp" media="(max-width: 720px)" fetchPriority="high"/>
<link rel="preload" as="image" href="/snow.webp" media="(min-width: 721px)" fetchPriority="high"/>
<link rel="modulepreload" href="/tree.js?v=3"/>
<link rel="modulepreload" href="/world.js?v=3"/>
<link rel="modulepreload" href="/sound.js"/>
</head><body>{children}</body></html>}
