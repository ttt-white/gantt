import type VanillaGantt from '../VanillaGantt'
import type { GanttKey, RowEntry, VirtualWindow } from '../types/internal'
import { HOUR } from '../utils/constants'
import { toTime } from '../utils/time'

type Row = Record<string, any>
type IndexedTask = Record<string, any> & {
  __rowId: GanttKey
  __rowRecord: Row
  __sourceIndex: number
  __startTime: number
  __endTime: number
  __filterMatched: boolean
}

function dictionary<T>(): Record<string, T> {
  return Object.create(null)
}

// Build the time bounds, source positions and lookups in the same pass. The
// input arrays stay in their original order for callbacks and drag writes.
export function buildRowIndex(gantt: VanillaGantt) {
  const flatRows: Row[] = []
  const visibleRows: Row[] = []
  const visibleRowEntries: RowEntry[] = []
  const visibleEntryById = dictionary<RowEntry>()
  const rowById = dictionary<Row>()
  const tasksByRowId = dictionary<IndexedTask[]>()
  const sortedTasksByRowId = dictionary<IndexedTask[]>()
  const maxTaskDurationByRowId = dictionary<number>()
  const descendantKeysByRowId = dictionary<GanttKey[]>()
  const allTasks: IndexedTask[] = []
  const taskByKey = dictionary<IndexedTask>()
  const { tasksField } = gantt.taskBar
  const filterActive = gantt.isFilterActive
  const includeRowTasks = gantt.filterIncludeRowTasksOnMatch
  const visibleKeys = new Set<GanttKey>()
  let earliest = Infinity
  let latest = -Infinity

  function indexRow(record: Row, level: number): boolean {
    const key = gantt.recordKey(record)
    const row: Row = { ...record, __recordKey: key, level }
    flatRows.push(row)
    rowById[key] = row
    const matchedRow = filterActive && gantt.matchesRowFilter(row)
    const keepAll = !filterActive || (matchedRow && includeRowTasks)
    const source = Array.isArray(record[tasksField]) ? record[tasksField] : []
    const tasks: IndexedTask[] = []
    let hasMatch = false
    let sorted = true
    let lastStart = -Infinity
    let maxDuration = 0
    for (let index = 0; index < source.length; index++) {
      const original = source[index]
      const start = toTime(gantt.taskStart(original))
      const end = toTime(gantt.taskEnd(original))
      const task: IndexedTask = {
        ...original,
        __rowId: key,
        __rowRecord: row,
        __sourceIndex: index,
        __startTime: start,
        __endTime: end,
        __filterMatched: false
      }
      task.__filterMatched = filterActive && gantt.matchesTaskFilter(task, row)
      if (task.__filterMatched) hasMatch = true
      if (!keepAll && !task.__filterMatched) continue

      tasks.push(task)
      allTasks.push(task)
      const taskKey = gantt.taskKey(task)
      if (taskKey != null && taskByKey[taskKey] === undefined) taskByKey[taskKey] = task
      if (Number.isFinite(start)) earliest = Math.min(earliest, start)
      if (Number.isFinite(end)) latest = Math.max(latest, end)
      if (Number.isFinite(start) && Number.isFinite(end)) maxDuration = Math.max(maxDuration, end - start)
      const order = sortableStart(task)
      if (order < lastStart) sorted = false
      lastStart = order
    }
    row.__filterMatched = matchedRow
    row.__taskFilterMatched = hasMatch
    tasksByRowId[key] = tasks
    sortedTasksByRowId[key] = sorted ? tasks : tasks.slice().sort((a, b) => sortableStart(a) - sortableStart(b))
    maxTaskDurationByRowId[key] = maxDuration

    let visible = !filterActive || matchedRow || hasMatch
    const descendants: GanttKey[] = []
    for (const child of record.children || []) {
      const childKey = gantt.recordKey(child)
      if (indexRow(child, level + 1)) visible = true
      descendants.push(childKey)
      for (const id of descendantKeysByRowId[childKey]) descendants.push(id)
    }
    descendantKeysByRowId[key] = descendants
    if (filterActive && visible) visibleKeys.add(key)
    return visible
  }

  let bodyHeight = 0
  function addVisibleRows(records: Row[]) {
    for (const record of records) {
      const key = gantt.recordKey(record)
      if (filterActive && !visibleKeys.has(key)) continue
      const row = rowById[key]
      const height = gantt.rowHeight(row)
      const entry = { row, height, top: bodyHeight, bottom: bodyHeight + height }
      visibleRows.push(row)
      visibleRowEntries.push(entry)
      visibleEntryById[key] = entry
      bodyHeight = entry.bottom
      if (record.children && gantt.isExpanded(row)) addVisibleRows(record.children)
    }
  }

  for (const record of gantt.options.records) indexRow(record, 0)
  addVisibleRows(gantt.options.records)
  const startTime = Number.isFinite(earliest) ? earliest : Date.now()
  return {
    flatRows, visibleRows, visibleRowEntries, visibleEntryById, rowById, tasksByRowId,
    sortedTasksByRowId, maxTaskDurationByRowId, descendantKeysByRowId, allTasks,
    taskByKey, bodyHeight, startTime, endTime: Number.isFinite(latest) ? latest : startTime + 24 * HOUR
  }
}

export type RowIndex = ReturnType<typeof buildRowIndex>

function sortableStart(task: IndexedTask) {
  return Number.isFinite(task.__startTime) ? task.__startTime : Infinity
}

function lowerBound(tasks: IndexedTask[], time: number) {
  let low = 0
  let high = tasks.length
  while (low < high) {
    const mid = Math.floor((low + high) / 2)
    if (sortableStart(tasks[mid]) < time) low = mid + 1
    else high = mid
  }
  return low
}

export function tasksInWindow(rows: RowIndex, rowKey: GanttKey, window: VirtualWindow) {
  const tasks = rows.sortedTasksByRowId[rowKey] || []
  if (!tasks.length) return tasks
  // A task that began before the left edge may still overlap the viewport.
  const from = lowerBound(tasks, window.timeStart - rows.maxTaskDurationByRowId[rowKey])
  const to = lowerBound(tasks, window.timeEnd)
  const result: IndexedTask[] = []
  for (let index = from; index < to; index++) {
    const task = tasks[index]
    if (Number.isFinite(task.__endTime) && task.__endTime > window.timeStart) result.push(task)
  }
  return result
}
