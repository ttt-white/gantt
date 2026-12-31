import assert from 'node:assert/strict'
import { resolve } from 'node:path'

export async function checkVirtualScroll(page) {
  await page.goto('about:blank')
  await page.setContent('<div id="chart" style="width:850px;height:420px"></div>')
  await page.addStyleTag({ path: resolve('packages/gantt/dist/VanillaGantt.css') })
  await page.addScriptTag({ path: resolve('packages/gantt/dist/VanillaGantt.umd.js') })
  const result = await page.evaluate(async () => {
    const hour = 3600000
    const records = Array.from({ length: 2500 }, (_, id) => ({
      id, name: `Row ${id}`, tasks: [{ id, title: `Task ${id}`, startDate: id * hour, endDate: (id + 2) * hour }]
    }))
    const frames = () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))))
    const el = document.getElementById('chart')
    const chart = new window.VanillaGantt.VanillaGantt(el, {
      records, rowHeight: 42, minDate: 0, maxDate: 2510 * hour,
      timelineHeader: { scales: [{ unit: 'hour', step: 1, colWidth: 68 }] },
      virtualScroll: { enabled: true, bufferPx: 16, rowBufferPx: 16 },
      markLine: { date: hour, content: 'start' }
    })
    const scroll = el.querySelector('.vg-scroll')
    const counts = [el.querySelectorAll('.vg-row').length]
    scroll.scrollTop = 150
    scroll.scrollLeft = 150
    await frames()
    const moved = el.querySelector('.vg-row').textContent.trim()
    chart.scrollToRow(1800)
    await frames()
    const rowJump = [...el.querySelectorAll('.vg-row')].some(row => row.textContent.trim() === 'Row 1800')
    chart.scrollToTask(2499, { highlight: false })
    await frames()
    const silentJump = Boolean(el.querySelector('[data-task-key="2499"]'))
    const originalLeft = chart.scrollLeft
    chart.setOptions({ timelineHeader: { scales: [{ unit: 'hour', step: 1, colWidth: 136 }] } })
    await frames()
    const zoomed = scroll.scrollLeft === originalLeft * 2 && Boolean(el.querySelector('[data-task-key="2499"]'))
    chart.setOptions({ timelineHeader: { scales: [{ unit: 'hour', step: 1, colWidth: 68 }] } })
    await frames()
    const restored = scroll.scrollLeft === originalLeft && chart.scrollLeft === originalLeft
    chart.scrollToTask(2499)
    await frames()
    const last = Boolean(el.querySelector('[data-task-key="2499"]'))
    counts.push(el.querySelectorAll('.vg-row').length)
    chart.setOptions({ minDate: '', maxDate: '' })
    chart.setFilter({ taskKeys: [0, 1, 2] })
    await frames()
    const filtered = Boolean(el.querySelector('[data-task-key="0"]'))
    const offsets = [chart.scrollTop, chart.scrollLeft]
    chart.clearFilter()
    chart.setOptions({ minDate: hour, maxDate: 2510 * hour })
    chart.scrollToTask(2499)
    await frames()
    chart.setOptions({ records: records.slice(0, 3) })
    const sideOffset = new DOMMatrix(getComputedStyle(el.querySelector('.vg-left-body-inner')).transform).m42
    chart.setOptions({ maxDate: 5 * hour })
    await frames()
    const first = Boolean(el.querySelector('[data-task-key="0"]'))
    counts.push(el.querySelectorAll('.vg-row').length)
    chart.destroy()
    return { counts, moved, first, last, zoomed, restored, rowJump, silentJump, filtered, offsets, sideOffset, children: el.childElementCount }
  })
  assert.ok(result.counts.every(count => count > 0 && count < 20))
  assert.equal(result.moved, 'Row 3')
  assert.equal(result.rowJump, true, 'scrollToRow must update the virtual row window')
  assert.equal(result.silentJump, true, 'scrollToTask must work with highlight disabled')
  assert.equal(result.filtered, true, 'filtering must clamp both axes of an inferred timeline')
  assert.deepEqual(result.offsets, [0, 0])
  assert.equal(result.sideOffset, 0, 'row labels must align after records shrink')
  assert.equal(result.zoomed, true, 'zooming must preserve the visible start time')
  assert.equal(result.restored, true, 'changing the scale back must restore the scroll offset')
  assert.equal(result.last, true)
  assert.equal(result.first, true)
  assert.equal(result.children, 0)
  console.log('UMD, virtual scrolling, range contraction and destroy passed.')
}
