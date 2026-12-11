# 个人作品集网站

陈鹏羽 · 跨境电商运营 / 阿里国际站运营

一个单页静态作品集，纯 HTML + CSS + 原生 JS，无任何第三方依赖或 CDN，可直接部署到 GitHub Pages。

**线上地址：https://resume.krischen.icu**

## 文件结构

```
.
├── index.html                    页面结构
├── styles.css                    样式（含深色模式、响应式、动画、纸纹、打印「打样单」）
├── script.js                     交互（导航、淡入、汉堡菜单、灯箱展开、卡片堆、打样画布、打印入口）
├── CNAME                         自定义域名（GitHub Pages 必需，勿删）
├── assets/
│   ├── cert-alibaba.jpg          阿里国际站操盘官认证（大图，灯箱用）
│   ├── cert-alibaba-thumb.jpg    认证缩略图
│   ├── qr.png                    二维码
│   └── video/
│       ├── work.mp4              短视频《十六字令·其三》（720p，2.5MB，faststart）
│       ├── poster.jpg            上条视频的封面
│       ├── airshow.mp4           短视频《1000 帧》（720p/30fps，3′27″，约 28MB，faststart）
│       └── airshow-poster.jpg    上条视频的封面
├── make_qr.py                    生成简历用的二维码
└── _server.py                    本地预览服务器（本地调试用，不需要上传）
```

## 素材规格说明

**视频** `assets/video/work.mp4`：720×1280 竖屏，H.264 High + AAC，27.8 秒，2.55MB，已启用 `faststart`（moov 在文件头，可边下边播）。

原始文件 1080×1920 / 11.4MB，压缩命令：

```bash
ffmpeg -i 原始.mp4 -vf "scale=720:-2" -c:v libx264 -crf 26 -preset slow \
  -movflags +faststart -c:a aac -b:a 96k assets/video/work.mp4
```

**《1000 帧》**：原片 1080×1920 / 60fps / 575MB，压缩命令：

```bash
ffmpeg -i 原始.mp4 -vf "scale=720:-2:flags=lanczos,fps=30" -c:v libx264 -crf 23 -preset slow \
  -maxrate 2400k -bufsize 4800k -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 128k assets/video/airshow.mp4
```

网页上用 `preload="none"`，点播放前不下载视频，只加载封面。

**证书图**：原图 3407×2400，网页版缩到 1600px 宽（229KB），缩略图 900px 宽（81KB）。

## 本地预览

```bash
# 方法一：Python 内置服务器（推荐）
python -m http.server 8899
# 然后浏览器打开 http://127.0.0.1:8899/

# 方法二：直接双击 index.html
```

## 部署到 GitHub Pages

1. 在 GitHub 新建一个 **Public** 仓库，例如 `portfolio`
2. 在本地执行：

```bash
git init
git add .
git commit -m "init: portfolio site"
git branch -M main
git remote add origin https://github.com/<你的用户名>/portfolio.git
git push -u origin main
```

3. 仓库页面 → **Settings** → 左侧 **Pages**
4. **Source** 选 `Deploy from a branch`，**Branch** 选 `main`，目录选 `/ (root)`，点 **Save**
5. 等待 1–2 分钟，访问 `https://<你的用户名>.github.io/portfolio/`

## 更新内容

改完文件后：

```bash
git add .
git commit -m "update: 修改说明"
git push
```

GitHub Pages 会自动重新部署，约 1 分钟后生效。若没变化，按 `Ctrl + F5` 强制刷新缓存。

## 生成二维码

简历上的二维码指向部署后的网址：

```bash
python make_qr.py https://<你的用户名>.github.io/portfolio/
```

会生成：

- `assets/qr.png` —— 干净版，直接插入简历
- `assets/qr_preview.png` —— 带白边的预览版，确认能不能扫

## 注意事项

- 仓库必须是 **Public**，免费版 GitHub Pages 不支持私有仓库
- 页面里所有资源都是本地相对路径，不依赖外部网络
- 网站只公开邮箱一种联系方式；简历 PDF 含电话、住址与证件照，不放进仓库
- 证书图中的证书编号已遮盖，替换证书图时注意同样处理
