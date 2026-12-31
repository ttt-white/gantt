// Create fresh task objects for each mount. Dragging updates the source records.
export function createSchedule() {
  const at = (hour: number) => new Date(2026, 5, 23, hour)
  const task = (id: string, title: string, from: number, to: number, progress: number) => ({
    id, title, startDate: at(from), endDate: at(to), progress,
    subtitle: progress === 100 ? '已完成' : progress ? '加工中' : '待开工',
    status: progress === 100 ? 'done' : 'open'
  })
  return {
    minDate: at(8),
    maxDate: at(20),
    rowHeight: 76,
    taskHeight: 50,
    taskListTable: {
      tableWidth: 138,
      columns: [{ field: 'name', title: '生产资源', width: 138 }]
    },
    timelineHeader: {
      scales: [
        { unit: 'day' as const, step: 1, rowHeight: 30 },
        { unit: 'hour' as const, step: 1, colWidth: 84, rowHeight: 32 }
      ]
    },
    grid: { backgroundColor: '#fff', alternatingBackgroundColor: '#fff' },
    taskBar: {
      draggable: true,
      dragStep: 15 * 60 * 1000,
      offsetY: 13,
      tooltip: { followCursor: false, showDelay: 100 },
      barStyle: { cornerRadius: 6, borderWidth: 0 }
    },
    records: [
      { id: 'a', name: '激光切割机', tasks: [task('a1', '钢板下料', 8, 10, 100), task('a2', '支架切割', 11, 14, 45)] },
      { id: 'b', name: '数控加工中心', tasks: [task('b1', '外壳精铣', 10, 13, 70), task('b2', '支架钻孔', 14, 17, 0)] },
      { id: 'c', name: '装配工位', tasks: [task('c1', '外壳装配', 13, 16, 0), task('c2', '支架装配', 17, 20, 0)] },
      { id: 'd', name: '质检台', tasks: [task('d1', '来料检验', 8, 10, 100), task('d2', '成品检测', 16, 19, 0)] }
    ]
  }
}

export function describeTask(title: string | undefined, start: Date, end: Date) {
  const time = (date: Date) => date.toTimeString().slice(0, 5)
  return `${title} · ${time(start)} – ${time(end)}`
}
