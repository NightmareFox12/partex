import { expect, test, type APIRequestContext } from "@playwright/test"

import { ACCOUNTS, API_URL, PASSWORD, TOKENS } from "../support/config.ts"

test.use({ baseURL: API_URL })

const me = (request: APIRequestContext, token?: string) =>
  request.get("/api/auth/me", {
    headers: token ? { cookie: `partex_session=${token}` } : {},
  })

test("reconoce una sesión vigente", async ({ request }) => {
  const response = await me(request, TOKENS.valid)
  expect(response.status()).toBe(200)
  expect((await response.json()).email).toBe(ACCOUNTS.admin.email)
})

for (const [name, token] of [
  ["sin sesión", undefined],
  ["con un token inventado", "abc123"],
  ["con una sesión vencida", TOKENS.expired],
  ["si desactivaron al usuario con la sesión abierta", TOKENS.inactiveUser],
] as const) {
  test(`rechaza ${name}`, async ({ request }) => {
    expect((await me(request, token)).status()).toBe(401)
  })
}

test("al cerrar sesión, el token viejo deja de servir", async ({ request }) => {
  const login = await request.post("/api/auth/login", {
    data: { email: ACCOUNTS.admin.email, password: PASSWORD },
  })
  const token = /partex_session=([0-9a-f]{64})/.exec(
    login.headers()["set-cookie"]
  )?.[1]
  expect(token).toBeTruthy()
  expect((await me(request, token)).status()).toBe(200)

  expect((await request.post("/api/auth/logout")).status()).toBe(204)
  expect((await me(request, token)).status()).toBe(401)
})
