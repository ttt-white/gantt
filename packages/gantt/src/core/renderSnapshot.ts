import type { RenderSnapshot, VirtualWindow } from '../types/internal'
import { toTime } from '../utils/time'

export function buildRenderSnapshot(gantt: any): RenderSnapshot {
  const xWindow = gantt.activeVirtualWindow || gantt.virtualWindow
  const yWindow = gantt.activeVirtualRowWindow || gantt.virtualRowWindow
  const dependencySnapshot = gantt.buildDependencySnapshot()
  const renderedRowEntries = gantt.renderedEntriesInWindow(yWindow)
  const renderedRows = renderedRowEntries.map(entry => entry.row)
  const visibleRowIds = renderedRows.reduce((ids, row) => {
    ids[gantt.recordKey(row)] = true
    return ids
  }, Object.create(null))
  const rowLines = renderedRowEntries.map(({ row, bottom }) => ({ key: gantt.recordKey(row), y: bottom }))
  const visibleTasks = collectVisibleTasks(gantt, renderedRowEntries, xWindow)
  const parentTimelineTasks = collectParentTimelineTasks(gantt, renderedRowEntries, xWindow)
  const renderTasks = [...parentTimelineTasks, ...visibleTasks]
  renderTasks.forEach((task, index) => {
    task.__renderIndex = index
  })
  const taskLayoutByKey = gantt.createTaskLayoutByKey(renderTasks)
  const activeNormalizedLinks = gantt.activeLinkTaskKeys || gantt.dependency.showLinks === true
    ? dependencySnapshot.normalizedLinks
    : []
  const visibleLinks = activeNormalizedLinks.filter(link => taskLayoutByKey[link.from] && taskLayoutByKey[link.to])
  const connectedTaskKeys = visibleLinks.reduce((map, link) => {
    map[link.from] = true
    map[link.to] = true
    return map
  }, Object.create(null))
  const visibleMilestones = collectVisibleMilestones(gantt, visibleTasks, xWindow)
  const baseUnits = gantt.baseUnits
  const majorUnits = gantt.majorUnits
  const verticalLines = baseUnits.map(unit => ({ key: `line-${unit.key}`, x: unit.x, startDate: unit.startDate }))
  const backgroundShades = collectBackgroundShades(gantt, majorUnits)
  const visibleBackgroundRanges = collectVisibleBackgroundRanges(gantt, xWindow)
  const visibleRowBackgroundRanges = collectVisibleRowBackgroundRanges(gantt, visibleRowIds, xWindow)

  return {
    xWindow,
    yWindow,
    renderedRowEntries,
    renderedRows,
    visibleRowIds,
    rowLines,
    verticalLines,
    backgroundShades,
    visibleBackgroundRanges,
    visibleRowBackgroundRanges,
    visibleTasks,
    parentTimelineTasks,
    renderTasks,
    stripedTasks: renderTasks.filter(task => task.striped),
    visibleMilestones,
    taskLayoutByKey,
    dependencySnapshot,
    normalizedLinks: dependencySnapshot.normalizedLinks,
    linkKeySet: dependencySnapshot.linkKeySet,
    linkAdjacencyByTaskKey: dependencySnapshot.linkAdjacencyByTaskKey,
    firstLinkGroupByTaskKey: dependencySnapshot.firstLinkGroupByTaskKey,
    activeNormalizedLinks,
    visibleLinks,
    connectedTaskKeys,
    markLines: gantt.markLines
  }
}

export function collectVisibleTasks(gantt: any, renderedRowEntries: any[], xWindow: VirtualWindow) {
  const tasks = []
  let visibleIndex = 0
  renderedRowEntries.forEach(({ row, top }) => {
    if (row.children) return
    const rowKey = gantt.recordKey(row)
    const rowTasks = gantt.tasksInWindow(rowKey, xWindow)
    if (gantt.denseRenderOptions) {
      collectVisibleTasksForDenseRender(gantt, row, top, rowTasks, tasks, rowKey, visibleIndex)
      visibleIndex += rowTasks.length
      return
    }
    rowTasks.forEach(task => {
      tasks.push({
        ...task,
        __rowId: rowKey,
        __rowRecord: row,
        __rowTop: top
      })
    })
  })
  return tasks
}

function collectVisibleTasksForDenseRender(
  gantt: any,
  row: Record<string, any>,
  top: number,
  rowTasks: Record<string, any>[],
  tasks: Record<string, any>[],
  rowKey: string | number,
  visibleIndex: number
) {
  const groups = new Map<string, any>()
  const start = gantt.startTime
  const scale = gantt.pxPerMs
  const minWidth = gantt.taskMinWidth

  rowTasks.forEach((task, index) => {
    const startTime = task.__startTime
    const endTime = task.__endTime
    const width = Math.max(minWidth, (endTime - startTime) * scale)
    if (!gantt.shouldDenseRenderTask(task, width)) {
      tasks.push({
        ...task,
        __rowId: rowKey,
        __rowRecord: row,
        __rowTop: top
      })
      return
    }

    const style = gantt.denseTaskStyle(task, row, visibleIndex + index)
    const groupKey = `${rowKey}::${style.fill}::${style.opacity}::${style.className || ''}::${style.shape || 'rect'}`
    const x = (startTime - start) * scale
    const y = top + gantt.taskOffsetY(task)
    const height = style.height

    let group = groups.get(groupKey)
    if (!group) {
      group = {
        [gantt.options.taskKeyField]: `__dense_${rowKey}_${groups.size}`,
        [gantt.taskBar.startDateField]: startTime,
        [gantt.taskBar.endDateField]: endTime,
        [gantt.taskBar.statusField]: gantt.taskStatus(task),
        __rowId: rowKey,
        __rowRecord: row,
        __rowTop: top,
        __denseGroup: {
          fill: style.fill,
          opacity: style.opacity,
          className: style.className,
          shape: style.shape,
          entries: [],
          count: 0
        },
        height,
        offsetY: y - top
      }
      groups.set(groupKey, group)
    }
    group[gantt.taskBar.startDateField] = Math.min(group[gantt.taskBar.startDateField], startTime)
    group[gantt.taskBar.endDateField] = Math.max(group[gantt.taskBar.endDateField], endTime)
    group.__denseGroup.entries.push({
      x,
      y,
      width,
      height
    })
    group.__denseGroup.count += 1
  })

  groups.forEach(group => tasks.push(group))
}

export function collectParentTimelineTasks(gantt: any, renderedRowEntries: any[], xWindow: VirtualWindow) {
  const tasks = []
  renderedRowEntries.forEach(({ row, top }) => {
    if (!row.children || gantt.isExpanded(row)) return
    const descendantIds = gantt.rowMetrics.descendantKeysByRowId[gantt.recordKey(row)] || []
    let start = Infinity
    let end = -Infinity
    let progressTotal = 0
    let progressCount = 0
    const primaryTasks = []
    // Keep source order for the aggregate status. Avoid spreading unbounded
    // task arrays into Math.min/max, which fails for large collapsed groups.
    for (const recordKey of descendantIds) {
      for (const task of gantt.rowMetrics.tasksByRowId[recordKey] || []) {
        if (!(task.__endTime > xWindow.timeStart && task.__startTime < xWindow.timeEnd)) continue
        if (!gantt.isPrimaryTask(task)) continue
        primaryTasks.push(task)
        start = Math.min(start, task.__startTime)
        end = Math.max(end, task.__endTime)
        const value = gantt.taskProgress(task)
        if (value !== undefined) {
          progressTotal += value
          progressCount++
        }
      }
    }
    if (!primaryTasks.length) return
    const progress = progressCount ? Math.round(progressTotal / progressCount) : undefined

    tasks.push({
      [gantt.options.taskKeyField]: `${gantt.recordKey(row)}__aggregate`,
      [gantt.taskBar.startDateField]: start,
      [gantt.taskBar.endDateField]: end,
      [gantt.taskBar.progressField]: progress,
      [gantt.taskBar.statusField]: gantt.taskStatus(primaryTasks[0]),
      title: row.name,
      subtitle: `${primaryTasks.length} 个工单`,
      workStatus: gantt.aggregateWorkStatus(primaryTasks),
      completed: primaryTasks.every(task => task.completed),
      predecessorIncomplete: primaryTasks.some(task => task.predecessorIncomplete),
      height: Math.max(28, gantt.rowHeight(row) - 12),
      offsetY: 6,
      parentAggregate: true,
      __rowId: gantt.recordKey(row),
      __rowRecord: row,
      __rowTop: top
    })
  })
  return tasks
}

export function collectVisibleMilestones(gantt: any, visibleTasks: any[], xWindow: VirtualWindow) {
  const milestones = []
  visibleTasks.forEach(task => {
    gantt.taskMilestones(task).forEach((milestone, index) => {
      const date = toTime(gantt.milestoneDate(milestone))
      if (!Number.isFinite(date)) return
      if (date < xWindow.timeStart || date > xWindow.timeEnd) return
      milestones.push({ task, milestone, index })
    })
  })
  return milestones
}

export function collectBackgroundShades(gantt: any, majorUnits: any[]) {
  const fill = gantt.grid.alternatingBackgroundColor
  if (!fill) return []
  return majorUnits.filter(unit => unit.dateIndex % 2 === 0).map(unit => ({
    key: `shade-${unit.key}`,
    x: unit.x,
    width: unit.width,
    fill
  }))
}

export function collectVisibleBackgroundRanges(gantt: any, xWindow: VirtualWindow) {
  return (gantt.grid.backgroundRanges || []).filter(range => {
    return toTime(range.endDate) > xWindow.timeStart &&
      toTime(range.startDate) < xWindow.timeEnd
  })
}

export function collectVisibleRowBackgroundRanges(
  gantt: any,
  visibleRowIds: Record<string, boolean>,
  xWindow: VirtualWindow
) {
  return (gantt.grid.rowBackgroundRanges || []).filter(range => {
    return visibleRowIds[range.recordKey] &&
      !gantt.isExpandedParentRow(range.recordKey) &&
      toTime(range.endDate) > xWindow.timeStart &&
      toTime(range.startDate) < xWindow.timeEnd
  })
}
