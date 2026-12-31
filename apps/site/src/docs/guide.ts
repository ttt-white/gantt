export const installers = {
  npm: 'npm install @wimi/gantt',
  pnpm: 'pnpm add @wimi/gantt',
  yarn: 'yarn add @wimi/gantt'
}

const imports = `import { VanillaGantt } from '@wimi/gantt'
import '@wimi/gantt/style.css'`

// Create the data inside the component lifecycle. Dragging updates the source task.
const schedule = `{
  minDate: '2026-06-23T08:00:00',
  maxDate: '2026-06-23T18:00:00',
  records: [{
    id: 'line-1', name: '一号产线',
    tasks: [{
      id: 'cut', title: '钢板下料',
      startDate: '2026-06-23T09:00:00',
      endDate: '2026-06-23T12:00:00'
    }]
  }],
  taskBar: { draggable: true }
}`

const indented = schedule.replaceAll('\n', '\n    ')

export const snippets = {
  vanilla: `${imports}

const chart = new VanillaGantt('#schedule', ${schedule})`,
  react: `import { useEffect, useRef } from 'react'
${imports}

export default function Schedule() {
  const container = useRef(null)

  useEffect(() => {
    if (!container.current) return
    const chart = new VanillaGantt(container.current, ${indented})
    return () => chart.destroy()
  }, [])

  return <div ref={container} style={{ height: 420 }} />
}`,
  vue3: `<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
${imports}

const container = ref(null)
let chart

onMounted(() => {
  chart = new VanillaGantt(container.value, ${schedule.replaceAll('\n', '\n  ')})
})
onBeforeUnmount(() => chart?.destroy())
</script>

<template>
  <div ref="container" style="height: 420px"></div>
</template>`
}

export const container = '<div id="schedule" style="height: 420px"></div>'
export const lifecycle = `chart.setOptions({ rowHeight: 64 })
chart.scrollToTask('cut', { align: 'center' })

// 仅在移除容器时执行
chart.destroy()`
