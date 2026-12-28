import { useState } from "react"

import { toast } from "@/components/ui/toast"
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
          toast.add({
            type: "success",
            title: "Sesión iniciada",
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
        toast.add({ type: "info", title: "Sesión cerrada" })
      }}
    />
  )
}

export default App
