import {pathToFileURL} from 'node:url'

// Use the last successful publication, not the last attempt or data branch commit.
export function due(event, updated, now) {
  if (event !== 'schedule' || !Number.isFinite(updated) || updated > now) return true
  const hour = 3600000
  const offset = 56 * 60000
  const boundary = Math.floor((now - offset) / hour) * hour + offset
  return updated < boundary
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let updated
  const event = process.env.BACKUP === 'true' ? 'schedule' : process.env.GITHUB_EVENT_NAME
  if (event === 'schedule') {
    try {
      const response = await fetch(process.env.SITE, {
        cache: 'no-store', signal: AbortSignal.timeout(15000)
      })
      if (!response.ok) throw Error('HTTP ' + response.status)
      updated = (await response.json()).updated
    } catch (error) {
      console.error('Cannot verify deployed snapshot, refreshing:', error.message)
    }
  }
  console.log('due=' + due(event, updated, Date.now()))
}
