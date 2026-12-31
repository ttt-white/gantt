import { createApp } from 'vue'
import Docs from './Docs.vue'

export function mountDocs(root: HTMLElement) {
  const app = createApp(Docs)
  const instance = app.mount(root) as InstanceType<typeof Docs>
  return { navigate: instance.navigate, dispose: () => app.unmount() }
}
