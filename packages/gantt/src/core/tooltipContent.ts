import type { GanttMilestoneCustomLayoutContext, GanttTaskBarCustomLayoutContext } from '../../types/index'
import { attrs, el, svgEl } from '../utils/dom'
import { formatDateTime, formatLocalDateTime } from '../utils/time'

const icons = {
  resource: 'm3 7 9-4 9 4-9 4-9-4Zm0 5 9 4 9-4M3 17l9 4 9-4',
  date: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
  arrow: 'M4 12h16m-5-5 5 5-5 5'
}

function icon(name: keyof typeof icons) {
  const svg = svgEl('svg')
  const path = svgEl('path')
  attrs(svg, { viewBox: '0 0 24 24', width: 15, height: 15, 'aria-hidden': true })
  path.setAttribute('d', icons[name])
  svg.append(path)
  return svg
}

function text(className: string, value: string) {
  const node = el('span', `vg-tooltip-${className}`)
  node.textContent = value
  return node
}

function duration(ms: number) {
  const seconds = Math.floor(ms / 1000)
  if (!seconds) return ms > 0 ? '< 1 秒' : '0 分钟'
  const parts = []
  if (seconds >= 86400) parts.push(`${Math.floor(seconds / 86400)} 天`)
  if (seconds % 86400 >= 3600) parts.push(`${Math.floor(seconds / 3600) % 24} 小时`)
  if (seconds % 3600 >= 60) parts.push(`${Math.floor(seconds / 60) % 60} 分钟`)
  if (seconds % 60) parts.push(`${seconds % 60} 秒`)
  return parts.join(' ')
}

export function taskTooltipContent(payload: GanttTaskBarCustomLayoutContext, title: string, subtitle: string, status: string) {
  const { row, startDate, endDate, progress } = payload
  const root = el('div', 'vg-tooltip-default')
  if (status) root.dataset.status = status
  const heading = el('div', 'vg-tooltip-heading')
  heading.append(text('title', title || String(payload.taskKey ?? '')))
  if (subtitle && subtitle !== title && subtitle !== `${progress}%`) heading.append(text('meta', subtitle))
  root.append(heading)

  const [startDay, startTime] = formatLocalDateTime(startDate).split('T')
  const [endDay, endTime] = formatLocalDateTime(endDate).split('T')
  const sameDay = startDay === endDay
  const details = el('div', 'vg-tooltip-details')
  if (row?.name && row.name !== title) {
    const resource = el('span', 'vg-tooltip-resource')
    resource.append(icon('resource'), text('name', row.name))
    details.append(resource)
  }
  if (sameDay) {
    const day = el('span', 'vg-tooltip-date')
    day.append(icon('date'), startDay)
    details.append(day)
  }
  if (details.childElementCount) root.append(details)

  const time = el('div', 'vg-tooltip-time')
  const range = el('div', 'vg-tooltip-range')
  const seconds = Boolean(startDate.getSeconds() || endDate.getSeconds())
  const endpoint = (date: Date, day: string, clock: string) => {
    const point = el('time')
    point.dateTime = date.toISOString()
    if (!sameDay) point.append(text('day', day))
    point.append(seconds ? clock : clock.slice(0, 5))
    return point
  }
  if (sameDay) range.append(icon('clock'))
  range.append(endpoint(startDate, startDay, startTime), icon('arrow'), endpoint(endDate, endDay, endTime))
  time.append(range, text('duration', duration(endDate.getTime() - startDate.getTime())))
  root.append(time)

  if (Number.isFinite(progress)) {
    const value = Math.min(100, Math.max(0, progress))
    const line = el('div', 'vg-tooltip-progress')
    const track = el('span', 'vg-tooltip-track')
    const bar = el('i')
    bar.style.width = `${value}%`
    track.append(bar)
    line.append('进度', track, `${Number(value.toFixed(1))}%`)
    root.append(line)
  }
  return root
}

export function milestoneTooltipContent({ milestone, date }: GanttMilestoneCustomLayoutContext) {
  const root = el('div', 'vg-tooltip-default vg-tooltip-milestone')
  const time = el('div', 'vg-tooltip-date')
  time.append(icon('date'), formatDateTime(date))
  root.append(text('title', milestone.title || '里程碑'), time)
  return root
}
