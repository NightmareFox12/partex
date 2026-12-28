import { accentOf } from "@/lib/accents"
import { api, ApiError } from "@/lib/api"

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

/**
 * Sin `branchId`: lo tiene en alguna sucursal. Con un id: en esa. Con `null`:
 * en todas. Solo decide qué se muestra; la API vuelve a revisarlo.
 */
export const hasPermission = (
  session: Session,
  permission: string,
  branchId?: string | null
) =>
  session.assignments.some(
    (a) =>
      a.permissions.includes(permission) &&
      (branchId === undefined ||
        a.branch_id === null ||
        a.branch_id === branchId)
  )

export const roleNames = (session: Session) =>
  [...new Set(session.assignments.map((a) => a.role))].join(", ")

/** El primer rol con color decide el de la interfaz; null usa el theme. */
export function sessionAccent(session: Session | null) {
  const colors = session?.assignments.map((a) => accentOf(a.theme_color))
  return colors?.find((color) => color !== "none") ?? null
}

// API -------------------------------------------------------------------

export const login = (email: string, password: string) =>
  api<Session>("/auth/login", { method: "POST", body: { email, password } })

/** null si no hay sesión; lanza un ApiError si algo falla. */
export async function fetchSession(): Promise<Session | null> {
  try {
    return await api<Session>("/auth/me")
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}

export const logout = () => api("/auth/logout", { method: "POST" })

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
