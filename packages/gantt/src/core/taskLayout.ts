import { toTime } from '../utils/time'
import type { RenderSnapshot, TaskLayout } from '../types/internal'

function layoutTask(gantt: any, task: Record<string, any>): TaskLayout {
  const start = gantt.taskStart(task)
  const end = gantt.taskEnd(task)
  const startTime = task.__startTime ?? toTime(start)
  const endTime = task.__endTime ?? toTime(end)
  const y = gantt.taskY(task)
  const height = gantt.taskRenderHeight(task)
  return {
    task, start, end, startTime, endTime,
    x: gantt.timeToX(startTime),
    y,
    width: gantt.durationWidth(startTime, endTime),
    height,
    centerY: y + height / 2
  }
}

export function createTaskLayoutByKey(gantt: any, renderTasks: Array<Record<string, any>>): Record<string, TaskLayout> {
  const layouts = Object.create(null)
  for (const task of renderTasks) {
    const key = gantt.taskKey(task)
    if (key != null) layouts[key] = layoutTask(gantt, task)
  }
  return layouts
}

export function getTaskLayout(gantt: any, task: Record<string, any>, snapshot: RenderSnapshot | null = null): TaskLayout {
  const key = gantt.taskKey(task)
  return (key != null && snapshot?.taskLayoutByKey[key]) || layoutTask(gantt, task)
}
