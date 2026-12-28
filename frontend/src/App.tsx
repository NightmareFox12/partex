import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query"
import { lazy, useCallback, useEffect, useState, type ReactNode } from "react"
import { Navigate, Route, Routes } from "react-router"
import { toast } from "sonner"

import { AppLayout } from "@/layouts/app-layout"
import { ApiError } from "@/lib/api"
import { allowedPages } from "@/lib/pages"
import {
  clearSimulatedSession,
  fetchSession,
  loadSimulatedSession,
  logout,
  saveSimulatedSession,
  sessionAccent,
  type RoleId,
  type Session,
} from "@/lib/session"
import { LoginPage } from "@/pages/login"
import { NoAccessPage, NoViewPage } from "@/pages/no-view"
import { NotFoundPage } from "@/pages/not-found"

// Aparte para que el login no descargue las gráficas.
const AdminPage = lazy(() => import("@/pages/admin"))
const BranchesPage = lazy(() => import("@/pages/branches"))
const UsersPage = lazy(() => import("@/pages/users"))
const RolesPage = lazy(() => import("@/pages/roles"))

export function App() {
  const [session, setSession] = useState<Session | null>(loadSimulatedSession)
  const [loading, setLoading] = useState(!session)

  // La sesión venció o la cerraron desde otro lado: se vuelve al login.
  const endSession = useCallback(() => {
    clearSimulatedSession()
    setSession(null)
    toast.info("Tu sesión terminó", {
      id: "session-ended",
      description: "Inicia sesión para continuar.",
    })
  }, [])

  // Si cambiaron el rol, sus permisos o su color, el menú se actualiza solo.
  const refreshSession = useCallback(async () => {
    const found = await fetchSession().catch(() => undefined)
    if (found === null) endSession()
    // Si mientras tanto salió, no se le vuelve a abrir la sesión.
    if (found) setSession((current) => current && found)
  }, [endSession])

  const [queryClient] = useState(() => {
    const onError = (error: Error) => {
      if (error instanceof ApiError && error.status === 401) endSession()
    }
    return new QueryClient({
      queryCache: new QueryCache({ onError }),
      mutationCache: new MutationCache({ onError, onSuccess: refreshSession }),
      defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
    })
  })

  const isReal = !!session && !session.simulated
  useEffect(() => {
    if (!isReal) return
    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshSession()
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, [isReal, refreshSession])

  // En <html>, para que también llegue a los diálogos y menús.
  const accent = sessionAccent(session)
  useEffect(() => {
    document.documentElement.toggleAttribute("data-accent", !!accent)
    if (accent) document.documentElement.dataset.accent = accent
  }, [accent])

  // Quien entre después no debe ver los datos de quien salió.
  useEffect(() => {
    if (!session) queryClient.clear()
  }, [session, queryClient])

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

  const pages = session ? allowedPages(session) : []
  const [home] = pages
  const guard = (path: string, page: (user: Session) => ReactNode) =>
    session && pages.some((item) => item.path === path) ? (
      page(session)
    ) : (
      <NoAccessPage />
    )

  return (
    <QueryClientProvider client={queryClient}>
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
              home?.path === "/app" ? (
                <AdminPage />
              ) : home ? (
                <Navigate to={home.path} replace />
              ) : (
                <NoViewPage />
              )
            }
          />
          <Route
            path="branches"
            element={guard("/app/branches", (user) => (
              <BranchesPage session={user} />
            ))}
          />
          <Route
            path="users"
            element={guard("/app/users", (user) => (
              <UsersPage session={user} />
            ))}
          />
          <Route
            path="roles"
            element={guard("/app/roles", () => (
              <RolesPage />
            ))}
          />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </QueryClientProvider>
  )
}

export default App
