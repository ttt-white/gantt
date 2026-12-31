// Routes also identify the lazy-loaded Vue 3 demos and their source files.
export const demos = [
  ['basic', '基础示例', 'BasicDemo', '切换时间刻度，查看任务进度。'],
  ['table-columns', '表格列', 'TableColumnsDemo', '自定义表头、列宽和单元格。'],
  ['timeline', '时间轴', 'TimelineDemo', '组合日期刻度与自定义标签。'],
  ['rest-time-dent', '休息时间段', 'RestTimeDentDemo', '在任务条中标注休息区间。'],
  ['auto-row-height', '自适应行高', 'AutoRowHeightDemo', '根据多条计划和物流任务调整行高。'],
  ['capacity-usage', '工位负载率', 'CapacityUsageDemo', '按时间段查看工位可用产能。'],
  ['row-drag', '行拖拽', 'RowDragDemo', '用拖拽手柄调整工位顺序。'],
  ['context-menu', '右键菜单', 'ContextMenuDemo', '编辑或删除指定工单。'],
  ['link-create', '拖拽连线', 'LinkCreateDemo', '连接工序，设置连线与校验规则。'],
  ['task-interaction', '任务交互', 'TaskInteractionDemo', '试用拖拽、点击与悬停回调。'],
  ['feature-extensions', '筛选与定位', 'FeatureExtensionsDemo', '查找工单并滚动到对应资源。'],
  ['work-order-milestone', '工单里程碑', 'WorkOrderMilestoneDemo', '为工序添加交付时间标记。'],
  ['work-order-status', '工单状态图例', 'WorkOrderStatusDemo', '高亮关联工序与工单状态。'],
  ['work-order-distribution', '工单上下料', 'WorkOrderDistributionDemo', '对齐计划、上料和下料时间。'],
  ['virtual-timeline', '虚拟长时间轴', 'VirtualTimelineDemo', '在大跨度排程中切换刻度。'],
  ['performance-benchmark', '性能基准', 'PerformanceBenchmarkDemo', '测试一万或五万行的渲染表现。'],
  ['dense-visible-tasks', '高密度任务', 'DenseVisibleTasksDemo', '查看分钟级短任务的批量绘制。']
] as const

export const integrations = [
  ['vanilla', '原生 JavaScript', '直接传入 DOM 容器和排产数据', 'apps/site/src/vanilla.ts'],
  ['react', 'React', '使用 useRef 和 useEffect 管理实例', 'examples/react/src/App.tsx'],
  ['vue3', 'Vue 3', '通过组合式 API 管理实例生命周期', 'examples/vue3/src/App.vue']
] as const

export const categories = [
  ['视图与布局', 'table', ['basic', 'table-columns', 'timeline', 'auto-row-height']],
  ['任务交互', 'connect', ['row-drag', 'context-menu', 'link-create', 'task-interaction', 'feature-extensions']],
  ['生产业务', 'layers', ['rest-time-dent', 'capacity-usage', 'work-order-milestone', 'work-order-status', 'work-order-distribution']],
  ['性能优化', 'bolt', ['virtual-timeline', 'performance-benchmark', 'dense-visible-tasks']]
] as const satisfies readonly [string, import('./icons').Icon, readonly (typeof demos)[number][0][]][]
