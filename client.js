// 插件日推面板 · 浏览器半边（v3：重做视觉层）
// 视觉走 dsh 自己的 token，所有样式集中在注入的 <style> 里（用 class + hover + transition，
// 而不是满屏 inline style + 边框堆叠）。数据与决策逻辑与 v2 一致。
window.__ModuleLoader__.load({
  id: 'dsh-plugin-daily-panel',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement
    const PANEL = 'plugin-daily'
    const BASE = '/plugin-daily'
    const BUILD = '1.3.5'
    const SEEN_KEY = 'plugin-daily:seen'
    const STYLE_ID = 'plugin-daily-style'
    const WORKDIR = 'C:\\Users\\MI\\Documents\\AI提效项目\\Misc\\dsh-plugin-daily'
    const NUMERALS = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧']

    const CSS = `
.pd-root{--pd-bg:#fbfaf7;--pd-surface:#fff;--pd-surface-2:#f5f3ee;--pd-line:#e7e2d6;--pd-line-2:#d6cdb9;--pd-ink:#241f19;--pd-ink-2:#5f584c;--pd-gold:#b08d57;--pd-gold-deep:#7d5f24;--pd-gold-soft:#f7f2e6;--pd-risk:#7a4f18;--pd-risk-bg:#fbf1de;--pd-err:#a23b2e;--pd-err-bg:#fbede9;color-scheme:light;height:100%;display:flex;flex-direction:column;background:var(--pd-bg);color:var(--pd-ink);font-size:14px;-webkit-font-smoothing:antialiased}
.pd-head{display:flex;align-items:center;gap:12px;padding:18px 32px 15px;border-bottom:1px solid var(--pd-line);background:var(--pd-bg)}
.pd-title{font-size:16.5px;font-weight:650;letter-spacing:.3px;color:var(--pd-ink)}
.pd-build{font-size:10.5px;color:var(--pd-gold-deep);font-family:var(--pd-mono);opacity:.6;letter-spacing:.3px}
.pd-upd{flex:1;font-size:11px;color:var(--pd-ink-2);font-family:var(--pd-mono);font-variant-numeric:tabular-nums;opacity:.85}
.pd-ghost{font-size:12px;padding:5px 13px;border-radius:9px;border:1px solid var(--pd-line);background:var(--pd-surface);color:var(--pd-ink-2);cursor:pointer;transition:background .15s,color .15s,border-color .15s}
.pd-ghost:hover{background:var(--pd-gold-soft);border-color:var(--pd-gold);color:var(--pd-gold-deep)}
.pd-scroll{flex:1;overflow-y:auto;padding:26px 32px 48px;background:var(--pd-bg)}
.pd-scroll::-webkit-scrollbar{width:10px}
.pd-scroll::-webkit-scrollbar-thumb{background:var(--pd-line-2);border-radius:5px;border:3px solid var(--pd-bg)}
.pd-wrap{max-width:840px;margin:0 auto}
.pd-day{margin-bottom:26px}
.pd-day-old{margin-bottom:14px;background:var(--pd-surface);border:1px solid var(--pd-line);border-radius:16px;padding:2px 22px}
.pd-day-old>summary{list-style:none;cursor:pointer;padding:15px 0;display:flex;align-items:center;gap:10px}
.pd-day-old>summary::-webkit-details-marker{display:none}
.pd-day-head{display:flex;align-items:center;gap:9px;margin-bottom:4px;line-height:20px}
.pd-date{font-family:var(--pd-mono);font-size:12px;letter-spacing:.7px;color:var(--pd-gold-deep);font-variant-numeric:tabular-nums;opacity:.8}
.pd-tag{font-size:11px;line-height:20px;padding:0 9px;border-radius:6px;color:var(--pd-ink-2);background:var(--pd-surface-2);border:1px solid var(--pd-line)}
.pd-tag-brand{color:var(--pd-gold-deep);background:var(--pd-gold-soft);border-color:var(--pd-line-2)}
.pd-chev{font-size:11px;color:var(--pd-ink-2);margin-left:auto}
.pd-hook{margin:10px 0 0;font-size:16.5px;line-height:1.62;font-weight:650;letter-spacing:.05px;color:var(--pd-ink)}
.pd-primary{display:inline-flex;align-items:center;gap:8px;margin-top:14px;padding:8px 15px;border-radius:10px;font-size:12.5px;color:var(--pd-gold-deep);background:var(--pd-gold-soft);border:1px solid var(--pd-line-2)}
.pd-primary b{font-weight:650;color:var(--pd-gold-deep)}
.pd-item{position:relative;margin-top:16px;padding:22px 24px;border-radius:16px;background:var(--pd-surface);border:1px solid var(--pd-line);box-shadow:0 1px 2px rgba(90,74,48,.05);transition:border-color .18s ease,box-shadow .18s ease,transform .18s ease}
.pd-item:hover{border-color:var(--pd-line-2);box-shadow:0 4px 14px rgba(90,74,48,.09)}
.pd-item.is-picked{border-color:var(--pd-gold);box-shadow:0 6px 22px rgba(176,141,87,.18)}
.pd-item.is-picked:before{content:"";position:absolute;left:0;top:18px;bottom:18px;width:3px;border-radius:0 3px 3px 0;background:linear-gradient(180deg,var(--pd-gold),var(--pd-gold-deep))}
.pd-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.pd-check{display:flex;align-items:center;gap:8px;cursor:pointer;user-select:none}
.pd-check input{appearance:none;-webkit-appearance:none;flex:0 0 auto;position:relative;width:17px;height:17px;margin:0;border-radius:5px;border:1.5px solid var(--pd-line-2);background:#fff;cursor:pointer;transition:background .15s,border-color .15s,box-shadow .15s}
.pd-check input:hover{border-color:var(--pd-gold);box-shadow:0 0 0 3px rgba(176,141,87,.12)}
.pd-check input:checked{background:linear-gradient(135deg,#b8914c,#96702f);border-color:transparent}
.pd-check input:checked:after{content:"";position:absolute;left:5px;top:2px;width:4px;height:8px;border:solid #fff;border-width:0 1.8px 1.8px 0;transform:rotate(45deg)}
.pd-check input:focus-visible{outline:2px solid var(--pd-gold);outline-offset:2px}
.pd-num{width:26px;height:26px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-family:var(--pd-mono);font-size:13px;font-weight:600;color:var(--pd-gold-deep);background:var(--pd-gold-soft);border:1px solid var(--pd-line);transition:background .15s,color .15s,border-color .15s}
.is-picked .pd-num{color:#fff;background:linear-gradient(135deg,#b8914c,#96702f);border-color:transparent}
.pd-name{font-family:var(--pd-mono);font-size:15.5px;font-weight:650;letter-spacing:-.2px;color:var(--pd-ink)}
.pd-cat{font-size:11px;line-height:20px;padding:0 9px;border-radius:6px;color:var(--pd-ink-2);background:var(--pd-surface-2);border:1px solid var(--pd-line)}
.pd-stars{margin-left:auto;font-size:12.5px;letter-spacing:1.5px;color:var(--pd-gold)}
.pd-stars i{color:var(--pd-line-2);font-style:normal}
.pd-why{margin:12px 0 0;font-size:13.5px;line-height:1.74;color:var(--pd-ink)}
.pd-points{list-style:none;margin:10px 0 0;padding:0}
.pd-points li{position:relative;padding-left:16px;margin-top:4px;font-size:13px;line-height:1.8;color:var(--pd-ink-2)}
.pd-points li:before{content:"";position:absolute;left:3px;top:11px;width:4px;height:4px;border-radius:50%;background:var(--pd-line-2)}
.pd-meta{display:flex;flex-wrap:wrap;align-items:baseline;margin-top:15px;font-size:11.5px;color:var(--pd-ink-2)}
.pd-meta span+span:before{content:"·";margin:0 9px;color:var(--pd-line-2)}
.pd-meta b{color:var(--pd-ink);font-weight:650;font-variant-numeric:tabular-nums;margin-left:5px}
.pd-risk{margin-top:15px;padding:11px 15px;border-radius:10px;border-left:3px solid var(--pd-risk);font-size:12px;line-height:1.72;color:var(--pd-risk);background:var(--pd-risk-bg)}
.pd-risk-h{font-weight:650;margin-bottom:3px;font-size:11px;letter-spacing:1px;text-transform:uppercase;opacity:.9}
.pd-code{margin-top:13px;padding:11px 14px;border-radius:10px;border:1px solid var(--pd-line);background:var(--pd-surface-2);color:var(--pd-ink);font-family:var(--pd-mono);font-size:12px;line-height:1.65;overflow-x:auto;white-space:pre}
.pd-links{display:flex;gap:16px;flex-wrap:wrap;margin-top:14px}
.pd-links a{font-size:12px;color:var(--pd-gold-deep);text-decoration:none;border-bottom:1px solid transparent;transition:border-color .15s,color .15s}
.pd-links a:hover{border-bottom-color:var(--pd-gold);color:var(--pd-gold)}
.pd-inline{font-family:var(--pd-mono);font-size:12px;color:var(--pd-ink);background:var(--pd-surface-2);border:1px solid var(--pd-line);border-radius:4px;padding:0 5px;white-space:nowrap}
.pd-foot{display:flex;align-items:center;gap:10px;padding:13px 32px;border-top:1px solid var(--pd-line);background:var(--pd-bg)}
.pd-sel{font-size:12px;color:var(--pd-ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.pd-sel b{color:var(--pd-ink);font-weight:650;font-variant-numeric:tabular-nums}
.pd-grow{flex:1}
.pd-cta{font-size:13px;font-weight:650;letter-spacing:.3px;padding:9px 20px;border-radius:10px;border:1px solid transparent;background:linear-gradient(135deg,#b8914c,#96702f);color:#fff;cursor:pointer;box-shadow:0 2px 8px rgba(150,112,47,.26);transition:filter .15s ease,box-shadow .15s ease}
.pd-cta:hover{filter:brightness(1.06);box-shadow:0 4px 14px rgba(165,129,63,.34)}
.pd-cta:disabled{background:var(--pd-surface-2);border-color:var(--pd-line);color:var(--pd-ink-2);cursor:not-allowed;box-shadow:none;filter:none}
.pd-empty{padding:64px 0;text-align:center}
.pd-empty-t{font-size:14.5px;font-weight:650;margin-bottom:7px;color:var(--pd-ink)}
.pd-empty-s{font-size:12.5px;line-height:1.9;color:var(--pd-ink-2);max-width:420px;margin:0 auto}
.pd-err{margin-bottom:12px;padding:10px 14px;border-radius:10px;font-size:12px;color:var(--pd-err);background:var(--pd-err-bg);border-left:3px solid var(--pd-err)}
`

    let styleInjected = false
    function injectStyle() {
      if (styleInjected && document.getElementById(STYLE_ID)) return
      const mono =
        'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace'
      let el = document.getElementById(STYLE_ID)
      if (!el) {
        el = document.createElement('style')
        el.id = STYLE_ID
        document.head.appendChild(el)
      }
      el.textContent = `:root{--pd-mono:${mono}}` + CSS
      styleInjected = true
    }

    const COPY = {
      zh: {
        title: '插件日推',
        refresh: '刷新',
        loading: '正在读取…',
        empty: '还没有推送',
        emptyHint: '每天 10:00 推完之后，这里会出现当天三条，侧栏图标上会带一个小红点。',
        primary: '今天先装这个',
        latest: '最新',
        older: '往期',
        collapse: '展开／收起',
        failed: '读取失败',
        stars: 'stars',
        downloads: '周下载',
        added: '上架',
        install: '安装命令',
        risk: '风险 / 前置条件',
        selected: '已选',
        installBtn: '安装选中的',
        clear: '清空',
        pickFirst: '勾一个再装，面板不会替你决定',
        dispatched: '已派出新会话，去那边看进度与回执',
        fit: '适配度',
        items: '条',
      },
      en: {
        title: 'Plugin Daily',
        refresh: 'Refresh',
        loading: 'Loading…',
        empty: 'Nothing pushed yet',
        emptyHint: 'Three picks appear here after the 10:00 push, with a red dot on the sidebar icon.',
        primary: 'Start with',
        latest: 'Latest',
        older: 'Earlier',
        collapse: 'Toggle',
        failed: 'Failed to load',
        stars: 'stars',
        downloads: 'weekly',
        added: 'added',
        install: 'Install',
        risk: 'Risk',
        selected: 'Picked',
        installBtn: 'Install selected',
        clear: 'Clear',
        pickFirst: 'Pick one first — the panel will not decide for you',
        dispatched: 'A new session was dispatched',
        fit: 'Fit',
        items: 'picks',
      },
    }

    let lang = /^en\b/i.test(navigator.language) ? 'en' : 'zh'
    const tr = () => COPY[lang] || COPY.zh

    // —— 模块级 store ——
    const state = { inbox: null, error: null, loading: true, seen: null }
    const subs = new Set()
    let inflight = null

    function emit() {
      for (const fn of Array.from(subs)) {
        try {
          fn()
        } catch (err) {
          console.error('[plugin-daily] subscriber failed', err)
        }
      }
    }

    function readSeen() {
      try {
        return localStorage.getItem(SEEN_KEY)
      } catch {
        return null
      }
    }

    function markSeen(id) {
      if (!id || state.seen === id) return
      state.seen = id
      try {
        localStorage.setItem(SEEN_KEY, id)
      } catch {
        /* 隐私模式存不了，红点只在本次会话生效 */
      }
      emit()
    }

    function latestId() {
      const entries = state.inbox && state.inbox.entries
      return Array.isArray(entries) && entries.length ? entries[0].id : null
    }

    function hasUnread() {
      const latest = latestId()
      return Boolean(latest) && latest !== state.seen
    }

    function refresh() {
      if (inflight) return inflight
      inflight = (async () => {
        try {
          const res = await fetch(`${BASE}/inbox.json?ts=${Date.now()}`, { cache: 'no-store' })
          if (!res.ok) throw new Error(`HTTP ${res.status}`)
          const data = await res.json()
          state.inbox = data && Array.isArray(data.entries) ? data : { version: 1, entries: [] }
          state.error = null
        } catch (err) {
          state.error = String((err && err.message) || err)
        } finally {
          state.loading = false
          inflight = null
          emit()
        }
      })()
      return inflight
    }

    function useStore() {
      const [, force] = React.useReducer((n) => n + 1, 0)
      React.useEffect(() => {
        subs.add(force)
        return () => subs.delete(force)
      }, [])
      return state
    }

    // 行内富文本：**加粗** 与 `代码`
    function inline(text, keyPrefix) {
      const src = String(text || '')
      const out = []
      const re = /\*\*([^*]+)\*\*|`([^`]+)`/g
      let last = 0
      let m
      let n = 0
      while ((m = re.exec(src)) !== null) {
        if (m.index > last) out.push(src.slice(last, m.index))
        n += 1
        if (m[1] !== undefined) {
          out.push(h('strong', { key: `${keyPrefix}-b${n}` }, m[1]))
        } else {
          out.push(
            h('code', { key: `${keyPrefix}-c${n}`, className: 'pd-inline' }, m[2]),
          )
        }
        last = re.lastIndex
      }
      if (last < src.length) out.push(src.slice(last))
      return out
    }

    function rating(fit) {
      if (!fit) return null
      return h(
        'span',
        { className: 'pd-stars', title: `${tr().fit} ${fit}/5` },
        '★'.repeat(fit),
        h('i', null, '★'.repeat(Math.max(0, 5 - fit))),
      )
    }

    function linkLabel(url) {
      try {
        const host = new URL(url).hostname
        if (host.includes('github')) return '仓库 ↗'
        if (host.includes('npmjs')) return 'npm ↗'
        return 'catalog ↗'
      } catch {
        return `${url} ↗`
      }
    }

    function Item(props) {
      const it = props.item
      const c = tr()
      const picked = props.picked
      const points = Array.isArray(it.points) ? it.points : []
      const links = Array.isArray(it.links) ? it.links : []

      return h(
        'div',
        { className: 'pd-item' + (picked ? ' is-picked' : '') },
        h(
          'div',
          { className: 'pd-row' },
          h(
            'label',
            { className: 'pd-check' },
            h('input', {
              type: 'checkbox',
              checked: Boolean(picked),
              onChange: () => props.onToggle(it),
            }),
            h('span', { className: 'pd-num' }, props.index),
          ),
          h('span', { className: 'pd-name' }, it.name),
          it.category ? h('span', { className: 'pd-cat' }, it.category) : null,
          rating(it.fit),
        ),

        it.why ? h('p', { className: 'pd-why' }, inline(it.why, `${it.name}-why`)) : null,

        points.length
          ? h(
              'ul',
              { className: 'pd-points' },
              points.map((p, i) => h('li', { key: `${it.name}-p${i}` }, inline(p, `${it.name}-p${i}`))),
            )
          : null,

        typeof it.stars === 'number' || typeof it.downloads === 'number' || it.added
          ? h(
              'div',
              { className: 'pd-meta' },
              typeof it.stars === 'number'
                ? h('span', null, c.stars, h('b', null, it.stars))
                : null,
              typeof it.downloads === 'number'
                ? h('span', null, c.downloads, h('b', null, it.downloads))
                : null,
              it.added ? h('span', null, c.added, h('b', null, it.added)) : null,
            )
          : null,

        it.note
          ? h(
              'div',
              { className: 'pd-risk' },
              h('div', { className: 'pd-risk-h' }, c.risk),
              h('div', null, inline(it.note, `${it.name}-note`)),
            )
          : null,

        it.install
          ? h(
              'div',
              { className: 'pd-code', title: c.install },
              h('code', { style: { font: 'inherit' } }, it.install),
            )
          : null,

        links.length
          ? h(
              'div',
              { className: 'pd-links' },
              links.map((url, i) =>
                h(
                  'a',
                  { key: `${url}-${i}`, href: url, target: '_blank', rel: 'noreferrer' },
                  linkLabel(url),
                ),
              ),
            )
          : null,
      )
    }

    function DayHead(props) {
      const c = tr()
      const e = props.entry
      const items = Array.isArray(e.items) ? e.items : []
      return h(
        'div',
        { className: 'pd-day-head' },
        h('span', { className: 'pd-date' }, e.date || e.id),
        props.latest
          ? h('span', { className: 'pd-tag pd-tag-brand' }, c.latest)
          : h('span', { className: 'pd-tag' }, c.older),
        items.length ? h('span', { className: 'pd-tag' }, `${items.length} ${c.items}`) : null,
      )
    }

    function Entry(props) {
      const e = props.entry
      const c = tr()
      const items = Array.isArray(e.items) ? e.items : []

      const body = h(
        React.Fragment,
        null,
        e.hook ? h('p', { className: 'pd-hook' }, inline(e.hook, `${e.id}-hook`)) : null,
        e.primary
          ? h('div', { className: 'pd-primary' }, c.primary, '  ', h('b', null, e.primary))
          : null,
        items.map((it, i) =>
          h(Item, {
            key: `${e.id}-${it.name}-${i}`,
            item: it,
            index: NUMERALS[i] || `${i + 1}`,
            picked: props.isPicked(e.id, it),
            onToggle: (item) => props.onToggle(e.id, item),
          }),
        ),
      )

      if (props.latest) {
        return h('section', { className: 'pd-day' }, h(DayHead, { entry: e, latest: true }), body)
      }

      return h(
        'details',
        { className: 'pd-day-old' },
        h('summary', null, h(DayHead, { entry: e, latest: false }), h('span', { className: 'pd-chev' }, '▾')),
        body,
      )
    }

    function Panel(props) {
      const snap = useStore()
      const c = tr()
      const ctx = props && props.ctx
      const [picks, setPicks] = React.useState([])
      const [dispatched, setDispatched] = React.useState(false)

      React.useEffect(() => {
        injectStyle()
      }, [])

      React.useEffect(() => {
        const latest = latestId()
        if (latest) markSeen(latest)
      }, [snap.inbox && snap.inbox.entries ? snap.inbox.entries.length : 0])

      const entries = (snap.inbox && snap.inbox.entries) || []

      function isPicked(dateId, item) {
        return picks.some((p) => p.key === `${dateId}::${item.name}`)
      }

      function toggle(dateId, item) {
        const key = `${dateId}::${item.name}`
        setDispatched(false)
        setPicks((prev) =>
          prev.some((p) => p.key === key)
            ? prev.filter((p) => p.key !== key)
            : [...prev, { key, date: dateId, name: item.name, pkg: item.pkg || item.name }],
        )
      }

      function buildPrompt(list) {
        const lines = list.map((p, i) => `${NUMERALS[i] || `${i + 1}`} ${p.name}（npm 包：${p.pkg}）`)
        return [
          '【插件日推安装】用户在侧栏「插件日推」面板里勾好了，按这些装，不要再问装哪个：',
          ...lines,
          '',
          `工作目录：${WORKDIR}`,
          '按下面顺序做：',
          '1. 先跑 node compat.js <包名...> 取 best 版本，不要装 latest；best=NONE 跳过并说明。',
          '2. 一次只装一个：plugin_manager install_bundle，target=包名@best版本；装完观察再装下一个，连装两个会掉进安全模式。',
          '3. 报告写清：装了哪个版本、为什么降级、应用是否重启。',
          '4. 结果按 `YYYY-MM-DD | 插件名 | 分类 | 版本 | 安装结果` 追加到 log.md。',
        ].join('\n')
      }

      function dispatch() {
        if (!picks.length || !ctx || !ctx.uiWorkspace) return
        try {
          ctx.uiWorkspace.startSession(undefined, {
            prompt: buildPrompt(picks),
            whenDraftExists: 'replace',
          })
          setDispatched(true)
        } catch (err) {
          console.error('[plugin-daily] dispatch failed', err)
        }
      }

      return h(
        'div',
        { className: 'pd-root' },
        h(
          'div',
          { className: 'pd-head' },
          h('span', { className: 'pd-title' }, c.title),
          h('span', { className: 'pd-build' }, BUILD),
          h(
            'span',
            { className: 'pd-upd' },
            snap.inbox && snap.inbox.updatedAt ? `更新于 ${snap.inbox.updatedAt}` : '',
          ),
          h('button', { type: 'button', className: 'pd-ghost', onClick: () => refresh() }, c.refresh),
        ),

        h(
          'div',
          { className: 'pd-scroll' },
          h(
            'div',
            { className: 'pd-wrap' },
            snap.error ? h('div', { className: 'pd-err' }, `${c.failed}：${snap.error}`) : null,
            snap.loading
              ? h('div', { className: 'pd-empty' }, h('div', { className: 'pd-empty-t' }, c.loading))
              : entries.length === 0
                ? h(
                    'div',
                    { className: 'pd-empty' },
                    h('div', { className: 'pd-empty-t' }, c.empty),
                    h('div', { className: 'pd-empty-s' }, c.emptyHint),
                  )
                : entries.map((e, i) =>
                    h(Entry, {
                      key: e.id || i,
                      entry: e,
                      latest: i === 0,
                      isPicked,
                      onToggle: toggle,
                    }),
                  ),
          ),
        ),

        h(
          'div',
          { className: 'pd-foot' },
          h(
            'span',
            { className: 'pd-sel' },
            dispatched
              ? c.dispatched
              : picks.length
                ? h(
                    React.Fragment,
                    null,
                    c.selected,
                    ' ',
                    h('b', null, picks.length),
                    ' · ',
                    picks.map((p) => p.name).join(' / '),
                  )
                : c.pickFirst,
          ),
          h('span', { className: 'pd-grow' }),
          picks.length
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'pd-ghost',
                  onClick: () => {
                    setPicks([])
                    setDispatched(false)
                  },
                },
                c.clear,
              )
            : null,
          h(
            'button',
            {
              type: 'button',
              className: 'pd-cta',
              disabled: !picks.length,
              onClick: dispatch,
            },
            picks.length ? `${c.installBtn} ${picks.length}` : c.installBtn,
          ),
        ),
      )
    }

    // 侧栏图标：收件箱 + 未读红点
    function PanelIcon(props) {
      useStore()
      const size = (props && props.size) || 18
      const unread = hasUnread()
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          style: { display: 'block' },
        },
        h('path', { d: 'M3.5 13.5h4l1.5 2.5h6l1.5-2.5h4' }),
        h('path', { d: 'M5.5 5.5h13l2 8v4a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-4z' }),
        unread
          ? h('circle', { cx: 19.5, cy: 5, r: 3.1, fill: 'var(--dsw-alias-state-error-primary)', stroke: 'none' })
          : null,
      )
    }

    function apply(ctx) {
      injectStyle()
      state.seen = readSeen()
      refresh()
      // 报到：让宿主知道页面实际加载的是哪一版；这一步也是「界面到底更新没」的对账凭证
      try {
        fetch(`${BASE}/hello?build=${encodeURIComponent(BUILD)}`).catch(() => {})
      } catch {
        /* 报到失败不影响面板 */
      }

      ctx.effect(() => ctx.timer.interval(() => refresh(), 60_000))
      ctx.effect(() => {
        const onVisible = () => {
          if (document.visibilityState === 'visible') refresh()
        }
        document.addEventListener('visibilitychange', onVisible)
        return () => document.removeEventListener('visibilitychange', onVisible)
      })
      ctx.effect(() => {
        const onLocale = (snap) => {
          lang = /^en/i.test((snap && snap.active) || '') ? 'en' : 'zh'
        }
        onLocale(ctx.locale && ctx.locale.getSnapshot ? ctx.locale.getSnapshot() : null)
        return ctx.on('locale/change', onLocale)
      })

      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          { name: 'sidebar.panellist', id: PANEL, order: 4, label: () => tr().title },
          PanelIcon,
        ),
      )
      const PanelWithCtx = () => h(Panel, { ctx })
      ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL }, PanelWithCtx))
    }

    exports.isPlugin = true
    exports.inject = ['slots', 'timer', 'locale', 'uiWorkspace']
    exports.apply = apply
    return module.exports
  },
})
