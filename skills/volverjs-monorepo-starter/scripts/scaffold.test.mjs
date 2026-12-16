import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'

const root = path.resolve(import.meta.dirname, '../../..')
const scaffold = path.join(import.meta.dirname, 'scaffold.mjs')

test('the generated README follows the selected template, not the installed scaffold', (t) => {
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'scaffold-node-'))
    t.after(() => fs.rmSync(temp, { recursive: true, force: true }))
    const source = path.join(temp, 'template')
    for (const file of [
        'AGENTS.md',
        'CLAUDE.md',
        'docker-compose.yml',
        'apps/backend/.env',
        'apps/frontend/.env',
        'apps/frontend/.env.staging',
        'apps/frontend/.env.production',
    ]) {
        fs.cpSync(path.join(root, file), path.join(source, file))
    }
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
    manifest.engines.node = '^22.20.0 || >=24.12.0'
    fs.writeFileSync(path.join(source, 'package.json'), JSON.stringify(manifest))

    function generate(name) {
        const dir = path.join(temp, name)
        execFileSync(process.execPath, [scaffold, '--from', source, '--dir', dir, '--skip-install', '--no-git'])
        const readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8')
        const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))
        assert.equal(pkg.engines.node, manifest.engines.node)
        assert.ok(readme.includes(`\`${pkg.engines.node}\``))
        return readme
    }

    assert.doesNotMatch(generate('without-nvm'), /nvm use/)
    fs.writeFileSync(path.join(source, '.nvmrc'), '24\n')
    const readme = generate('with-nvm')
    assert.match(readme, /nvm use/)
    assert.doesNotMatch(readme, /Node\.js 26 LTS/)
})
