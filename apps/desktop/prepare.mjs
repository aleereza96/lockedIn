import { cpSync, mkdirSync, rmSync, copyFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const run = (cwd, ...args) => execFileSync('npm', args, { cwd, stdio: 'inherit' })
const runtime = 'src-tauri/runtime'
mkdirSync(runtime, { recursive: true })
run('../api', 'run', 'build')
for (const file of ['package.json', 'package-lock.json']) copyFileSync('../api/' + file, runtime + '/' + file)
run(runtime, 'ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund')
for (const file of ['bindings', 'file-uri-to-path', 'better-sqlite3/lib', 'better-sqlite3/package.json', 'better-sqlite3/build/Release/better_sqlite3.node']) {
  cpSync('node_modules/' + file, runtime + '/node_modules/' + file, { recursive: true })
}
copyFileSync(process.execPath, runtime + '/node')
for (const file of ['../api/dist', 'sidecar.cjs', 'migrations']) {
  const dest = runtime + '/' + file.split('/').pop()
  rmSync(dest, { recursive: true, force: true })
  cpSync(file, dest, { recursive: true })
}
if (!process.argv.includes('--api-only')) {
  process.env.LOCKEDIN_DESKTOP = '1'
  run('../web', 'run', 'generate')
  rmSync('src-tauri/ui', { recursive: true, force: true })
  cpSync('../web/.output/public', 'src-tauri/ui', { recursive: true })
}
