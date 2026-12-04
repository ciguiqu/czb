# 智媒工坊：面向校园的多模态融媒体智能助手

面向校园场景的多模态融媒体创作平台，集成 AI 文案生成、语音交互、AI 配音、文生图、作品管理等功能，帮助学生高效完成校园内容创作。

## 功能特性

- **AI 对话**：通义千问流式对话（SSE），多轮上下文，支持天气查询与地域智能补全
- **校园文案模板**：公众号推文 / 短视频脚本 / 活动海报文案 / 校园新闻稿 / 社团招新，5 种模板一键生成
- **语音输入**：浏览器麦克风录音，百度 ASR 实时转写，不预设时长
- **语音转写**：上传音频文件自动转文字，支持 TXT / Word 导出
- **AI 配音**：百度 TTS 文字转语音，6 种音色，在线播放下载
- **文生图**：通义万相根据描述生成配图，支持正/负面提示词、多尺寸
- **作品库**：自动保存生成的文案 / 图片 / 转写 / 配音，支持收藏、删除、下载
- **用户系统**：邮箱验证码注册 / 登录 / 找回密码，JWT 会话，个人主页
- **深浅色主题**：自动跟随系统或手动切换

## 技术架构

整体分为三层：用户界面层、应用逻辑层、外部服务层。
**① 用户界面层**：基于 Next.js App Router 与 React 19 构建，Tailwind CSS 负责样式，Zustand 管理全局状态（登录、聊天、应用设置），所有交互通过浏览器完成，无原生 App 依赖。

**② 应用逻辑层**：Next.js Route Handlers 作为后端，处理业务逻辑——通义千问流式对话、地域补全、ASR/TTS 调度、JWT 会话管理、邮件验证码；数据持久化使用 Node.js 内置 `node:sqlite`，零原生编译，轻量易部署。

**③ 外部服务层**：调用第三方 API 完成核心 AI 能力——通义千问大模型、通义万相文生图、百度语音识别与合成、高德天气与地理编码、QQ 邮箱 SMTP 发邮件，ngrok 提供公网穿透。

## 快速开始

### 环境要求

- Node.js 22+
- npm

### 安装
#下载传智杯文件夹下的node-v24.21.0-x64安装包，一步步next（更换一下安装位置就可以）
```bash
npm install
```


### 环境变量

```bash
# 2.将传智杯文件夹中的.env.example文件移动到项目同一目录下，复制环境变量并填入密钥
cp .env.example .env
```
#环境变量填入
```
DASHSCOPE_API_KEY=        # 阿里云百炼
BAIDU_APP_ID=             # 百度 AI
BAIDU_API_KEY=
BAIDU_SECRET_KEY=
AMAP_WEATHER_KEY=         # 高德地图
SENDER_EMAIL=             # QQ 邮箱 SMTP
SENDER_AUTH_CODE=
JWT_SECRET=
```


### 本地运行

```bash
npm run dev
# 访问 http://localhost:3000
```

### 网页运行（含 ngrok）
#解压传智杯文件夹中的 ngrok 压缩包，并将解压后的ngrok.exe文件放在D:\ngrok\目录下并添加到系统环境变量中。
```bash
npm run public
#访问网址(示例)：https://elenora-unfatigued-rae.ngrok-free.dev以终端显示的🌐 公网（任意设备）：一行为准
```

自动清理 3000 端口 → 启动 Next.js → 启动 ngrok → 打印公网地址，按 Ctrl+C 停止。

## 注意事项

- 密钥全部存于服务端 `.env`，不进入前端 bundle。
- 浏览器麦克风 / 摄像头需要 HTTPS 或 localhost 环境，局域网 HTTP 下不可用。
- SQLite 数据文件在 `data/` 目录，首次启动自动建表。

## 团队信息

组长：张赵亮负责 后端 API、核心功能、数据库设计、部署上线 
组员：雷佳雨负责 UI 美化、文档撰写、测试用例、答辩 PPT 

比赛：传智杯 AI WEB 网页开发挑战赛

## License

MIT
