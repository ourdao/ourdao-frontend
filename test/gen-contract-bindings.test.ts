// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

describe('gen:contract', () => {
  it('fails before invoking stellar when NEXT_PUBLIC_CONTRACT_ID is unset', () => {
    const result = spawnSync('bash', [resolve('scripts/gen-contract-bindings.sh'), 'contract.wasm'], {
      env: { ...process.env, NEXT_PUBLIC_CONTRACT_ID: '' },
      encoding: 'utf8',
    })
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('NEXT_PUBLIC_CONTRACT_ID must be set')
  })

  it('warns when regeneration replaces local edits to the generated binding', () => {
    const dir = mkdtempSync(join(tmpdir(), 'gen-contract-'))
    const output = join(dir, 'src/lib/generated/dao-bindings.ts')
    const stellar = join(dir, 'stellar')
    try {
      mkdirSync(join(dir, 'src/lib/generated'), { recursive: true })
      writeFileSync(join(dir, 'contract.wasm'), '')
      writeFileSync(
        stellar,
        '#!/usr/bin/env bash\nwhile [[ $# -gt 0 ]]; do\n  if [[ "$1" == "--output-dir" ]]; then\n    mkdir -p "$2/src"\n    printf "export const value = 1\\n" > "$2/src/index.ts"\n    exit 0\n  fi\n  shift\ndone\nexit 1\n'
      )
      chmodSync(stellar, 0o755)
      const run = () =>
        spawnSync('bash', [resolve('scripts/gen-contract-bindings.sh'), 'contract.wasm'], {
          cwd: dir,
          env: { ...process.env, NEXT_PUBLIC_CONTRACT_ID: 'test-contract', PATH: `${dir}:${process.env.PATH}` },
          encoding: 'utf8',
        })

      expect(run().status).toBe(0)
      writeFileSync(output, '// local edit\n')
      const result = run()
      expect(result.status).toBe(0)
      expect(result.stderr).toContain(`warning: src/lib/generated/dao-bindings.ts changed`)
      expect(readFileSync(output, 'utf8')).toContain('export const value = 1')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
