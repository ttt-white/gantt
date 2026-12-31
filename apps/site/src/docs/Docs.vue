<template>
  <div class="docs-page">
    <div class="mobile-docs">
      <button aria-haspopup="dialog" @click="openMenu('文档目录')"><i v-html="icon('list')"></i>文档目录</button>
      <button class="section-picker" aria-haspopup="dialog" aria-label="本页目录" @click="openMenu('本页目录')">
        {{ chapter.title }}<i v-html="icon('right')"></i>
      </button>
    </div>
    <dialog ref="drawer" class="chapter-drawer" :aria-label="menu" @click="closeMenu">
      <header>{{ menu }}<button aria-label="关闭目录" @click="drawer!.close()"><i v-html="icon('close')"></i></button></header>
      <ChapterList v-if="menu === '文档目录'" :current="chapter.id" />
      <nav v-else class="chapters" aria-label="本页目录">
        <p>{{ chapter.title }}</p>
        <a v-for="section in chapter.sections" :key="section.id" :href="docLink(chapter, section.id)"
          :aria-current="active === section.id ? 'location' : undefined">{{ section.title }}</a>
      </nav>
    </dialog>
    <div class="docs-layout">
      <aside class="docs-sidebar" ref="sidebar">
        <button class="tablet-outline" aria-haspopup="dialog" @click="openMenu('本页目录')"><i v-html="icon('list')"></i>本页目录</button>
        <ChapterList :current="chapter.id" />
        <a class="doc-version" href="https://github.com/ttt-white/gantt/tree/main/packages/gantt" target="_blank" rel="noreferrer">
          <i v-html="icon('box')"></i>@wimi/gantt <span>v{{ version }}</span>
        </a>
      </aside>
      <article :key="chapter.id" ref="article" class="doc-article">
        <header class="doc-heading" :class="{ 'guide-heading': !chapter.id }">
          <div class="doc-crumb"><a href="#/options">配置文档</a><i v-html="icon('right')"></i>{{ category }}</div>
          <h1 tabindex="-1">{{ chapter.title }}</h1>
          <p>{{ chapter.summary }}</p>
        </header>
        <section v-for="section in chapter.sections" :key="section.id" :id="'doc-' + section.id" class="doc-section" tabindex="-1">
          <h2>
            <a :href="docLink(chapter, section.id)">{{ section.title }}</a>
            <button class="copy-link" :data-copy="docLink(chapter, section.id)" :aria-label="'复制章节链接 ' + section.title" title="复制章节链接"><i v-html="icon('anchor')"></i></button>
          </h2>
          <p v-if="section.text">{{ section.text }}</p>
          <QuickStart v-if="!chapter.id" :id="section.id" />
          <template v-if="section.fields">
            <code class="field-prefix" v-if="section.prefix">{{ section.prefix }}</code>
            <table :aria-label="section.title">
              <thead><tr><th>{{ isMethod ? '方法' : '字段' }}</th><th>{{ isMethod ? '参数与返回值' : '类型与默认值' }}</th><th>说明</th></tr></thead>
              <tbody>
                <tr v-for="[name, type, description, initial] in section.fields" :key="name" tabindex="-1"
                  :id="'doc-' + fieldPath(section, name)" :class="{ targeted: anchor === fieldPath(section, name) }">
                  <th scope="row">
                    <a :href="docLink(chapter, fieldPath(section, name))"><code>{{ name }}</code></a>
                    <button class="copy-link" :data-copy="docLink(chapter, fieldPath(section, name))" :aria-label="'复制字段链接 ' + name" title="复制字段链接"><i v-html="icon('anchor')"></i></button>
                  </th>
                  <td class="field-type">{{ type }}<span v-if="initial">默认 <code>{{ initial }}</code></span></td>
                  <td>
                    {{ description }}
                    <a v-if="details[fieldPath(section, name)]" :href="details[fieldPath(section, name)]"
                      class="field-details" :aria-label="name + ' 详细配置'">详细配置<i v-html="icon('arrow')"></i></a>
                  </td>
                </tr>
              </tbody>
            </table>
          </template>
          <div v-if="section.code" v-html="codeBlock(section.code, 'JavaScript')"></div>
        </section>
        <div class="mobile-related">
          <h2>相关示例</h2>
          <a v-for="item in related" :key="item[0]" :href="'#/' + item[0]">{{ item[1] }}<i v-html="icon('arrow')"></i></a>
        </div>
        <nav class="doc-pagination" aria-label="相邻章节">
          <a v-if="previous" :href="docLink(previous)"><small>上一章</small><span><i v-html="icon('left')"></i>{{ previous.title }}</span></a>
          <a v-if="next" :href="docLink(next)" class="forward"><small>下一章</small><span>{{ next.title }}<i v-html="icon('right')"></i></span></a>
        </nav>
      </article>
      <aside class="doc-outline">
        <nav aria-label="本页目录">
          <strong><i v-html="icon('list')"></i>本页目录</strong>
          <a v-for="section in chapter.sections" :key="section.id" :href="docLink(chapter, section.id)"
            :aria-current="active === section.id ? 'location' : undefined">{{ section.title }}</a>
        </nav>
        <nav aria-label="相关示例">
          <strong><i v-html="icon('schedule')"></i>相关示例</strong>
          <a v-for="item in related" :key="item[0]" :href="'#/' + item[0]">{{ item[1] }}<i v-html="icon('arrow')"></i></a>
        </nav>
      </aside>
    </div>
    <button class="back-top" v-show="scrolled" aria-label="返回顶部" @click="toTop"><i v-html="icon('up')"></i></button>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import { version } from '../../../../packages/gantt/package.json'
import { demos, integrations } from '../catalog'
import { codeBlock } from '../code'
import { icon } from '../icons'
import ChapterList from './ChapterList.vue'
import QuickStart from './QuickStart.vue'
import { chapters, details, docLink, fieldPath, groups, guide } from './reference'
import './docs.css'

const chapter = shallowRef(guide)
const category = computed(() => groups.find(group => group.chapters.includes(chapter.value))!.title)
const previous = computed(() => chapters[chapters.indexOf(chapter.value) - 1])
const next = computed(() => chapters[chapters.indexOf(chapter.value) + 1])
const isMethod = computed(() => chapter.value.id === 'methods')
const related = computed(() => chapter.value.examples.map(id => [...integrations, ...demos].find(item => item[0] === id)!))
const article = ref<HTMLElement>()
const sidebar = ref<HTMLElement>()
const drawer = ref<HTMLDialogElement>()
const menu = ref<'文档目录' | '本页目录'>('文档目录')
const anchor = ref('')
const active = ref('')
const scrolled = ref(false)
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const motion = () => reducedMotion.matches ? 'instant' : 'smooth'

async function openMenu(name: typeof menu.value) {
  menu.value = name
  await nextTick()
  drawer.value?.showModal()
  drawer.value?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
}
function closeMenu(event: MouseEvent) {
  if (event.target === drawer.value || (event.target as Element).closest('a')) drawer.value?.close()
}
function toTop() {
  if (anchor.value) {
    location.hash = docLink(chapter.value)
    return
  }
  article.value?.querySelector('h1')?.focus({ preventScroll: true })
  window.scrollTo({ top: 0, behavior: motion() })
}

// Measure just the section headings when layout changes, not every row on scroll.
let positions: number[] = []
let frame = 0
let observed = false
function syncOutline() {
  frame = 0
  scrolled.value = scrollY > 420
  const end = scrollY > 0 && Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight
  let i = 0
  while (i + 1 < positions.length && (end || positions[i + 1] <= scrollY + 130)) i++
  active.value = chapter.value.sections[i].id
}
function measure() {
  if (!article.value) return
  positions = [...article.value.querySelectorAll('.doc-section')].map(el => el.getBoundingClientRect().top + scrollY)
  onScroll()
}
function onScroll() {
  if (!frame) frame = requestAnimationFrame(syncOutline)
}
const observer = new ResizeObserver(measure)
onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }))
onUnmounted(() => {
  observer.disconnect()
  window.removeEventListener('scroll', onScroll)
  cancelAnimationFrame(frame)
})

async function navigate(hash: string, restore?: number) {
  const [path, query] = hash.split('?')
  const id = path.split('/')[2] ?? ''
  const same = observed && chapter.value.id === id
  chapter.value = chapters.find(item => item.id === id) ?? guide
  anchor.value = new URLSearchParams(query).get('ref') ?? ''
  document.title = `${chapter.value.title} · 配置文档 · Wimi Gantt`
  await nextTick()
  if (!article.value || location.hash !== hash) return
  if (!same) {
    observer.disconnect()
    observed = true
    observer.observe(article.value)
    const current = sidebar.value!.querySelector<HTMLElement>('[aria-current]')!
    const top = current.offsetTop
    if (top < sidebar.value!.scrollTop || top + current.offsetHeight > sidebar.value!.scrollTop + sidebar.value!.clientHeight) {
      sidebar.value!.scrollTop = top - 32
    }
  }
  const target = anchor.value ? document.getElementById('doc-' + anchor.value) : null
  if (restore !== undefined) window.scrollTo({ top: restore, behavior: 'instant' })
  else if (target) target.scrollIntoView({ block: 'start', behavior: same ? motion() : 'instant' })
  else window.scrollTo({ top: 0, behavior: same ? motion() : 'instant' })
  if (restore === undefined) (target ?? article.value.querySelector('h1'))?.focus({ preventScroll: true })
  measure()
}
defineExpose({ navigate })
</script>
