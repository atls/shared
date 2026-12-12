import { execFileSync } from 'node:child_process'
import { appendFileSync, readFileSync } from 'node:fs'
import { acceptRevision } from './policy.mjs'
import { wasPublished } from './published.mjs'

const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'))
const repository = process.env.GITHUB_REPOSITORY
const sha = process.env.GITHUB_SHA
const api = (path) => JSON.parse(execFileSync('gh', ['api', '--paginate', '--slurp', path], { encoding: 'utf8' })).flat()
let accepted = true
if (process.env.INPUT_PUBLISH !== 'false') {
  const pulls = api(`repos/${repository}/commits/${sha}/pulls?per_page=100`)
  accepted = acceptRevision({ event, eventName: process.env.GITHUB_EVENT_NAME, sha,
    ref: process.env.GITHUB_REF,
    actor: process.env.GITHUB_ACTOR, repository, pulls,
    trustedActors: JSON.parse(process.env.INPUT_TRUSTEDPUSHACTORS || '[]') })
  if (accepted) {
    const runs = api(`repos/${repository}/actions/runs?head_sha=${sha}&per_page=100`)
      .flatMap((page) => page.workflow_runs)
    const current = JSON.parse(execFileSync('gh', ['api', `repos/${repository}/actions/runs/${process.env.GITHUB_RUN_ID}`], { encoding: 'utf8' }))
    for (const run of runs.filter((run) => run.workflow_id === current.workflow_id && String(run.id) !== process.env.GITHUB_RUN_ID)) {
      const jobs = api(`repos/${repository}/actions/runs/${run.id}/jobs?filter=all&per_page=100`).flatMap((page) => page.jobs)
      if (wasPublished(jobs)) accepted = false
    }
    if (accepted && Number(process.env.GITHUB_RUN_ATTEMPT) > 1) {
      const jobs = api(`repos/${repository}/actions/runs/${process.env.GITHUB_RUN_ID}/jobs?filter=all&per_page=100`).flatMap((page) => page.jobs)
      accepted = !wasPublished(jobs)
    }
  }
}
const base = event.pull_request?.base.sha || (process.env.GITHUB_EVENT_NAME === 'push' ? event.before : execFileSync('git', ['rev-parse', `${sha}^`], { encoding: 'utf8' }).trim())
appendFileSync(process.env.GITHUB_OUTPUT, `accepted=${accepted}\nbase=${base}\n`)
