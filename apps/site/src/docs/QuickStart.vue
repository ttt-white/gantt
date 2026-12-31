<template>
  <template v-if="id === 'install'">
    <div class="code-block terminal">
      <div class="code-head">
        <div role="group" aria-label="包管理器" class="code-tabs">
          <button v-for="(_, name) in installers" :key="name" :aria-pressed="name === manager" @click="manager = name">{{ name }}</button>
        </div>
        <button data-copy aria-label="复制安装命令"><i v-html="icon('copy')"></i><span>复制</span></button>
      </div>
      <pre><span aria-hidden="true">$ </span><code>{{ installers[manager] }}</code></pre>
    </div>
  </template>
  <template v-else-if="id === 'create'">
    <div class="framework-tabs" role="group" aria-label="接入方式">
      <button v-for="[slug, title] in integrations" :key="slug" :aria-pressed="slug === mode" @click="mode = slug">
        <i v-html="frameworkIcon(slug)"></i>{{ slug === 'vanilla' ? 'JavaScript' : title }}
      </button>
    </div>
    <p>{{ instructions[mode] }}</p>
    <div v-if="mode === 'vanilla'" v-html="codeBlock(container, 'index.html')"></div>
    <div :key="mode" v-html="codeBlock(snippets[mode], fileNames[mode])"></div>
    <a class="live-example" :href="'#/' + mode">运行 {{ integrations.find(item => item[0] === mode)?.[1] }} 示例<i v-html="icon('arrow')"></i></a>
  </template>
  <template v-else-if="id === 'update'">
    <div v-html="codeBlock(lifecycle, 'JavaScript')"></div>
    <p class="doc-tip"><i v-html="icon('bolt')"></i>拖动会更新传入的任务对象。如果项目使用不可变数据，请传入可编辑副本，拖动结束后通过 onDragEnd 同步数据。</p>
  </template>
  <div v-else class="next-topics">
    <a href="#/options/taskBar">调整任务条样式和拖拽行为<i v-html="icon('arrow')"></i></a>
    <a href="#/options/dependency">设置工序依赖<i v-html="icon('arrow')"></i></a>
    <a href="#/options/performance">优化长时间轴和大量任务<i v-html="icon('arrow')"></i></a>
  </div>
</template>

<script lang="ts">
import { ref } from 'vue'
import { installers, snippets } from './guide'

// Retain the reader's choices when returning from an example in this tab.
const manager = ref<keyof typeof installers>('npm')
const mode = ref<keyof typeof snippets>('vanilla')
</script>

<script setup lang="ts">
import { integrations } from '../catalog'
import { codeBlock } from '../code'
import { frameworkIcon, icon } from '../icons'
import { container, lifecycle } from './guide'

defineProps<{ id: string }>()
const fileNames = { vanilla: 'main.js', react: 'Schedule.jsx', vue3: 'Schedule.vue' }
const instructions = {
  vanilla: '先给容器设置高度。在容器挂载后，引入样式并创建 VanillaGantt 实例。',
  react: '用 useRef 获取容器，在 useEffect 中创建实例，并在清理函数中销毁。',
  vue3: '通过模板引用获取容器，在 onMounted 中创建实例，在 onBeforeUnmount 中销毁。'
}
</script>
