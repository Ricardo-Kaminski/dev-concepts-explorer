// ── State ─────────────────────────────────────────────────────────────────────
const state = {
  terms: [],
  searchCounts: JSON.parse(localStorage.getItem('ai_glossary_counts') || '{}'),
  aiCache: JSON.parse(localStorage.getItem('ai_glossary_cache') || '{}'),
}

const CATEGORIES = ['Todos', 'LLMs', 'Embeddings', 'Deep Learning', 'Machine Learning', 'MLOps', 'Agentes', 'Ferramentas']

// ── Bootstrap ─────────────────────────────────────────────────────────────────
async function init() {
  try {
    const res = await fetch('/api/terms')
    state.terms = await res.json()
    router()
  } catch {
    document.getElementById('app').innerHTML = `
      <div style="text-align:center;padding:4rem 1rem;color:#6b7280">
        <p style="font-size:1.1rem;margin-bottom:.5rem">Não foi possível carregar o glossário.</p>
        <p>Verifique se o servidor está rodando: <code>npm start</code></p>
      </div>`
  }
}

// ── Router ─────────────────────────────────────────────────────────────────────
function router() {
  const hash = location.hash.slice(1) || '/'
  if (hash === '/') return renderHome()
  if (hash.startsWith('/term/')) return renderTerm(decodeURIComponent(hash.slice(6)))
  if (hash.startsWith('/search/')) return renderSearch(decodeURIComponent(hash.slice(8)))
  if (hash.startsWith('/category/')) return renderCategory(decodeURIComponent(hash.slice(10)))
  renderHome()
}

window.addEventListener('hashchange', router)

function navigate(path) { location.hash = path }

// ── Persist helpers ────────────────────────────────────────────────────────────
function trackSearch(termId) {
  state.searchCounts[termId] = (state.searchCounts[termId] || 0) + 1
  localStorage.setItem('ai_glossary_counts', JSON.stringify(state.searchCounts))
}

function saveCache(termId, mode, text) {
  if (!state.aiCache[termId]) state.aiCache[termId] = {}
  state.aiCache[termId][mode] = text
  localStorage.setItem('ai_glossary_cache', JSON.stringify(state.aiCache))
}

function getCache(termId, mode) {
  return state.aiCache[termId]?.[mode] || null
}

// ── Shell ──────────────────────────────────────────────────────────────────────
function shell(content, activeSearch = '') {
  return `
    <div class="shell">
      <nav class="navbar">
        <a class="navbar-brand" onclick="navigate('/')">🧠 AI<span>Glossary</span></a>
        <div class="navbar-search">
          <div class="search-input-wrap">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              class="search-input"
              type="text"
              placeholder="Buscar termo…"
              value="${escHtml(activeSearch)}"
              oninput="handleNavSearch(this.value)"
              onkeydown="if(event.key==='Enter')doSearch(this.value)"
            />
          </div>
        </div>
      </nav>
      <main>${content}</main>
      <footer>
        Feito por <strong>Ricardo Kaminski</strong> ·
        <a href="https://github.com/Ricardo-Kaminski/ai-glossary" target="_blank">GitHub</a> ·
        Powered by <a href="https://groq.com" target="_blank">Groq</a> + Llama 3.3
      </footer>
    </div>`
}

// ── Home ───────────────────────────────────────────────────────────────────────
function renderHome(activeCategory = 'Todos') {
  const topTerms = getTopTerms(6)
  const terms = activeCategory === 'Todos'
    ? state.terms
    : state.terms.filter(t => t.category === activeCategory)

  const topHtml = topTerms.length ? `
    <p class="section-title">🔥 Mais buscados</p>
    <div class="top-terms">
      ${topTerms.map(({ term, count }) => `
        <div class="top-term-card" onclick="goTerm('${term.id}')">
          ${escHtml(term.term)}
          <span class="top-term-count">${count}</span>
        </div>`).join('')}
    </div>` : ''

  const catHtml = `
    <div class="categories">
      ${CATEGORIES.map(cat => `
        <button class="chip ${cat === activeCategory ? 'active' : ''}"
          onclick="filterCategory('${cat}')">${cat}</button>`).join('')}
    </div>`

  const gridHtml = `
    <p class="section-title">${activeCategory === 'Todos' ? 'Todos os termos' : activeCategory} · ${terms.length}</p>
    <div class="terms-grid">
      ${terms.map(t => termCard(t)).join('')}
    </div>`

  document.getElementById('app').innerHTML = shell(`
    <div class="hero">
      <h1>Entenda IA do seu jeito</h1>
      <p>Glossário interativo com ${state.terms.length} termos — explicações para leigos e devs</p>
      <div class="hero-search">
        <div class="hero-search-wrap">
          <input
            type="text"
            id="hero-input"
            placeholder="Ex: RAG, fine-tuning, token, embedding…"
            onkeydown="if(event.key==='Enter')doSearch(this.value)"
            autofocus
          />
          <button class="btn" onclick="doSearch(document.getElementById('hero-input').value)">Buscar</button>
        </div>
      </div>
    </div>
    ${topHtml}
    ${catHtml}
    ${gridHtml}`)
}

function termCard(t) {
  const excerpt = t.leigos.slice(0, 110) + (t.leigos.length > 110 ? '…' : '')
  return `
    <div class="term-card" onclick="goTerm('${t.id}')">
      <div class="term-card-header">
        <div>
          <div class="term-card-name">${escHtml(t.term)}</div>
          ${t.fullName !== t.term ? `<div class="term-card-full">${escHtml(t.fullName)}</div>` : ''}
        </div>
        <span class="badge badge-${escHtml(t.category)}">${escHtml(t.category)}</span>
      </div>
      <p class="term-card-excerpt">${escHtml(excerpt)}</p>
    </div>`
}

function getTopTerms(n) {
  return Object.entries(state.searchCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, n)
    .map(([id, count]) => ({ term: state.terms.find(t => t.id === id), count }))
    .filter(x => x.term)
}

// ── Search ─────────────────────────────────────────────────────────────────────
function renderSearch(query) {
  if (!query.trim()) return renderHome()

  const q = query.toLowerCase()
  const results = state.terms.filter(t =>
    t.term.toLowerCase().includes(q) ||
    t.fullName.toLowerCase().includes(q) ||
    t.tags.some(tag => tag.includes(q)) ||
    t.category.toLowerCase().includes(q) ||
    t.leigos.toLowerCase().includes(q) ||
    t.devs.toLowerCase().includes(q)
  )

  const content = results.length
    ? `<div class="terms-grid">${results.map(t => termCard(t)).join('')}</div>`
    : `<div class="no-results">
        <h3>Nenhum resultado para "${escHtml(query)}"</h3>
        <p>Tente outro termo ou <button class="btn btn-ghost" style="font-size:.85rem;padding:.4rem .9rem;margin-top:.5rem"
          onclick="askAiForUnknownTerm('${escHtml(query)}')">perguntar à IA</button></p>
      </div>`

  document.getElementById('app').innerHTML = shell(`
    <div class="search-results-header">
      <button class="back-btn" onclick="navigate('/')">← Voltar</button>
      <h2>Resultados para <span>"${escHtml(query)}"</span> · ${results.length} termo${results.length !== 1 ? 's' : ''}</h2>
    </div>
    ${content}`, query)
}

// ── Term detail ────────────────────────────────────────────────────────────────
function renderTerm(termId, mode = 'leigos') {
  const term = state.terms.find(t => t.id === termId)
  if (!term) { renderHome(); return }

  trackSearch(termId)

  const cached = getCache(termId, mode)
  const displayText = cached || term[mode]
  const isAiContent = !!cached

  document.getElementById('app').innerHTML = shell(`
    <div class="term-detail">
      <button class="back-btn" onclick="history.back()">← Voltar</button>
      <div class="term-header">
        <div style="display:flex;align-items:center;gap:.75rem;flex-wrap:wrap;margin-bottom:.5rem">
          <h1 class="term-title">${escHtml(term.term)}</h1>
          <span class="badge badge-${escHtml(term.category)}">${escHtml(term.category)}</span>
        </div>
        <p class="term-fullname">${escHtml(term.fullName)}</p>
      </div>

      <div class="mode-toggle">
        <button class="mode-btn ${mode === 'leigos' ? 'active' : ''}"
          onclick="renderTerm('${termId}','leigos')">👤 Para leigos</button>
        <button class="mode-btn ${mode === 'devs' ? 'active' : ''}"
          onclick="renderTerm('${termId}','devs')">💻 Para devs</button>
      </div>

      <div class="explanation-box" id="explanation">
        ${escHtml(displayText).replace(/\n/g, '<br>')}
        ${isAiContent ? '<p style="margin-top:1rem;font-size:.75rem;color:var(--muted)">✨ Gerado pela IA · salvo localmente</p>' : ''}
      </div>

      <div class="ai-btn-row">
        <button class="btn" onclick="generateAI('${termId}','${mode}')">
          ✨ Explicar com IA
        </button>
        ${isAiContent ? `<button class="btn btn-ghost" onclick="clearCache('${termId}')">↺ Limpar cache IA</button>` : ''}
      </div>

      ${term.example ? `
        <div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius);padding:1.25rem;margin-bottom:1.25rem">
          <p style="font-size:.72rem;text-transform:uppercase;letter-spacing:1px;color:var(--muted);margin-bottom:.5rem">Exemplo</p>
          <p style="font-size:.9rem">${escHtml(term.example)}</p>
        </div>` : ''}

      <div class="related-section">
        <p class="section-title" style="margin-top:0">Termos relacionados</p>
        <div class="related-chips">
          ${term.related.map(r => {
            const rel = state.terms.find(t => t.id === r)
            return rel ? `<span class="related-chip" onclick="goTerm('${r}')">${escHtml(rel.term)}</span>` : ''
          }).join('')}
        </div>
      </div>
    </div>`)
}

async function generateAI(termId, mode) {
  const term = state.terms.find(t => t.id === termId)
  if (!term) return

  const box = document.getElementById('explanation')
  if (!box) return

  box.innerHTML = ''
  box.classList.add('streaming')

  try {
    const res = await fetch('/api/explain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ term: term.term, mode })
    })

    if (!res.ok) {
      const err = await res.json()
      box.classList.remove('streaming')
      box.innerHTML = `<span style="color:var(--error)">Erro: ${escHtml(err.error)}</span>`
      return
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let full = ''
    let buf = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buf += decoder.decode(value, { stream: true })
      const lines = buf.split('\n')
      buf = lines.pop()

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const data = line.slice(6).trim()
        if (data === '[DONE]') continue
        try {
          const { content } = JSON.parse(data)
          if (content) {
            full += content
            box.innerHTML = renderMarkdown(full)
          }
        } catch { /* skip */ }
      }
    }

    box.classList.remove('streaming')
    box.innerHTML = renderMarkdown(full) +
      '<p style="margin-top:1rem;font-size:.75rem;color:var(--muted)">✨ Gerado pela IA · salvo localmente</p>'

    saveCache(termId, mode, full)

  } catch (err) {
    box.classList.remove('streaming')
    box.innerHTML = `<span style="color:var(--error)">Erro de conexão: ${escHtml(err.message)}</span>`
  }
}

function clearCache(termId) {
  if (state.aiCache[termId]) {
    delete state.aiCache[termId]
    localStorage.setItem('ai_glossary_cache', JSON.stringify(state.aiCache))
  }
  renderTerm(termId)
}

// Minimal markdown → HTML (bold, inline code, code blocks, line breaks)
function renderMarkdown(text) {
  return text
    .replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) =>
      `<pre><code>${escHtml(code.trim())}</code></pre>`)
    .replace(/`([^`]+)`/g, (_, code) => `<code>${escHtml(code)}</code>`)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>')
}

// ── AI for unknown terms ───────────────────────────────────────────────────────
async function askAiForUnknownTerm(query) {
  document.getElementById('app').innerHTML = shell(`
    <div class="term-detail">
      <button class="back-btn" onclick="navigate('/')">← Voltar</button>
      <h1 class="term-title" style="margin-bottom:1.5rem">"${escHtml(query)}"</h1>
      <div class="mode-toggle">
        <button class="mode-btn active" id="mode-leigos" onclick="switchFreeMode('leigos','${escHtml(query)}')">👤 Para leigos</button>
        <button class="mode-btn" id="mode-devs" onclick="switchFreeMode('devs','${escHtml(query)}')">💻 Para devs</button>
      </div>
      <div class="explanation-box streaming" id="explanation"></div>
    </div>`)

  await streamFreeExplanation(query, 'leigos')
}

async function switchFreeMode(mode, query) {
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'))
  document.getElementById(`mode-${mode}`)?.classList.add('active')
  const box = document.getElementById('explanation')
  if (box) { box.innerHTML = ''; box.classList.add('streaming') }
  await streamFreeExplanation(query, mode)
}

async function streamFreeExplanation(term, mode) {
  const box = document.getElementById('explanation')
  if (!box) return

  try {
    const res = await fetch('/api/explain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ term, mode })
    })

    if (!res.ok) {
      const err = await res.json()
      box.classList.remove('streaming')
      box.innerHTML = `<span style="color:var(--error)">${escHtml(err.error)}</span>`
      return
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let full = ''
    let buf = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buf += decoder.decode(value, { stream: true })
      const lines = buf.split('\n')
      buf = lines.pop()

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const data = line.slice(6).trim()
        if (data === '[DONE]') continue
        try {
          const { content } = JSON.parse(data)
          if (content) { full += content; box.innerHTML = renderMarkdown(full) }
        } catch { /* skip */ }
      }
    }

    box.classList.remove('streaming')
  } catch (err) {
    if (box) {
      box.classList.remove('streaming')
      box.innerHTML = `<span style="color:var(--error)">${escHtml(err.message)}</span>`
    }
  }
}

// ── Navigation helpers ─────────────────────────────────────────────────────────
function goTerm(id) { navigate(`/term/${encodeURIComponent(id)}`) }

function doSearch(q) {
  if (!q.trim()) return
  navigate(`/search/${encodeURIComponent(q.trim())}`)
}

function filterCategory(cat) {
  if (cat === 'Todos') navigate('/')
  else navigate(`/category/${encodeURIComponent(cat)}`)
}

function renderCategory(cat) { renderHome(cat) }

let navSearchTimer
function handleNavSearch(val) {
  clearTimeout(navSearchTimer)
  if (!val.trim()) return
  navSearchTimer = setTimeout(() => doSearch(val), 400)
}

// ── Utils ──────────────────────────────────────────────────────────────────────
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

// ── Start ──────────────────────────────────────────────────────────────────────
init()
