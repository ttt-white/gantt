import { VanillaGantt, type GanttTaskBarCustomLayoutContext } from '@wimi/gantt'
import '@wimi/gantt/style.css'
import { createSchedule, describeTask } from '../../../examples/shared/schedule'
import '../../../examples/shared/style.css'

export function mount(container: HTMLElement) {
  container.innerHTML = `
    <section class="integration">
      <header>
        <h2>原生 JavaScript · 生产排程</h2>
        <label><input type="checkbox" />仅显示未完成任务</label>
      </header>
      <div class="integration-chart"></div>
      <footer aria-live="polite">点击任务查看时间，拖动任务调整排程。</footer>
    </section>`
  const footer = container.querySelector('footer')!
  const checkbox = container.querySelector('input')!
  const select = ({ task, startDate, endDate }: GanttTaskBarCustomLayoutContext) => {
    footer.textContent = describeTask(task.title, startDate, endDate)
  }
  const options = createSchedule()
  const chart = new VanillaGantt(container.querySelector<HTMLElement>('.integration-chart')!, {
    ...options,
    taskBar: { ...options.taskBar, onClick: select, onDragEnd: select }
  })
  checkbox.onchange = () => chart.setFilter(checkbox.checked ? { statuses: ['open'] } : null)
  return () => {
    chart.destroy()
    container.replaceChildren()
  }
}
