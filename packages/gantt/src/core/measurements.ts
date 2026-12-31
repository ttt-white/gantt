import type { GanttTaskBarTooltipOptions } from '../../types/index'
import { el } from '../utils/dom'

export function scheduleTaskForeignObjectMeasure(gantt: any, fo: SVGForeignObjectElement, fallbackHeight: number, task: any = null) {
  const key = task ? gantt.taskKey(task) : null
  const cachedHeight = key !== undefined && key !== null ? gantt.taskMeasuredHeightByKey[key] : null
  if (cachedHeight && cachedHeight > fallbackHeight) {
    fo.setAttribute('height', String(cachedHeight))
    return
  }

  gantt.taskMeasureQueue.push({ fo, fallbackHeight, key })
  if (gantt.taskMeasureFrame) return
  gantt.taskMeasureFrame = requestAnimationFrame(() => {
    gantt.taskMeasureFrame = null
    const queue = gantt.taskMeasureQueue
    gantt.taskMeasureQueue = []
    queue.forEach((item: any) => {
      const content = item.fo.firstElementChild
      if (!(content instanceof HTMLElement)) return

      const rectHeight = content.getBoundingClientRect().height
      const measuredHeight = Math.ceil(Math.max(content.scrollHeight, content.offsetHeight, rectHeight))
      if (item.key !== undefined && item.key !== null) {
        gantt.taskMeasuredHeightByKey[item.key] = measuredHeight
      }
      if (measuredHeight > item.fallbackHeight) {
        item.fo.setAttribute('height', String(measuredHeight))
      }
    })
  })
}

type PlacementOptions = Omit<GanttTaskBarTooltipOptions, 'customLayout'>
type Point = { clientX: number, clientY: number }
type Bounds = { top: number, bottom: number, left: number, right: number }
let tooltipId = 0
const edge = 8

export function showTaskTooltip(gantt: any, task: any, event: MouseEvent) {
  const tooltip = gantt.taskTooltip
  scheduleTooltipShow(gantt, tooltip, `task:${gantt.taskKey(task)}`, gantt.hoveredTaskNode, event, () => {
    const payload = gantt.createTaskPayload(task, { event })
    return gantt.resolveContent(tooltip.customLayout, payload) || gantt.renderDefaultTaskTooltip(payload)
  })
}

export function showMilestoneTooltip(gantt: any, item: any, event: MouseEvent) {
  const tooltip = gantt.milestoneTooltip
  scheduleTooltipShow(gantt, tooltip, milestoneTooltipKey(gantt, item), event.currentTarget as Element, event, () => {
    const payload = gantt.createMilestonePayload(item, { event })
    return gantt.resolveContent(tooltip.customLayout, payload) || gantt.renderDefaultMilestoneTooltip(payload)
  })
}

function milestoneTooltipKey(gantt: any, item: any) {
  const taskKey = item.task ? gantt.taskKey(item.task) : ''
  const milestone = item.milestone || {}
  const milestoneKey = milestone.id ?? milestone.key ?? gantt.milestoneDate(milestone) ?? item.index
  return `milestone:${taskKey}:${milestoneKey}:${item.index || 0}`
}

function scheduleTooltipShow(gantt: any, tooltip: PlacementOptions | null, key: string, anchor: Element | null, event: MouseEvent, createContent: () => Node) {
  if (!tooltip || tooltip.visible === false || event.buttons || gantt.activeDrag || gantt.activeLinkCreate) return
  if (gantt.activeTooltipKey === key && gantt.activeTooltip.anchor === anchor) {
    positionTaskTooltip(gantt, event)
    return
  }
  hideTaskTooltip(gantt)
  const state = {
    anchor, tooltip, point: { clientX: event.clientX, clientY: event.clientY },
    bounds: null as Bounds | null, width: 0, height: 0, viewportWidth: 0, viewportHeight: 0,
    dispose: () => {
      observer?.disconnect()
      for (const name of events) window.removeEventListener(name, dismiss, true)
      const id = gantt.tooltipEl?.id
      if (!anchor || !id) return
      const ids = (anchor.getAttribute('aria-describedby') || '').split(/\s+/).filter(value => value && value !== id)
      if (ids.length) anchor.setAttribute('aria-describedby', ids.join(' '))
      else anchor.removeAttribute('aria-describedby')
    }
  }
  gantt.activeTooltip = state
  gantt.activeTooltipKey = key
  let observer: ResizeObserver | undefined
  const delay = Math.max(0, Number(tooltip.showDelay || 0))
  // Touch browsers can synthesize mouseover *after* pointerup, followed by mousedown.
  const events = ['scroll', 'resize', 'blur', 'keydown', 'pointerdown', 'mousedown', 'contextmenu']
  const dismiss = (e: Event) => {
    if (e.type === 'keydown' && (e as KeyboardEvent).key !== 'Escape') return
    if (e.type === 'blur' && e.target !== window) return
    if (e.type === 'scroll') {
      if (e.target instanceof Element && !e.target.contains(anchor)) return
      // Browsers can deliver a queued scroll just after mouseover. Let scrolling settle
      // before showing a pending tip, and only if the same bar is still under the pointer.
      if (gantt.tooltipShowTimer != null && anchor) {
        clearTooltipShowTimer(gantt)
        gantt.tooltipShowTimer = window.setTimeout(() => {
          if (anchor.matches(':hover')) show()
          else hideTaskTooltip(gantt)
        }, delay)
        return
      }
    }
    hideTaskTooltip(gantt)
  }
  for (const name of events) window.addEventListener(name, dismiss, true)

  const show = () => {
    gantt.tooltipShowTimer = null
    if (anchor && !anchor.isConnected) return hideTaskTooltip(gantt)
    const content = createContent()
    if (state !== gantt.activeTooltip) return
    if (!content) return hideTaskTooltip(gantt)
    const node = el('div', `vg-tooltip${tooltip.className ? ` ${tooltip.className}` : ''}`)
    node.setAttribute('role', 'tooltip')
    node.id = `vg-tooltip-${++tooltipId}`
    node.append(content)
    gantt.tooltipEl = node
    document.body.append(node)
    if (anchor) {
      const ids = anchor.getAttribute('aria-describedby')
      anchor.setAttribute('aria-describedby', ids ? `${ids} ${node.id}` : node.id)
    }

    // Measure once per entry. Pointer movement only writes a transform.
    state.viewportWidth = document.documentElement.clientWidth
    state.viewportHeight = window.innerHeight
    if (anchor) {
      const rect = anchor.getBoundingClientRect()
      const clip = gantt.scrollEl?.getBoundingClientRect()
      state.bounds = {
        left: Math.max(0, rect.left, clip?.left ?? 0), right: Math.min(state.viewportWidth, rect.right, clip?.right ?? Infinity),
        top: Math.max(0, rect.top, clip?.top ?? 0), bottom: Math.min(state.viewportHeight, rect.bottom, clip?.bottom ?? Infinity)
      }
    }
    const resize = (width: number, height: number) => {
      if (state !== gantt.activeTooltip || (state.width === width && state.height === height)) return
      state.width = width
      state.height = height
      applyTaskTooltipPosition(gantt)
    }
    const rect = node.getBoundingClientRect()
    resize(rect.width, rect.height)
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(([entry]) => {
        const size = entry.borderBoxSize?.[0]
        if (size) resize(size.inlineSize, size.blockSize)
        else resize(node.offsetWidth, node.offsetHeight)
      })
      observer.observe(node)
    }
  }
  if (delay > 0) gantt.tooltipShowTimer = window.setTimeout(show, delay)
  else show()
}

function clearTooltipShowTimer(gantt: any) {
  if (gantt.tooltipShowTimer == null) return
  clearTimeout(gantt.tooltipShowTimer)
  gantt.tooltipShowTimer = null
}

export function positionTaskTooltip(gantt: any, event: MouseEvent) {
  const state = gantt.activeTooltip
  if (!event || !state || (state.anchor && state.tooltip.followCursor === false)) return
  const point: Point = { clientX: event.clientX, clientY: event.clientY }
  if (!gantt.tooltipEl) {
    state.point = point
    return
  }
  gantt.pendingTooltipPosition = point
  if (gantt.tooltipPositionFrame != null) return
  gantt.tooltipPositionFrame = requestAnimationFrame(() => {
    gantt.tooltipPositionFrame = null
    state.point = gantt.pendingTooltipPosition
    gantt.pendingTooltipPosition = null
    applyTaskTooltipPosition(gantt)
  })
}

function applyTaskTooltipPosition(gantt: any) {
  const node = gantt.tooltipEl
  const { tooltip, point, bounds, width, height, viewportWidth, viewportHeight } = gantt.activeTooltip
  const pinned = bounds && tooltip.followCursor === false
  const offsetX = Number(tooltip.offsetX ?? (pinned ? 0 : 12))
  const offsetY = Number(tooltip.offsetY ?? 12)
  const x = pinned ? (bounds.left + bounds.right) / 2 : point.clientX
  const above = (bounds?.top ?? point.clientY) - height - offsetY
  const below = (bounds?.bottom ?? point.clientY) + offsetY
  const maxTop = viewportHeight - height - edge
  const maxLeft = viewportWidth - width - edge
  const fitsAbove = above >= edge
  const fitsBelow = below <= maxTop
  // Prefer above when pinned and below when following. Otherwise use the roomier side.
  const useTop = fitsAbove || fitsBelow
    ? fitsAbove && (pinned || !fitsBelow)
    : edge - above <= below - maxTop
  let side = useTop ? 'top' : 'bottom'
  let left = x + offsetX - (pinned ? width / 2 : 0)
  let top = useTop ? above : below

  // In shallow windows a tall tooltip can cover the bar even after flipping it.
  if (!fitsAbove && !fitsBelow && bounds) {
    const right = bounds.right + offsetY
    const before = bounds.left - width - offsetY
    if (right <= maxLeft || before >= edge) {
      side = right <= maxLeft ? 'right' : 'left'
      left = side === 'right' ? right : before
      top = (bounds.top + bounds.bottom - height) / 2
    }
  }
  left = Math.round(Math.max(edge, Math.min(maxLeft, left)))
  top = Math.round(Math.max(edge, Math.min(maxTop, top)))
  if (pinned) {
    node.dataset.side = side
    const arrow = side === 'top' || side === 'bottom' ? x - left : (bounds.top + bounds.bottom) / 2 - top
    node.style.setProperty('--vg-tip-arrow', `${arrow}px`)
  }
  node.style.transform = `translate3d(${left}px, ${top}px, 0)`
}

export function hideTaskTooltip(gantt: any) {
  clearTooltipShowTimer(gantt)
  if (gantt.tooltipPositionFrame != null) {
    cancelAnimationFrame(gantt.tooltipPositionFrame)
    gantt.tooltipPositionFrame = null
  }
  gantt.pendingTooltipPosition = null
  gantt.activeTooltip?.dispose()
  gantt.tooltipEl?.remove()
  gantt.tooltipEl = null
  gantt.activeTooltip = null
  gantt.activeTooltipKey = null
}
