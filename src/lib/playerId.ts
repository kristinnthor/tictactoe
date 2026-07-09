const KEY = 'ttt.playerId'

/** A stable, anonymous per-device id used as the capability to claim a seat. */
export function getPlayerId(): string {
  let id = localStorage.getItem(KEY)
  if (!id) {
    id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `p_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`
    localStorage.setItem(KEY, id)
  }
  return id
}
