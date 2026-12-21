# 一简 · yijian-resume

> **让 AI 只改内容，不碰版式。** 把简历写成 Markdown，剩下的一页 A4 排版、PDF 输出交给一简。

在线使用：<https://hiazhou.github.io/yijian-resume/> · 也可以把 `index.html` 下载下来双击打开，全程离线。

![一简界面预览：左侧工具栏 + A4 简历（虚构示例「王小策」）](docs/demo.png)

## 为什么做一简

用 AI 改简历，最痛的往往不是文字，而是版式：让 ChatGPT / Claude 在 Word 里改一段，缩进、分页、行距可能一起崩；项目名一长不换行、内容一多不知道超没超一页；传证件照、换模板又得重调一遍。一简把这件事拆开——**AI 只改结构化文本，版式由排版引擎负责**。

| 常见痛点 | 一简怎么做 |
|---|---|
| AI 改 Word，版式跟着崩 | 简历内容是 Markdown / JSON 纯文本，版式由引擎统一渲染；让 AI 只改文字，不动版式 |
| 项目太长不换行 / 把日期挤掉 | 要点自动换行（含手动换行），长标题按实测宽度三态布局：单行三段 → 紧凑单行 → 标题独占整行，不劈标题、不重叠 |
| 改完不知道有没有超过一页 | 实时显示 A4 溢出多少 mm，并给出一键修复入口（缩字号 / 调行距 / 缩照片） |
| 传证件照卡住 / 透明校徽变黑 | 上传即压缩；解码失败给提示、不卡死；校徽强制输出 PNG 保留透明底 |
| 照片、校徽难对齐 | 三列头部（照片左｜姓名中｜校徽右），拖动、缩放、打印位置冻结，四套主题全适配 |
| 不想把简历传到陌生网站 | 单文件 HTML 本地运行，零网络请求、无登录、无埋点；草稿只存当前浏览器 |
| 换模板要重排一次 | 四套主题（黑体 / 宋体 / 思源 / 学术）一键切换 |
| 旧简历迁移麻烦 | 内置「PDF / Word → 结构化 Markdown」提示词，AI 转完即可导入 |

## 适合谁

- 用 AI 改简历的同学：让 AI 输出 Markdown，一简负责出 PDF
- 国内求职：证件照、校徽、籍贯、政治面貌、年龄等字段直接支持
- 想「一个岗位一版、一页 A4」但不想每版重排的人

## 三分钟上手

1. 打开在线版（或下载 `index.html` 双击，Chrome / Edge）
2. 已内置一份虚构示例（王小策），可直接看效果；导入自己的 `.md` / `.json` / 本地文件夹
3. 页面内直接改内容；左侧调版式：风格、行高字号、照片校徽、文字选区
4. `Ctrl + P` → 目标打印机「另存为 PDF」→ 边距「无」→ 勾选「背景图形」

> 想让 AI 帮你改简历：把 `fixtures/valid/sample-resume.md` 的格式贴给 AI，让它只输出同样结构的 Markdown，再导回一简。

## 与上游的差异

本项目基于 [gracexygu/resume-formatter](https://github.com/gracexygu/resume-formatter)（MIT）改造，感谢上游作者的出色工作。

| 功能 | 说明 |
|---|---|
| 校徽 LOGO 上传 | 头部右上角；压缩强制输出 PNG 保留透明底；支持缩放、拖动微调、打印位置冻结 |
| 照片移至左上 | 头部三列布局：照片（左）｜姓名区（中）｜校徽（右）；四套主题全部适配 |
| 头部信息行 | 新增 `native_place`（籍贯）/ `political_status`（政治面貌）/ `age`（年龄），渲染在联系方式下方；字段全空则整行隐藏 |
| 工具界面重做 | 左侧三段式工具轨（版式 / 照片与校徽 / 文字选区）+ 中央画布 + 右侧版本栏；黑白网格 + 信号红、直角硬边与等宽数字 |
| 兼容性 | 新字段全部可选：旧 md/json 文件、旧 localStorage 草稿、旧导出 HTML 均可直接打开 |
| 稳健性 | 图片解码失败会报错而不会让上传卡住；要点保留手动换行，长标题三态表头不劈不重叠 |

## 当前能力

- 导入 Markdown、JSON 或本地简历文件夹
- Schema v2 通用板块 + 任意名称自定义板块（正文 / 列表 / 条目混排）
- 四套排版风格（黑体 / 宋体 / 思源 / 学术）与字号、行高、局部格式调整
- 证件照与校徽的上传、缩放、拖动、打印位置冻结
- 头部所有字段（含籍贯 / 政治面貌 / 年龄）页面内直接编辑
- 拖动调整实习条目顺序；拖动调整教育、实习、项目、技能和自定义板块的全局顺序
- 实时检测 A4 溢出高度，并提供排版修复入口
- 保存可独立打开的 HTML；通过桌面 Chrome / Edge 打印为 PDF
- 内置 PDF / Word 转结构化简历的提示词

## 快速开始

零 npm 依赖，Node 18+ 即可：

```bash
node scripts/build.mjs
```

构建产出三个内容一致的文件：根目录 `index.html`（GitHub Pages 入口）、`resume-formatter.html`（单文件分发版）、`dist/resume-formatter.html`。双击打开即可本地使用，全程无网络请求。

```bash
node tests/parser-validator.test.mjs   # 解析 / 校验测试
node scripts/check-release.mjs         # 发布前隐私与产物一致性检查（需 git 仓库）
```

## 简历格式

Frontmatter 头部字段（`schema_version` / `resume_name` / `name` / `phone` / `email` 为必填）：

```markdown
---
schema_version: 2
resume_name: 王小策-王者荣耀主理人
name: 王小策
headline: 王者荣耀主理人｜金铲铲之战金牌教练
location: 峡谷（北京服务器）
native_place: 召唤师峡谷
political_status: 星之守护者
age: 18
phone: 1xx-xxxx-xxxx
email: example@example.com
photo: photo.jpg
logo: demo-univ-logo.png
---

## 教育背景

### 峡谷大学
role: 电子竞技科学｜王者学位
date: 2020.09–2024.06
location: 峡谷

- GPA 5.0/5.0（最强王者段位），专业前 1%

## 技能

- **打野位**：野区规划、gank 路线设计、资源置换决策
```

完整示例见 `fixtures/valid/sample-resume.md`（全部为玩梗虚构数据，与所提及游戏官方无关）。`photo` / `logo` 填文件名时，通过「导入文件夹」打开同目录即可自动加载。

## 隐私

本工具不收集或上传任何简历信息；内容只在当前浏览器本地处理，草稿保存在浏览器 localStorage。仓库内所有示例均为虚构数据。

## 开发

```text
src/
  index.template.html    # 页面模板
  js/                    # 13 个模块，按依赖顺序在 build.mjs 中登记
  styles/                # app.css（工具界面）/ resume.css（简历四主题）/ print.css（打印）
tests/                   # node tests/parser-validator.test.mjs 直接跑
```

架构文档：`TECH_DESIGN.md`、`PRD.md`、`AGENTS.md`（源自上游项目，仍然适用）。

## License

MIT。基于上游 [gracexygu/resume-formatter](https://github.com/gracexygu/resume-formatter) 改造，保留其版权声明。
