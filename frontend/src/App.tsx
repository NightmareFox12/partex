import { lazy, useState } from "react"
import { Navigate, Route, Routes } from "react-router"
import { toast } from "sonner"

import { AppLayout } from "@/layouts/app-layout"
import {
  clearSession,
  loadSimulatedSession,
  saveSimulatedSession,
  type RoleId,
} from "@/lib/session"
import { LoginPage } from "@/pages/login"
import { NotFoundPage } from "@/pages/not-found"

// Aparte para que el login no descargue las gráficas.
const AdminPage = lazy(() => import("@/pages/admin"))

export function App() {
  const [session, setSession] = useState(loadSimulatedSession)

  function handleSimulate(role: RoleId) {
    setSession(saveSimulatedSession(role))
    toast.success("Sesión iniciada", {
      description: "Entraste como Administrador.",
    })
  }

  function handleLogout() {
    clearSession()
    setSession(null)
    toast.info("Sesión cerrada")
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
            <LoginPage onSimulate={handleSimulate} />
          )
        }
      />
      <Route
        path="/app"
        element={
          session ? (
            <AppLayout onLogout={handleLogout} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      >
        <Route index element={<AdminPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default App
