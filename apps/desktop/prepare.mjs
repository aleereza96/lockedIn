import { cpSync, mkdirSync, rmSync, copyFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
// Invoke npm through Node so Windows does not need to execute a .cmd shim.
const npm = process.env.npm_execpath
if (!npm) throw new Error('Run this script through npm run prepare:app or npm test')
const run = (cwd, ...args) => execFileSync(process.execPath, [npm, ...args], { cwd, stdio: 'inherit' })
const runtime = 'src-tauri/runtime'
rmSync(runtime, { recursive: true, force: true })
mkdirSync(runtime, { recursive: true })
run('../api', 'run', 'build')
for (const file of ['package.json', 'package-lock.json'])
  copyFileSync('../api/' + file, runtime + '/' + file)
run(runtime, 'ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund', '--no-bin-links')
for (const file of [
  'bindings',
  'file-uri-to-path',
  'better-sqlite3/lib',
  'better-sqlite3/package.json',
  'better-sqlite3/build/Release/better_sqlite3.node',
]) {
  cpSync('node_modules/' + file, runtime + '/node_modules/' + file, { recursive: true })
}
// externalBin installs an executable alongside the app, including in /usr/bin on Linux.
const target = execFileSync('rustc', ['--print', 'host-tuple'], { encoding: 'utf8' }).trim()
const arch = { arm64: 'aarch64', x64: 'x86_64' }[process.arch]
if (
  !arch ||
  !target.startsWith(arch + '-') ||
  (process.env.TAURI_ENV_TARGET_TRIPLE && process.env.TAURI_ENV_TARGET_TRIPLE !== target)
) {
  throw new Error('Use a native Node and Rust toolchain matching the desktop target')
}
const suffix = process.platform === 'win32' ? '.exe' : ''
mkdirSync('src-tauri/binaries', { recursive: true })
copyFileSync(process.execPath, 'src-tauri/binaries/lockedin-node-' + target + suffix)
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
