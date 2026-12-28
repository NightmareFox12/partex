import { useState } from "react"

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
        onSimulate={(role) => setSession(saveSimulatedSession(role))}
      />
    )
  }

  return (
    <AdminPage
      onLogout={() => {
        clearSession()
        setSession(null)
      }}
    />
  )
}

export default App
