const paths = {
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  external: 'M6 18 18 6M6 6h12v12',
  copy: 'M9 8h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2',
  check: 'm5 12 5 5L20 7',
  schedule: 'M3 3v18h18M7 6h8m-5 5h10M7 16h6',
  left: 'm14.5 6-6 6 6 6',
  right: 'm9.5 6 6 6-6 6',
  reset: 'M3 11a9 9 0 1 1 2 7M3 5v6h6',
  layers: 'm3 7 9-4 9 4-9 4-9-4Zm0 5 9 4 9-4M3 17l9 4 9-4',
  drill: 'M5 3h14v5H5zM8 8v4h8V8m-4 4v5M4 20h16m-14-5h1m10 0h1',
  flame: 'M12 2c4 5 2 7 4 9 1-1 2-3 2-4 3 4 4 8 1 12-3 4-11 4-14-1C1 11 10 9 12 2Zm0 11c-2 3-5 6 0 9 4-2 4-5 0-9Z',
  box: 'm12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5m-9 5v10M7 5l9 5',
  scan: 'M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3M7 12l3 3 7-7',
  code: 'm8 6-6 6 6 6m8-12 6 6-6 6m-3-14-2 16'
}

export type Icon = keyof typeof paths

export function icon(name: Icon) {
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
}

export function fillIcons(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('[data-icon]').forEach(el => {
    el.innerHTML = icon(el.dataset.icon as Icon)
  })
}
