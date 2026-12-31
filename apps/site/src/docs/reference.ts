import type { demos, integrations } from '../catalog'
import type { Icon } from '../icons'

type Example = (typeof demos | typeof integrations)[number][0]
export type Field = [name: string, type: string, description: string, initial?: string]
export interface Section {
  id: string
  title: string
  text?: string
  code?: string
  prefix?: string
  fields?: Field[]
}
export interface Chapter {
  id: string
  title: string
  icon: Icon
  summary: string
  examples: Example[]
  sections: Section[]
}

const time = 'string | number | Date'
const key = 'string | number'
const renderer = 'GanttRenderer'
const callback = 'function'

export const guide: Chapter = {
  id: '', title: '快速开始', icon: 'rocket',
  summary: '从一条生产线和一张工单开始，创建可以拖动的排产甘特图。',
  examples: ['vanilla', 'react', 'vue3'],
  sections: [
    { id: 'install', title: '安装', text: '选择项目使用的包管理器。核心包没有运行时依赖。' },
    { id: 'create', title: '创建甘特图' },
    { id: 'update', title: '更新与销毁', text: '保留实例，通过 setOptions 合并局部配置。组件卸载时调用 destroy，释放事件监听和 DOM 节点。' },
    { id: 'next', title: '下一步' }
  ]
}

const data: Chapter = {
  id: 'records', title: '资源与任务', icon: 'layers',
  summary: '每个资源占一行，任务按起止时间绘制在行内。用 children 表达车间、产线和工位的层级。',
  examples: ['auto-row-height', 'work-order-distribution', 'work-order-milestone'],
  sections: [
    { id: 'rows', title: '资源行', prefix: 'record', fields: [
      ['id', key, '资源的唯一标识。可用 recordKeyField 改为业务主键。'],
      ['name', 'string', '默认树列显示的资源名称。'],
      ['height', 'number', '单独指定这一行的像素高度，优先于 rowHeight。'],
      ['expanded', 'boolean', '树节点是否展开。收起时会为子任务生成聚合条。', 'true'],
      ['children', 'GanttRecord[]', '下一级资源，支持多层嵌套。'],
      ['tasks', 'GanttTaskRecord[]', '当前资源的任务，可用 taskBar.tasksField 修改字段名。']
    ] },
    { id: 'tasks', title: '任务数据', prefix: 'task', text: '日期可传本地 ISO 时间字符串、毫秒时间戳或 Date。结束时间应晚于开始时间。', fields: [
      ['id', key, '跨行唯一的任务标识，供依赖连线、定位和事件使用。'],
      ['title', 'string', '任务条标题。'], ['subtitle', 'string', '副标题，例如工单号。'],
      ['startDate', time, '开始时间。'], ['endDate', time, '结束时间。'],
      ['status', 'string', '供筛选和自定义渲染使用的业务状态。'],
      ['lane', 'string', '匹配 taskBar.lanes 中的 key，以确定泳道。'],
      ['height', 'number', '任务条高度，单位为像素。'], ['offsetY', 'number', '相对当前行顶部的偏移量。'],
      ['progress', 'number', '完成百分比，取值 0 到 100。'],
      ['draggable', 'boolean', '单条任务的拖拽开关，优先于 taskBar.draggable。'],
      ['striped', 'boolean', '绘制斜纹背景。'],
      ['milestones', 'GanttMilestoneRecord[]', '里程碑列表，每个节点包含 date，可附带 id 和 title。']
    ] },
    { id: 'tree', title: '组织一条产线', code: `chart.setOptions({
  records: [{
    id: 'plant', name: '装配车间', expanded: true,
    children: [{
      id: 'line-1', name: '一号产线',
      tasks: [{
        id: 'cut', title: '钢板下料', progress: 60,
        startDate: '2026-06-23T09:00:00',
        endDate: '2026-06-23T12:00:00'
      }]
    }]
  }]
})` }
  ]
}

const options: Chapter = {
  id: 'global', title: '全局配置', icon: 'sliders',
  summary: '构造函数和 setOptions 都接受 VanillaGanttOptions。更新数组时传入完整的新列表。',
  examples: ['basic', 'auto-row-height'],
  sections: [
    { id: 'source', title: '数据与时间范围', fields: [
      ['records', 'GanttRecord[]', '资源行与任务数据，支持 children 树结构。', '[]'],
      ['recordKeyField', 'string', '资源行唯一标识的字段名。', "'id'"],
      ['taskKeyField', 'string', '任务唯一标识的字段名。', "'id'"],
      ['minDate', time, '时间轴起点。省略时根据任务的最早开始时间推导。', "''"],
      ['maxDate', time, '时间轴终点。省略时根据任务的最晚结束时间推导。', "''"]
    ] },
    { id: 'size', title: '默认尺寸', fields: [
      ['rowHeight', "number | 'auto'", '资源行高。auto 按任务在行内的偏移和高度自动撑开。', '78'],
      ['taskHeight', 'number', '普通任务条高度，单位为像素。', '36'],
      ['headerRowHeight', 'number', '未指定 rowHeight 的时间刻度行高。', '24']
    ] },
    { id: 'modules', title: '功能模块', fields: [
      ['taskListTable', 'GanttTaskListTableOptions', '左侧资源表格、树列和行拖拽。'],
      ['timelineHeader', 'GanttTimelineHeaderOptions', '时间轴的刻度、样式和格式。'],
      ['taskBar', 'GanttTaskBarOptions', '任务条的字段映射、渲染和事件。'],
      ['dependency', 'GanttDependencyOptions', '工序之间的依赖关系和连线交互。'],
      ['grid', 'GanttGridOptions', '网格线和背景色带。'],
      ['markLine', 'GanttMarkLine | GanttMarkLine[] | null', '在指定时刻绘制标记线。', 'null'],
      ['filter', 'GanttFilterOptions | null', '按文本、状态、日期或回调筛选数据。', 'null'],
      ['highlight', 'GanttHighlightOptions | null', '高亮指定资源或任务。', 'null'],
      ['virtualScroll', 'GanttVirtualScrollOptions', '只渲染可视区和缓冲区内的行与任务。'],
      ['loading', 'GanttLoadingOptions', '更新期间的加载提示和分片渲染。'],
      ['scrollbar', 'GanttScrollbarOptions', '滚动条尺寸和拖动时的渲染间隔。'],
      ['performance', 'GanttPerformanceOptions', '采集渲染耗时和节点数量。'],
      ['onScroll', callback, '滚动回调，接收 { scrollLeft, scrollTop }。']
    ] }
  ]
}

const table: Chapter = {
  id: 'taskListTable', title: '资源表格', icon: 'table',
  summary: '在 taskListTable 中设置表格宽度、列定义和行拖拽。每列都可以单独渲染表头和单元格。',
  examples: ['table-columns', 'row-drag', 'capacity-usage'],
  sections: [
    { id: 'layout', title: '表格布局', prefix: 'taskListTable', fields: [
      ['tableWidth', "'auto' | number", 'auto 按各列宽度求和。', "'auto'"],
      ['minTableWidth', 'number', '拖动表格边界时的最小宽度。', '120'],
      ['maxTableWidth', 'number', '拖动表格边界时的最大宽度。', '640'],
      ['columnResizable', 'boolean', '允许拖拽调整列宽。', 'true'],
      ['rowDraggable', 'boolean | function', '允许拖拽调整行顺序，函数返回 true 时当前行可拖动。', 'false'],
      ['onRowDragEnd', callback, '拖动结束时接收 record、sourceIndex、targetIndex 和 records。'],
      ['headerStyle', 'GanttTableHeaderStyle', '表头背景、字重、字号和对齐方式。'],
      ['columns', 'GanttTableColumn[]', '列定义。默认展示宽 170 像素的工位树列。'],
      ['renderHeader', renderer, '自定义整个表头。'], ['renderCell', renderer, '自定义表格单元格。']
    ] },
    { id: 'columns', title: '列定义', prefix: 'taskListTable.columns[]', fields: [
      ['field', 'string', '从当前资源上读取的字段名。'], ['title', 'string', '表头文字。'],
      ['width', 'number', '当前列宽度，单位为像素。'], ['minWidth', 'number', '最小列宽。'], ['maxWidth', 'number', '最大列宽。'],
      ['resizable', 'boolean', '是否允许单独调整这一列。'],
      ['tree', 'boolean', '显示树形层级。自定义展开按钮需带 data-vg-toggle 属性。'],
      ['align', 'string', '单元格对齐方式，支持 left、center、right、start 和 end。'],
      ['headerAlign', 'string', '表头对齐方式。'], ['headerStyle', 'GanttTableHeaderStyle', '覆盖表头样式。'],
      ['className', 'string', '给列添加自定义样式类。'],
      ['valueGetter', callback, '通过上下文计算单元格的值。'],
      ['renderHeader', renderer, '自定义当前列表头。'], ['renderCell', renderer, '自定义当前列单元格。']
    ] },
    { id: 'count', title: '显示任务数量', code: `chart.setOptions({
  taskListTable: {
    columns: [
      { field: 'name', title: '工位', width: 160, tree: true },
      {
        title: '任务数', width: 80, align: 'right',
        valueGetter: ({ row }) => row.tasks?.length ?? 0
      }
    ]
  }
})` }
  ]
}

const timeline: Chapter = {
  id: 'timelineHeader', title: '时间轴', icon: 'clock',
  summary: '通过 timelineHeader.scales 逐行定义刻度。把日期放在上层，把小时或分钟放在下层。',
  examples: ['timeline', 'virtual-timeline'],
  sections: [
    { id: 'appearance', title: '外观与尺度', prefix: 'timelineHeader', fields: [
      ['backgroundColor', 'string', '时间轴背景色。', "'#fff'"],
      ['colWidth', 'number', '基础刻度的列宽。', '56'],
      ['minLabelWidth', 'number', '刻度宽度低于此值时隐藏文字，避免标签重叠。', '0'],
      ['style', 'GanttTimelineHeaderStyle', '所有刻度的默认样式。'],
      ['scales', 'GanttTimelineScale[]', '每项对应一行刻度，默认按天和每两小时显示。'],
      ['customLayout', renderer, '所有刻度共用的渲染函数。']
    ] },
    { id: 'scales', title: '刻度行', prefix: 'timelineHeader.scales[]', fields: [
      ['unit', 'GanttTimeUnit', '单位可选 minute、hour、day、week、month 或 year。'],
      ['step', 'number', '刻度步长。minute 配合 15 表示每 15 分钟一格。'],
      ['colWidth', 'number', '当前行作为基础刻度时的列宽。'],
      ['minLabelWidth', 'number', '覆盖时间轴默认的最小文字显示宽度。'],
      ['rowHeight', 'number', '当前刻度行高。'],
      ['startOfWeek', "'monday' | 'sunday'", '每周的第一天。', "'monday'"],
      ['visible', 'boolean', '是否显示这行刻度。', 'true'],
      ['style', 'GanttTimelineHeaderStyle', '当前刻度行的样式。'],
      ['format', callback, '接收含 startDate、endDate、unit、step 和 width 的 dateInfo，返回文字。'],
      ['customLayout', renderer, '当前行的渲染函数，优先于时间轴上的 customLayout。']
    ] },
    { id: 'minutes', title: '切换到 15 分钟', code: `chart.setOptions({
  timelineHeader: {
    scales: [
      { unit: 'day', step: 1 },
      { unit: 'minute', step: 15, colWidth: 56 }
    ]
  }
})` }
  ]
}

const bars: Chapter = {
  id: 'taskBar', title: '任务条', icon: 'schedule',
  summary: '用 taskBar 控制任务的显示、拖拽和事件。单条任务可以覆盖高度、位置和拖拽权限。',
  examples: ['task-interaction', 'rest-time-dent', 'work-order-milestone'],
  sections: [
    { id: 'style', title: '外观与布局', prefix: 'taskBar', fields: [
      ['labelText', 'string | function', '主标题字段名，或接收任务并返回标题的函数。', "'title'"],
      ['subLabelText', 'string | function', '副标题字段名或取值函数。', "'subtitle'"],
      ['barStyle', 'GanttTaskBarStyle | function', '普通任务的颜色、高度、边框和圆角。'],
      ['projectStyle', 'GanttTaskBarStyle | function', '父节点收起后的聚合条样式。'],
      ['customLayout', renderer, '自定义任务内容，可读取 task、row、startDate、endDate 等。'],
      ['offsetY', 'number', '未指定单条偏移或匹配泳道时，相对行顶部的距离。', '10'],
      ['lanes', 'GanttLane[]', '通过 key、offset 和 height 定义行内泳道，默认有 plan、load 和 unload。'],
      ['clip', 'boolean', '裁剪超出时间范围的任务。', 'true'],
      ['restTime', 'boolean | GanttRestTimeOptions', '用凹槽表示休息时间。传入对象时设置 enabled: true，并提供全局 ranges、按行 rowRanges 或资源与任务上的 restTimes。', '关闭'],
      ['denseRender', 'boolean | GanttDenseRenderOptions', '将窄任务合并为 SVG 路径。默认宽度阈值 maxTaskWidth 为 8 像素，合并后不响应单条任务事件。', 'false']
    ] },
    { id: 'interactions', title: '拖拽与提示', prefix: 'taskBar', fields: [
      ['draggable', 'boolean | function', '设为 true 或让回调返回 true 以允许拖动。拖动会更新原任务的起止时间。', 'false'],
      ['dragStep', 'number', '拖动吸附步长，单位为毫秒。15 分钟可写成 15 * 60 * 1000。', '60000'],
      ['hoverBringToFront', 'boolean', '指针悬停时将当前任务提到最前。', 'false'],
      ['tooltip', 'boolean | GanttTaskBarTooltipOptions', '设为 true 显示任务、资源、起止时间、时长和已有的进度。传入对象可调整位置和内容。', 'false']
    ] },
    { id: 'tooltip', title: '悬停提示', prefix: 'taskBar.tooltip', text: '首页将提示框对齐到任务条，停留 100 毫秒后显示。移出任务、滚动图表、开始拖动或按 Esc 即可关闭。里程碑可通过 taskBar.milestoneTooltip 单独配置相同选项。', fields: [
      ['visible', 'boolean', '使用对象配置时，设为 false 暂停显示并保留其他选项。', 'true'],
      ['followCursor', 'boolean', '默认沿水平方向跟随指针。设为 false 时对齐任务条可见区域的中心，靠近窗口边缘时自动调整位置。', 'true'],
      ['showDelay', 'number', '悬停多久后显示，单位为毫秒。提前移出会取消本次提示。', '0'],
      ['offsetX', 'number', '水平偏移量，单位为像素。跟随指针时默认向右偏移 12，固定时默认居中。', '12 / 0'],
      ['offsetY', 'number', '提示框与任务条上边缘或下边缘的间距，单位为像素。', '12'],
      ['className', 'string', '为挂载在 document.body 下的提示框添加类名，使用全局样式设置外观。'],
      ['customLayout', renderer, '返回 DOM 节点或 HTML 字符串。任务提示可读取 task、row、startDate、endDate，里程碑提示可读取 milestone 和 date。']
    ], code: `chart.setOptions({
  taskBar: {
    tooltip: { followCursor: false, showDelay: 100 },
    milestoneTooltip: { followCursor: false, showDelay: 100 }
  }
})` },
    { id: 'events', title: '事件回调', prefix: 'taskBar', text: '回调参数包含 task、row、event 和 ganttInstance。拖拽时还可以读取 sourceTask、originalStartDate 和 originalEndDate。', fields: [
      ['onClick', callback, '点击任务条。'], ['onContextMenu', callback, '右键点击任务条，可用于打开业务菜单。'],
      ['onMouseEnter', callback, '指针移入任务条。'], ['onMouseLeave', callback, '指针移出任务条。'],
      ['onDragStart', callback, '开始拖动，返回 false 取消这次操作。'],
      ['onDrag', callback, '拖动过程中触发，避免在这里发起网络请求。'],
      ['onDragEnd', callback, '拖动结束后同步新的起止时间到业务数据。']
    ] },
    { id: 'breaks', title: '休息时段', prefix: 'taskBar.restTime', text: '例如给整条产线设置午休，在 ranges 中传入带 startDate 和 endDate 的区间。凹槽只改变任务条外观，不会修改工单的起止时间。', fields: [
      ['enabled', 'boolean', '开启休息时段标记。', 'false'],
      ['ranges', 'GanttRestTimeRange[]', '应用于所有资源的休息区间。', '[]'],
      ['rowRanges', 'GanttRestTimeRange[]', '每个区间用 recordKey 指定所属资源。', '[]'],
      ['rowRangesField', 'string', '资源行上的休息区间字段名。', "'restTimes'"],
      ['taskRangesField', 'string', '单个任务的休息区间字段名。', "'restTimes'"],
      ['modeField', 'string', '资源或任务上的合并策略字段名。默认合并，override 替换上级区间，disabled 关闭标记。', "'restTimeMode'"],
      ['renderMode', "'dent'", '使用凹槽标记休息区间。', "'dent'"],
      ['dentHeight', 'number', '凹槽高度，单位为像素。', '12'],
      ['bridgeHeight', 'number', '凹槽处保留的连接条高度。', '8'],
      ['minWidth', 'number', '休息区间的最小显示宽度，单位为像素。', '2']
    ], code: `chart.setOptions({
  taskBar: {
    restTime: {
      enabled: true,
      ranges: [{
        startDate: '2026-06-23T11:30:00',
        endDate: '2026-06-23T12:30:00'
      }]
    }
  }
})` },
    { id: 'milestones', title: '里程碑', prefix: 'taskBar', fields: [
      ['milestoneStyle', 'GanttMilestoneStyle | function', '通过 width 和 height 控制标记尺寸。'],
      ['milestoneCustomLayout', renderer, '自定义里程碑节点。'],
      ['milestoneTooltip', 'boolean | GanttMilestoneTooltipOptions', '开启或自定义里程碑的悬停提示。', 'false']
    ] },
    { id: 'mapping', title: '字段映射', prefix: 'taskBar', fields: [
      ['tasksField', 'string', '资源行上的任务数组。', "'tasks'"],
      ['startDateField', 'string', '任务开始时间。', "'startDate'"],
      ['endDateField', 'string', '任务结束时间。', "'endDate'"],
      ['progressField', 'string', '进度百分比。', "'progress'"],
      ['laneField', 'string', '泳道标识。', "'lane'"],
      ['statusField', 'string', '任务状态。', "'status'"],
      ['milestoneField', 'string', '任务的里程碑数组。', "'milestones'"],
      ['milestoneDateField', 'string', '里程碑时间。', "'date'"]
    ] },
    { id: 'snap', title: '按 15 分钟拖动', code: `chart.setOptions({
  taskBar: {
    draggable: ({ task }) => !task.locked,
    dragStep: 15 * 60 * 1000,
    onDragEnd: ({ taskKey, startDate, endDate }) => {
      console.log(taskKey, startDate, endDate)
    }
  }
})` }
  ]
}

const dependency: Chapter = {
  id: 'dependency', title: '工序依赖', icon: 'connect',
  summary: '用 dependency.links 连接前后工序。任务标识必须和任务数据中的主键一致。',
  examples: ['link-create', 'work-order-status'],
  sections: [
    { id: 'display', title: '连线显示', prefix: 'dependency', fields: [
      ['links', 'GanttTaskLink[]', '连线数组。每条连线至少提供 from 和 to。', '[]'],
      ['showLinks', 'boolean', '显示全部连线。关闭时，点击任务仅展示它所在的关联网络。', 'false'],
      ['highlightConnected', 'boolean', '显示连线时弱化无关任务。', 'false'],
      ['dimOpacity', 'number', '无关任务的不透明度。', '0.18'],
      ['linkLineStyle', 'GanttLineStyle', '设置 lineColor、lineWidth 和 lineDash。'],
      ['lineMode', 'GanttLinkLineMode', 'pattern 可选 solid、dashed 或 dotted。path 可选 straight、polyline、curved、smoothstep 或 oblique。', 'solid / polyline']
    ] },
    { id: 'links', title: '依赖关系', prefix: 'dependency.links[]', fields: [
      ['from', 'id | id[]', '源任务标识，可传入多个。'], ['to', 'id | id[]', '目标任务标识，可传入多个。'],
      ['type', 'GanttDependencyType', '可选 finish_to_start、start_to_start、finish_to_finish 和 start_to_finish。'],
      ['color', 'string', '覆盖单条连线颜色。'], ['dashed', 'boolean', '绘制虚线。']
    ] },
    { id: 'edit', title: '新建与删除', prefix: 'dependency', fields: [
      ['linkCreatable', 'boolean', '允许从任务右侧输出点拖到另一任务左侧输入点。', 'false'],
      ['linkCreateRules', 'GanttLinkCreateRules', '默认禁止重复。可通过 fromTaskKeys、toTaskKeys、disabledFromTaskKeys、disabledToTaskKeys、pairs 和 validate 限制可连接的工序。'],
      ['linkConnector', 'GanttLinkConnectorOptions', '通过 width、height、customLayout、startLayout 和 finishLayout 自定义连接点。'],
      ['linkCreateDisabledTaskKeys', 'id[]', '禁止指定任务作为起点或终点，细分规则请用 linkCreateRules。', '[]'],
      ['onLinkCreate', callback, '接收 link、fromTask、toTask、fromSide 和 toSide。返回 false 可取消创建。'],
      ['linkSelectable', 'boolean', '允许点击选中连线。', 'false'],
      ['linkDeletable', 'boolean', '允许删除选中的连线。', 'false'],
      ['onLinkDelete', callback, '删除时接收 link，返回 false 可阻止删除。']
    ] },
    { id: 'chain', title: '连接两道工序', code: `// records 中已有 cut 和 polish 两个任务
chart.setOptions({
  dependency: {
    links: [{ from: 'cut', to: 'polish' }],
    showLinks: true,
    linkCreatable: true
  }
})` }
  ]
}

const grid: Chapter = {
  id: 'grid', title: '网格与标记线', icon: 'grid',
  summary: '用背景区间区分班次，在交付时刻或质检节点绘制标记线。',
  examples: ['capacity-usage', 'work-order-milestone'],
  sections: [
    { id: 'background', title: '网格背景', prefix: 'grid', fields: [
      ['backgroundColor', 'string', '时间区底色。', "'#f7fbfb'"],
      ['alternatingBackgroundColor', 'string', '按第一层刻度交替显示的背景色。', "'#f8fbfb'"],
      ['verticalLine', 'GanttLineStyle | function', '纵向网格线。回调接收 index、dateIndex、date 和 ganttInstance。'],
      ['horizontalLine', 'GanttLineStyle | function', '横向网格线。回调接收 index 和 ganttInstance。'],
      ['backgroundRanges', 'GanttBackgroundRange[]', '全局时间区间，提供 startDate、endDate 和颜色。', '[]'],
      ['rowBackgroundRanges', 'GanttRowBackgroundRange[]', '按 recordKey 指定行，可附加 offsetY 和 height。', '[]']
    ] },
    { id: 'markLine', title: '标记线', prefix: 'markLine', text: '顶层 markLine 接受单个对象或对象数组，设为 null 可清除标记。', fields: [
      ['date', time, '标记的目标时间。'], ['content', 'string', '标记线文字。'],
      ['style', 'GanttLineStyle', '标记线颜色、线宽和虚线样式。'], ['contentStyle', 'object', '文字 color、fontSize 和 fontWeight。']
    ] },
    { id: 'deadline', title: '标记交付时间', code: `chart.setOptions({
  markLine: {
    date: '2026-06-23T16:00:00', content: '交付',
    style: { lineColor: '#345bec', lineWidth: 2 }
  }
})` }
  ]
}

const methods: Chapter = {
  id: 'methods', title: '实例方法', icon: 'code',
  summary: '通过 new VanillaGantt(container, options) 创建实例。container 可以是 CSS 选择器或已经挂载的 HTML 元素。',
  examples: ['feature-extensions', 'task-interaction'],
  sections: [
    { id: 'lifecycle', title: '生命周期', fields: [
      ['setOptions', '(options?) → void', '局部更新配置，保留未传入的模块。数组整体替换。'],
      ['destroy', '() → void', '卸载前移除图表、事件监听和待执行的渲染任务。']
    ] },
    { id: 'filtering', title: '筛选与高亮', fields: [
      ['setFilter', '(filter?) → void', '应用筛选条件。传 null 或调用 clearFilter 取消筛选。'],
      ['clearFilter', '() → void', '移除全部筛选条件。'],
      ['setHighlight', '(highlight?) → void', '通过 rowKeys 和 taskKeys 高亮资源与任务。'],
      ['clearHighlight', '() → void', '取消所有高亮。']
    ] },
    { id: 'locate', title: '查询与定位', fields: [
      ['findTaskByKey', '(taskKey) → GanttTaskRecord | null', '按主键查询当前索引中的任务，找不到时返回 null。'],
      ['scrollToRow', '(rowKey, options?) → boolean', '纵向滚动到指定资源行。未找到可见行时返回 false。'],
      ['scrollToTask', '(taskKey, options?) → boolean', '定位到任务所在的行与时间，默认居中并高亮。找不到任务时返回 false。']
    ] },
    { id: 'align', title: '滚动对齐', text: 'align 可选 start、center、end、nearest。scrollToTask 通过 align 和 rowAlign 控制水平和垂直对齐，也接受别名 alignX 和 alignY。用 highlight: false 保留原有高亮。', code: `const found = chart.scrollToTask('cut', {
  align: 'nearest', rowAlign: 'center', highlight: true
})
if (!found) console.log('当前视图中没有此任务')` }
  ]
}

const filter: Chapter = {
  id: 'filter', title: '筛选与高亮', icon: 'filter',
  summary: '筛选决定显示哪些数据，高亮帮助用户在结果中辨认目标。清空条件后可以重新定位到指定工单。',
  examples: ['feature-extensions', 'work-order-status'],
  sections: [
    { id: 'criteria', title: '筛选条件', prefix: 'filter', fields: [
      ['text', 'string', '按关键词查找资源或任务。'], ['statuses', 'id[]', '仅保留指定状态的任务。'],
      ['status', 'id | id[]', '传入单个状态或状态列表。'],
      ['rowKeys', 'id[]', '限定资源标识。'], ['taskKeys', 'id[]', '限定任务标识。'],
      ['startDate', time, '筛选时间区间的起点。'], ['endDate', time, '筛选时间区间的终点。'],
      ['includeRowTasksOnMatch', 'boolean', '资源行匹配关键词时保留行内任务。', 'true'],
      ['row', callback, '自定义行判断，接收 row 和 rowKey 等参数。'],
      ['task', callback, '自定义任务判断，接收 task、row、startDate 和 endDate 等参数。']
    ] },
    { id: 'emphasis', title: '高亮目标', prefix: 'highlight', fields: [
      ['rowKeys', 'id[]', '高亮指定资源行。'], ['taskKeys', 'id[]', '高亮指定任务。']
    ] },
    { id: 'find', title: '查找工单', code: `chart.setFilter({ text: '下料' })
chart.setHighlight({ taskKeys: ['cut'] })

// 清空搜索时恢复数据和样式
chart.clearFilter()
chart.clearHighlight()` }
  ]
}

const rendering: Chapter = {
  id: 'renderers', title: '自定义渲染', icon: 'pen',
  summary: '表头、单元格、时间刻度和任务条可以使用自己的 DOM 节点。通过回调读取当前行、任务和时间信息。',
  examples: ['table-columns', 'work-order-distribution', 'work-order-milestone'],
  sections: [
    { id: 'task', title: '渲染任务条', text: '渲染函数支持返回节点、HTML 字符串、包含 rootContainer 的对象或空值。字符串会按 HTML 解析，显示用户输入时请使用节点的 textContent。', code: `chart.setOptions({
  taskBar: {
    customLayout: ({ task, startDate }) => {
      const node = document.createElement('strong')
      node.textContent = [task.title, startDate.toLocaleTimeString()].join(' · ')
      return node
    }
  }
})` },
    { id: 'cell', title: '渲染单元格', text: '为列设置 renderCell 可读取 value 和 row。自定义树列时，在展开按钮上添加 data-vg-toggle。', code: `chart.setOptions({
  taskListTable: {
    columns: [{
      title: '工位', field: 'name', width: 160,
      renderCell: ({ value }) => {
        const name = document.createElement('strong')
        name.textContent = String(value ?? '')
        return name
      }
    }]
  }
})` },
    { id: 'scale', title: '格式化刻度', text: '只修改文字可以使用 format。需要图标或多行内容时再使用 customLayout。', code: `chart.setOptions({
  timelineHeader: {
    scales: [{
      unit: 'hour', step: 1, colWidth: 80,
      format: ({ startDate }) => startDate.getHours() + ' 时'
    }]
  }
})` }
  ]
}

const performance: Chapter = {
  id: 'performance', title: '性能与滚动', icon: 'bolt',
  summary: '数据量大时先开启虚拟滚动，再根据滚动速度和单次渲染耗时调整缓冲区。密集短任务可以配合 taskBar.denseRender。',
  examples: ['performance-benchmark', 'virtual-timeline', 'dense-visible-tasks'],
  sections: [
    { id: 'window', title: '虚拟滚动', prefix: 'virtualScroll', fields: [
      ['enabled', 'boolean', '开启时间轴虚拟滚动，并启用行虚拟化配置。', 'false'],
      ['bufferPx', 'number', '水平可视区两侧的预渲染距离，单位为像素。', '1200'],
      ['rowEnabled', 'boolean', '启用虚拟滚动后，按可视区渲染资源行。', 'true'],
      ['rowBufferPx', 'number', '垂直方向的预渲染距离，单位为像素。', '4800'],
      ['patchRender', 'boolean', '在虚拟窗口移动时尝试复用任务节点。', 'false']
    ] },
    { id: 'slices', title: '加载与分片', prefix: 'loading', fields: [
      ['enabled', 'boolean', '更新配置期间显示加载层。', 'false'],
      ['text', 'string', '加载提示文案。', "'加载中...'"],
      ['className', 'string', '加载层的附加样式类。', "''"], ['customLayout', renderer, '自定义加载层内容。'],
      ['bodyRenderSlice', 'boolean', '在加载时分批绘制图表主体。', 'true'],
      ['bodyRenderSliceBudget', 'number', '每批绘制的目标耗时，单位为毫秒。', '8']
    ] },
    { id: 'scrollbars', title: '滚动条', prefix: 'scrollbar', fields: [
      ['alwaysVisible', 'boolean', '始终显示滚动条。', 'false'], ['width', 'number', '垂直滚动条宽度。', '10'],
      ['height', 'number', '水平滚动条高度。', '10'],
      ['dragRenderDelay', 'number', '拖动滚动条时延迟渲染的毫秒数。', '80'],
      ['dragRenderMaxWait', 'number', '连续拖动时等待渲染的最长毫秒数。', '260']
    ] },
    { id: 'metrics', title: '性能采样', prefix: 'performance', fields: [
      ['enabled', 'boolean', '记录主体绘制耗时和可见节点数量。', 'false'],
      ['console', 'boolean', '将性能数据输出到控制台。', 'false'],
      ['onRender', callback, '接收 duration、snapshotDuration、domDuration、renderedRowCount 和 visibleTaskCount 等指标。']
    ] },
    { id: 'measure', title: '观察渲染耗时', code: `chart.setOptions({
  virtualScroll: { enabled: true, rowBufferPx: 800 },
  performance: {
    enabled: true,
    onRender: ({ duration, visibleTaskCount }) => {
      console.log(duration, 'ms', visibleTaskCount, '个可见任务')
    }
  }
})` }
  ]
}

export const groups = [
  { title: '使用指南', chapters: [guide, data, methods] },
  { title: '配置参考', chapters: [options, table, timeline, bars, dependency, grid, filter] },
  { title: '进阶指南', chapters: [rendering, performance] }
]
export const chapters = groups.flatMap(group => group.chapters)
export const fieldPath = (section: Section, name: string) => section.prefix ? `${section.prefix}.${name}` : name
export function docLink(chapter: Chapter, anchor?: string) {
  const path = chapter.id ? `#/options/${chapter.id}` : '#/options'
  return anchor ? `${path}?ref=${encodeURIComponent(anchor)}` : path
}

// Expand nested options directly from the overview or the parent field.
export const details: Record<string, string> = {
  records: docLink(data), taskListTable: docLink(table), timelineHeader: docLink(timeline),
  taskBar: docLink(bars), dependency: docLink(dependency), grid: docLink(grid),
  markLine: docLink(grid, 'markLine'), filter: docLink(filter), highlight: docLink(filter, 'emphasis'),
  virtualScroll: docLink(performance, 'window'), loading: docLink(performance, 'slices'),
  scrollbar: docLink(performance, 'scrollbars'), performance: docLink(performance, 'metrics'),
  'record.tasks': docLink(data, 'tasks'), 'taskListTable.columns': docLink(table, 'columns'),
  'taskBar.tooltip': docLink(bars, 'tooltip'), 'taskBar.milestoneTooltip': docLink(bars, 'tooltip'),
  'taskBar.restTime': docLink(bars, 'breaks'), 'timelineHeader.scales': docLink(timeline, 'scales'),
  'dependency.links': docLink(dependency, 'links')
}
