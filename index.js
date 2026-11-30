// 插件日推面板 · Host 半边
// 两件事：
// 1. 把 inbox.json 挂成一个只读路由 /plugin-daily/inbox.json，浏览器端面板轮询它
// 2. 注册一个 plugin_daily_publish 工具，让模型在推送当天把三条条目写进 inbox.json
//    （走工具而不是让模型自己拼 JSON，格式就不会写歪）
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const name = 'plugin-daily'
export const inject = ['webServer', 'tools', 'clientModules']

const BASE = '/plugin-daily'
const MAX_ENTRIES = 60

// 从磁盘上的 client.js 里读出构建号，用来跟浏览器实际加载的版本对账
function readClientBuild() {
  try {
    const here = dirname(fileURLToPath(import.meta.url))
    const src = readFileSync(join(here, 'client.js'), 'utf8')
    const m = src.match(/const BUILD = '([^']+)'/)
    return m ? m[1] : 'unknown'
  } catch {
    return 'unreadable'
  }
}

function resolveFile(config) {
  const configured = config && typeof config.filePath === 'string' ? config.filePath.trim() : ''
  if (configured) return configured
  const dir = process.env.DSH_PROFILE_DIR || process.cwd()
  return join(dir, 'plugin-daily-inbox.json')
}

function emptyInbox() {
  return { version: 1, updatedAt: null, entries: [] }
}

function readInbox(file) {
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8'))
    const entries = Array.isArray(parsed && parsed.entries) ? parsed.entries : []
    return {
      version: 1,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
      entries: entries.filter((e) => e && typeof e.id === 'string' && Array.isArray(e.items)),
    }
  } catch {
    return emptyInbox()
  }
}

function writeInbox(file, inbox) {
  const dir = dirname(file)
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  const tmp = `${file}.tmp`
  writeFileSync(tmp, `${JSON.stringify(inbox, null, 2)}\n`, 'utf8')
  renameSync(tmp, file)
}

function stamp() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}+08:00`
}

function sendJson(res, status, body) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  res.end(JSON.stringify(body))
}

// —— 工具：把一天的推送写进 inbox ——
const ITEM_PROPERTIES = {
  name: { type: 'string', description: '插件名，例如 dsh-guizang-design' },
  pkg: { type: 'string', description: 'npm 包名，安装时用；不填就按 name 处理' },
  category: { type: 'string', description: '分类，例如 skill / tools / vision / browser' },
  fit: { type: 'number', description: '适配度 1-5，面板里画星星' },
  why: { type: 'string', description: '一条说清它解决用户的哪个具体动作' },
  points: {
    type: 'array',
    minItems: 1,
    maxItems: 8,
    description: '4-6 条要点，比 why 详细：解决哪个动作 / 第一步怎么用 / 热度证据 / 风险。支持 **加粗** 和 `行内代码`',
    items: { type: 'string' },
  },
  install: { type: 'string', description: '安装命令，面板里以代码块展示，例如 dsh plugin --profile web add xxx' },
  note: { type: 'string', description: '风险或前置条件；没有就留空' },
  stars: { type: 'number', description: 'stars 数，来自当天 candidates.json' },
  downloads: { type: 'number', description: '周下载数，来自当天 candidates.json' },
  added: { type: 'string', description: '上架日期 YYYY-MM-DD' },
  catalogUrl: { type: 'string', description: 'catalog 详情页链接' },
  repoUrl: { type: 'string', description: '仓库地址' },
  npmUrl: { type: 'string', description: 'npm 包页链接' },
}

const PUBLISH_PARAMS = {
  type: 'object',
  additionalProperties: false,
  required: ['date', 'hook', 'items'],
  properties: {
    date: { type: 'string', description: '推送日期 YYYY-MM-DD' },
    hook: { type: 'string', description: '一句话钩子，面板上作为当天标题下面那行' },
    primary: { type: 'string', description: '「今天先装这个」推荐的插件名' },
    items: {
      type: 'array',
      minItems: 1,
      maxItems: 6,
      description: '当天的插件条目',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name'],
        properties: ITEM_PROPERTIES,
      },
    },
  },
}

const publishTool = {
  name: 'plugin_daily_publish',
  description: '把当天的插件推送写进侧边栏「插件日推」面板。写完后侧栏图标会出现小红点，用户点开面板就能看到这三条。同一天重复调用只会覆盖当天的条目。',
  parameters: PUBLISH_PARAMS,
  timeoutMs: 20_000,
  output: {
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['date', 'count', 'total', 'file'],
      properties: {
        date: { type: 'string' },
        count: { type: 'integer' },
        total: { type: 'integer' },
        file: { type: 'string' },
      },
    },
    render: (_args, v) => [
      { type: 'text', text: `已写入面板：${v.date} 的 ${v.count} 条（面板共 ${v.total} 天记录）。侧栏「插件日推」图标上会出现小红点。` },
    ],
  },
  async execute(args, ctx) {
    const file = resolveFile(ctx && ctx.config)
    const items = Array.isArray(args.items) ? args.items : []
    if (!items.length) throw new Error('items 不能为空')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(args.date)) throw new Error('date 要用 YYYY-MM-DD')

    const entry = {
      id: args.date,
      date: args.date,
      hook: typeof args.hook === 'string' ? args.hook : '',
      primary: typeof args.primary === 'string' ? args.primary : '',
      items: items.map((it) => ({
        name: String(it.name || ''),
        pkg: typeof it.pkg === 'string' && it.pkg ? it.pkg : String(it.name || ''),
        category: it.category || '',
        fit: Number.isFinite(it.fit) ? Math.max(1, Math.min(5, Math.round(it.fit))) : null,
        why: it.why || '',
        points: Array.isArray(it.points) ? it.points.filter((p) => typeof p === 'string' && p.trim()).slice(0, 8) : [],
        install: it.install || '',
        note: it.note || '',
        stars: Number.isFinite(it.stars) ? it.stars : null,
        downloads: Number.isFinite(it.downloads) ? it.downloads : null,
        added: it.added || '',
        links: [it.catalogUrl, it.repoUrl, it.npmUrl].filter((u) => typeof u === 'string' && /^https?:\/\//.test(u)),
      })),
    }

    const inbox = readInbox(file)
    const rest = inbox.entries.filter((e) => e.id !== entry.id)
    const entries = [entry, ...rest]
      .sort((a, b) => (a.id < b.id ? 1 : -1))
      .slice(0, MAX_ENTRIES)
    writeInbox(file, { version: 1, updatedAt: stamp(), entries })
    return { date: entry.date, count: entry.items.length, total: entries.length, file }
  },
}

export function apply(ctx, config) {
  const file = resolveFile(config)

  // 浏览器端启动时带自己的构建号来报到：能对上，说明页面跑的是新代码；
  // 对不上或压根没报到，说明还在跑旧模块。
  let lastClientReport = null

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'prefix',
      path: `${BASE}/hello`,
      handler(req, res) {
        const url = new URL(req.url || '', 'http://localhost')
        const build = url.searchParams.get('build')
        if (build) {
          lastClientReport = {
            build,
            at: stamp(),
            ua: String(req.headers['user-agent'] || '').slice(0, 110),
          }
          return sendJson(res, 200, { ok: true, build, expects: readClientBuild() })
        }
        return sendJson(res, 200, {
          ok: true,
          expects: readClientBuild(),
          lastClient: lastClientReport,
        })
      },
    }),
  )

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: `${BASE}/diag`,
      handler(req, res) {
        const out = { ok: true, expects: readClientBuild(), lastClient: lastClientReport }
        try {
          const g = ctx.clientModules.graph()
          out.graphRev = g.rev
          out.entries = (g.entries || [])
            .filter((e) => String(e.id).includes('daily'))
            .map((e) => ({ id: e.id, url: e.url, rev: e.rev, inject: e.inject, immediately: e.immediately }))
          out.batches = (g.batches || []).map((b) => ({ phase: b.phase, url: b.url, rev: b.rev, entries: b.entries }))
          const p = ctx.clientModules.clientPath('dsh-plugin-daily-panel')
          out.clientPath = p || null
          if (p) {
            const st = statSync(p)
            out.clientFile = { size: st.size, mtime: new Date(st.mtimeMs).toISOString() }
          }
          const b = ctx.clientModules.artifactBaseline('dsh-plugin-daily-panel')
          out.baseline = b ? { path: b.path, size: b.size, mtime: new Date(b.mtimeMs).toISOString() } : null
        } catch (err) {
          out.error = String((err && err.message) || err)
        }
        return sendJson(res, 200, out)
      },
    }),
  )

  ctx.effect(() =>
    ctx.webServer.register({
      kind: 'exact',
      path: `${BASE}/inbox.json`,
      handler(req, res) {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          return sendJson(res, 405, { error: 'method not allowed' })
        }
        return sendJson(res, 200, readInbox(file))
      },
    }),
  )

  ctx.effect(() =>
    ctx.tools.register({
      ...publishTool,
      execute: (args) => publishTool.execute(args, { config }),
    }),
  )
}
