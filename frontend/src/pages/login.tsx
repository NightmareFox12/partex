import { useState, type FormEvent } from "react"
import { toast } from "sonner"

import { LoginSlideshow } from "@/components/auth/login-slideshow"
import { SimulateLoginDialog } from "@/components/auth/simulate-login-dialog"
import { PasswordField } from "@/components/form/password-field"
import { TextField } from "@/components/form/text-field"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { isEmail } from "@/lib/form"
import { login, type RoleId, type Session } from "@/lib/session"

type Errors = { email?: string; password?: string }

export function LoginPage({
  onLogin,
  onSimulate,
}: {
  onLogin: (session: Session) => void
  onSimulate: (role: RoleId) => void
}) {
  const [errors, setErrors] = useState<Errors>({})
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const email = String(data.get("email")).trim()
    const next: Errors = {}

    if (!email) next.email = "Escribe tu correo."
    else if (!isEmail(email))
      next.email = "Escribe un correo válido, como nombre@tienda.com."
    if (!data.get("password")) next.password = "Escribe tu contraseña."

    setErrors(next)
    if (next.email || next.password) {
      const invalid = next.email ? "email" : "password"
      form.querySelector<HTMLInputElement>(`#${invalid}`)?.focus()
      return
    }

    setPending(true)
    try {
      onLogin(await login(email, String(data.get("password"))))
    } catch (error) {
      toast.error("No se pudo iniciar sesión", {
        description: (error as Error).message,
      })
      setPending(false)
    }
  }

  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col p-6 sm:p-10">
        <p className="font-heading text-xl font-semibold">Partex</p>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 py-10">
          <div className="flex flex-col gap-2">
            <h1 className="font-heading text-3xl font-semibold">
              Iniciar sesión
            </h1>
            <p className="text-muted-foreground">
              Entra con tu cuenta de la tienda.
            </p>
          </div>

          <form noValidate onSubmit={handleSubmit}>
            <FieldGroup className="gap-5">
              <TextField
                id="email"
                name="email"
                type="email"
                label="Correo electrónico"
                autoComplete="username"
                placeholder="nombre@tienda.com"
                className="h-10"
                required
                error={errors.email}
              />
              <PasswordField
                autoComplete="current-password"
                className="h-10"
                error={errors.password}
              />

              <div className="flex flex-col gap-3">
                <Button type="submit" size="lg" disabled={pending}>
                  {pending ? "Entrando…" : "Iniciar sesión"}
                </Button>
                {import.meta.env.DEV && (
                  <SimulateLoginDialog onSelect={onSimulate} />
                )}
              </div>

              <p className="text-sm text-muted-foreground">
                Los campos con <span className="text-destructive">*</span> son
                obligatorios.
              </p>
            </FieldGroup>
          </form>
        </div>
      </div>

      <LoginSlideshow className="hidden lg:block" />
    </main>
  )
}
