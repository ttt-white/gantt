import { demos, integrations } from '../catalog'
import { escapeHTML } from '../code'
import { icon, type Icon } from '../icons'
import { chapters, docLink, fieldPath } from './reference'

interface Result {
  title: string
  detail: string
  path: string
  symbol: Icon
  name: string
  text: string
}

const normalize = (text: string) => text.toLowerCase().replaceAll('[]', '')
const index: Result[] = []
function add(title: string, detail: string, path: string, symbol: Icon, terms = '') {
  index.push({ title, detail, path, symbol, name: normalize(title), text: normalize(`${detail} ${terms}`) })
}

for (const chapter of chapters) {
  add(chapter.title, chapter.summary, docLink(chapter), chapter.icon, chapter.id)
  for (const section of chapter.sections) {
    add(section.title, chapter.title, docLink(chapter, section.id), 'book', section.text)
    for (const [name, type, description, initial] of section.fields ?? []) {
      const path = fieldPath(section, name)
      add(path, `${chapter.title} · ${description}`, docLink(chapter, path), 'code', `${type} ${initial ?? ''} ${section.title}`)
    }
  }
}
add('生产排程', '综合示例 · 拖动任务调整排程，点击查看工序依赖。', '#/examples', 'schedule', '排产 示例库')
for (const [id, title, description] of integrations) add(title, `接入示例 · ${description}`, `#/${id}`, 'code', id)
for (const [id, title, , description] of demos) add(title, `功能示例 · ${description}`, `#/${id}`, 'schedule', id)

const suggested = ['快速开始', 'React', 'Vue 3', '任务条', '实例方法', '性能与滚动']
  .map(name => index.find(item => item.title === name)!)

function score(item: Result, term: string): number {
  if (item.name === term) return 10
  if (item.name.endsWith('.' + term)) return 8
  if (item.name.startsWith(term)) return 6
  if (item.name.includes(term)) return 4
  return item.text.includes(term) ? 1 : 0
}

export function showResults(input: HTMLInputElement, list: HTMLElement, caption: HTMLElement) {
  const query = normalize(input.value.trim())
  const terms = query.split(/\s+/)
  const matches = query ? index.flatMap(item => {
    const scores = terms.map(term => score(item, term))
    return scores.includes(0) ? [] : [{ item, score: scores.reduce((a, b) => a + b, 0) }]
  }).sort((a, b) => b.score - a.score).map(match => match.item) : suggested
  caption.textContent = !query ? '常用入口' : matches.length ? `找到 ${matches.length} 个结果` : '未找到匹配项，试试「拖拽」或「taskBar」。'
  // A single keystroke can match almost every field. Build the remaining
  // links only when the reader approaches the end or wraps with ArrowUp.
  let rendered = 0
  function append(end = rendered + 20) {
    if (rendered >= matches.length) return
    const batch = matches.slice(rendered, end)
    const html = batch.map(({ title, detail, path, symbol }, offset) => {
      const i = rendered + offset
      return `<a id="match-${i}" role="option" href="${path}" tabindex="-1" aria-selected="${i === 0}"
          aria-posinset="${i + 1}" aria-setsize="${matches.length}">
        ${icon(symbol)}<span><b>${escapeHTML(title)}</b><small>${escapeHTML(detail)}</small></span>${icon('enter')}
      </a>`
    }).join('')
    list.insertAdjacentHTML('beforeend', html)
    rendered += batch.length
  }
  list.replaceChildren()
  append()
  list.scrollTop = 0
  if (matches.length) input.setAttribute('aria-activedescendant', 'match-0')
  else input.removeAttribute('aria-activedescendant')
  return append
}
