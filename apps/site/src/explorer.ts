import type { Component } from 'vue'
import { mountBoard } from './board'
import { categories, demos, integrations } from './catalog'
import { codeBlock } from './code'
import { fillIcons, frameworkIcon, icon } from './icons'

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
const groups = [
  { name: '综合示例', symbol: 'schedule', items: [{ id: 'examples', title: '生产排程', logo: icon('schedule') }] },
  ...categories.map(([name, symbol, ids]) => ({
    name, symbol, items: ids.map(id => {
      const [, title] = demos.find(item => item[0] === id)!
      return { id, title, logo: '' }
    })
  })),
  { name: '框架接入', symbol: 'code', items: integrations.map(([id, title]) => ({ id, title, logo: frameworkIcon(id) })) }
] as const

interface Example {
  id: string
  title: string
  mount: (panel: HTMLElement, home: boolean) => () => void
}

function demoContainer(panel: HTMLElement, title: string, description: string, path: string, code?: string) {
  panel.innerHTML = `<div class="${code ? 'example' : 'feature'}">
    <header class="example-title">
      <h2>${title}</h2><p>${description}</p>
      <a class="source" target="_blank" rel="noreferrer" href="${repo}${path}">查看源码 ${icon('external')}</a>
    </header>
    <div id="demo"></div>
    ${code ? `<details open><summary>接入代码</summary>${codeBlock(code, path.split('/').pop()!)}</details>
      <div class="example-files">配套文件
        <a href="${repo}examples/shared/schedule.ts" target="_blank" rel="noreferrer">排产数据与配置 ${icon('external')}</a>
        <a href="${repo}examples/shared/style.css" target="_blank" rel="noreferrer">示例样式 ${icon('external')}</a>
      </div>` : ''}
  </div>`
  return panel.querySelector<HTMLElement>('#demo')!
}

// Resolve the next screen before unmounting the current chart. The router
// discards stale results if the user has selected another item in between.
export async function loadExample(slug: string): Promise<Example> {
  const integration = integrations.find(([id]) => id === slug)
  if (integration) {
    const [id, title, description, path] = integration
    const [{ mount }, code] = await Promise.all([examples[id](), source[id]()])
    return { id, title, mount: panel => mount(demoContainer(panel, title, description, path, code.default)) }
  }
  const demo = demos.find(([id]) => id === slug)
  if (demo) {
    const [id, title, component, description] = demo
    const [{ createApp }, module] = await Promise.all([import('vue'), pages[`./demos/${component}.vue`]()])
    return { id, title, mount(panel) {
      const instance = createApp(module.default)
      instance.mount(demoContainer(panel, title, description, `apps/site/src/demos/${component}.vue`))
      return () => instance.unmount()
    } }
  }
  return { id: 'examples', title: '生产排程', mount(panel, home) {
    panel.replaceChildren(document.querySelector<HTMLTemplateElement>('#board')!.content.cloneNode(true))
    fillIcons(panel)
    return mountBoard(panel, home)
  } }
}

export function mountExplorer(root: HTMLElement, home: boolean) {
  const href = (id: string) => home ? id === 'examples' ? '#/' : `#/?demo=${id}` : `#/${id}`
  const heading = home ? 'h2' : 'h1'
  root.className = 'explorer'
  root.innerHTML = `<nav class="example-nav" aria-label="示例列表">
    <div class="example-nav-head">
      <${heading}>${icon('list')}示例库</${heading}>
      <label class="example-filter">
        <select aria-label="筛选示例"><option value="">全部分类</option>
          ${groups.map(group => `<option>${group.name}</option>`).join('')}
        </select>${icon('right')}
      </label>
      <label class="example-picker">
        <select aria-label="选择示例">${groups.map(group => `<optgroup label="${group.name}">
          ${group.items.map(({ id, title }) => `<option value="${id}">${title}</option>`).join('')}
        </optgroup>`).join('')}</select>${icon('right')}
      </label>
    </div>
    <div class="example-list">${groups.map(({ name, symbol, items }, index) => `
      <div data-category="${name}">
        ${index ? `<p>${icon(symbol)}${name}</p>` : ''}
        ${items.map(({ id, title, logo }) => `<a href="${href(id)}" data-example="${id}">${logo}${title}${icon('right')}</a>`).join('')}
      </div>`).join('')}
    </div>
  </nav>
  <section class="example-panel" aria-label="排产示例"></section>`
  const panel = root.querySelector<HTMLElement>('.example-panel')!
  const list = root.querySelector<HTMLElement>('.example-list')!
  const filter = root.querySelector<HTMLSelectElement>('.example-filter select')!
  const picker = root.querySelector<HTMLSelectElement>('.example-picker select')!
  let active: HTMLAnchorElement | undefined
  let dispose: (() => void) | undefined

  function filterList(category: string) {
    filter.value = category
    list.querySelectorAll<HTMLElement>('[data-category]').forEach(group => {
      group.hidden = !!category && group.dataset.category !== category
    })
  }
  filter.onchange = () => {
    filterList(filter.value)
    list.scrollTop = 0
    history.replaceState({ ...history.state, category: filter.value }, '')
  }
  picker.onchange = () => { location.hash = href(picker.value) }

  function show(example: Example) {
    const link = list.querySelector<HTMLAnchorElement>(`[data-example="${example.id}"]`)!
    const compatible = filter.value === link.parentElement!.dataset.category
    filterList(history.state?.category ?? (compatible ? filter.value : ''))
    history.replaceState({ ...history.state, category: filter.value }, '')
    active?.removeAttribute('aria-current')
    active = link
    active.setAttribute('aria-current', 'page')
    picker.value = example.id
    if (panel.dataset.example !== example.id) {
      const switching = !!dispose
      dispose?.()
      panel.dataset.example = example.id
      panel.setAttribute('aria-label', `排产示例 · ${example.title}`)
      dispose = example.mount(panel, home)
      // A tall toolbar can put the first task below the fold on short screens.
      // Keep the page still when the chart already has room to work.
      const { top } = root.getBoundingClientRect()
      if (switching && (top < 0 || (home && innerHeight - top < 460))) {
        root.scrollIntoView({ block: 'start' })
      }
    }
    revealSelection()
  }
  // Reveal deep links and the item selected while the mobile picker was visible.
  function revealSelection() {
    const link = active
    if (!link?.offsetHeight) return
    const top = link.offsetTop - list.scrollTop
    if (top < 0 || top + link.offsetHeight > list.clientHeight) {
      list.scrollTop = link.offsetTop - (list.clientHeight - link.offsetHeight) / 2
    }
  }
  const observer = new ResizeObserver(revealSelection)
  observer.observe(list)
  return { home, show, dispose() {
    observer.disconnect()
    dispose?.()
  } }
}
