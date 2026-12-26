import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { checkMetadata, collect, version } from './release.mjs'

test('release versions, identity and icons agree and mismatched tags fail', () => {
  checkMetadata('v' + version)
  assert.throws(() => checkMetadata('v0.0.0'), /Tag must match/)
})

test('requires all four unique installers and checksums the final filenames', t => {
  const dir = mkdtempSync(join(tmpdir(), 'intenti-release-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const output = join(dir, 'dist')
  const save = (name, body = 'abc') => writeFileSync(join(dir, name), body)
  const prefix = 'intenti_' + version + '_'
  save(prefix + 'aarch64.dmg')
  save(prefix + 'x64-setup.exe')
  save(prefix + 'amd64.deb')
  assert.throws(() => collect(dir, output), /AppImage/)
  save('intenti_0.1.0_amd64.AppImage')
  assert.throws(() => collect(dir, output), /Unexpected product or version/)
  renameSync(join(dir, 'intenti_0.1.0_amd64.AppImage'), join(dir, prefix + 'amd64.AppImage'))
  save(prefix + 'amd64.AppImage', '')
  assert.throws(() => collect(dir, output), /Empty installer/)
  save(prefix + 'amd64.AppImage')
  collect(dir, output)
  const sums = readFileSync(join(output, 'SHA256SUMS'), 'utf8').trim().split('\n')
  assert.equal(sums.length, 4)
  for (const [i, platform] of ['macos-arm64.dmg', 'windows-x64.exe', 'linux-x64.deb', 'linux-x64.AppImage'].entries()) {
    const name = 'intenti-' + version + '-' + platform
    assert.equal(sums[i], 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad  ' + name)
    assert.equal(readFileSync(join(output, name), 'utf8'), 'abc')
  }
  assert.throws(() => collect(dir, output), /Expected one/)
})
