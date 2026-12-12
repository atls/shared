export function acceptRevision({ event, eventName, ref, sha, actor, repository, pulls, trustedActors }) {
  if (!Array.isArray(trustedActors) || trustedActors.some((name) => typeof name !== 'string' || !name.endsWith('[bot]'))) {
    throw new Error('trustedPushActors must be an array of GitHub App bot logins')
  }
  if (!['push', 'workflow_dispatch'].includes(eventName) || ref !== 'refs/heads/master') return false
  if (event.repository.full_name !== repository) return false
  if (eventName === 'push' && (event.deleted || event.after !== sha)) return false
  if (pulls.some((pull) => pull.merged_at && pull.merge_commit_sha === sha &&
    pull.base.ref === 'master' && pull.base.repo.full_name === repository)) return true
  return eventName === 'push' && event.sender.type === 'Bot' && event.sender.login === actor && trustedActors.includes(actor)
}
