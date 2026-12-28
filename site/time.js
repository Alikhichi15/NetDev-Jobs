export const DAY = 86400000
export function ageGroup(job, now = Date.now()) {
  const age = now - (job.posted ?? job.seen)
  if (!Number.isFinite(age) || age < 0 || age >= 30 * DAY) return null
  return age < DAY ? 'today' : 'old'
}
