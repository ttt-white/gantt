import { resolve } from 'node:path'
import { chromium } from 'playwright'

// Both versions use the same browser, data and viewport. Point GANTT_BASELINE
// at another built package's dist directory to compare the UMD bundles.
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
const samples = 7

async function measure(directory) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  if (process.env.GANTT_BENCHMARK_DEBUG) page.on('console', message => console.error(message.text()))
  await page.setContent('<style>*{box-sizing:border-box}</style><div id="chart" style="width:1200px;height:720px"></div>')
  await page.addStyleTag({ path: resolve(directory, 'VanillaGantt.css') })
  await page.addScriptTag({ path: resolve(directory, 'VanillaGantt.umd.js') })
  const result = await page.evaluate(async count => {
    const { VanillaGantt } = window.VanillaGantt
    const host = document.getElementById('chart')
    const start = new Date(2026, 0, 5, 8).getTime()
    const hour = 3600000
    const base = {
      minDate: start, maxDate: start + 24 * hour, rowHeight: 48,
      timelineHeader: { scales: [{ unit: 'hour', step: 1, colWidth: 72 }] },
      virtualScroll: { enabled: true, rowBufferPx: 240, bufferPx: 240 }
    }
    const median = values => Number(values.sort((a, b) => a - b)[Math.floor(values.length / 2)].toFixed(2))
    function sample(fn) {
      const timings = []
      for (let i = 0; i < count + 2; i++) {
        const before = performance.now()
        fn()
        if (i >= 2) timings.push(performance.now() - before)
      }
      return median(timings)
    }
    const result = {}
    const rows = Array.from({ length: 50000 }, (_, i) => ({
      id: `r${i}`, name: `Station ${i}`,
      tasks: [{ id: `t${i}`, title: `Task ${i}`, startDate: start + i % 8 * hour, endDate: start + (i % 8 + 2) * hour }]
    }))
    for (const n of [10000, 50000]) {
      console.debug('Mounting', n, 'rows')
      const options = { ...base, records: rows.slice(0, n) }
      result[`mount${n}RowsMs`] = sample(() => {
        const chart = new VanillaGantt(host, options)
        host.getBoundingClientRect()
        chart.destroy()
      })
    }
    console.debug('Looking up tasks')
    const scrollSamples = []
    const chart = new VanillaGantt(host, {
      ...base, records: rows,
      performance: { enabled: true, onRender: value => scrollSamples.push(value) }
    })
    const lookupBatch = () => {
      for (let i = 0; i < 100; i++) {
        if (!chart.findTaskByKey(`t${49999 - i}`)) throw new Error('Missing benchmark task')
      }
    }
    // Adapt the batch count to the browser timer resolution. Always report
    // milliseconds per 100 lookups, even when they take less than one tick.
    let batches = 1
    while (batches < 4096) {
      const before = performance.now()
      for (let i = 0; i < batches; i++) lookupBatch()
      if (performance.now() - before >= 5) break
      batches *= 2
    }
    const lookupTime = sample(() => {
      for (let i = 0; i < batches; i++) lookupBatch()
    })
    result.lookup100TasksMs = Number((lookupTime / batches).toFixed(5))
    console.debug('Scrolling')
    const frame = () => new Promise(done => requestAnimationFrame(done))
    await frame()
    scrollSamples.length = 0
    const scroll = host.querySelector('.vg-scroll')
    for (let i = 1; i <= 16; i++) {
      scroll.scrollTop = 1400 * i
      scroll.scrollLeft = i % 2 * 460
      await frame()
      await frame()
    }
    if (!scrollSamples.length) throw new Error('Browser did not render a scroll frame')
    result.scrollBodyMs = median(scrollSamples.map(value => value.totalDuration))
    result.maxRowsInScrollWindow = Math.max(...scrollSamples.map(value => value.renderedRowCount))
    chart.destroy()
    const tasks = Array.from({ length: 20000 }, (_, id) => ({
      id: `d${id}`, status: id % 5 ? 'ready' : 'done', height: 28,
      startDate: start + id * 4000, endDate: start + (id + 1) * 4000
    }))
    console.debug('Filtering dense tasks')
    const dense = new VanillaGantt(host, {
      ...base, records: [{ id: 'r', name: 'Dense', tasks }],
      taskBar: { denseRender: { enabled: true, maxTaskWidth: 5, fill: '#326bde' } }
    })
    result.denseFilter20000TasksMs = sample(() => dense.setFilter({ statuses: ['ready'] }))
    result.densePathCount = host.querySelectorAll('.vg-task-dense').length
    if (!result.densePathCount) throw new Error('Dense tasks were not rendered')
    dense.destroy()
    return result
  }, samples)
  await page.close()
  return result
}

try {
  const report = { chromium: browser.version(), samples }
  if (process.env.GANTT_BASELINE) report.baseline = await measure(process.env.GANTT_BASELINE)
  report.current = await measure('packages/gantt/dist')
  console.log(JSON.stringify(report, null, 2))
} finally {
  await browser.close()
}
