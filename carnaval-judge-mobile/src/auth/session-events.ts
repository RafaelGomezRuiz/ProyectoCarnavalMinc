type ForceSignOutPayload = {
  reason?: string
}

type Listener = (payload: ForceSignOutPayload) => void

const listeners = new Set<Listener>()

export function onForceSignOut(listener: Listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function emitForceSignOut(payload: ForceSignOutPayload = {}) {
  listeners.forEach((listener) => {
    try {
      listener(payload)
    } catch {}
  })
}
