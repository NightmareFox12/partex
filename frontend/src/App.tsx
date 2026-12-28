import { lazy, useEffect, useState } from "react"
import { Navigate, Route, Routes } from "react-router"
import { toast } from "sonner"

import { AppLayout } from "@/layouts/app-layout"
import {
  clearSimulatedSession,
  fetchSession,
  hasPermission,
  loadSimulatedSession,
  logout,
  saveSimulatedSession,
  type RoleId,
  type Session,
} from "@/lib/session"
import { LoginPage } from "@/pages/login"
import { NoViewPage } from "@/pages/no-view"
import { NotFoundPage } from "@/pages/not-found"

// Aparte para que el login no descargue las gráficas.
const AdminPage = lazy(() => import("@/pages/admin"))

export function App() {
  const [session, setSession] = useState<Session | null>(loadSimulatedSession)
  const [loading, setLoading] = useState(!session)

  // La cookie no se puede leer desde aquí: se le pregunta a la API al abrir.
  useEffect(() => {
    if (!loading) return
    let cancelled = false
    fetchSession()
      .then((found) => !cancelled && setSession(found))
      .catch((error: Error) => !cancelled && toast.error(error.message))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [loading])

  function handleLogin(next: Session) {
    setSession(next)
    toast.success("Sesión iniciada", {
      description: `Entraste como ${next.full_name}.`,
    })
  }

  async function handleLogout() {
    if (session?.simulated) {
      clearSimulatedSession()
    } else {
      try {
        await logout()
      } catch (error) {
        toast.error((error as Error).message)
        return
      }
    }
    setSession(null)
    toast.info("Sesión cerrada")
  }

  if (loading) {
    return (
      <p
        role="status"
        className="grid min-h-svh place-items-center text-muted-foreground"
      >
        Cargando…
      </p>
    )
  }

  return (
    <Routes>
      {/* "/" será la landing (última etapa); por ahora lleva a la app. */}
      <Route path="/" element={<Navigate to="/app" replace />} />
      <Route
        path="/login"
        element={
          session ? (
            <Navigate to="/app" replace />
          ) : (
            <LoginPage
              onLogin={handleLogin}
              onSimulate={(role: RoleId) =>
                handleLogin(saveSimulatedSession(role))
              }
            />
          )
        }
      />
      <Route
        path="/app"
        element={
          session ? (
            <AppLayout session={session} onLogout={handleLogout} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      >
        <Route
          index
          element={
            session && hasPermission(session, "dashboard.view") ? (
              <AdminPage />
            ) : (
              <NoViewPage />
            )
          }
        />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default App
