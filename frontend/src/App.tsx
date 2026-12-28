import { useState } from "react"

import { toast } from "sonner"

import {
  clearSession,
  loadSimulatedSession,
  saveSimulatedSession,
} from "@/lib/session"
import { AdminPage } from "@/pages/admin"
import { LoginPage } from "@/pages/login"

export function App() {
  const [session, setSession] = useState(loadSimulatedSession)

  if (!session) {
    return (
      <LoginPage
        onSimulate={(role) => {
          setSession(saveSimulatedSession(role))
          toast.success("Sesión iniciada", {
            description: "Entraste como Administrador.",
          })
        }}
      />
    )
  }

  return (
    <AdminPage
      onLogout={() => {
        clearSession()
        setSession(null)
        toast.info("Sesión cerrada")
      }}
    />
  )
}

export default App
