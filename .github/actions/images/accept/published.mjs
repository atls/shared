export function wasPublished(jobs) {
  return jobs.some((job) => (job.steps || []).some((step) =>
    step.name === 'Promote verified image set' && step.conclusion === 'success'))
}
