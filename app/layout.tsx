import "./globals.css"
export const metadata={title:"我们的圣诞树",description:"一起在雪夜的圣诞树上，挂一张照片，留一句祝福。",icons:{icon:"/favicon.svg"}}
export const viewport={width:"device-width",initialScale:1,viewportFit:"cover",themeColor:"#07162c"}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="zh-CN"><body>{children}</body></html>}
