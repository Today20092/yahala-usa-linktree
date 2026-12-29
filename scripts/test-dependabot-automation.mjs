import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { parse } from 'yaml'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
const dependabot = parse(read('../.github/dependabot.yml'))
for (const update of dependabot.updates) {
  assert.equal(update['target-branch'], 'main')
}
assert.equal(
  existsSync(
    new URL('../.github/workflows/dependabot-auto-merge.yml', import.meta.url),
  ),
  false,
  'Dependency updates require PR review before production deployment',
)

const ci = parse(read('../.github/workflows/ci.yml'))
const commands = ci.jobs.validate.steps.map((step) => step.run ?? '').join('\n')
const pkg = JSON.parse(read('../package.json'))
const runs = (script) => pkg.scripts[script].split(' && ')
// CI runs the same single command agents run, so a new check cannot be
// added locally and missed in CI.
assert.ok(commands.includes('pnpm run verify'), 'CI must run pnpm run verify')
const verify = runs('verify')
for (const name of [
  'format:check',
  'lint:a11y',
  'check',
  ...Object.keys(pkg.scripts).filter((name) => name.startsWith('validate:')),
  'deploy:check',
  'smoke:preview dist',
  'test',
  'test:a11y:full',
]) {
  assert.ok(verify.includes(`pnpm run ${name}`), `verify must run ${name}`)
}
const tests = runs('test')
for (const name of Object.keys(pkg.scripts).filter(
  (name) => name.startsWith('test:') && !name.startsWith('test:a11y'),
)) {
  assert.ok(
    tests.includes(`pnpm run ${name}`),
    `pnpm run test must run ${name}`,
  )
}
assert.ok(
  verify.indexOf('pnpm run deploy:check') < verify.indexOf('pnpm run test'),
  'tests read dist/, so verify must build before running them',
)
assert.ok(!ci.jobs.validate.steps.some((step) => step.id === 'metadata'))
console.log('Dependency PR targets, manual merge policy, and CI coverage pass.')
