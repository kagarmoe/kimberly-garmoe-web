import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { describe, expect, it } from 'vitest'

// Vercel builds and runs on package.json's engines.node; CI tests on test.yml's
// node-version. Pin only the minimum Node version in engines.node, keep CI at or
// above that minimum, and keep @types/node on the CI runtime major so Dependabot
// cannot bump types past what CI tests.
const read = (file: string) => fs.readFileSync(path.join(process.cwd(), file), 'utf8')
const pkg = JSON.parse(read('package.json'))
const workflow = matter(`---\n${read('.github/workflows/test.yml')}\n---\n`).data
const ciNode = String(
  workflow.jobs.test.steps.find((s: { uses?: string }) => s.uses?.startsWith('actions/setup-node'))
    .with['node-version'],
)
const major = (range: string) => range.match(/\d+/)?.[0]

describe('Node version', () => {
  it('pins only a minimum Node version in engines.node compatible with CI', () => {
    const match = /^>=(\d+)$/.exec(pkg.engines.node)
    expect(match).not.toBeNull()
    expect(Number(match![1])).toBeLessThanOrEqual(Number(ciNode))
  })

  it('has @types/node on the runtime major', () => {
    expect(major(pkg.devDependencies['@types/node'])).toBe(ciNode)
  })
})
