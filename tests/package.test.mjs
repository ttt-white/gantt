import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { test } from 'node:test'

// Install the tarball outside the workspace so pnpm links cannot mask missing
// exports, undeclared runtime dependencies or missing declaration files.
test('a standalone consumer can install and typecheck the packed library offline', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'wimi-gantt-consumer-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const pkg = resolve('packages/gantt')
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
  const run = (cmd, args) => execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: 'pipe' })
  writeFileSync(join(cwd, 'package.json'), JSON.stringify({ private: true, type: 'module' }))
  const tarball = run(npm, ['pack', pkg, '--ignore-scripts', '--silent', '--offline']).trim()
  run(npm, ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', './' + tarball])
  const manifest = JSON.parse(readFileSync(join(cwd, 'node_modules/@wimi/gantt/package.json'), 'utf8'))
  assert.deepEqual(Object.keys(manifest.dependencies || {}), [])
  assert.deepEqual(Object.keys(manifest.peerDependencies || {}), [])
  run(process.execPath, ['--input-type=module', '-e', `import assert from 'node:assert/strict'
    import { createRequire } from 'node:module'
    import Gantt, { VanillaGantt } from '@wimi/gantt'
    const require = createRequire(import.meta.url)
    assert.equal(Gantt, VanillaGantt)
    const cjs = require('@wimi/gantt')
    assert.equal(cjs.default, cjs.VanillaGantt)
    assert.ok(require.resolve('@wimi/gantt/style.css').endsWith('VanillaGantt.css'))`])
  writeFileSync(join(cwd, 'consumer.ts'), `
    import { VanillaGantt, type VanillaGanttOptions } from '@wimi/gantt'
    import '@wimi/gantt/style.css'
    const options: VanillaGanttOptions = { records: [{ id: 0, name: 'Line 1', tasks: [] }] }
    const gantt = new VanillaGantt(document.createElement('div'), options)
    gantt.setOptions({ rowHeight: 'auto' })
    gantt.destroy()
  `)
  const tsc = createRequire(join(pkg, 'package.json')).resolve('typescript/bin/tsc')
  run(process.execPath, [tsc, '--strict', '--noEmit', '--module', 'NodeNext', '--target', 'ES2022', 'consumer.ts'])
})
