import type { Component } from 'vue'
import '@wimi/gantt/style.css'
import './style.css'
import { version } from '../../../packages/gantt/package.json'
import { demos, integrations } from './catalog'
import { fillIcons, icon } from './icons'
import { mountBoard } from './board'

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
let revision = 0

function integrationLinks() {
  return integrations.map(([slug, title, description]) => `
    <a class="framework ${slug}" href="#/${slug}">
      <span class="framework-logo" aria-hidden="true">${slug === 'react' ? '⚛' : slug === 'vue3' ? 'V' : 'JS'}</span>
      <span><b>${title}</b><small>${description}</small></span>${icon('arrow')}
    </a>`).join('')
}

function home() {
  app.replaceChildren(document.querySelector<HTMLTemplateElement>('#home')!.content.cloneNode(true))
  app.querySelector('#version')!.textContent = `v${version}`
  app.querySelector('#integration-links')!.innerHTML = integrationLinks()
  fillIcons(app)
  const button = app.querySelector<HTMLButtonElement>('#copy')!
  const result = app.querySelector<HTMLElement>('.copy-result')!
  let timer: number | undefined
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(button.querySelector('code')!.textContent!)
      button.querySelector('i')!.innerHTML = icon('check')
      result.textContent = '已复制'
    } catch {
      const range = document.createRange()
      range.selectNodeContents(button.querySelector('code')!)
      const selection = window.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)
      result.textContent = '已选中，请手动复制'
    }
    clearTimeout(timer)
    timer = window.setTimeout(() => {
      result.textContent = ''
      button.querySelector('i')!.innerHTML = icon('copy')
    }, 2000)
  }
  const cleanup = mountBoard(app)
  return () => {
    clearTimeout(timer)
    cleanup()
  }
}

function catalog() {
  app.innerHTML = `<div class="shell catalog">
    <h1>示例库</h1>
    <h2>选择接入方式</h2>
    <div id="integration-links">${integrationLinks()}</div>
    <h2>功能示例</h2>
    <div class="demo-list">${demos.map(([slug, title, , description]) => `
      <a href="#/${slug}"><b>${title}</b>${icon('arrow')}<small>${description}</small></a>`).join('')}
    </div></div>`
}

function demoPage(title: string, path: string, integration: boolean) {
  app.innerHTML = `<div class="${integration ? 'shell example' : 'feature'}">
    <div class="example-title">
      <a href="#/examples">${icon('left')}示例库</a><span>/</span><h1>${title}</h1>
      <a class="source" target="_blank" rel="noreferrer" href="${repo}${path}">查看源码 ${icon('external')}</a>
    </div>
    <div id="demo" aria-busy="true">正在加载…</div>
    ${integration ? `<details open><summary>接入代码</summary><pre><code></code></pre></details>
      <div class="example-files">配套文件
        <a href="${repo}examples/shared/schedule.ts" target="_blank" rel="noreferrer">排产数据与配置 ${icon('external')}</a>
        <a href="${repo}examples/shared/style.css" target="_blank" rel="noreferrer">示例样式 ${icon('external')}</a>
      </div>` : ''}
  </div>`
  return app.querySelector<HTMLElement>('#demo')!
}

async function render() {
  const current = ++revision
  dispose?.()
  dispose = undefined
  const slug = location.hash.replace(/^#\/?/, '').split('?')[0]
  const integration = integrations.find(([id]) => id === slug)
  const demo = demos.find(([id]) => id === slug)
  const docs = slug === 'options'
  const section = !slug ? '#/' : docs ? '#/options' : '#/examples'
  const title = integration?.[1] ?? demo?.[1] ?? (docs ? '配置文档' : slug ? '示例库' : '排产甘特图')
  document.title = `${title} · Wimi Gantt`
  document.querySelectorAll('nav a').forEach(link => {
    if (link.getAttribute('href') === section) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  })
  window.scrollTo(0, 0)
  app.focus({ preventScroll: true })
  try {
    if (!slug) {
      dispose = home()
    } else if (integration) {
      const [id, , , path] = integration
      const container = demoPage(title, path, true)
      const [{ mount }, code] = await Promise.all([examples[id](), source[id]()])
      if (revision !== current) return
      container.replaceChildren()
      dispose = mount(container)
      container.removeAttribute('aria-busy')
      app.querySelector('code')!.textContent = code.default
    } else if (demo || docs) {
      const component = demo?.[2] ?? 'OptionsDocs'
      const container = docs ? app : demoPage(title, `apps/site/src/demos/${component}.vue`, false)
      if (docs) app.textContent = '正在加载…'
      const [{ createApp }, module] = await Promise.all([import('vue'), pages[`./demos/${component}.vue`]()])
      if (revision !== current) return
      const instance = createApp(module.default)
      instance.mount(container)
      dispose = () => instance.unmount()
      container.removeAttribute('aria-busy')
    } else {
      catalog()
    }
  } catch (error) {
    if (revision !== current) return
    console.error(error)
    app.innerHTML = '<p class="shell error" role="alert">页面加载失败，请刷新重试，或<a href="#/examples">返回示例库</a>。</p>'
  }
}

fillIcons(document.querySelector('.site-header')!)
window.addEventListener('hashchange', render)
void render()
