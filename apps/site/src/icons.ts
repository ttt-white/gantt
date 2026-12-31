const paths = {
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
  close: 'm6 6 12 12M6 18 18 6',
  up: 'M12 20V4m-7 7 7-7 7 7',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.4M3 12h.4M3 18h.4',
  book: 'M12 6C9 3 5 4 2 4v15c3 0 7-1 10 2 3-3 7-2 10-2V4c-3 0-7-1-10 2v15',
  anchor: 'm10 14 4-4m-5 1-2 2a4 4 0 1 0 5 5l3-3m0-2 2-2a4 4 0 1 0-5-5L9 9',
  rocket: 'M8 16c1-5 5-12 13-13 0 8-7 13-13 13Zm4-9H7L3 12l6 1m8-1v5l-5 4-1-6m-5 0c-2 1-3 3-3 6 3 0 5-1 6-3m6-9h.1',
  sliders: 'M3 7h3m6 0h9M3 17h9m6 0h3M6 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0Zm6 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z',
  table: 'M3 4h18v16H3zM3 9h18M3 14.5h18M10 9v11',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
  connect: 'M3 4h8v5H3zM13 15h8v5h-8zM7 9v5q0 3 3 3h3',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  filter: 'M3 5h18l-7 8v6l-4 2v-8Z',
  pen: 'M16 4a3 3 0 0 1 4 4L8 20l-5 1 1-5ZM14 6l4 4',
  bolt: 'M14 2 4 14h7l-1 8 10-12h-7z',
  terminal: 'm4 6 6 6-6 6m9 0h7',
  enter: 'M20 5v10H5m5-5-5 5 5 5',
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

export function frameworkIcon(id: 'vanilla' | 'react' | 'vue3') {
  const shape = {
    vanilla: '<rect width="24" height="24" rx="4" fill="#f9da47"/><path fill="#222832" d="M9.2 10h2.2v7.6c0 3.4-3.9 4.6-6 2l1.5-1.4c1 1.3 2.3.9 2.3-.7zm10.9 1.5-1.6 1.1c-1.6-2-3.9-.2-2 1 1.5 1 4.6 1.4 4.6 4.1 0 4.1-5.8 4.3-7.7 1.1l1.8-1c1.5 2.2 4.8 1.1 3.3-.5-1.3-1.1-4.8-1.4-4.8-4.4 0-3.3 4.6-4.3 6.4-1.4"/>',
    vue3: '<path fill="#3abd89" d="M0 2h5.2L12 14 18.8 2H24L12 23Z"/><path fill="#294262" d="M5.2 2h4.3L12 6.5 14.5 2h4.3L12 14Z"/>',
    react: '<g fill="none" stroke="#078fc4" stroke-width="1.25">' + [0, 60, 120].map(angle => `<ellipse cx="12" cy="12" rx="11" ry="4.25" transform="rotate(${angle} 12 12)"/>`).join('') + '</g><circle cx="12" cy="12" r="2.2" fill="#078fc4"/>'
  }
  return `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">${shape[id]}</svg>`
}
