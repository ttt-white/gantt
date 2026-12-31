<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { VanillaGantt, type GanttTaskBarCustomLayoutContext } from '@wimi/gantt'
import '@wimi/gantt/style.css'
import { createSchedule, describeTask } from '../../shared/schedule'
import '../../shared/style.css'

const container = ref<HTMLDivElement>()
const openOnly = ref(false)
const detail = ref('点击任务查看时间，拖动任务调整排程。')
let chart: VanillaGantt | undefined

function select({ task, startDate, endDate }: GanttTaskBarCustomLayoutContext) {
  detail.value = describeTask(task.title, startDate, endDate)
}

onMounted(() => {
  const options = createSchedule()
  chart = new VanillaGantt(container.value!, {
    ...options,
    taskBar: { ...options.taskBar, onClick: select, onDragEnd: select }
  })
})

watch(openOnly, checked => {
  chart?.setOptions({ filter: checked ? { statuses: ['open'] } : null })
})

onBeforeUnmount(() => chart?.destroy())
</script>

<template>
  <section class="integration">
    <header>
      <h2>Vue 3 · 生产排程</h2>
      <label><input v-model="openOnly" type="checkbox" />仅显示未完成任务</label>
    </header>
    <div ref="container" class="integration-chart"></div>
    <footer aria-live="polite">{{ detail }}</footer>
  </section>
</template>
