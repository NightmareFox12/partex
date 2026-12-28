export type RoleId = "admin" | "cajero" | "almacenista" | "mostrador"

export type Assignment = {
  role: string
  theme_color: string | null
  /** null = el rol vale en todas las sucursales. */
  branch_id: string | null
  branch_name: string | null
  permissions: string[]
}

export type Session = {
  full_name: string
  email: string
  assignments: Assignment[]
  simulated?: boolean
}

export const hasPermission = (session: Session, permission: string) =>
  session.assignments.some((a) => a.permissions.includes(permission))

export const roleNames = (session: Session) =>
  [...new Set(session.assignments.map((a) => a.role))].join(", ")

// API -------------------------------------------------------------------

const OFFLINE = "No se pudo conectar con el servidor."

async function request(path: string, init?: RequestInit) {
  try {
    return await fetch(`/api/auth/${path}`, init)
  } catch {
    throw new Error(OFFLINE)
  }
}

/** Lanza un Error con el mensaje listo para mostrar. */
export async function login(email: string, password: string): Promise<Session> {
  const response = await request("login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  })
  if (response.ok) return response.json()
  const body = await response.json().catch(() => null)
  throw new Error(body?.message ?? OFFLINE)
}

/** null si no hay sesión; lanza un Error si el servidor no responde. */
export async function fetchSession(): Promise<Session | null> {
  const response = await request("me")
  if (response.status === 401) return null
  if (!response.ok) throw new Error(OFFLINE)
  return response.json()
}

export async function logout() {
  const response = await request("logout", { method: "POST" })
  if (!response.ok) throw new Error("No se pudo cerrar la sesión.")
}

// Login simulado: solo en desarrollo y solo cambia lo que se ve ---------

const KEY = "partex.simulated-session"

const SIMULATED_ADMIN: Session = {
  full_name: "Administrador",
  email: "Sesión simulada",
  simulated: true,
  assignments: [
    {
      role: "Admin",
      theme_color: null,
      branch_id: null,
      branch_name: null,
      permissions: ["dashboard.view"],
    },
  ],
}

export function loadSimulatedSession(): Session | null {
  if (!import.meta.env.DEV) return null
  return sessionStorage.getItem(KEY) === "admin" ? SIMULATED_ADMIN : null
}

// Por ahora solo existe la vista de admin.
export function saveSimulatedSession(role: RoleId): Session {
  sessionStorage.setItem(KEY, role)
  return SIMULATED_ADMIN
}

export function clearSimulatedSession() {
  sessionStorage.removeItem(KEY)
}
