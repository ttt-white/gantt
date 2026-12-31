# Wimi Gantt

[在线排产图](https://ttt-white.github.io/gantt/) · [配置文档](https://ttt-white.github.io/gantt/#/options) · [示例库](https://ttt-white.github.io/gantt/#/examples) · [核心包说明](packages/gantt/README.md)

`@wimi/gantt` 是用 TypeScript、SVG 和 DOM 实现的排产甘特图。核心包没有运行时依赖，任意能提供浏览器 DOM 容器的前端项目均可接入。支持树形资源、时间轴、拖拽、依赖连线、休息时段和双向虚拟滚动。

## 快速接入

```sh
npm install @wimi/gantt
```

```html
<div id="schedule" style="height: 420px"></div>
```

```ts
import { VanillaGantt } from '@wimi/gantt'
import '@wimi/gantt/style.css'

const chart = new VanillaGantt('#schedule', {
  minDate: '2026-06-23T08:00:00',
  maxDate: '2026-06-23T18:00:00',
  records: [{
    id: 'line-1', name: '一号产线',
    tasks: [{
      id: 'cut', title: '钢板下料',
      startDate: '2026-06-23T09:00:00', endDate: '2026-06-23T12:00:00'
    }]
  }],
  taskBar: { draggable: true }
})

chart.setOptions({ rowHeight: 64 })
// 容器卸载时调用 chart.destroy()
```

在容器挂载后创建实例，后续通过 `setOptions` 局部更新。拖动任务会更新传入的任务对象。使用不可变状态管理时，先传入可编辑的副本，再通过 `onDragEnd` 同步业务数据。

| 运行示例 | 接入代码 | 本地启动 |
| --- | --- | --- |
| [原生 JavaScript](https://ttt-white.github.io/gantt/#/vanilla) | [DOM 挂载和销毁](apps/site/src/vanilla.ts) | `pnpm dev` 后打开 `#/vanilla` |
| [React](https://ttt-white.github.io/gantt/#/react) | [useRef 和 useEffect](examples/react/src/App.tsx) | `pnpm dev:react` |
| [Vue 3](https://ttt-white.github.io/gantt/#/vue3) | [组合式 API](examples/vue3/src/App.vue) | `pnpm dev:vue3` |

## 体验排产示例

在[首页](https://ttt-white.github.io/gantt/)或[示例库](https://ttt-white.github.io/gantt/#/examples)的左侧按分类选择场景，右侧即可操作对应的排产图。手机上用图表上方的下拉菜单切换。默认的生产排程支持日视图、周视图、拖动任务和查看工序依赖。

每个示例都可以通过地址栏分享和刷新，例如[基础示例](https://ttt-white.github.io/gantt/#/basic)和[拖拽连线](https://ttt-white.github.io/gantt/#/link-create)。切换示例会销毁上一张图，重新打开时使用初始数据。

## 查阅文档

在官网按 `/`、`Ctrl K` 或 `⌘ K` 搜索章节、字段和示例。支持完整路径或多个关键词，例如 `taskBar.dragStep` 和 `任务条 拖拽`。用方向键选择，回车打开，Esc 关闭。手机上点顶部搜索图标，或点章节名打开本页目录。

从[全局配置](https://ttt-white.github.io/gantt/#/options/global)进入各模块。字段旁的链接按钮可复制直达地址，例如 [taskBar.restTime](https://ttt-white.github.io/gantt/#/options/taskBar?ref=taskBar.restTime)。

## 仓库结构

| 路径 | 内容 |
| --- | --- |
| [packages/gantt](packages/gantt) | 唯一发布到 npm 的包，包含核心源码、CSS 和公开类型 |
| [apps/site](apps/site) | Vite 首页、配置文档和 17 个按需加载的功能示例 |
| [apps/site/src/docs](apps/site/src/docs) | `reference.ts` 维护章节和字段，`guide.ts` 提供可复制的接入代码，搜索结果复用同一份数据 |
| [examples](examples) | React 和 Vue 3 独立应用，`shared` 提供共用的排程数据和样式 |
| [tests](tests) | 核心逻辑、离线安装和浏览器交互测试 |
| [scripts](scripts) | API、产物和数据检查，以及性能基准 |
| [docs/notes](docs/notes) | 渲染、性能和业务场景的设计记录 |

## 本地开发

使用 Node.js 22.12 或更高版本，CI 使用 Node.js 24。根目录的 `packageManager` 固定 pnpm 版本，所有工作区共用一份锁文件。

```sh
npm install --global pnpm@10.34.11
pnpm install --frozen-lockfile
pnpm dev
```

站点和独立应用通过公开入口读取包的构建产物。启动命令会先构建核心包。开发服务器运行期间修改核心源码后，执行 `pnpm build:gantt` 并刷新页面。

| 根目录命令 | 用途 |
| --- | --- |
| `pnpm build:gantt` | 构建 ESM、CommonJS、UMD 和 CSS 到 `packages/gantt/dist` |
| `pnpm build:site` | 构建核心包和可部署到静态服务器的根目录 `dist/` |
| `pnpm build` | 额外构建两个独立示例到各自的 `dist/` |
| `pnpm preview` | 预览已构建的站点 |
| `pnpm check` | 构建所有项目，检查类型、API、分发格式，运行单元测试和离线安装测试 |
| `pnpm test:browser` | 使用构建产物检查子路径部署、示例交互、移动布局和虚拟滚动 |
| `pnpm benchmark:gantt` | 在 Chromium 中采样挂载、任务定位、密集筛选和滚动渲染耗时 |

首次运行浏览器测试或基准前，先执行以下命令。

```sh
pnpm check
pnpm exec playwright install --only-shell chromium
pnpm test:browser
pnpm benchmark:gantt
```

设置 `CHROME_PATH` 可改用本机浏览器。设置 `GANTT_BASELINE` 为另一版核心包的 `dist` 目录即可在相同浏览器和数据下对比。挂载、定位和筛选指标预热两次后取七次中位数，滚动指标取实际渲染帧的中位数。

## GitHub Pages

仓库的 **Settings → Pages → Source** 选择 **GitHub Actions**。向 `main` 推送或在该分支手动触发 [部署工作流](.github/workflows/deploy-pages.yml)，检查通过后会将根目录 `dist/` 部署到 [GitHub Pages](https://ttt-white.github.io/gantt/)。PR 只运行检查。工作流不发布 npm 包。

站点使用相对资源路径和哈希路由，支持仓库子路径与示例链接直接刷新。完成本地构建后可执行 `GANTT_SITE_URL=https://ttt-white.github.io/gantt/ pnpm test:browser` 复测线上站点，独立应用和 UMD 测试仍读取本地产物。
