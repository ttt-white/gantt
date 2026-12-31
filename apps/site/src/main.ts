import '@wimi/gantt/style.css'
import './style.css'
import './ui.css'
import './explorer.css'
import { version } from '../../../packages/gantt/package.json'
import { integrations } from './catalog'
import { fillIcons, frameworkIcon, icon } from './icons'
import { loadExample, mountExplorer } from './explorer'
import { enableCopy } from './code'
import { enableSearch } from './search'

const app = document.querySelector<HTMLElement>('#app')!
let explorer: ReturnType<typeof mountExplorer> | undefined
let docs: ReturnType<typeof import('./docs').mountDocs> | undefined
let revision = 0

function mountHome() {
  app.replaceChildren(document.querySelector<HTMLTemplateElement>('#home')!.content.cloneNode(true))
  app.querySelector('#version')!.textContent = `v${version}`
  app.querySelector('#integration-links')!.innerHTML = integrations.map(([slug, title, description]) => `
    <a class="framework ${slug}" href="#/${slug}">
      <span class="framework-logo">${frameworkIcon(slug)}</span>
      <span><b>${title}</b><small>${description}</small></span>${icon('arrow')}
    </a>`).join('')
  fillIcons(app)
  return app.querySelector<HTMLElement>('#examples')!
}

function resetPage() {
  explorer?.dispose()
  docs?.dispose()
  explorer = undefined
  docs = undefined
  app.replaceChildren()
  app.removeAttribute('data-v-app')
}

// A history entry, rather than a URL, owns the reading position. The same
// document can occur several times in the back/forward stack.
history.scrollRestoration = 'manual'
const positions = new Map<string, number>()
let entry: string | undefined
async function render() {
  const current = ++revision
  const hash = location.hash
  const slug = hash.replace(/^#\/?/, '').split(/[/?]/)[0]
  const section = !slug ? '#/' : slug === 'options' ? '#/options' : '#/examples'
  const nextEntry = history.state?.entry ?? `${performance.timeOrigin}-${current}`
  const restore = positions.get(nextEntry)
  if (entry) {
    positions.set(entry, scrollY)
    if (positions.size > 128) positions.delete(positions.keys().next().value!)
  }
  history.replaceState({ ...history.state, entry: nextEntry }, '')
  app.setAttribute('aria-busy', 'true')
  try {
    const reuse = slug === 'options' ? !!docs : explorer?.home === !slug
    if (slug === 'options') {
      if (!docs) {
        const { mountDocs } = await import('./docs')
        if (revision !== current) return
        resetPage()
        docs = mountDocs(app)
      }
    } else {
      const selected = slug || new URLSearchParams(hash.split('?')[1]).get('demo') || 'examples'
      const example = await loadExample(selected)
      if (revision !== current) return
      if (!explorer || !reuse) {
        resetPage()
        const root = slug ? app.appendChild(document.createElement('div')) : mountHome()
        explorer = mountExplorer(root, !slug)
      }
      explorer.show(example)
      const title = example.id === 'examples' ? (slug ? '示例库' : '排产甘特图') : example.title
      document.title = `${title} · Wimi Gantt`
    }
    app.dataset.page = slug || 'home'
    if (!reuse) {
      document.querySelectorAll('.site-header nav a').forEach(link => {
        if (link.getAttribute('href') === section) link.setAttribute('aria-current', 'page')
        else link.removeAttribute('aria-current')
      })
      app.focus({ preventScroll: true })
    }
    entry = nextEntry
    if (docs) await docs.navigate(hash, restore)
    else if (restore !== undefined) window.scrollTo({ top: restore, behavior: 'instant' })
    else if (!reuse && !slug && hash.includes('?demo=')) app.querySelector('#examples')?.scrollIntoView()
    else if (!reuse) window.scrollTo({ top: 0, behavior: 'instant' })
  } catch (error) {
    if (revision !== current) return
    console.error(error)
    resetPage()
    app.innerHTML = '<p class="shell error" role="alert">页面加载失败，请刷新重试，或<a href="#/examples">返回示例库</a>。</p>'
  } finally {
    if (revision === current) app.removeAttribute('aria-busy')
  }
}

fillIcons(document.querySelector('.site-header')!)
enableCopy()
enableSearch()
document.addEventListener('click', event => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
  const link = (event.target as Element).closest('a')
  if (link?.matches('.skip')) {
    event.preventDefault()
    app.focus()
  } else if (link?.matches('.example-list [aria-current]') && !app.hasAttribute('aria-busy')) {
    event.preventDefault()
  } else if (link && link.hash && link.href === location.href) {
    event.preventDefault()
    if (docs) void docs.navigate(link.hash)
    else if (!link.matches('[data-example]')) window.scrollTo(0, 0)
  }
})
window.addEventListener('hashchange', event => {
  if (event.newURL === location.href) void render()
})
void render()
