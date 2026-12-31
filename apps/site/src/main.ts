import type { Component } from 'vue'
import '@wimi/gantt/style.css'
import './style.css'
import './ui.css'
import { version } from '../../../packages/gantt/package.json'
import { categories, demos, integrations } from './catalog'
import { fillIcons, frameworkIcon, icon } from './icons'
import { mountBoard } from './board'
import { codeBlock, enableCopy } from './code'
import { enableSearch } from './search'

const app = document.querySelector<HTMLElement>('#app')!
const pages = import.meta.glob<{ default: Component }>('./demos/*.vue')
const examples = {
  vanilla: () => import('./vanilla'),
  react: () => import('@wimi/example-react'),
  vue3: () => import('@wimi/example-vue3')
}
const source = {
  vanilla: () => import('./vanilla.ts?raw'),
  react: () => import('../../../examples/react/src/App.tsx?raw'),
  vue3: () => import('../../../examples/vue3/src/App.vue?raw')
}
const repo = 'https://github.com/ttt-white/gantt/blob/main/'
let dispose: (() => void) | undefined
let docs: ReturnType<typeof import('./docs').mountDocs> | undefined
let revision = 0

function integrationLinks() {
  return integrations.map(([slug, title, description]) => `
    <a class="framework ${slug}" href="#/${slug}">
      <span class="framework-logo">${frameworkIcon(slug)}</span>
      <span><b>${title}</b><small>${description}</small></span>${icon('arrow')}
    </a>`).join('')
}

function home() {
  app.replaceChildren(document.querySelector<HTMLTemplateElement>('#home')!.content.cloneNode(true))
  app.querySelector('#version')!.textContent = `v${version}`
  app.querySelector('#integration-links')!.innerHTML = integrationLinks()
  fillIcons(app)
  return mountBoard(app)
}

function catalog() {
  app.innerHTML = `<div class="shell catalog">
    <header class="catalog-heading"><h1>示例库</h1><p>选择接入方式，或直接在排产图上试用各项功能。</p></header>
    <h2>框架接入</h2>
    <div id="integration-links">${integrationLinks()}</div>
    <div class="demo-filters"><h2>功能示例</h2>
      <div role="group" aria-label="筛选示例">${['全部', ...categories.map(item => item[0])].map((title, index) =>
        `<button data-category="${index}" aria-pressed="false">${title}</button>`).join('')}</div>
    </div>
    <div class="demo-list">${demos.map(([slug, title, , description]) => {
      const index = categories.findIndex(([, , ids]) => ids.some(id => id === slug))
      return `<a href="#/${slug}" data-group="${index + 1}">
        <i>${icon(categories[index][1])}</i><b>${title}</b>${icon('arrow')}<small>${description}</small></a>`
    }).join('')}</div></div>`
  const filters = app.querySelectorAll<HTMLButtonElement>('[data-category]')
  function filter(value: string) {
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.category === value)))
    app.querySelectorAll<HTMLElement>('[data-group]').forEach(link => {
      link.hidden = value !== '0' && link.dataset.group !== value
    })
  }
  filter(history.state?.category ?? '0')
  filters.forEach(button => button.onclick = () => {
    const category = button.dataset.category!
    filter(category)
    history.replaceState({ ...history.state, category }, '')
  })
}

function demoPage(title: string, path: string, code?: string) {
  app.innerHTML = `<div class="${code ? 'shell example' : 'feature'}">
    <div class="example-title">
      <a href="#/examples">${icon('left')}示例库</a><span>/</span><h1>${title}</h1>
      <a class="source" target="_blank" rel="noreferrer" href="${repo}${path}">查看源码 ${icon('external')}</a>
    </div>
    ${code ? `<nav class="switch-example" aria-label="切换接入示例">${integrations.map(([id, name]) =>
      `<a href="#/${id}" ${title === name ? 'aria-current="page"' : ''}>${frameworkIcon(id)}${id === 'vanilla' ? 'JavaScript' : name}</a>`).join('')}</nav>` : ''}
    <div id="demo"></div>
    ${code ? `<details open><summary>接入代码</summary>${codeBlock(code, path.split('/').pop()!)}</details>
      <div class="example-files">配套文件
        <a href="${repo}examples/shared/schedule.ts" target="_blank" rel="noreferrer">排产数据与配置 ${icon('external')}</a>
        <a href="${repo}examples/shared/style.css" target="_blank" rel="noreferrer">示例样式 ${icon('external')}</a>
      </div>` : ''}
  </div>`
  return app.querySelector<HTMLElement>('#demo')!
}

// Resolve lazy modules before replacing the current page. A slow import should
// never unmount the page selected by a more recent navigation.
async function prepare(slug: string) {
  const integration = integrations.find(([id]) => id === slug)
  const demo = demos.find(([id]) => id === slug)
  if (slug === 'options') {
    const { mountDocs } = await import('./docs')
    return () => {
      docs = mountDocs(app)
      return docs.dispose
    }
  }
  if (integration) {
    const [id, title, , path] = integration
    const [{ mount }, code] = await Promise.all([examples[id](), source[id]()])
    return () => mount(demoPage(title, path, code.default))
  }
  if (demo) {
    const [, title, component] = demo
    const [{ createApp }, module] = await Promise.all([import('vue'), pages[`./demos/${component}.vue`]()])
    return () => {
      const instance = createApp(module.default)
      instance.mount(demoPage(title, `apps/site/src/demos/${component}.vue`))
      return () => instance.unmount()
    }
  }
  return slug ? catalog : home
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
    if (slug !== 'options' || !docs) {
      const mount = await prepare(slug)
      if (revision !== current) return
      dispose?.()
      docs = undefined
      app.replaceChildren()
      app.removeAttribute('data-v-app')
      app.dataset.page = slug || 'home'
      document.querySelectorAll('.site-header nav a').forEach(link => {
        if (link.getAttribute('href') === section) link.setAttribute('aria-current', 'page')
        else link.removeAttribute('aria-current')
      })
      dispose = mount() ?? undefined
      app.focus({ preventScroll: true })
    }
    // While a lazy import is pending, the previous page still owns the scroll position.
    entry = nextEntry
    if (docs) await docs.navigate(hash, restore)
    else {
      const title = [...integrations, ...demos].find(item => item[0] === slug)?.[1] ?? (slug ? '示例库' : '排产甘特图')
      document.title = `${title} · Wimi Gantt`
      window.scrollTo({ top: restore ?? 0, behavior: 'instant' })
    }
  } catch (error) {
    if (revision !== current) return
    console.error(error)
    dispose?.()
    dispose = undefined
    docs = undefined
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
  } else if (link && link.hash && link.href === location.href) {
    event.preventDefault()
    if (docs) void docs.navigate(link.hash)
    else window.scrollTo(0, 0)
  }
})
window.addEventListener('hashchange', event => {
  if (event.newURL === location.href) void render()
})
void render()
