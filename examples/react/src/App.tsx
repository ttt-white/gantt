import { useEffect, useRef, useState } from 'react'
import { VanillaGantt, type GanttTaskBarCustomLayoutContext } from '@wimi/gantt'
import '@wimi/gantt/style.css'
import { createSchedule, describeTask } from '../../shared/schedule'
import '../../shared/style.css'

export default function App() {
  const container = useRef<HTMLDivElement>(null)
  const chart = useRef<VanillaGantt | null>(null)
  const [openOnly, setOpenOnly] = useState(false)
  const [detail, setDetail] = useState('点击任务查看时间，拖动任务调整排程。')

  useEffect(() => {
    if (!container.current) return
    const options = createSchedule()
    const select = ({ task, startDate, endDate }: GanttTaskBarCustomLayoutContext) => {
      setDetail(describeTask(task.title, startDate, endDate))
    }
    const instance = new VanillaGantt(container.current, {
      ...options,
      taskBar: { ...options.taskBar, onClick: select, onDragEnd: select }
    })
    chart.current = instance
    return () => {
      instance.destroy()
      chart.current = null
    }
  }, [])

  function filter(checked: boolean) {
    setOpenOnly(checked)
    chart.current?.setOptions({ filter: checked ? { statuses: ['open'] } : null })
  }

  return (
    <section className="integration">
      <header>
        <h2>React · 生产排程</h2>
        <label><input type="checkbox" checked={openOnly} onChange={event => filter(event.target.checked)} />仅显示未完成任务</label>
      </header>
      <div className="integration-chart" ref={container} />
      <footer aria-live="polite">{detail}</footer>
    </section>
  )
}
