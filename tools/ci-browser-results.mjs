// Classify isolated documentation and unit-test edits, then check exact merge results.
// Never download or execute PR artifacts on main. Inspect their metadata only.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { appendFileSync, readFileSync, readdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const quick = (project, total) => Array.from({ length: total },
  (_, i) => `Essential smoke (${project} ${i + 1}/${total})`)
export const required = [
  'check', ...quick('desktop', 4), ...quick('mobile', 2),
  'Critical performance (desktop.home)', 'Critical performance (desktop.village)',
  'Critical performance (mobile.home)', 'Mobile memory (startup)',
]

// A shallow checkout still carries the tree and both parents in the commit header.
export function identity(header, dir) {
  const lines = header.split('\n\n', 1)[0].split('\n')
  const [tree, base, head, extra] = lines.filter(l => /^(tree|parent) /.test(l)).map(l => l.split(' ')[1])
  if (extra || ![tree, base, head].every(s => /^[a-f0-9]{40}$/.test(s))) return null
  const hash = createHash('sha256').update(JSON.stringify([tree, base, head]))
  const files = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(f => f.isFile()).map(f => `${f.parentPath}/${f.name}`).sort()
  if (!files.length) return null
  for (const file of files) {
    const bytes = readFileSync(file)
    hash.update(JSON.stringify([file.slice(dir.length + 1), bytes.length])).update(bytes)
  }
  return { base, head, proof: hash.digest('hex') }
}

export async function verifiedRun(id, repo, get) {
  const runs = await get(`workflows/ci.yml/runs?event=pull_request&head_sha=${id.head}&per_page=1`)
  const run = runs.workflow_runs[0]
  if (!run || run.status !== 'completed' || run.conclusion !== 'success' ||
      run.event !== 'pull_request' || run.head_sha !== id.head ||
      run.head_repository?.full_name !== repo || run.repository?.full_name !== repo ||
      !Number.isSafeInteger(run.id) || !Number.isSafeInteger(run.run_attempt)) return
  const prefix = `runs/${run.id}`
  const { artifacts } = await get(`${prefix}/artifacts?per_page=100`)
  const marker = `startup-budget-${run.run_attempt}-${id.proof}`
  if (!artifacts.some(a => a.name === marker && a.expired === false)) return
  const { jobs } = await get(`${prefix}/attempts/${run.run_attempt}/jobs?per_page=100`)
  if (required.every(name => jobs.some(j => j.name === name && j.conclusion === 'success'))) return run.id
}

// Diff the tested merge against its base. Disable rename detection so both
// sides of a move must qualify. Paths are NUL-delimited, even with newlines.
export function isolatedChanges(paths) {
  return paths.length > 0 && paths.every(p => !p.split('/').includes('..') && (
    /^(?:docs\/(?:[\w.-]+\/)*)?[\w.-]+\.md$/.test(p) ||
    /^tests\/unit\/[\w.-]+\.test\.mjs$/.test(p)))
}

async function main(env) {
  const { GITHUB_EVENT_NAME: event, GITHUB_REPOSITORY: repo } = env
  const payload = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH))
  const summary = message => appendFileSync(env.GITHUB_STEP_SUMMARY, `\n${message}\n`)
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })
  const header = git('cat-file', '-p', 'HEAD')
  const base = event === 'pull_request' ? payload.pull_request.base.sha : payload.before
  const parent = header.split('\n\n', 1)[0].split('\n').find(line => line.startsWith('parent '))?.slice(7)
  if (env.FULL_REGRESSION !== 'true' && !payload.forced && /^[0-9a-f]{40}$/.test(base) && parent === base) {
    const paths = git('diff', '--no-renames', '--ignore-submodules=none', '--name-only', '-z', base, 'HEAD', '--').split('\0').filter(Boolean)
    if (isolatedChanges(paths)) {
      summary('Only documentation or standalone unit tests changed. Lint, unit tests, build and startup size passed.')
      appendFileSync(env.GITHUB_OUTPUT, 'skip_browser=true\n')
      return
    }
  }
  const id = identity(header, 'dist')
  if (event === 'pull_request') {
    const pr = payload.pull_request
    if (id && pr.base.ref === 'main' && pr.head.repo.full_name === repo &&
        pr.base.sha === id.base && pr.head.sha === id.head) {
      appendFileSync(env.GITHUB_OUTPUT, `proof=${id.proof}\n`)
    }
    return
  }
  if (event === 'push' && env.GITHUB_REF === 'refs/heads/main' && !payload.forced &&
      id && payload.before === id.base) {
    console.log(`Looking for PR checks for ${id.proof}`)
    const signal = AbortSignal.timeout(15000)
    const run = await verifiedRun(id, repo, async path => {
      const res = await fetch(`${env.GITHUB_API_URL}/repos/${repo}/actions/${path}`, {
        signal, headers: { Authorization: `Bearer ${env.GH_TOKEN}` },
      })
      if (!res.ok) throw Error(`GitHub API returned ${res.status}`)
      return res.json()
    })
    if (run) {
      summary(`Browser checks passed on the identical tree and production files in [PR run ${run}](${env.GITHUB_SERVER_URL}/${repo}/actions/runs/${run}).`)
      appendFileSync(env.GITHUB_OUTPUT, 'skip_browser=true\n')
      return
    }
  }
  summary('Running browser checks here because no matching PR verification was found.')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.env).catch(error => console.warn('Running browser checks. Could not confirm PR results.', error.message))
}
