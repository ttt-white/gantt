import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { checkDocumentation } from './documentation.mjs'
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
  await page.locator('[data-task-key="0-0"]').click()
  await page.locator('.vg-link-start').first().waitFor()
  await page.getByRole('button', { name: '日视图' }).click()
  assert.ok(await page.locator('.vg-link-start').count() > 0, 'active view should retain dependency selection')
  const board = await page.locator('#preview .vg').elementHandle()
  for (const width of [1100, 540, 1366]) {
    await page.setViewportSize({ width, height: 900 })
    await page.waitForFunction(expected => document.querySelector('#preview .vg-table-header-cell').offsetWidth === expected,
      width < 650 ? 120 : 182)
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
  await page.locator('.primary').click()
  await page.locator('.demo-list').waitFor()
  const routes = await page.locator('.demo-list a').evaluateAll(links => links.map(a => [a.hash, a.querySelector('b').textContent]))
  assert.equal(routes.length, 17)
  const filters = page.getByRole('group', { name: '筛选示例' })
  await filters.getByText('性能优化').click()
  assert.equal(await page.locator('.demo-list a:visible').count(), 3)
  await page.locator('.demo-list a[href="#/virtual-timeline"]').click()
  await page.locator('#demo .vg').waitFor()
  await page.goBack()
  await filters.locator('[aria-pressed="true"]').filter({ hasText: '性能优化' }).waitFor()
  await filters.getByText('全部').click()
  assert.equal(await page.locator('.demo-list a:visible').count(), 17)
  await page.locator('#integration-links .react').click()
  await page.locator('.integration .vg').waitFor()
  await page.locator('.switch-example a[href="#/vue3"]').click()
  await page.locator('.integration h2').filter({ hasText: 'Vue 3' }).waitFor()
  assert.equal(await page.locator('.vg').count(), 1)
  for (const id of ['react', 'vue3', 'vanilla']) {
    await page.goto(`${url}#/${id}`)
    await checkIntegration()
    assert.match(await page.locator('details code').textContent(), /@wimi\/gantt/)
    await page.locator('.example-title a').first().click()
    await page.locator('.demo-list').waitFor()
    assert.equal(await page.locator('.vg, .vg-tooltip').count(), 0)
  }
  console.log('Homepage, route cleanup, and three framework integrations passed.')
  for (const [hash, title] of routes) {
    await page.goto(`${url}${hash}`)
    await page.locator('.feature h1').filter({ hasText: title }).waitFor()
    await page.locator('#demo .vg').waitFor()
    assert.equal(await page.locator('.vg').count(), 1, hash)
    if (hash === '#/context-menu') {
      const first = page.locator('[data-task-key="ctx-1"]')
      await first.hover()
      await page.locator('.vg-tooltip').waitFor()
      await first.click({ button: 'right' })
      await page.locator('.context-menu').waitFor()
      assert.equal(await page.locator('.vg-tooltip:visible').count(), 0)
      await page.getByRole('button', { name: '编辑' }).click()
      await first.locator('.context-task--editing').waitFor()
      await first.click({ button: 'right' })
      await page.getByRole('button', { name: '删除' }).click()
      await first.waitFor({ state: 'detached' })
    }
    if (hash === '#/basic') {
      await page.locator('select').selectOption('day')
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
  for (const [hash, selector] of [['#/', '#preview .vg'], ['#/examples', '.demo-list'], ['#/options', '.docs-page'], ['#/react', '.integration .vg'], ['#/vue3', '.integration .vg']]) {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto(`${url}${hash}`)
    await page.locator(selector).waitFor()
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `mobile overflow ${hash}`)
  }
  await page.setViewportSize({ width: 1366, height: 900 })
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
  await checkSite(process.env.GANTT_SITE_URL || await serve('dist'))
  for (const example of ['react', 'vue3']) {
    await page.goto(await serve(`examples/${example}/dist`))
    await checkIntegration()
    console.log(`Standalone ${example} build passed.`)
  }
  await checkVirtualScroll(page)
  assert.deepEqual(errors, [])
} catch (error) {
  console.error(page.url(), errors)
  throw error
} finally {
  await browser.close()
  await Promise.all(servers.map(server => server.close()))
}
