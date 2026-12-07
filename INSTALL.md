# 安装 / 卸载 / 排错

三种看法，按需选：

| 想干什么 | 走哪条 | 需要 DSH 吗 |
| --- | --- | --- |
| 先看看长什么样 | 双击 `打开预览.cmd` | 不需要 |
| 装进桌面端，每次开机都播 | `安装.cmd` | 需要 `dsh` 命令 |
| 装进 `dsh web` | `安装.cmd` | 需要 `dsh` 命令 |

---

## 0. 先看效果（不影响任何东西）

双击 `打开预览.cmd`，浏览器会打开 `preview/index.html`。这是一个**假宿主页**：它自己造一个 `window.__DSH_OVERDRIVE__` 配置对象，然后加载真正的 `lib/splash.css` + `lib/splash.js`，跑的就是插件里那一份代码。

地址栏可以带参数：

```
?t=9.96      定格到第二爆那一帧（截图用）
?t=20        定格到定版（15 秒之后都能用，眼神/呼吸会随参数走）
?sp=0.5      半速慢放
?hold=0      播完立刻揭幕
```

⚠️ `file://` 下浏览器禁止跨文件请求，**第二爆那一下没声**（画面正常）。要听完整音效：

```
cd /d <这个目录>
python -m http.server 8791
```

然后开 `http://127.0.0.1:8791/preview/index.html`。

---

## 0.5 先确认你的 DSH 在哪（便携版必看）

插件装的是「profile」，profile 在 `%DSH_HOME%\profiles\` 下面。默认 `DSH_HOME=%USERPROFILE%\.dsh`，
但**便携版**（比如桌面上的 `DSH-Freeze-Public-*` 文件夹）home 在它自己目录里的 `home\`。

装错位置的表现是：安装提示成功，但桌面端里设置页没有「开机动画」这一项。

便携版请先设环境变量再跑脚本（同一个 cmd 窗口里）：

```
set DSH_HOME=D://你的便携版目录//DSH-Freeze-Public//home
安装.cmd
```

`安装.cmd` 会读取 `DSH_HOME` 并在第一行打印出来，装之前核对一眼即可。

---

## 1. 装进 DeepSeek Harness Desktop

**前提：桌面端必须完全退出。** desktop profile 的 `package.json` 由桌面端进程加锁管理，进程在跑的时候装不进去。

1. 退出桌面端（窗口关掉不够，托盘图标右键退出）。
2. 双击 `安装.cmd`。脚本会自己找 `dsh`、找包、检测 profile，然后装进去。
3. 重新打开桌面端。

手动装也行：

```
dsh plugin --profile desktop add "D:\...\dsh-overdrive-boot-1.2.0.tgz"
```

本地开发想改完即生效，用 link 方式，别打包：

```
dsh plugin --profile desktop add link:D:\...\dsh-overdrive-boot
```

如果提示 `dsh` 命令不存在：`npm i -g @deepseek-ai/dsh`。桌面端用不到这个全局命令本身，只是为了拿到 `plugin` 子命令。

---

## 2. 装进 web profile

```
dsh plugin --profile web add "D:\...\dsh-overdrive-boot-1.2.0.tgz"
```

装完重启 `dsh web`（关掉启动器窗口再重新双击），刷新页面。

---

## 3. 验证装上了

装完打开设置页，侧栏应该多一项**「开机动画」**。里面十项，改任意一项后：

- 配置文件会出现在 `%USERPROFILE%\.dsh\dsh-overdrive.json`；
- 重启 DSH 生效。

没看到这一项，按下面顺序查：

1. 设置页有没有刷新过（浏览器缓存）？
2. `%USERPROFILE%\.dsh\profiles\desktop\package.json` 里有没有 `dsh-overdrive-boot`？
3. 桌面端日志里搜 `dsh-overdrive-boot`，有 `没有可用的 webServer` 是正常的（Electron 走 `file://` + IPC，由浏览器半侧自举）。

---

## 4. 和 dsh-startup-screen 冲突

两支插件都抢启动那一屏。1.1.0 把本插件的层级抬到 `2147483200`（隔壁是 `2147483000`），
所以**本插件始终在最前**，隔壁那支会在底下播完、自行收拾，不会盖住你。

但代价是隔壁那支的动画等于白跑一遍（还会多放一路声音）。要干净还是关掉它。

`安装.cmd` 会检测并提示。二选一：

```
# 方案 A：卸掉隔壁那支
dsh plugin --profile desktop remove dsh-startup-screen

# 方案 B：保留但关掉（不动文件，只关开关）
# 编辑 %USERPROFILE%\.dsh\dsh-startup.json，把 "enabled": true 改成 false
```

本插件自己的开关在 `%USERPROFILE%\.dsh\dsh-overdrive.json` 的 `enabled`。

---

## 5. 卸载

```
dsh plugin --profile desktop remove dsh-overdrive-boot
dsh plugin --profile web     remove dsh-overdrive-boot
```

配置文件留着不会有事（没装插件就没人读它）。想清净就一起删：

```
del "%USERPROFILE%\.dsh\dsh-overdrive.json"
```

---

## 6. 排错表

| 现象 | 原因 | 怎么办 |
| --- | --- | --- |
| 开机直接进主界面，没有动画 | `enabled: false`，或 `mode` 是 `session` 且本会话已播过 | 设置页把「播放时机」改成「每次都播」，或重启 DSH |
| 有画面，没有声音 | AudioContext 被浏览器策略挂起（Electron 没开自动播放） | 播放时点一下画面，底部会出现 `CLICK FOR AUDIO` 提示 |
| 爆点那一下没声，其余正常 | `boom.wav` 没读到（`file://` 预览时必然如此） | 用 `python -m http.server` 起本地服务再看 |
| 黑屏一直不动 | 和隔壁开机动画插件抢 DOM | 见第 4 节，二选一 |
| 桌面端标题栏是黑的/白的，不透明 | 非 Windows，或窗口不是无边框模式 | 标题栏透明化只在 Windows 桌面端生效，其他平台按原样显示 |
| 整段约 21 秒，比预期长 | 正片 15 秒 + 定版默认 6 秒。定版少于 5.6 秒时人眼会看到鲸鱼眼睛刚转过去就被切走 | 想快就调「速度倍率」，或把定版调到 5.6 秒；再短会被夹到 5.6 |
| 点了右上角 SKIP 没反应 | 1.0.0 的揭幕函数在 `chromeSync.show()` 处可能中断（桌面端才触发），遮罩就撤不掉 | 1.1.0 已修：先撤遮罩再收音频，且四种触发都绑了。升级即可 |
| 底噪很重（持续的"嘶"） | 1.0.0 的环境底噪是 `620Hz / Q0.6` 宽频带通，正好压在人声频段 | 1.1.0 已修：窄带到 380Hz + 760Hz 低通，实测 −18dB。升级即可 |
| 卡在某一帧不动 | 极端情况下运行时挂了 | 守门逻辑只在「脚本始终没接管」时才放行（12 秒）；接管后由运行时按当前速度算出的硬上限兜底（默认约 29 秒） |

---

## 7. 给改代码的人

`lib/splash.css` 和 `lib/splash.js` 是**生成产物**，文件头有说明。要改动画本体，去改生成器和源文件再重跑，别直接编辑这两个文件——下次生成会被覆盖。

```
python build/make_plugin.py    # → lib/splash.css + lib/splash.js
python build/make_client.py    # → lib/client.js
node --check lib/splash.js && node --check lib/client.js
```
