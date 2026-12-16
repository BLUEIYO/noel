# 我们的圣诞树

在微信中分享网站根地址或 public/share.png。默认匿名、每个浏览器每年 3 张、共 40 个挂点。公开链接可转发，发布的照片会被看到。匿名设备标识保存在 localStorage，清理数据会失去卡片归属。配置访问密码后请单独分享。管理密钥保存在站点目录外，勿上传。树主菜单可暂停留言、改变限额、隐藏示例、管理礼物与音乐、移除或移动卡片。

## 本地
使用 Node 24，npm ci，设置 .dev.vars 中 TREE_HASH 为管理密钥的 SHA-256 十六进制摘要。npm run build 后使用 wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_tree.sql 初始化空库。npm run dev 启动。运行时依赖 D1 DB 与 R2 BUCKET。若变更域名，请更新分享二维码。

## 实现
world.js 以透视投影和深度排序绘制空间中的松枝、挂点、灯串和礼物，背景为环绕拼接雪山图。tree.js 管理操作界面与 6.5 秒刷新。sound.js 提供合成音效。照片经前端压缩去除元数据，公开内容仅在祝福墙展示，口令卡与未解锁定时卡不导出。卡片权限由服务器限制，并非端到端加密。仅面向小型亲友圈使用。年度按北京时间，跨年可回顾旧卡片，礼物和音乐设置全站共享。


## GitHub Pages
访问 https://blueiyo.github.io/noel/ 。Pages 从 main 分支的 /docs 发布，修改前端后使用 node scripts/pages.mjs 重新生成。docs/share.png 指向上述网址。交互数据仍保存在原站的 D1 和 R2，跨域访问只对 https://blueiyo.github.io 的访客接口开放。树主管理使用原站。不同域名有独立的浏览器身份。迁移时应同步更新站点地址、允许的来源和二维码。
