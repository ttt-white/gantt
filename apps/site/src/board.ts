import { VanillaGantt, type GanttTaskBarCustomLayoutContext, type VanillaGanttOptions } from '@wimi/gantt'
import { icon, type Icon } from './icons'

const resources: [Icon, string][] = [
  ['layers', '激光切割机'], ['drill', '数控加工中心'], ['flame', '热处理炉'], ['box', '装配工作站'], ['scan', '质量检测台'],
  ['layers', '液压冲床'], ['bolt', '焊接工作站'], ['sliders', '表面处理线'], ['box', '包装工作站']
]

// The final field is the preceding operation in the same production run.
const operations: [number, string, number, number, number?][] = [
  [0, '钢板下料', 8, 10], [1, '壳体精铣', 10.5, 13, 0], [2, '壳体淬火', 13.5, 15.5, 1],
  [3, '壳体组装', 16, 18, 2], [4, '成品检测', 18.5, 20, 3],
  [0, '支架切割', 11.5, 14.5], [1, '支架钻孔', 15, 17.5, 5], [2, '支架回火', 18, 20, 6],
  [2, '轴套退火', 8.5, 11], [3, '轴套装配', 11.5, 14, 8], [4, '精度检验', 14.5, 16.5, 9],
  [0, '面板冲裁', 16, 19], [3, '底座装配', 8, 10], [4, '外观检查', 10.5, 12.5, 12],
  [5, '定位板冲压', 8.5, 11.5], [6, '定位板焊接', 12, 14, 14], [7, '定位板喷涂', 14.5, 17, 15], [8, '定位板装箱', 17.5, 20, 16],
  [5, '托盘成型', 13, 15], [6, '托盘焊接', 15.5, 18, 18], [7, '托盘抛光', 18.5, 20, 19],
  [6, '边框点焊', 8, 10], [7, '边框喷涂', 10.5, 13, 21], [8, '边框装箱', 13.5, 16.5, 22],
  [5, '底板冲孔', 16, 19.5], [8, '配件装袋', 9.5, 11.5]
]

const at = (day: number, hour = 0) => new Date(2026, 5, 23 + day, 0, hour * 60)
const date = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric' })
const time = (value: Date) => value.toTimeString().slice(0, 5)
const statusLabels = { done: '已完成', active: '进行中', waiting: '待开始' }
const hint = '拖动任务调整排程，点击查看工序依赖'

function makeDay(day: number, rowCount: number) {
  return operations.map(([row, title, from, to, previous], index) => ({
    row, id: `${day}-${index}`, title, startDate: at(day, from), endDate: at(day, to),
    status: to <= 12 ? 'done' : from < 12 ? 'active' : 'waiting',
    height: 36, previous: previous === undefined ? null : `${day}-${previous}`
  })).filter(task => task.row < rowCount)
}

export function mountBoard(root: HTMLElement, home: boolean) {
  const rows = home ? resources.slice(0, 5) : resources
  const container = root.querySelector<HTMLElement>('#preview')!
  const label = root.querySelector('time')!
  const detail = root.querySelector<HTMLElement>('.board-hint')!
  const days = new Map<number, ReturnType<typeof makeDay>>()
  const modes = root.querySelectorAll<HTMLButtonElement>('[data-mode]')
  const steps = root.querySelectorAll<HTMLButtonElement>('[data-step]')
  let day = 0
  let week = false
  let width = container.clientWidth
  let chart: VanillaGantt

  function showTask({ task, startDate, endDate }: GanttTaskBarCustomLayoutContext) {
    detail.textContent = `${task.title} · ${date.format(startDate)} ${time(startDate)} – ${time(endDate)}`
  }

  const resourceWidth = () => width < 690 ? 124 : width < 800 ? 146 : 172

  function resourceTable(tableWidth: number): VanillaGanttOptions['taskListTable'] {
    return {
      tableWidth, columnResizable: false,
      columns: [{
        field: 'name', title: '生产资源', width: tableWidth,
        renderCell: ({ row }) => `<span class="machine">${icon(row.symbol as Icon)}${row.name}</span>`
      }]
    }
  }

  function timeline(tableWidth: number): VanillaGanttOptions['timelineHeader'] {
    return {
      scales: [{
        unit: week ? 'day' : 'hour', step: 1, rowHeight: 42,
        colWidth: Math.max(week ? 84 : 50, (width - tableWidth) / (week ? 7 : 12)),
        format: ({ startDate }) => week ? date.format(startDate) : time(startDate)
      }]
    }
  }

  function draw() {
    const count = week ? 7 : 1
    const tasks = Array.from({ length: count }, (_, i) => {
      if (!days.has(day + i)) days.set(day + i, makeDay(day + i, rows.length))
      return days.get(day + i)!
    }).flat()
    label.textContent = week ? `${date.format(at(day))} – ${date.format(at(day + 6))}` :
      `${at(day).getFullYear()}年${date.format(at(day))}`
    detail.textContent = hint
    steps.forEach(button => {
      button.ariaLabel = `${button.dataset.step === '1' ? '下一' : '上一'}${week ? '周' : '天'}`
    })
    modes.forEach(button => button.setAttribute('aria-pressed', String(week === (button.dataset.mode === 'week'))))
    const tableWidth = resourceWidth()
    const options: VanillaGanttOptions = {
      records: rows.map(([symbol, name], id) => ({ id, name, symbol, tasks: tasks.filter(task => task.row === id) })),
      minDate: at(day, week ? 0 : 8), maxDate: at(day + count - 1, week ? 24 : 20),
      rowHeight: 60,
      taskListTable: resourceTable(tableWidth),
      timelineHeader: timeline(tableWidth),
      grid: {
        backgroundColor: '#fff', alternatingBackgroundColor: '#fff',
        verticalLine: { lineColor: '#e9edf5' }, horizontalLine: { lineColor: '#e9edf5' }
      },
      taskBar: {
        offsetY: 12, draggable: true, dragStep: 15 * 60 * 1000,
        subLabelText: task => statusLabels[task.status as keyof typeof statusLabels],
        tooltip: { followCursor: false, showDelay: 100, className: 'board-tooltip' },
        customLayout: ({ task }) => `<div class="operation ${task.status} ${week ? 'compact' : ''}">${week ? '' : task.title}</div>`,
        onClick: showTask, onDragEnd: showTask
      },
      dependency: {
        links: tasks.flatMap(({ previous, id }) => previous ? [{ from: previous, to: id }] : []),
        highlightConnected: true, dimOpacity: 0.32,
        linkLineStyle: { lineColor: '#6f88ce', lineWidth: 1.5 }
      }
    }
    chart?.destroy()
    chart = new VanillaGantt(container, options)
  }

  steps.forEach(button => button.onclick = () => {
    day += Number(button.dataset.step) * (week ? 7 : 1)
    draw()
  })
  modes.forEach(button => button.onclick = () => {
    if (button.ariaPressed === 'true') return
    week = button.dataset.mode === 'week'
    draw()
  })
  root.querySelector<HTMLButtonElement>('#reset')!.onclick = () => {
    days.clear()
    day = 0
    week = false
    draw()
  }
  draw()
  const observer = new ResizeObserver(() => {
    if (width === container.clientWidth) return
    const previous = resourceWidth()
    width = container.clientWidth
    const tableWidth = resourceWidth()
    // Keep selection and scroll state. Only rebuild the table at its breakpoint.
    const patch: VanillaGanttOptions = { timelineHeader: timeline(tableWidth) }
    if (previous !== tableWidth) patch.taskListTable = resourceTable(tableWidth)
    chart.setOptions(patch)
  })
  observer.observe(container)
  return () => {
    observer.disconnect()
    chart.destroy()
  }
}
