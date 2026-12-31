<template>
  <nav class="chapters" aria-label="文档章节">
    <div v-for="group in groups" :key="group.title">
      <p>{{ group.title }}</p>
      <a v-for="chapter in group.chapters" :key="chapter.id" :href="docLink(chapter)"
        :aria-current="chapter.id === current ? 'page' : undefined">
        <i v-html="icon(chapter.icon)"></i>{{ chapter.title }}
      </a>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { icon } from '../icons'
import { docLink, groups } from './reference'

defineProps<{ current: string }>()
</script>
