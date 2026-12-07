/* ============================================================================
 * dsh-overdrive-boot — Host 半侧
 * ----------------------------------------------------------------------------
 * 把「破甲 · 黑化 · 觉醒」那支 15 秒开机动画挂成 DSH 的启动界面。
 *
 * 干四件事：
 *   1) 在 index.html 里注入启动界面：首屏兜底黑幕 + 关键 CSS + 配置 + 运行时
 *   2) 提供 /dsh-overdrive/splash.css · splash.js · asset/* · config 四条路由
 *   3) 把配置持久化到 $DSH_HOME/dsh-overdrive.json（设置页经 /config 读写）
 *   4) 与 dsh-startup-screen 之类同类插件共存时不抢 DOM（独立 root id / 独立标记）
 *
 * 代码骨架沿用 dsh-startup-screen（MIT © 沈宏宏）里已经跑通的注入与兜底逻辑：
 * 首屏黑幕、自愈放行、配置接口、路由白名单 —— 这些坑别人已经踩过了，不重踩。
 * ========================================================================== */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DSH_HOME = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
const CONFIG_FILE = path.join(DSH_HOME, 'dsh-overdrive.json')

const NS = 'dsh-overdrive-boot'
const ROUTE_BASE = '/dsh-overdrive'

/** 插件版本：读自己的 package.json，避免源码与版本号两处各写一份。 */
const PLUGIN_VERSION = (() => {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, 'package.json'), 'utf8'))
    const v = String(pkg.version || '').trim()
    return v || '0.0.0'
  } catch (err) {
    return '0.0.0'
  }
})()

/** 默认配置：字段与 lib/splash.js 的 DEFAULTS 一一对应。 */
const DEFAULTS = {
  enabled: true,
  mode: 'session',        // session | daily | always
  speed: 1,               // 0.4 – 3
  sound: true,
  volume: 1,              // 0 – 1.6（1 = 原稿音量）
  voice: true,            // 英文女声旁白（Web Speech API）
  voiceRate: 1.02,
  voicePitch: 0.96,
  hold: 5600,             // 定版停留毫秒，最少 5600（一个眼神周期），0 会被夹到下限
  allowSkip: true
}

const BOOL_KEYS = ['enabled', 'sound', 'voice', 'allowSkip']
const ENUMS = { mode: ['session', 'daily', 'always'] }
const RANGES = {
  speed: [0.4, 3],
  volume: [0, 1.6],
  voiceRate: [0.5, 2],
  voicePitch: [0, 2],
  hold: [5600, 20000]
}

function normalize(input) {
  const out = { ...DEFAULTS }
  const src = input && typeof input === 'object' ? input : {}
  for (const key of Object.keys(DEFAULTS)) {
    if (!(key in src) || src[key] === undefined || src[key] === null) continue
    const value = src[key]
    if (BOOL_KEYS.includes(key)) {
      out[key] = value === true || value === 'true' || value === 1 || value === '1'
    } else if (ENUMS[key]) {
      out[key] = ENUMS[key].includes(value) ? value : DEFAULTS[key]
    } else {
      const [lo, hi] = RANGES[key] || [0, 0]
      const n = Number(value)
      out[key] = Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : DEFAULTS[key]
    }
  }
  out.speed = Math.round(out.speed * 100) / 100
  out.volume = Math.round(out.volume * 100) / 100
  out.hold = Math.round(out.hold)
  return out
}

function readConfig() {
  try {
    return normalize(JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')))
  } catch (err) {
    return { ...DEFAULTS }
  }
}

function writeConfig(next) {
  const cfg = normalize(next)
  fs.mkdirSync(path.dirname(CONFIG_FILE), { recursive: true })
  const tmp = CONFIG_FILE + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(cfg, null, 2), 'utf8')
  fs.renameSync(tmp, CONFIG_FILE)
  return cfg
}

/** 静态文件按 mtime 缓存：改完插件刷新页面即生效，不用重启。 */
function makeReader(rel) {
  let cache = null
  return function read() {
    const file = path.join(PACKAGE_ROOT, rel)
    try {
      const st = fs.statSync(file)
      if (!cache || cache.mtimeMs !== st.mtimeMs) {
        cache = { mtimeMs: st.mtimeMs, text: fs.readFileSync(file, 'utf8') }
      }
      return cache.text
    } catch (err) {
      return ''
    }
  }
}

const readSplashCss = makeReader('lib/splash.css')
const readSplashJs = makeReader('lib/splash.js')

/** 内联脚本里绝对不能出现 `</script>`。 */
function safeJson(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '')
}

/** 首屏兜底：在应用挂载前先把窗口盖住，避免闪出界面本体。
    用独立 id（dsh-startup-root 是隔壁插件的），两个插件同时装着也不会互相踩。 */
const CRITICAL_CSS = [
  'html.dob-lock,html.dob-lock body{overflow:hidden!important}',
  /* 两件事：
     1) 不绑 dob-boot —— 运行时一接管就会摘掉那个类，绑着它等于首屏兜底突然失效；
     2) 层级比同类插件高一档 —— dsh-startup-screen 也用 2147483000，
        两支同时装着时谁在上面全看 DOM 顺序，抬到 3200 保证我们永远在最前。 */
  '#dsh-overdrive-root{position:fixed;inset:0;z-index:2147483200;background:#04060B}'
].join('')

const BOOTSTRAP_JS = `(function(){try{
var c=window.__DSH_OVERDRIVE__||{};
var root=document.getElementById('dsh-overdrive-root');
var off=!c.enabled;
if(!off&&c.mode==='session'&&sessionStorage.getItem('dsh-overdrive-boot:shown')==='1')off=true;
if(!off&&c.mode==='daily'&&localStorage.getItem('dsh-overdrive-boot:day')===new Date().toISOString().slice(0,10))off=true;
if(off){window.__DSH_OVERDRIVE_SKIP__=true;if(root&&root.parentNode)root.parentNode.removeChild(root);}
else{document.documentElement.classList.add('dob-lock');setTimeout(function(){try{if(window.__DSH_OVERDRIVE_LOADED__===true)return;var r=document.getElementById('dsh-overdrive-root');if(r){if(r.parentNode)r.parentNode.removeChild(r);document.documentElement.classList.remove('dob-lock');document.documentElement.style.overflow='';if(document.body)document.body.style.overflow='';window.__DSH_OVERDRIVE_FAILED__=true;}}catch(e){}},12000);}
}catch(e){} })()`

const name = NS
const inject = ['webServer', 'connection']

/**
 * 取得 HTTP 载体服务。
 * web profile 与桌面端都会挂 `@deepseek-ai/dsh-web-app`，其中 `webserver` 提供 webServer；
 * 某些 Electron 组合改成 `file://` + IPC 直接下发前端，这时没有 webServer，
 * 本插件不该把一颗 fiber 炸掉 —— 交给浏览器半侧自举（lib/client.js 的 selfBoot）。
 */
function resolveWebServer(ctx) {
  try {
    const viaGet = typeof ctx.get === 'function' ? ctx.get('webServer') : undefined
    if (viaGet) return viaGet
  } catch (err) { /* 取不到就当没有 */ }
  return ctx.webServer
}

function hasRoutes(server) {
  return !!server && typeof server.register === 'function' && typeof server.tapIndex === 'function'
}

function apply(ctx) {
  const disposers = []
  const webServer = resolveWebServer(ctx)

  if (!hasRoutes(webServer)) {
    try {
      ctx.logger?.warn?.(
        '[' + NS + '] 当前 profile 没有可用的 webServer（桌面端可能用 file:// + IPC 下发前端）；' +
        'Host 半侧跳过路由与首屏注入，改由浏览器半侧自举启动界面。'
      )
    } catch (err) { /* 日志失败不影响加载 */ }
    return
  }

  /** 浏览器信任栅栏：自定义路由必须过一遍，否则可被任意网页读写。 */
  function rejected(req, res) {
    try {
      const conn = (typeof ctx.get === 'function' ? ctx.get('connection') : undefined) || ctx.connection
      if (!conn || typeof conn.requestRejection !== 'function') return false
      const code = conn.requestRejection(req)
      if (code === undefined || code === null || code === false) return false
      res.statusCode = typeof code === 'number' ? code : 403
      res.end()
      return true
    } catch (err) {
      return false
    }
  }

  function registerRoute(route) {
    const inner = route && route.handler
    const wrapped = Object.assign({}, route, {
      handler: async (req, res) => {
        if (rejected(req, res)) return
        return inner(req, res)
      }
    })
    return webServer.register(wrapped)
  }

  function sendJson(res, code, payload) {
    const body = Buffer.from(JSON.stringify(payload), 'utf8')
    res.writeHead(code, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Length': String(body.length)
    })
    res.end(body)
  }

  function readBody(req, limit = 64 * 1024) {
    return new Promise((resolve) => {
      let size = 0
      const chunks = []
      req.on('data', (c) => {
        size += c.length
        if (size > limit) {
          req.destroy()
          resolve('')
          return
        }
        chunks.push(c)
      })
      req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
      req.on('error', () => resolve(''))
    })
  }

  function sendText(res, type, text) {
    const body = Buffer.from(text, 'utf8')
    res.writeHead(200, {
      'Content-Type': type,
      'Cache-Control': 'no-store',
      'Content-Length': String(body.length)
    })
    res.end(body)
  }

  disposers.push(registerRoute({
    kind: 'exact',
    path: ROUTE_BASE + '/splash.css',
    handler: (req, res) => sendText(res, 'text/css; charset=utf-8', readSplashCss())
  }))

  disposers.push(registerRoute({
    kind: 'exact',
    path: ROUTE_BASE + '/splash.js',
    handler: (req, res) => sendText(res, 'application/javascript; charset=utf-8', readSplashJs())
  }))

  /* 音效素材：只读、白名单、不含子路径 —— 杜绝目录穿越。
     放行 mp3 / wav：第二爆用的是 wav（mp3 编码器会在头部塞几十毫秒静音，卡点会整体后移）。 */
  disposers.push(registerRoute({
    kind: 'prefix',
    path: ROUTE_BASE + '/asset',
    handler: (req, res) => {
      const file = path.basename(decodeURIComponent((req.url || '').split('?')[0]))
      if (!/^[a-z0-9._-]+\.(mp3|wav)$/i.test(file) || file.includes('..')) {
        res.writeHead(404); res.end(); return
      }
      const full = path.join(PACKAGE_ROOT, 'lib', 'assets', file)
      let bytes
      try { bytes = fs.readFileSync(full) } catch (err) {
        res.writeHead(404); res.end(); return
      }
      res.writeHead(200, {
        'Content-Type': /\.wav$/i.test(file) ? 'audio/wav' : 'audio/mpeg',
        'Cache-Control': 'public, max-age=86400',
        'Content-Length': String(bytes.length)
      })
      res.end(bytes)
    }
  }))

  disposers.push(registerRoute({
    kind: 'exact',
    path: ROUTE_BASE + '/config',
    handler: async (req, res) => {
      const method = (req.method || 'GET').toUpperCase()
      if (method === 'GET') {
        sendJson(res, 200, { ok: true, version: PLUGIN_VERSION, config: readConfig(), defaults: DEFAULTS, file: CONFIG_FILE })
        return
      }
      if (method !== 'POST') {
        sendJson(res, 405, { ok: false, error: 'method not allowed' })
        return
      }
      const text = await readBody(req)
      let payload = {}
      try {
        payload = text ? JSON.parse(text) : {}
      } catch (err) {
        sendJson(res, 400, { ok: false, error: 'invalid json' })
        return
      }
      try {
        if (payload && payload.action === 'reset') {
          const cfgNow = writeConfig(DEFAULTS)
          sendJson(res, 200, { ok: true, version: PLUGIN_VERSION, config: cfgNow, defaults: DEFAULTS })
          return
        }
        const current = readConfig()
        const patch = payload && typeof payload.patch === 'object' && payload.patch ? payload.patch : payload
        const cfgNow = writeConfig({ ...current, ...patch })
        sendJson(res, 200, { ok: true, version: PLUGIN_VERSION, config: cfgNow, defaults: DEFAULTS })
      } catch (err) {
        sendJson(res, 500, { ok: false, error: String((err && err.message) || err) })
      }
    }
  }))

  disposers.push(webServer.tapIndex((html) => {
    if (!html || html.includes(ROUTE_BASE + '/splash.js')) return html
    const cfg = readConfig()
    const head =
      '<link rel="stylesheet" href="' + ROUTE_BASE + '/splash.css">' +
      '<style id="dsh-overdrive-critical">' + CRITICAL_CSS + '</style>'
    const body =
      '<div id="dsh-overdrive-root" class="dob-root dob-boot"></div>' +
      '<script>window.__DSH_OVERDRIVE_BOOT__="index";window.__DSH_OVERDRIVE_VERSION__=' + safeJson(PLUGIN_VERSION) + ';window.__DSH_OVERDRIVE__=' + safeJson(cfg) + ';' + BOOTSTRAP_JS + '</script>' +
      '<script defer src="' + ROUTE_BASE + '/splash.js"></script>'

    let out = html
    if (out.includes('</head>')) out = out.replace('</head>', head + '</head>')
    else out = head + out
    if (out.includes('<body>')) out = out.replace('<body>', '<body>' + body)
    else if (out.includes('</body>')) out = out.replace('</body>', body + '</body>')
    else out = out + body
    return out
  }))

  ctx.effect(() => () => {
    for (const dispose of disposers) {
      try { dispose() } catch (err) { /* noop */ }
    }
  })
}

/* 导出形状对齐 DSH 内部插件：只给具名 name / inject / apply。
   两点刻意不做：
   1) 不导出 default —— cordis-plugin-loader 的 unwrapExports 是
      `exports.default ?? exports`，一旦有 default 就只认 default；
   2) 不导出 Config —— Cordis 约定 Config 是 schemastery schema，
      普通默认值对象当 schema 用会炸。本插件也不吃 profile 配置。 */
export { apply, inject, name }
