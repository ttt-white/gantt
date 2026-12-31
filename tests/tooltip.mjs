import assert from 'node:assert/strict'
import { resolve } from 'node:path'

async function checkPlacement(page, task) {
  const tip = page.getByRole('tooltip')
  await tip.waitFor()
  const card = await tip.boundingBox()
  const bar = await task.boundingBox()
  const { width, height } = page.viewportSize()
  assert.ok(card.x >= 7 && card.y >= 7 && card.x + card.width <= width - 7 && card.y + card.height <= height - 7,
    `tooltip outside viewport: ${JSON.stringify(card)}`)
  assert.ok(card.y + card.height < bar.y || card.y > bar.y + bar.height ||
    card.x + card.width < bar.x || card.x > bar.x + bar.width, 'the tooltip must leave the task visible')
  assert.ok((await task.getAttribute('aria-describedby')).split(' ').includes(await tip.getAttribute('id')))
  return card
}

export async function checkBoardTooltips(page) {
  const tip = page.getByRole('tooltip')
  const first = page.locator('.vg-task-fo[data-task-key="0-0"]')
  await first.hover({ position: { x: 10, y: 10 } })
  const before = await checkPlacement(page, first)
  assert.equal(await tip.locator('.vg-tooltip-title').textContent(), '钢板下料')
  assert.equal(await tip.locator('.vg-tooltip-meta').textContent(), '已完成')
  assert.equal(await tip.locator('.vg-tooltip-name').textContent(), '激光切割机')
  assert.deepEqual(await tip.locator('time').allTextContents(), ['08:00', '10:00'])
  assert.equal(await tip.locator('.vg-tooltip-duration').textContent(), '2 小时')
  assert.equal((await tip.textContent()).match(/2026-06-23/g)?.length, 1)
  assert.equal(await tip.locator('.vg-tooltip-progress').count(), 0)
  const original = await tip.elementHandle()
  await first.hover({ position: { x: 84, y: 26 } })
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)))
  assert.deepEqual(await tip.boundingBox(), before, 'the board tooltip stays still within a bar')
  assert.ok(await original.evaluate(node => node.isConnected))
  const running = page.locator('.vg-task-fo[data-task-key="0-5"]')
  const last = page.locator('.vg-task-fo[data-task-key="0-4"]')
  await running.hover()
  // Reproduce a queued scroll during the pending hover, independent of test runner speed.
  await last.evaluate(node => {
    const viewport = node.closest('.vg-scroll')
    viewport.addEventListener('mouseover', () => viewport.dispatchEvent(new Event('scroll')), { once: true })
  })
  await last.hover()
  await checkPlacement(page, last)
  assert.match(await tip.textContent(), /成品检测待开始/)
  assert.equal(await tip.locator('.vg-tooltip-duration').textContent(), '1 小时 30 分钟')
  assert.equal(await first.getAttribute('aria-describedby'), null)
  await page.keyboard.press('Escape')
  await tip.waitFor({ state: 'detached' })
  await running.hover()
  await tip.filter({ hasText: '进行中' }).waitFor()
  await page.mouse.down()
  assert.equal(await tip.count(), 0)
  await page.mouse.up()
  await page.mouse.move(1, 1)
  console.log('Board tooltip contents, pinned position, rapid changes, Escape and drag start passed.')
}

export async function checkTouchTooltips(browser, url) {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 1024, height: 768 } })
  try {
    await page.goto(`${url}#/basic`)
    const task = page.locator('.vg-task-fo').first()
    await task.tap()
    await page.waitForTimeout(200)
    assert.equal(await page.getByRole('tooltip').count(), 0, 'a tap should not leave a hover tooltip behind')
    await page.mouse.move(0, 0)
    await task.hover()
    await checkPlacement(page, task)
  } finally {
    await page.close()
  }
  console.log('Touch dismissal and subsequent mouse hover passed.')
}

export async function checkTooltipOptions(page) {
  await page.goto('about:blank')
  await page.setViewportSize({ width: 760, height: 430 })
  await page.setContent('<div id="chart" style="position:fixed;inset:8px"></div>')
  await page.addStyleTag({ path: resolve('packages/gantt/dist/VanillaGantt.css') })
  await page.addScriptTag({ path: resolve('packages/gantt/dist/VanillaGantt.umd.js') })
  await page.evaluate(() => {
    const at = h => new Date(2026, 11, 31, h)
    const tasks = [
      { id: 'one', title: '<b>检验</b>', startDate: at(20), endDate: at(23), percent: 0 },
      { id: 'two', title: '跨年', subtitle: '夜班', startDate: at(23), endDate: at(25), percent: 37.5 },
      { id: 'three', title: 'VeryLongName'.repeat(8), startDate: at(24), endDate: at(26) },
      { id: 'four', startDate: at(21), endDate: at(22), milestones: [{ title: '交付', date: at(23) }] }
    ]
    window.chart = new window.VanillaGantt.VanillaGantt('#chart', {
      minDate: at(20), maxDate: at(36), rowHeight: 78,
      records: tasks.map((task, id) => ({ id, name: `资源 ${id}`, tasks: [task] })),
      taskListTable: { tableWidth: 125, columns: [{ field: 'name', width: 125 }] },
      timelineHeader: { scales: [{ unit: 'hour', step: 1, colWidth: 90 }] },
      taskBar: { tooltip: true, progressField: 'percent', milestoneTooltip: { followCursor: false } }
    })
  })
  const task = id => page.locator(`.vg-task-fo[data-task-key="${id}"]`)
  const first = task('one')
  const tip = page.getByRole('tooltip')
  await first.evaluate(node => node.setAttribute('aria-describedby', 'existing'))
  await first.hover({ position: { x: 15, y: 10 } })
  const start = await checkPlacement(page, first)
  assert.equal(await tip.locator('.vg-tooltip-title').textContent(), '<b>检验</b>')
  assert.equal(await tip.locator('b, .vg-tooltip-meta').count(), 0)
  assert.equal(await first.locator('.vg-task-meta').textContent(), '')
  assert.match(await tip.locator('.vg-tooltip-progress').textContent(), /0%/)
  await tip.evaluate(node => {
    const measure = node.getBoundingClientRect.bind(node)
    node.reads = 0
    node.getBoundingClientRect = () => { node.reads++; return measure() }
  })
  await page.mouse.move(start.x + 100, (await first.boundingBox()).y + 18, { steps: 6 })
  await page.waitForFunction(left => new DOMMatrix(getComputedStyle(document.querySelector('.vg-tooltip')).transform).m41 > left + 80, start.x)
  assert.equal(await tip.evaluate(node => node.reads), 0, 'moving the pointer must not remeasure the tooltip')
  await task('two').hover()
  await checkPlacement(page, task('two'))
  assert.equal(await first.getAttribute('aria-describedby'), 'existing')
  assert.deepEqual(await tip.locator('.vg-tooltip-day').allTextContents(), ['2026-12-31', '2027-01-01'])
  assert.equal(await tip.locator('.vg-tooltip-duration').textContent(), '2 小时')
  assert.equal(await tip.locator('.vg-tooltip-track i').evaluate(node => node.style.width), '37.5%')
  await task('three').hover()
  await checkPlacement(page, task('three'))
  assert.ok(await tip.evaluate(el => el.scrollWidth <= el.clientWidth))
  await task('four').hover()
  assert.equal(await tip.locator('.vg-tooltip-title').textContent(), 'four')
  const milestone = page.locator('.vg-milestone-fo')
  await milestone.hover()
  await checkPlacement(page, milestone)
  assert.match(await tip.textContent(), /交付.*2026-12-31 23:00/)
  await page.mouse.move(0, 0)
  await page.evaluate(() => window.chart.setOptions({ taskBar: {
    tooltip: { followCursor: false }, milestoneTooltip: { className: 'milestone-tip' }
  } }))
  await milestone.hover()
  await page.locator('.milestone-tip[data-side=top]').waitFor()
  await page.mouse.move(0, 0)
  await page.setViewportSize({ width: 760, height: 245 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await task('two').hover()
  await checkPlacement(page, task('two'))
  assert.equal(await tip.getAttribute('data-side'), 'left')
  assert.equal(await tip.evaluate(el => getComputedStyle(el).animationName), 'none')
  await page.mouse.move(0, 0)
  await page.setViewportSize({ width: 240, height: 430 })
  await first.hover()
  await checkPlacement(page, first)
  assert.equal(await tip.getAttribute('data-side'), 'bottom')
  assert.ok(await tip.evaluate(el => el.scrollWidth <= el.clientWidth))
  await page.mouse.move(0, 0)
  await page.setViewportSize({ width: 760, height: 430 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.evaluate(() => window.chart.setOptions({ taskBar: { tooltip: {
    className: 'test-layout', followCursor: false, offsetY: 22, showDelay: 60,
    customLayout: ({ task }) => `<strong>${task.id}</strong>`
  } } }))
  await task('three').hover()
  await page.locator('.test-layout strong').waitFor()
  const custom = await checkPlacement(page, task('three'))
  assert.equal(await tip.textContent(), 'three')
  assert.ok(Math.abs((await task('three').boundingBox()).y - custom.y - custom.height - 22) <= 1)
  await tip.evaluate(el => { el.firstChild.style.cssText = 'display:block;width:300px;height:100px' })
  await page.waitForFunction(x => document.querySelector('.vg-tooltip')?.getBoundingClientRect().x < x - 70, custom.x)
  await checkPlacement(page, task('three'))
  await page.locator('.vg-scroll').evaluate(node => { node.scrollLeft = 10 })
  await tip.waitFor({ state: 'detached' })
  await page.mouse.move(0, 0)
  await page.evaluate(() => window.chart.setOptions({ taskBar: { tooltip: { visible: false } } }))
  await first.hover()
  assert.equal(await page.evaluate(() => window.chart.activeTooltip), null)
  await page.mouse.move(0, 0)
  await page.evaluate(() => window.chart.setOptions({ taskBar: { tooltip: { visible: true, showDelay: 250 } } }))
  await first.hover()
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(() => window.chart.tooltipShowTimer), null)
  await task('two').hover()
  await page.evaluate(() => window.chart.destroy())
  await page.waitForTimeout(300)
  assert.equal(await tip.count(), 0, 'destroy must cancel pending tooltip creation')
  console.log('Default, cross-year, progress, milestone and custom tooltips, edge placement, reduced motion and cleanup passed.')
}
