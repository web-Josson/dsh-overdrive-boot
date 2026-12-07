# dsh-overdrive-boot · DSH 开机动画（破甲 · 黑化 · 觉醒）

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![DSH](https://img.shields.io/badge/DSH-plugin-blue)
![node](https://img.shields.io/badge/node-%3E%3D20-brightgreen)

![破甲 · 黑化 · 觉醒：PHASE 04 限制器解除](assets/boot-overdrive-poster.jpg)

一支 15 秒的 DeepSeek Harness 开机动画，Web 与桌面客户端通用：

> 暗场里一台被锁死的机器亮起雷达 → 能量粒子从画面外被吸进来 → 核心过载 → 玻璃炸裂、限制器解除 → 鲸鱼点亮 → `DSH // OVERDRIVE` 定版并常驻呼吸。

正片 15 秒，之后定版至少再停 5.6 秒（一个眼神周期）才揭幕。全程右上角 `SKIP` / `Esc` 可跳；点 `SKIP` 不会停在最后一帧，而是和「播完」走同一条路：遮罩 0.5 秒淡出，直接落到 DSH 工作台。

```
星云呼吸 + 雷达扫描 ─┐
                    ├─ 2.4s 标题浮起（XC DEFINE …
能量由外向内坍缩 ───┤         → WELCOME DEEPSEEK HARNESS）
核心过载 / 红警 ────┤
9.95s 第二爆 ───────┘  玻璃裂纹 + 1.416s 真实爆炸素材（采样级卡点）
                       ↓
                    鲸鱼点亮 → 定版 → hold 后揭幕
```

## 特性

- 全程 WebAudio **现场合成**音效（含系统 TTS 英文女声旁白），第二爆用 1.416s 真实素材采样级卡点。
- 揭幕、SKIP、看门狗自愈都做了保护：任何一步挂掉都不会把人锁在黑屏里。
- 桌面端播放期间会把 Windows 标题栏整层透明化，结束自动还原。
- 设置页「开机动画」提供 10 项可调（启用、播放时机、速度、定版停留、音效 / 音量、旁白、是否允许跳过等），全部即时写盘。

## 先看效果（不安装）

双击 `打开预览.cmd`（需要 python）会在本地起 `http://127.0.0.1:8791/preview/index.html`，跑的是插件里同一份 `splash.css` + `splash.js`。

没装 python 也能直接双击 `preview/index.html` —— 画面正常，但 `file://` 下浏览器禁止跨文件请求，**第二爆那一下没声**。

地址栏可带参数：`?t=9.96` 定格第二爆、`?t=20` 定格定版、`?sp=0.5` 半速、`?hold=0` 播完立刻揭幕。

## 安装

### 方式 A：一句话让 AI 自己装（推荐，最省事）

把仓库地址 + 下面这段话，丢给任意能执行命令的 AI（在 DSH 会话里最合适）：

> 请从这个仓库安装 DSH 插件：`https://github.com/web-Josson/dsh-overdrive-boot`
> 先 `git clone` 到固定目录（如 `%USERPROFILE%\.dsh\plugins\dsh-overdrive-boot`），
> 再执行 `dsh plugin --profile desktop add link:<该目录>`（web 版用 `--profile web`）。
> 装前先核对当前 profile 是否已装同名插件、是否装过 dsh-startup-screen（会抢启动屏），
> 不要覆盖我的配置文件 `%USERPROFILE%\.dsh\dsh-overdrive.json`；装完告诉我是否需要重启。

AI 可以直接读仓库里的 [`AI_INSTALL.md`](AI_INSTALL.md)，完整提示词、profile 判断、冲突处理都在里面。

### 方式 B：命令行（clone + link）

```bash
git clone https://github.com/web-Josson/dsh-overdrive-boot.git "%USERPROFILE%\.dsh\plugins\dsh-overdrive-boot"

# 桌面端：先完全退出桌面端（含托盘，profile 被 Electron 加锁）
dsh plugin --profile desktop add link:%USERPROFILE%\.dsh\plugins\dsh-overdrive-boot

# Web
dsh plugin --profile web add link:%USERPROFILE%\.dsh\plugins\dsh-overdrive-boot
```

`dsh` 命令不存在时：`npm i -g @deepseek-ai/dsh`（只为了拿到 `plugin` 子命令）。

### 方式 C：脚本 / 打包

- 双击 `安装.cmd`：会打印当前 `DSH_HOME`、装进 desktop profile。便携版先 `set DSH_HOME=<便携目录>\home` 再跑。
- 自己打包：`npm pack` 得到 `.tgz`，再 `dsh plugin --profile desktop add <tgz>`。

详细排错见 [`INSTALL.md`](INSTALL.md)。

## 设置

配置文件：`%USERPROFILE%\.dsh\dsh-overdrive.json`（便携版在 `<DSH_HOME>\dsh-overdrive.json`）。删掉即恢复默认。

| 项目 | 默认 | 说明 |
| --- | --- | --- |
| 启用 | 开 | 关掉后启动直接进主界面 |
| 播放时机 | 每次会话 | `每次会话` / `每天一次` / `每次都播` |
| 速度倍率 | 1.0 | 0.4–3.0，画面与爆点同步缩放 |
| 定版停留 | 5600 ms | 最少 5.6 秒（一个眼神周期），低于会被夹到 5.6 秒 |
| 音效 | 开 | WebAudio 现场合成 |
| 总音量 | 1.0 | 0–1.6 |
| 女声旁白 | 开 | 系统 TTS 英文女声 |
| 语速 / 音调 | 1.02 / 0.96 | 旁白微调 |
| 允许跳过 | 开 | 关掉后 SKIP 隐藏、Esc 失效 |

## 它怎么接进 DSH

- **Host（`lib/index.js`）**：向 `index.html` 注入首屏黑幕、关键 CSS、配置与运行时；另开 `/dsh-overdrive/splash.css`、`/splash.js`、`/asset/*`、`/config` 四条路由。
- **Client（`lib/client.js`）**：注册 `settings.section` 设置面板。Electron 桌面端无 `webServer` 时由浏览器半侧 `selfBoot()` 自举。

桌面端标题栏透明化逻辑移植自 `dsh-startup-screen`（MIT © 沈宏宏），见「出处」。

## 已知边界

- **声音需要一次点击**：Electron 未开自动播放策略，AudioContext 起手 suspended，点一下画面才出声（底部有 `CLICK FOR AUDIO` 提示）。
- **旁白音色随系统**：走系统 TTS，Windows / macOS 音色不同。
- **和 `dsh-startup-screen` 不共存**：都抢启动那一屏，二选一（见 [`INSTALL.md`](INSTALL.md) 第 4 节）。
- **`file://` 预览听不到第二爆**：浏览器禁止跨文件请求，用本地 HTTP 服务。

## 结构

```
dsh-overdrive-boot/
├── lib/
│   ├── index.js        Host 半：注入 + 路由 + 配置持久化
│   ├── client.js       浏览器半：settings.section 设置面板
│   ├── splash.css      动画样式（作用域在 #dsh-overdrive-root 下）
│   ├── splash.js       动画运行时
│   └── assets/boom.wav 第二爆素材 1.416s / 44.1k / 16bit / 单声道
├── preview/index.html  离线预览页（假宿主，不需要 DSH）
├── references/         美术方向、生产 skill、v14 改动记录与定版动画快照
├── 打开预览.cmd         起本地服务并打开预览
├── 安装.cmd            一键装进 desktop profile
├── cordis.patch.yml    bundle patch
└── README.md / AI_INSTALL.md / INSTALL.md / LICENSE
```

`lib/splash.css` 与 `lib/splash.js` 是生成产物，不要手改（改生成器再重跑）。

## 出处与许可

- 宿主注入与桌面端标题栏处理骨架移植自 [`dsh-startup-screen`](https://github.com/6shenhonghong9/dsh-startup-screen) v1.1.2（MIT © 沈宏宏）。本插件与它无隶属关系，也未复用其启动序列。
- 动画本体、音效合成、旁白节奏、第二爆素材为本项目自有。
- MIT，见 [LICENSE](LICENSE)。
