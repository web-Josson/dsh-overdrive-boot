# AI 自助安装指引（把仓库地址丢给 AI 即可）

这份文件是给 AI 看的。用户只要把仓库地址（或压缩包）发给你，你按下面步骤就能自己完成安装。

仓库地址：`https://github.com/web-Josson/dsh-overdrive-boot`

## 给 AI 的提示词（用户直接复制）

```
请从这个仓库安装 DSH 插件：https://github.com/web-Josson/dsh-overdrive-boot
（DeepSeek Harness 开机动画插件 v1.2.0）

你当前就运行在 DSH 里，按下面做：
1. 先读仓库里的 README.md / INSTALL.md / AI_INSTALL.md / package.json，确认这是 dsh-overdrive-boot v1.2.0。
2. 判断当前运行形态：桌面端（Electron）用 desktop profile，dsh web 用 web profile。
   桌面端不要用 --profile web（会装到错误 profile）。
3. 先核对当前 profile 的 package.json：是否已有 dsh-overdrive-boot；若有，报告其版本与来源，
   不要在不清楚的情况下覆盖用户配置。
4. git clone 到固定目录（例如 %USERPROFILE%\.dsh\plugins\dsh-overdrive-boot），装完不要删，
   link: 指向的源目录需要长期存在。
5. 优先使用宿主内置的 plugin_manager / 插件管理能力安装：
     dsh plugin --profile desktop add link:<clone 后的目录>
   若 desktop profile 被 CLI 拒绝（"managed exclusively by the Electron application"），
   改用宿主内置 plugin_manager，不要手改宿主管理的 profile 文件。
6. 检测是否已装 dsh-startup-screen（两者抢启动屏）。若已装，提醒我二选一。
7. 装完报告：装到哪个 profile、版本、是否需要重启桌面端 / 刷新 dsh web。
   不要删除或修改我的用户数据（配置 dsh-overdrive.json 留着）。
```

## AI 应遵循的判断

- **桌面端 profile 位置**：默认 `%USERPROFILE%\.dsh\profiles\desktop`；便携版在 `<DSH_HOME>\profiles\desktop`（`DSH_HOME` 是便携目录的 `home`）。装错位置的表现是：安装提示成功，但设置页没有「开机动画」这一项。
- **desktop profile 由 Electron 进程加锁**：安装前必须完全退出桌面端（含托盘），否则装不进去。
- **CLI 能力**：`dsh plugin --profile desktop add ...` 在部分宿主里被明确拒绝。这时不要硬来，改用宿主内置 `plugin_manager`，或在会话里让 DSH 自己装。
- **web profile**：`dsh plugin --profile web add link:<目录>`，装完重启 `dsh web` 并刷新页面。
- **冲突处理**：与 `dsh-startup-screen` 同装会都抢启动屏。本插件层级更高（2147483200），会盖住对方，但对方等于白跑。建议二选一：卸掉它，或把 `%USERPROFILE%\.dsh\dsh-startup.json` 的 `enabled` 设为 `false`。
- **零依赖**：本插件不需要 `npm install` / `pnpm install`，不要在 `node_modules` 里手动装包，也不要改 lock 文件。
- **验证**：设置页侧栏出现「开机动画」项；改任意配置后 `dsh-overdrive.json` 出现；重启生效。

## 手动命令备查

```bash
git clone https://github.com/web-Josson/dsh-overdrive-boot.git "%USERPROFILE%\.dsh\plugins\dsh-overdrive-boot"

# 桌面端（先退出桌面端，含托盘）
dsh plugin --profile desktop add link:%USERPROFILE%\.dsh\plugins\dsh-overdrive-boot

# Web
dsh plugin --profile web add link:%USERPROFILE%\.dsh\plugins\dsh-overdrive-boot

# 卸载
dsh plugin --profile desktop remove dsh-overdrive-boot
dsh plugin --profile web     remove dsh-overdrive-boot
```

详细排错见 `INSTALL.md`。
