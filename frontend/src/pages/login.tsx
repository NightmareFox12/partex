import { useState, type FormEvent } from "react"
import { IconEye, IconEyeOff } from "@tabler/icons-react"
import { toast } from "sonner"

import { LoginSlideshow } from "@/components/auth/login-slideshow"
import { SimulateLoginDialog } from "@/components/auth/simulate-login-dialog"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { login, type RoleId, type Session } from "@/lib/session"

type Errors = { email?: string; password?: string }

function Required() {
  return (
    <span aria-hidden="true" className="-ms-1 text-destructive">
      *
    </span>
  )
}

export function LoginPage({
  onLogin,
  onSimulate,
}: {
  onLogin: (session: Session) => void
  onSimulate: (role: RoleId) => void
}) {
  const [errors, setErrors] = useState<Errors>({})
  const [pending, setPending] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const email = String(data.get("email")).trim()
    const next: Errors = {}

    if (!email) next.email = "Escribe tu correo."
    else if (!/^\S+@\S+\.\S+$/.test(email))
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
              <Field data-invalid={!!errors.email}>
                <FieldLabel htmlFor="email">
                  Correo electrónico <Required />
                </FieldLabel>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="nombre@tienda.com"
                  className="h-10"
                  required
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? "email-error" : undefined}
                />
                <FieldError id="email-error">{errors.email}</FieldError>
              </Field>

              <Field data-invalid={!!errors.password}>
                <FieldLabel htmlFor="password">
                  Contraseña <Required />
                </FieldLabel>
                <InputGroup className="h-10">
                  <InputGroupInput
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    aria-invalid={!!errors.password}
                    aria-describedby={
                      errors.password ? "password-error" : undefined
                    }
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      size="icon-xs"
                      aria-label={
                        showPassword
                          ? "Ocultar contraseña"
                          : "Mostrar contraseña"
                      }
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <IconEyeOff /> : <IconEye />}
                    </InputGroupButton>
                  </InputGroupAddon>
                </InputGroup>
                <FieldError id="password-error">{errors.password}</FieldError>
              </Field>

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
