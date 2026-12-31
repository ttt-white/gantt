import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'
import Gantt, { VanillaGantt } from '../packages/gantt/dist/VanillaGantt.es.js'

// Run the package's data and layout pipeline without mounting an SVG. Browser
// tests cover the public constructor, event delivery, painting and cleanup.
class Schedule extends Gantt {
  constructor(options) {
    super({ clientWidth: 1024, clientHeight: 640 }, options)
  }
  render() {
    this.invalidateRowCache()
  }
}

const hour = 3600000
const task = (id, start, end, extra = {}) => ({ id, startDate: start * hour, endDate: end * hour, ...extra })
const windowAt = (from, to) => ({ timeStart: from * hour, timeEnd: to * hour })
const ids = records => records.map(record => record.id)

test('ES modules and CommonJS expose the same constructor names without a DOM', () => {
  assert.equal(Gantt, VanillaGantt)
  const cjs = createRequire(import.meta.url)('../packages/gantt')
  assert.equal(cjs.default, cjs.VanillaGantt)
  assert.equal(typeof cjs.VanillaGantt.prototype.scrollToTask, 'function')
  assert.throws(() => new Gantt(null), /valid container/)
})

test('indexed tasks preserve source positions and accept numeric and prototype-like keys', () => {
  const tasks = [task('toString', 3, 4), task(0, 0, 2), task('__proto__', 1, 5)]
  const chart = new Schedule({ records: [{ id: 0, tasks }, { id: '__proto__', tasks: [] }] })
  assert.equal(chart.startTime, 0)
  assert.equal(chart.endTime, 5 * hour)
  assert.deepEqual(ids(chart.tasksInWindow(0, windowAt(0, 5))), [0, '__proto__', 'toString'])
  assert.deepEqual(ids(tasks), ['toString', 0, '__proto__'])
  assert.equal(chart.findSourceTask(chart.findTaskByKey('0')), tasks[1])
  assert.equal(chart.findSourceTask(chart.findTaskByKey('__proto__')), tasks[2])
  assert.equal(chart.findTaskByKey('constructor'), null)
  assert.equal(chart.rowTop('__proto__'), 78)
  assert.equal(chart.createTaskPayload(chart.findTaskByKey(0)).sourceTask, tasks[1])
  assert.ok(tasks.every(t => !Object.keys(t).some(k => k.startsWith('__'))))
})

test('custom field mappings and the inferred time range survive filtering and source reordering', () => {
  const a = { code: 'first', start: 3, stop: 6, state: 'done' }
  const b = { code: 'second', start: 7, stop: 10, state: 'open' }
  const jobs = [a, b]
  const chart = new Schedule({
    records: [{ station: 0, jobs }], recordKeyField: 'station', taskKeyField: 'code',
    taskBar: { tasksField: 'jobs', startDateField: 'start', endDateField: 'stop', statusField: 'state' },
    filter: { statuses: ['open'] }
  })
  assert.equal(chart.findTaskByKey('first'), null)
  assert.equal(chart.startTime, 7)
  const indexed = chart.findTaskByKey('second')
  jobs.reverse()
  assert.equal(chart.findSourceTask(indexed), b)
  chart.updateTaskTime(chart.findSourceTask(indexed), 12, 19)
  chart.clearFilter()
  assert.equal(chart.startTime, 3)
  assert.equal(chart.endTime, 19)
  assert.equal(b.start, 12)
  assert.equal(a.start, 3)
})

test('half-open windows retain long overlapping tasks and skip invalid timestamps', () => {
  const tasks = [task('right', 4, 6), task('span', -1, 8), task('left', 0, 2), task('bad', NaN, NaN), task('inside', 2, 4)]
  const chart = new Schedule({ records: [{ id: 'r', tasks }] })
  assert.deepEqual(ids(chart.tasksInWindow('r', windowAt(2, 4))), ['span', 'inside'])
  chart.setFilter({ startDate: 2 * hour, endDate: 4 * hour })
  assert.deepEqual(ids(chart.allTasks), ['span', 'inside'])
  assert.equal(chart.startTime, -hour)
  chart.setOptions({ minDate: 0, maxDate: 10 * hour })
  assert.equal(chart.startTime, 0)
  assert.equal(chart.endTime, 10 * hour)
})

test('nested filters retain ancestors, honor row-only matches, and restore the tree', () => {
  const records = [{ id: 'top', children: [{ id: 'middle', children: [
    { id: 'a', name: 'Paint', tasks: [task(1, 1, 4, { title: 'Batch A' }), task(2, 2, 4)] },
    { id: 'b', name: 'Cut', tasks: [task(3, 4, 5)] }
  ] }] }]
  const chart = new Schedule({ records, filter: { text: 'batch' } })
  assert.deepEqual(ids(chart.visibleRows), ['top', 'middle', 'a'])
  assert.deepEqual(ids(chart.allTasks), [1])
  chart.setFilter({ text: 'PAINT' })
  assert.deepEqual(ids(chart.allTasks), [1, 2])
  chart.setFilter({ includeRowTasksOnMatch: false })
  assert.deepEqual(ids(chart.allTasks), [])
  chart.clearFilter()
  assert.deepEqual(ids(chart.visibleRows), ['top', 'middle', 'a', 'b'])
  assert.equal(chart.bodyHeight, 4 * 78)
})

test('collapsed groups aggregate plan times and progress across children', () => {
  const chart = new Schedule({ records: [{ id: 'top', expanded: false, children: [
    { id: 'a', tasks: [task(1, 1, 4, { progress: 60 }), task(2, 2, 4, { progress: 0 })] },
    { id: 'b', tasks: [task(3, 4, 5), task('load', 0, 8, { lane: 'load', logistics: true })] }
  ] }] })
  const [aggregate] = chart.parentTimelineTasks
  assert.equal(aggregate.startDate, hour)
  assert.equal(aggregate.endDate, 5 * hour)
  assert.equal(aggregate.progress, 30)
  assert.equal(aggregate.subtitle, '3 个工单')
  assert.equal(chart.visibleTasks.length, 0)
})

test('a very large sorted row avoids argument spreading and duplicate sorting', () => {
  const tasks = Array.from({ length: 140000 }, (_, id) => ({ id, startDate: id, endDate: id + 1 }))
  const chart = new Schedule({ records: [{ id: 1, tasks }] })
  assert.equal(chart.endTime, 140000)
  assert.equal(chart.rowMetrics.sortedTasksByRowId[1], chart.rowMetrics.tasksByRowId[1])
  assert.equal(chart.findTaskByKey(139999).id, 139999)
  assert.deepEqual(ids(chart.tasksInWindow(1, { timeStart: 139998, timeEnd: 140000 })), [139998, 139999])
})

test('dependency traversal handles cycles, duplicate edges and nonstandard keys', () => {
  const chart = new Schedule({ dependency: { links: [
    { from: 0, to: ['a', 'b'] }, { from: 'a', to: '__proto__' }, { from: 'b', to: 0 }, { from: 0, to: 'b' }
  ] } })
  assert.equal(chart.normalizedLinks.length, 4)
  assert.deepEqual(Object.keys(chart.linkNetworkByTask(0).taskKeys).sort(), ['0', '__proto__', 'a', 'b'])
  assert.equal(chart.linkNetworkByTask('constructor'), null)
})

test('rest segments merge overlaps and clip each edge of the task', () => {
  const chart = new Schedule({ records: [{ id: 0, tasks: [task(0, 1, 5)] }], taskBar: { restTime: {
    enabled: true, ranges: [task(1, 0, 2), task(2, 1.5, 3), task(3, 4, 6), task(4, 10, 11)]
  } } })
  const segments = chart.taskRestTimeSegments(chart.findTaskByKey(0), 400)
  assert.deepEqual(segments.map(s => [s.left, s.width]), [[0, 200], [300, 100]])
})

test('dense rendering groups styles but preserves individual interactive and milestone tasks', () => {
  const tasks = Array.from({ length: 8 }, (_, id) => task(id, id / 60, (id + 1) / 60))
  tasks[0].milestones = [{ date: 0 }]
  tasks[1].draggable = true
  const chart = new Schedule({ records: [{ id: 0, tasks }], taskBar: { denseRender: {
    enabled: true, maxTaskWidth: 8, fill: ({ task }) => task.id % 2 ? 'red' : 'blue'
  } } })
  const visible = chart.visibleTasks
  assert.deepEqual(ids(visible.slice(0, 2)), [0, 1])
  assert.deepEqual(visible.slice(2).map(t => [t.__denseGroup.fill, t.__denseGroup.count]), [['blue', 3], ['red', 3]])
})

test('dense style callbacks use visible task indexes and resolve height and color once', () => {
  const calls = []
  const chart = new Schedule({
    records: [{ id: 1, tasks: [task(10, 0, 0.01), task(11, 0.02, 0.03)] }, { id: 2, tasks: [task(12, 0, 0.01)] }],
    taskBar: { denseRender: true, barStyle: ({ index, taskRecord }) => {
      calls.push([index, taskRecord.id])
      return { barColor: 'blue', height: 10 + index }
    } }
  })
  const heights = chart.visibleTasks.flatMap(group => group.__denseGroup.entries.map(entry => entry.height))
  assert.deepEqual(heights, [10, 11, 12])
  assert.deepEqual(calls, [[0, 10], [1, 11], [2, 12]])
})

test('a drag predicate can opt a single short task out of batching', () => {
  const chart = new Schedule({
    records: [{ id: 0, tasks: [task(0, 0, 0.01), task(1, 0.03, 0.04)] }],
    taskBar: { denseRender: true, draggable: ({ taskKey }) => taskKey === 0 }
  })
  assert.equal(chart.visibleTasks[0].id, 0)
  assert.equal(chart.visibleTasks[1].__denseGroup.count, 1)
})
