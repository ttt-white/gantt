import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { checkDocumentation } from './documentation.mjs'
import { checkBoardTooltips, checkTooltipOptions, checkTouchTooltips } from './tooltip.mjs'
import { checkVirtualScroll } from './scroll.mjs'

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } })
page.setDefaultTimeout(10000)
const servers = []
const errors = []
page.on('pageerror', error => errors.push(error.message))
page.on('console', message => {
  if (message.type() === 'error') errors.push(message.text())
})
page.on('response', response => {
  if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`)
})

// Exercise a nested deployment path like GitHub Pages, with no SPA fallback.
async function serve(directory) {
  const server = await preview({
    configFile: false, logLevel: 'error', base: '/gantt/', appType: 'mpa',
    build: { outDir: resolve(directory) }, preview: { host: '127.0.0.1', port: 0 }
  })
  servers.push(server)
  return server.resolvedUrls.local[0]
}

async function drag(locator, distance) {
  const box = await locator.boundingBox()
  assert.ok(box)
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + distance, y, { steps: 8 })
  await page.mouse.up()
}

async function checkIntegration() {
  await page.locator('.integration .vg-task-fo').first().waitFor()
  assert.equal(await page.locator('.vg').count(), 1)
  assert.equal(await page.locator('.vg-task-fo').count(), 8)
  const task = page.locator('[data-task-key="a1"]').first()
  await task.click()
  await page.locator('.integration footer').filter({ hasText: '钢板下料 · 08:00' }).waitFor()
  await drag(task, 84)
  await page.locator('.integration footer').filter({ hasText: '钢板下料 · 09:00' }).waitFor()
  await page.mouse.move(1, 1)
  await task.hover()
  assert.equal(await page.getByRole('tooltip').locator('time').first().textContent(), '09:00', 'hover shows the updated start time')
  const checkbox = page.getByRole('checkbox')
  await checkbox.check()
  await task.waitFor({ state: 'detached' })
  assert.equal(await page.locator('.vg-task-fo').count(), 6)
  await checkbox.uncheck()
  await task.waitFor()
  assert.equal(Number(await task.getAttribute('x')), 84, 'drag should update the source task')
}

async function checkSite(url) {
  await page.goto(url)
  await page.locator('#preview .operation').first().waitFor()
  assert.equal(await page.locator('#preview .operation').count(), 14)
  assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').filter(e => e.name.endsWith('.js')).length), 1)
  await checkBoardTooltips(page)
  await page.locator('[data-task-key="0-0"]').click()
  await page.locator('.vg-link-start').first().waitFor()
  await page.getByRole('button', { name: '日视图' }).click()
  assert.ok(await page.locator('.vg-link-start').count() > 0, 'active view should retain dependency selection')
  const board = await page.locator('#preview .vg').elementHandle()
  for (const [width, tableWidth] of [[1100, 172], [1024, 146], [540, 124], [1366, 172]]) {
    await page.setViewportSize({ width, height: 900 })
    await page.waitForFunction(expected => document.querySelector('#preview .vg-table-header-cell').offsetWidth === expected,
      tableWidth)
    if (width >= 1024) {
      await page.waitForFunction(() => {
        const viewport = document.querySelector('#preview .vg-scroll')
        return viewport.scrollWidth <= viewport.clientWidth + 1
      })
    }
    if (width === 1100) assert.ok(await board.evaluate(el => el.isConnected), 'resizing should retain the chart')
    assert.ok(await page.locator('.vg-link-start').count() > 0, 'resizing should retain selection')
    assert.match(await page.locator('.board-hint').textContent(), /钢板下料/)
  }
  await page.locator('#reset').click()
  assert.equal(await page.locator('.vg-link-start').count(), 0)
  await page.getByRole('button', { name: '周视图' }).click()
  assert.equal(await page.locator('#preview .compact').count(), 98)
  await page.getByRole('button', { name: '下一周' }).click()
  assert.match(await page.locator('time').textContent(), /6月30日/)
  await page.locator('#reset').click()
  await page.getByRole('button', { name: '下一天' }).click()
  assert.match(await page.locator('time').textContent(), /6月24日/)
  await page.getByRole('button', { name: '上一天' }).click()
  const nav = page.getByRole('navigation', { name: '示例列表' })
  const list = nav.locator('.example-list')
  const panel = page.locator('.example-panel')
  const item = id => list.locator(`[data-example="${id}"]`)
  async function switchExample(id) {
    await item(id).click()
    await panel.locator('.vg').waitFor()
    await item(id).and(list.locator('[aria-current]')).waitFor()
    assert.equal(await panel.getAttribute('data-example'), id)
    assert.equal(await page.locator('.vg').count(), 1, id)
  }
  async function checkVisibleTask() {
    await page.waitForFunction(() => {
      const chart = document.querySelector('.example-panel .vg-scroll')?.getBoundingClientRect()
      if (!chart || chart.width < 96) return false
      return [...document.querySelectorAll('.vg-task-fo, .vg-task-dense')].some(task => {
        const box = task.getBoundingClientRect()
        return Math.max(chart.left, box.left) < Math.min(innerWidth, chart.right, box.right) - 3 &&
          Math.max(chart.top, box.top) < Math.min(innerHeight, chart.bottom, box.bottom) - 3
      })
    })
  }
  async function checkColumns() {
    const sidebar = await nav.boundingBox()
    const chart = await panel.locator('.vg').boundingBox()
    assert.ok(sidebar.width >= 180 && sidebar.x + sidebar.width <= chart.x + 1, 'examples belong left of the chart')
    assert.ok(chart.width > sidebar.width && chart.y < sidebar.y + sidebar.height)
  }
  await checkColumns()
  assert.equal(await list.locator('a').count(), 21)
  const homeList = await list.elementHandle()
  await page.evaluate(() => window.scrollTo(0, 230))
  await switchExample('basic')
  assert.equal(new URL(page.url()).hash, '#/?demo=basic')
  assert.ok(await homeList.evaluate(node => node.isConnected), 'switching should preserve the homepage sidebar')
  assert.equal(await page.evaluate(() => scrollY), 230)
  await page.locator('#demo select').selectOption('day')
  await switchExample('basic')
  assert.equal(await page.locator('#demo select').inputValue(), 'day', 'clicking the active example should preserve the current chart')
  await switchExample('table-columns')
  await page.goBack()
  await page.locator('.example-panel[data-example=basic] .vg').waitFor()
  await page.goForward()
  await page.locator('.example-panel[data-example=table-columns] .vg').waitFor()
  await page.reload()
  await page.locator('.home .example-panel[data-example=table-columns] .vg').waitFor()
  await page.locator('.primary').click()
  await page.locator('#app > .explorer #preview .vg').waitFor()
  await checkColumns()
  const desktopList = await list.elementHandle()
  const routes = await list.locator('a').evaluateAll(links => links.map(a => [a.hash, a.textContent])
    .filter(([hash]) => !['#/examples', '#/react', '#/vue3', '#/vanilla'].includes(hash)))
  assert.equal(routes.length, 17)
  const filter = nav.getByRole('combobox', { name: '筛选示例' })
  await filter.selectOption({ label: '性能优化' })
  assert.equal(await list.locator('a:visible').count(), 3)
  await switchExample('virtual-timeline')
  assert.equal(await filter.inputValue(), '性能优化')
  await page.goBack()
  await page.locator('#preview .vg').waitFor()
  assert.equal(await filter.inputValue(), '性能优化')
  await filter.selectOption('')
  assert.equal(await list.locator('a:visible').count(), 21)
  await switchExample('react')
  await panel.locator('.integration .vg').waitFor()
  const scrolled = await list.evaluate(node => node.scrollTop)
  assert.ok(scrolled > 0)
  await switchExample('vue3')
  await panel.locator('.integration h2').filter({ hasText: 'Vue 3' }).waitFor()
  assert.equal(await list.evaluate(node => node.scrollTop), scrolled)
  assert.ok(await desktopList.evaluate(node => node.isConnected), 'the list should remain mounted between examples')
  for (const id of ['react', 'vue3', 'vanilla']) {
    await page.goto(`${url}#/${id}`)
    await checkIntegration()
    assert.match(await page.locator('details code').textContent(), /@wimi\/gantt/)
    await switchExample('examples')
    assert.equal(await page.locator('.integration, .vg-tooltip:visible').count(), 0)
  }
  console.log('Side-by-side examples, history, category filters, chart cleanup and three integrations passed.')
  for (const [hash, title] of routes) {
    await switchExample(hash.slice(2))
    await panel.locator('.example-title h2').filter({ hasText: title }).waitFor()
    assert.equal(new URL(page.url()).hash, hash)
    assert.equal(await panel.locator('#demo .vg').count(), 1, hash)
    assert.equal(await panel.locator('.source').count(), 1)
    await checkVisibleTask()
    if (hash === '#/context-menu') {
      const first = page.locator('[data-task-key="ctx-1"]')
      await first.hover()
      await page.locator('.vg-tooltip').waitFor()
      const point = await first.boundingBox()
      await first.click({ button: 'right', position: { x: 10, y: 10 } })
      const menu = await page.locator('.context-menu').boundingBox()
      assert.ok(Math.abs(menu.x - point.x - 10) < 2 && Math.abs(menu.y - point.y - 10) < 2, 'menu should open at the pointer')
      assert.equal(await page.locator('.vg-tooltip:visible').count(), 0)
      await page.getByRole('button', { name: '编辑' }).click()
      await first.locator('.context-task--editing').waitFor()
      await first.click({ button: 'right' })
      await page.getByRole('button', { name: '删除' }).click()
      await first.waitFor({ state: 'detached' })
    }
    if (hash === '#/row-drag') {
      await page.locator('.vg-task-fo[data-task-key="row-2-task"]').hover()
      const tip = page.getByRole('tooltip')
      await tip.waitFor()
      assert.equal(await tip.locator('.vg-tooltip-name').count(), 0, 'the resource should not repeat the task title')
    }
    if (hash === '#/timeline') {
      const viewport = page.locator('#demo .vg-scroll')
      await viewport.evaluate(el => { el.scrollLeft = 360 })
      const box = await viewport.boundingBox()
      const bar = await page.locator('.vg-task-fo[data-task-key="timeline-task-1"]').boundingBox()
      await page.mouse.move(box.x + 20, bar.y + 12)
      const tip = await page.getByRole('tooltip').boundingBox()
      assert.ok(Math.abs(tip.x + tip.width / 2 - (box.x + box.width / 2)) <= 2, 'anchor to the visible part of a long bar')
    }
    if (hash === '#/work-order-milestone') {
      const order = page.locator('.vg-task-fo[data-task-key="wo-m-1"]')
      await order.hover()
      assert.equal(await order.locator('p').textContent(), '提前 3 天 2 小时')
      const tip = page.getByRole('tooltip')
      assert.equal(await tip.locator('.order-tooltip-delivery').textContent(), '提前 3 天 2 小时')
      assert.match(await tip.textContent(), /JGDD2025501010001/)
      await page.mouse.move(0, 0)
    }
    if (hash === '#/basic') {
      await page.locator('#demo select').selectOption('day')
      await page.locator('.vg-task-fo').first().waitFor()
      assert.equal(await page.locator('.vg-task-fo').count(), 3)
    }
    if (hash === '#/performance-benchmark') {
      await page.locator('.benchmark-metrics').waitFor()
      const rows = await page.locator('.vg-row').count()
      assert.ok(rows > 0 && rows < 500, `expected virtualized rows, found ${rows}`)
    }
    if (hash === '#/dense-visible-tasks') {
      await page.getByRole('button', { name: /滚到前/ }).click()
      await page.locator('.vg-task-dense').first().waitFor()
    }
    assert.deepEqual(errors, [], hash)
  }
  console.log('All 17 feature demos and context menu passed.')
  await checkDocumentation(page, url)
  for (const [hash, selector] of [['#/', '#preview .vg'], ['#/examples', '.example-picker select'], ['#/options', '.docs-page'], ['#/react', '.integration .vg'], ['#/vue3', '.integration .vg']]) {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto(`${url}${hash}`)
    await page.locator(selector).waitFor()
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `mobile overflow ${hash}`)
  }
  const picker = nav.getByRole('combobox', { name: '选择示例' })
  assert.equal(await picker.inputValue(), 'vue3')
  assert.equal(await list.isVisible(), false)
  await picker.selectOption('basic')
  await page.locator('.example-panel[data-example=basic] .vg-task-fo').first().waitFor()
  assert.ok((await page.locator('.vg-task-fo').first().boundingBox()).x < 375)
  await page.setViewportSize({ width: 320, height: 812 })
  for (const [hash] of routes) {
    const id = hash.slice(2)
    await picker.selectOption(id)
    await page.locator(`.example-panel[data-example="${id}"] .vg`).waitFor()
    await checkVisibleTask()
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `mobile overflow ${id}`)
  }
  await picker.selectOption('react')
  await page.locator('.example-panel[data-example=react] .vg').waitFor()
  await page.setViewportSize({ width: 1366, height: 900 })
  await page.waitForFunction(() => {
    const active = document.querySelector('.example-list [aria-current]').getBoundingClientRect()
    const viewport = document.querySelector('.example-list').getBoundingClientRect()
    return active.height && active.y >= viewport.y && active.bottom <= viewport.bottom
  })
  await page.evaluate(() => {
    location.hash = '#/basic'
    location.hash = '#/react'
    location.hash = '#/'
  })
  await page.locator('#preview .vg').waitFor()
  assert.equal(await page.locator('.vg').count(), 1)
  console.log('Mobile layouts and rapid route changes passed.')
}

try {
  const url = process.env.GANTT_SITE_URL || await serve('dist')
  await checkSite(url)
  await checkTouchTooltips(browser, url)
  for (const example of ['react', 'vue3']) {
    await page.goto(await serve(`examples/${example}/dist`))
    await checkIntegration()
    console.log(`Standalone ${example} build passed.`)
  }
  await checkVirtualScroll(page)
  await checkTooltipOptions(page)
  assert.deepEqual(errors, [])
} catch (error) {
  console.error(page.url(), errors)
  throw error
} finally {
  await browser.close()
  await Promise.all(servers.map(server => server.close()))
}
