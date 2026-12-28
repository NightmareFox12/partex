export type RoleId = "admin" | "cajero" | "almacenista" | "mostrador"

export type Session = { role: RoleId; simulated: boolean }

const KEY = "partex.simulated-session"

// Solo el login simulado se guarda aquí. La sesión real vendrá de la API.
// Por ahora solo existe la vista de admin; cualquier otro valor se descarta.
export function loadSimulatedSession(): Session | null {
  if (!import.meta.env.DEV) return null
  return sessionStorage.getItem(KEY) === "admin"
    ? { role: "admin", simulated: true }
    : null
}

export function saveSimulatedSession(role: RoleId): Session {
  sessionStorage.setItem(KEY, role)
  return { role, simulated: true }
}

export function clearSession() {
  sessionStorage.removeItem(KEY)
}
