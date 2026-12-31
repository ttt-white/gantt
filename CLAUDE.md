# Wimi Gantt 开发指南

## 目录与依赖边界

- `packages/gantt` 是唯一公开的 npm 包。核心代码用原生 TypeScript、SVG 和 DOM 编写。保持零运行时依赖，公开 API 同步维护 `types/index.d.ts` 和包内 README。
- `apps/site` 是 Vite 站点。首页用原生 DOM 挂载排产图。`src/catalog.ts` 定义哈希路由，`src/main.ts` 按需加载框架与示例，在页面切换前销毁上一个实例。
- `examples/react` 与 `examples/vue3` 可独立运行，也向官网导出 `mount(container)` 和清理回调。共用数据和样式位于 `examples/shared`。
- 所有使用方通过 `@wimi/gantt` 和 `@wimi/gantt/style.css` 读取发布入口。修改库源码后重新构建核心包。构建产物由 Git 忽略。

## 命令

在根目录使用 `package.json` 固定版本的 pnpm，所有项目共用根锁文件。

```sh
pnpm install --frozen-lockfile
pnpm dev                 # 核心包与官网
pnpm dev:react           # React 独立示例
pnpm dev:vue3            # Vue 3 独立示例
pnpm build:gantt         # 重新生成核心产物
pnpm check               # 构建、类型、API、产物、单元和安装测试
pnpm exec playwright install --only-shell chromium
pnpm test:browser        # 运行前先完成所有项目构建
pnpm benchmark:gantt     # 使用相同浏览器对比构建产物
```

## 核心架构

`VanillaGantt` 负责生命周期、配置更新和交互调度。`utils/options.ts` 将传入配置与 `config/defaultOptions.ts` 中的默认值合并。用户可通过 `setOptions` 局部更新，在容器卸载前调用 `destroy()`。

- `core/rowIndex.ts` 构建行树、筛选结果、时间边界和任务索引，按起始时间排序后通过二分查找筛选可见任务。保留原始数组的顺序和任务位置，供事件回调与拖拽回写使用。
- `core/virtualScroll.ts` 分别计算时间和行窗口。`virtualScroll.enabled` 启用虚拟渲染，`rowEnabled` 控制行虚拟化。滚动超过缓冲区阈值后刷新对应窗口。
- `core/renderSnapshot.ts` 每次渲染计算可见行、任务、折叠汇总、连接线、里程碑和背景区间。绘制阶段复用快照和 `core/taskLayout.ts` 生成的几何数据，避免逐任务扫描全量数据。
- `core/dependency.ts` 规范化连接线并构建邻接表。点击任务时广度优先遍历关联网络。`core/dependencyState.ts` 管理缓存失效。
- `core/bodyRenderer.ts` 和 `core/timelineRenderer.ts` 分别绘制主体与时间轴。`core/interactions.ts` 处理事件，`core/measurements.ts` 管理测量和提示层。

## 渲染约定

- `customLayout`、`renderHeader` 和 `renderCell` 支持 DOM 节点、HTML 字符串、`{ rootContainer }` 或空值。展示外部输入时优先使用节点与 `textContent`。
- `data-vg-toggle` 控制树展开，`data-vg-no-drag` 禁用局部拖拽，`data-vg-row-drag-handle` 标识行拖拽手柄。
- 拖拽结束后按 `taskBar.startDateField` 和 `endDateField` 写回原始任务。编辑业务数据时使用事件中的 `sourceTask`。
- 密集排程可显式设置行高或任务高度，减少 `foreignObject` 测量开销。性能优化需要保留可复现的测试数据和基准结果。
