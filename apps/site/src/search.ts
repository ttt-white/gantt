import { fillIcons } from './icons'

// Keep the reference data out of the first page load. A native dialog handles
// focus trapping and restoring focus when the search is dismissed.
export function enableSearch() {
  const dialog = document.querySelector<HTMLDialogElement>('#search')!
  const input = dialog.querySelector('input')!
  const list = dialog.querySelector<HTMLElement>('#matches')!
  const caption = dialog.querySelector<HTMLElement>('.search-caption')!
  const trigger = document.querySelector<HTMLButtonElement>('.search-trigger')!
  let appendResults: ((end?: number) => void) | undefined
  fillIcons(dialog)

  const selection = () => list.querySelector<HTMLAnchorElement>('[aria-selected="true"]')
  function select(link: HTMLElement) {
    selection()?.setAttribute('aria-selected', 'false')
    link.setAttribute('aria-selected', 'true')
    input.setAttribute('aria-activedescendant', link.id)
  }

  async function open() {
    if (dialog.open) return
    dialog.showModal()
    input.value = ''
    input.focus()
    caption.textContent = '正在加载…'
    input.removeAttribute('aria-activedescendant')
    list.replaceChildren()
    try {
      const { showResults } = await import('./docs/search')
      if (!dialog.open) return
      function update() {
        appendResults = showResults(input, list, caption)
      }
      input.oninput = update
      update()
    } catch {
      caption.textContent = '搜索加载失败，请刷新页面后重试。'
    }
  }

  trigger.onclick = open
  list.onscroll = () => {
    if (list.scrollHeight - list.scrollTop < list.clientHeight + 200) appendResults?.()
  }
  dialog.querySelector('button')!.onclick = () => dialog.close()
  dialog.onclick = event => {
    if (event.target === dialog || (event.target as Element).closest('a')) dialog.close()
  }
  list.onpointermove = event => {
    const link = (event.target as Element).closest('a')
    if (link && event.pointerType === 'mouse' && link !== selection()) select(link)
  }
  input.onkeydown = event => {
    if (event.isComposing) return
    // A search input consumes the first Escape to clear non-empty text.
    if (event.key === 'Escape') {
      event.preventDefault()
      dialog.close()
      return
    }
    const current = selection()
    if (!current) return
    if (event.key === 'Enter') {
      event.preventDefault()
      current.click()
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (event.key === 'ArrowUp' && !current.previousElementSibling) appendResults?.(Infinity)
      if (event.key === 'ArrowDown' && !current.nextElementSibling) appendResults?.()
      const next = event.key === 'ArrowDown' ? current.nextElementSibling ?? list.firstElementChild
        : current.previousElementSibling ?? list.lastElementChild
      select(next as HTMLElement)
      next!.scrollIntoView({ block: 'nearest' })
    }
  }
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.altKey || document.querySelector('dialog[open]')) return
    const modifier = event.metaKey || event.ctrlKey
    const slash = event.key === '/' && !modifier && !(event.target as Element).closest('input,textarea,select,[contenteditable]')
    if (slash || (modifier && event.key.toLowerCase() === 'k')) {
      event.preventDefault()
      void open()
    }
  })
}
