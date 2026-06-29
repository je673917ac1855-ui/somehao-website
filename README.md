# Somehao Personal Website

简洁高级的个人网站，核心是长文阅读体验 + Decap CMS 管理后台。

**网址**：https://somehao.github.io/

## 技术栈

- 纯 HTML + CSS + JavaScript（无框架，无构建步骤）
- Decap CMS 管理后台
- GitHub Pages 托管

## 本地预览

直接在浏览器中打开 index.html 即可预览网站。

或者使用 Python 启动本地服务器：

`ash
python -m http.server 8000
`

然后访问 http://localhost:8000

## 页面结构

- index.html — 首页（头像 + 名字 + 精选分享 + 联系图标）
- share.html — 分享（文章 + 作品集合并，分类筛选 + 卡片网格）
- rticle.html — 文章阅读（Markdown 渲染、目录、进度条、书本式预览）
- bout.html — 关于我（个人介绍 + 经历时间线）
- dmin/index.html — Decap CMS 管理后台

## 内容管理

### 方式一：CMS 后台（推荐）

1. 访问 https://somehao.github.io/admin/
2. 使用 GitHub 账号登录
3. 在后台编辑文章、作品集和个人信息

### 方式二：直接编辑文件

- 文章：content/articles/ 目录下的 Markdown 文件
- 作品集：content/data/portfolio.json
- 个人信息：content/data/profile.json
- 联系方式：content/data/contact.json
- 时间线：content/data/timeline.json

## 目录结构

`
├── index.html           # 首页
├── share.html           # 分享（文章+作品集）
├── article.html         # 文章阅读
├── about.html           # 关于我
├── admin/               # Decap CMS 管理后台
├── css/                 # 样式文件
├── js/                  # JavaScript 文件
├── content/             # 内容文件
│   ├── articles/        # 文章 Markdown 文件
│   ├── portfolio/       # 作品集文件
│   ├── data/            # JSON 数据文件
│   └── assets/images/   # 图片资源
└── assets/              # 静态资源
`

## 部署

推送到 GitHub 仓库的 main 分支，GitHub Pages 会自动部署。

## License

MIT