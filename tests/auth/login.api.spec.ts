import { expect, test, type APIRequestContext } from "@playwright/test"

import { ACCOUNTS, API_URL, PASSWORD } from "../support/config.ts"

test.use({ baseURL: API_URL })

const login = (request: APIRequestContext, email: string, password: string) =>
  request.post("/api/auth/login", { data: { email, password } })

test("entra y recibe sus datos, su rol y sus permisos", async ({ request }) => {
  const { email, name } = ACCOUNTS.cashier
  const response = await login(request, email, PASSWORD)

  expect(response.status()).toBe(200)
  const body = await response.json()
  expect(body).toMatchObject({
    full_name: name,
    email,
    assignments: [{ role: "Cajero", branch_id: null }],
  })
  expect(body.assignments[0].permissions).toContain("sales.create")
  expect(body.assignments[0].permissions).not.toContain("parts.view_cost")
})

test("nunca devuelve la contraseña ni su hash", async ({ request }) => {
  const response = await login(request, ACCOUNTS.admin.email, PASSWORD)
  const text = await response.text()
  expect(text).not.toContain("argon2")
  expect(text).not.toContain("password")
})

test("la cookie de sesión no se puede leer desde JavaScript", async ({
  request,
}) => {
  const response = await login(request, ACCOUNTS.admin.email, PASSWORD)
  const cookie = response.headers()["set-cookie"]
  expect(cookie).toContain("HttpOnly")
  expect(cookie).toContain("SameSite=Strict")
})

test("acepta el correo con mayúsculas y espacios", async ({ request }) => {
  const email = `  ${ACCOUNTS.admin.email.toUpperCase()} `
  expect((await login(request, email, PASSWORD)).status()).toBe(200)
})

test("no revela si el correo existe", async ({ request }) => {
  const wrong = await login(request, ACCOUNTS.admin.email, "incorrecta")
  const unknown = await login(request, "nadie@test.local", "incorrecta")
  expect(wrong.status()).toBe(401)
  expect(unknown.status()).toBe(401)
  expect(await unknown.json()).toEqual(await wrong.json())
})

test("un usuario desactivado no puede entrar", async ({ request }) => {
  const response = await login(request, ACCOUNTS.inactive.email, PASSWORD)
  expect(response.status()).toBe(401)
})

test("bloquea el correo tras 5 fallos, aunque luego acierte", async ({
  request,
}) => {
  const { email } = ACCOUNTS.blocked
  for (let i = 0; i < 5; i++) {
    expect((await login(request, email, "incorrecta")).status()).toBe(401)
  }
  expect((await login(request, email, PASSWORD)).status()).toBe(429)
})

test("rechaza un formulario que no sea JSON", async ({ request }) => {
  const response = await request.post("/api/auth/login", {
    form: { email: ACCOUNTS.admin.email, password: PASSWORD },
  })
  expect(response.status()).toBe(415)
})
