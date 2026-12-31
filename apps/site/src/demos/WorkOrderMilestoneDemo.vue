<template>
  <section class="milestone-page">
    <div class="milestone-toolbar">
      <label>
        <span>时间间隔</span>
        <select v-model="scaleKey">
          <option value="4h">4</option>
          <option value="8h">8</option>
          <option value="12h">12</option>
        </select>
      </label>
      <div class="milestone-summary">
        <span>里程碑可通过 task.milestones 配置</span>
        <span>旗标由 taskBar.milestoneCustomLayout 模板字符串渲染</span>
      </div>
    </div>
    <div ref="gantt" class="milestone-chart"></div>
  </section>
</template>

<script>
import { shallowRef } from 'vue'
import { VanillaGantt } from '@wimi/gantt'

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatTime(value) {
  const date = value instanceof Date ? value : new Date(value)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day} ${hour}:${minute}`
}

function deliveryStatus(task) {
  const delivery = task.milestones?.[0]?.date
  if (!delivery) return null
  const delta = new Date(delivery).getTime() - new Date(task.endDate).getTime()
  const minutes = Math.round(Math.abs(delta) / 60000)
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor(minutes / 60) % 24
  const parts = [days && `${days} 天`, hours && `${hours} 小时`, minutes % 60 && `${minutes % 60} 分钟`]
  const label = minutes ? `${delta < 0 ? '延期' : '提前'} ${parts.filter(Boolean).join(' ')}` : '按时交付'
  return { label, late: delta < 0, date: formatTime(delivery) }
}

const scaleOptions = {
  '4h': [
    { unit: 'day', step: 1, rowHeight: 20, style: { backgroundColor: '#dbe8e8', fontWeight: '700' } },
    { unit: 'hour', step: 4, colWidth: 84, rowHeight: 20, style: { backgroundColor: '#dbe8e8', fontWeight: '700' } }
  ],
  '8h': [
    { unit: 'day', step: 1, rowHeight: 20, style: { backgroundColor: '#dbe8e8', fontWeight: '700' } },
    { unit: 'hour', step: 8, colWidth: 96, rowHeight: 20, style: { backgroundColor: '#dbe8e8', fontWeight: '700' } }
  ],
  '12h': [
    { unit: 'day', step: 1, rowHeight: 20, style: { backgroundColor: '#dbe8e8', fontWeight: '700' } },
    { unit: 'hour', step: 12, colWidth: 118, rowHeight: 20, style: { backgroundColor: '#dbe8e8', fontWeight: '700' } }
  ]
}

export default {
  name: 'WorkOrderMilestoneDemo',
  data() {
    return {
      scaleKey: '4h',
      gantt: shallowRef(null),
      options: {
        minDate: '2025-06-04T00:00:00',
        maxDate: '2025-06-10T04:00:00',
        rowHeight: 68,
        taskHeight: 50,
        taskListTable: {
          tableWidth: 168,
          columnResizable: false,
          headerStyle: {
            backgroundColor: '#dbe8e8',
            color: '#2f3538',
            fontWeight: '700'
          },
          columns: [
            { field: 'name', title: '工单', width: 168 }
          ]
        },
        timelineHeader: {
          backgroundColor: '#dbe8e8',
          scales: scaleOptions['4h']
        },
        taskBar: {
          customLayout: this.renderTask,
          milestoneStyle: { width: 18, height: 26 },
          milestoneCustomLayout: this.renderMilestone,
          milestoneTooltip: {
            followCursor: false,
            showDelay: 100,
            customLayout: this.renderMilestoneTooltip
          },
          tooltip: {
            followCursor: false,
            showDelay: 100,
            customLayout: this.renderTooltip
          }
        },
        grid: {
          backgroundColor: '#fff',
          verticalLine: { lineColor: '#e5eded' },
          horizontalLine: { lineColor: '#edf2f2' }
        },
        markLine: {
          date: '2025-06-04T12:00:00',
          style: { lineColor: '#35d8df', lineDash: [4, 4], lineWidth: 1 }
        },
        records: [
          {
            id: 'order-1',
            name: 'JGDD2025501010001',
            tasks: [
              {
                id: 'wo-m-1',
                title: '产品：生产产品1',
                quantity: 20,
                startDate: '2025-06-04T10:00:00',
                endDate: '2025-06-05T06:00:00',
                milestones: [
                  { id: 'm-1', title: '交付', date: '2025-06-08T08:00:00', label: '2025-06-08 08:00' }
                ]
              }
            ]
          },
          {
            id: 'order-2',
            name: 'JGDD2025501010002',
            tasks: [
              {
                id: 'wo-m-2',
                title: '产品：生产产品1',
                quantity: 20,
                startDate: '2025-06-05T02:00:00',
                endDate: '2025-06-06T12:00:00',
                milestones: [
                  { id: 'm-2', title: '交付', date: '2025-06-08T20:00:00' }
                ]
              }
            ]
          },
          {
            id: 'order-3',
            name: 'JGDD2025501010003',
            tasks: [
              {
                id: 'wo-m-3',
                title: '产品：生产产品1',
                quantity: 40,
                startDate: '2025-06-06T00:00:00',
                endDate: '2025-06-09T18:00:00'
              }
            ]
          },
          {
            id: 'order-4',
            name: 'JGDD2025501010004',
            tasks: [
              {
                id: 'wo-m-4',
                title: '产品：生产产品1',
                quantity: 15,
                startDate: '2025-06-09T09:00:00',
                endDate: '2025-06-10T04:00:00'
              }
            ]
          },
          {
            id: 'order-5',
            name: 'JGDD2025501010005',
            tasks: []
          },
          {
            id: 'order-6',
            name: 'JGDD2025501010006',
            tasks: [
              {
                id: 'wo-m-6',
                title: '产品：生产产品1',
                quantity: 20,
                startDate: '2025-06-07T02:00:00',
                endDate: '2025-06-08T22:00:00',
                milestones: [
                  { id: 'm-6', title: '计划交付', date: '2025-06-07T10:00:00' }
                ]
              }
            ]
          },
          {
            id: 'order-7',
            name: 'JGDD2025501010007',
            tasks: [
              {
                id: 'wo-m-7',
                title: '产品：生产产品1',
                quantity: 20,
                startDate: '2025-06-04T04:00:00',
                endDate: '2025-06-06T00:00:00',
                milestones: [
                  { id: 'm-7', title: '交付', date: '2025-06-08T20:00:00' }
                ]
              }
            ]
          }
        ]
      }
    }
  },
  watch: {
    scaleKey(value) {
      this.options.timelineHeader.scales = scaleOptions[value]
      if (this.gantt) this.gantt.setOptions({ timelineHeader: this.options.timelineHeader })
    }
  },
  mounted() {
    this.gantt = new VanillaGantt(this.$refs.gantt, this.options)
  },
  beforeUnmount() {
    if (this.gantt) this.gantt.destroy()
  },
  methods: {
    renderTask({ task }) {
      const delivery = deliveryStatus(task)
      const className = delivery?.late ? 'order-task order-task--delay' : 'order-task'
      return `
        <div class="${className}">
          <div><span>${escapeHtml(task.title)}</span><b>数量：${escapeHtml(task.quantity)}</b></div>
          <p>${escapeHtml(delivery?.label || '未设置交付时间')}</p>
        </div>
      `
    },
    renderMilestone() {
      return `
        <div class="order-milestone">
          <i></i>
          <b></b>
        </div>
      `
    },
    renderMilestoneTooltip({ milestone, task, date }) {
      return `
        <div class="order-milestone-tooltip">
          <strong>${escapeHtml(milestone.title || '里程碑')}</strong>
          <span>${escapeHtml(task.title.replace('产品：', ''))}</span>
          <time>${escapeHtml(formatTime(date))}</time>
        </div>
      `
    },
    renderTooltip({ task, row, startDate, endDate }) {
      const delivery = deliveryStatus(task)
      const status = delivery ? `<div class="order-tooltip-delivery${delivery.late ? ' is-late' : ''}">${escapeHtml(delivery.label)}</div>` : ''
      return `
        <div class="order-tooltip">
          <div class="order-tooltip-heading">
            <strong>${escapeHtml(task.title.replace('产品：', ''))}</strong>
            <span>数量 ${escapeHtml(task.quantity)}</span>
          </div>
          <div class="order-tooltip-code">${escapeHtml(row.name || task.id)}</div>
          <dl>
            <dt>计划开始</dt><dd>${escapeHtml(formatTime(startDate))}</dd>
            <dt>计划完成</dt><dd>${escapeHtml(formatTime(endDate))}</dd>
            <dt>计划交付</dt><dd>${escapeHtml(delivery?.date || '未设置')}</dd>
          </dl>
          ${status}
        </div>
      `
    }
  }
}
</script>

<style>
.milestone-page {
  height: 100%;
  display: flex;
  min-height: 0;
  flex-direction: column;
}

.milestone-toolbar {
  min-height: 42px;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 6px 10px;
  border: 1px solid #d9e4e4;
  border-bottom: 0;
  background: #fff;
}

.milestone-toolbar label {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #526367;
  font-size: 13px;
}

.milestone-toolbar select {
  height: 28px;
  border: 1px solid #cbd8d8;
  border-radius: 2px;
  padding: 0 8px;
  color: #526367;
  background: #fff;
}

.milestone-summary {
  display: flex;
  flex-wrap: wrap;
  min-width: 0;
  overflow-wrap: anywhere;
  gap: 4px 16px;
  color: #6b777a;
  font-size: 12px;
}

.milestone-chart {
  min-height: 0;
  flex: 1;
}

.milestone-chart .vg-table-cell {
  font-size: 12px;
}

.milestone-chart .vg-table-cell::before {
  content: '生产';
  display: inline-flex;
  align-items: center;
  height: 16px;
  margin-right: 4px;
  padding: 0 4px;
  border-radius: 2px;
  background: #34d5c8;
  color: #fff;
  font-size: 10px;
}

.milestone-chart .vg-timeline-cell {
  font-size: 11px;
}

.order-task {
  width: 100%;
  height: 100%;
  padding: 4px 8px;
  background: rgba(151, 234, 222, 0.74);
  color: #24776f;
  overflow: hidden;
}

.order-task--delay {
  background: rgba(255, 177, 177, 0.72);
  color: #ec3e47;
}

.order-task div {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
  line-height: 1.2;
  white-space: nowrap;
}

.order-task b {
  font-weight: 500;
}

.order-task p {
  margin-top: 3px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
}

.order-milestone {
  position: relative;
  width: 100%;
  height: 100%;
}

.order-milestone i {
  position: absolute;
  left: 3px;
  top: 1px;
  bottom: 1px;
  width: 2px;
  background: #ff4d5a;
}

.order-milestone b {
  position: absolute;
  left: 5px;
  top: 1px;
  width: 12px;
  height: 11px;
  background: #ff4d5a;
  clip-path: polygon(0 0, 100% 50%, 0 100%);
}

.order-tooltip {
  width: 230px;
}

.order-milestone-tooltip,
.order-tooltip dl {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 5px 12px;
  align-items: center;
}

.order-tooltip-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.order-tooltip strong,
.order-milestone-tooltip strong {
  font-size: 15px;
}

.order-tooltip-code,
.order-tooltip-heading span,
.order-tooltip dt,
.order-milestone-tooltip span {
  color: #596b86;
  font-size: 12px;
}

.order-tooltip dl {
  margin: 10px 0 0;
  padding-top: 10px;
  border-top: 1px solid #e8edf5;
}

.order-tooltip dd {
  margin: 0;
  font-weight: 500;
}

.order-tooltip-delivery {
  margin-top: 10px;
  color: #06795e;
  font-weight: 500;
}

.order-tooltip-delivery.is-late {
  color: #bd334b;
}

.order-milestone-tooltip time {
  grid-column: 1 / -1;
  color: #305bed;
}
</style>
