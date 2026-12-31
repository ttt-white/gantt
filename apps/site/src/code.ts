import { icon } from './icons'

export function escapeHTML(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

// Only static source snippets are highlighted. Keep the escaped text copyable verbatim.
export function highlight(code: string) {
  const tokens = /(\/\/[^\n]*)|('[^'\n]*'|"[^"\n]*")|\b(import|from|const|let|new|function|return|export|default|if|true|false|void|null|type)\b|(\b\d+\b)|(\b\w+)(?=\s*\()|(\b\w+)(?=:)/g
  let output = ''
  let cursor = 0
  for (const match of code.matchAll(tokens)) {
    output += escapeHTML(code.slice(cursor, match.index))
    const style = ['comment', 'string', 'keyword', 'number', 'call', 'key'][match.slice(1).findIndex(Boolean)]
    output += `<span class="tok-${style}">${escapeHTML(match[0])}</span>`
    cursor = match.index + match[0].length
  }
  return output + escapeHTML(code.slice(cursor))
}

export function codeBlock(code: string, label: string) {
  return `<div class="code-block"><div class="code-head">${icon('code')}${escapeHTML(label)}
    <button data-copy aria-label="复制代码">${icon('copy')}<span>复制</span></button></div>
    <pre tabindex="0"><code>${highlight(code)}</code></pre></div>`
}

export function enableCopy() {
  const status = document.querySelector<HTMLElement>('#copy-result')!
  let timer: number | undefined
  document.addEventListener('click', async event => {
    const button = (event.target as Element).closest<HTMLElement>('[data-copy]')
    if (!button) return
    const code = (button.closest('.code-block') ?? button).querySelector('code')
    const href = button.dataset.copy
    const value = href ? new URL(href, location.href).href : code?.textContent
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      status.textContent = href ? '链接已复制' : '已复制到剪贴板'
    } catch {
      if (code) {
        const range = document.createRange()
        range.selectNodeContents(code)
        const selection = window.getSelection()
        selection?.removeAllRanges()
        selection?.addRange(range)
        status.textContent = '已选中，请手动复制'
      } else {
        window.prompt('请复制此链接', value)
        return
      }
    }
    clearTimeout(timer)
    timer = window.setTimeout(() => { status.textContent = '' }, 2000)
  })
}
