import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { copyFileSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const json = path => JSON.parse(readFileSync(join(root, path), 'utf8'))
export const version = json('package.json').version

export function checkMetadata(tag) {
  assert.match(version, /^\d+\.\d+\.\d+$/)
  if (tag) assert.equal(tag, 'v' + version, 'Tag must match the app version')
  for (const dir of ['.', 'apps/api', 'apps/web', 'apps/desktop']) {
    const pkg = json(dir + '/package.json')
    const lock = json(dir + '/package-lock.json')
    for (const item of [pkg, lock, lock.packages['']]) {
      assert.equal(item.version, version, dir + ' version mismatch')
      assert.equal(item.name, pkg.name, dir + ' name mismatch')
    }
  }
  for (const [file, pattern] of [
    ['compose.yaml', /APP_VERSION:\s*'([^']+)'/],
    ['apps/api/.env.example', /^APP_VERSION=([\d.]+)/m],
    ['apps/api/src/app/common/config/app.config.ts', /process\.env\.APP_VERSION \?\? '([^']+)'/],
  ]) {
    assert.equal(readFileSync(join(root, file), 'utf8').match(pattern)?.[1], version, file)
  }
  const app = json('apps/desktop/src-tauri/tauri.conf.json')
  assert.equal(app.productName, 'intenti')
  assert.equal(app.app.windows[0].title, 'intenti')
  assert.equal(json('apps/web/public/manifest.webmanifest').name, app.productName)
  // Changing this key makes the existing SQLite profile invisible.
  assert.equal(app.identifier, 'dev.lockedin.desktop')
  for (const file of ['Cargo.toml', 'Cargo.lock']) {
    const text = readFileSync(join(root, 'apps/desktop/src-tauri', file), 'utf8')
    assert.equal(text.match(/^name = "intenti"\r?\nversion = "([^"]+)"/m)?.[1], version, file)
  }
  assert.deepEqual(readFileSync(join(root, 'apps/desktop/src-tauri/icon.png')),
    readFileSync(join(root, 'apps/web/public/icons/icon-512.png')))
}

const platforms = { dmg: 'macos-arm64', exe: 'windows-x64', deb: 'linux-x64', AppImage: 'linux-x64' }
export function collect(input, output) {
  const paths = readdirSync(input, { recursive: true })
  const installers = Object.entries(platforms).map(([ext, platform]) => {
    const files = paths.filter(path => path.endsWith('.' + ext))
    assert.equal(files.length, 1, 'Expected one .' + ext + ' installer')
    const source = join(input, files[0])
    const packageName = basename(source)
    assert.equal(packageName.match(/^intenti[_-](\d+\.\d+\.\d+)[_-]/)?.[1], version,
      'Unexpected product or version in ' + packageName)
    const stat = statSync(source)
    assert.ok(stat.isFile() && stat.size > 0, 'Empty installer ' + source)
    return { source, name: 'intenti-' + version + '-' + platform + '.' + ext }
  })
  mkdirSync(output)
  const sums = installers.map(({ source, name }) => {
    const target = join(output, name)
    copyFileSync(source, target)
    return createHash('sha256').update(readFileSync(target)).digest('hex') + '  ' + name
  })
  writeFileSync(join(output, 'SHA256SUMS'), sums.join('\n') + '\n')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  checkMetadata(process.env.GITHUB_REF_TYPE === 'tag' ? process.env.GITHUB_REF_NAME : undefined)
  if (process.argv[2] === '--collect') collect('packages', 'dist')
}
