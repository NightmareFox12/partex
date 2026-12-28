import { expect, type APIRequestContext, type Page } from "@playwright/test"

import { ACCOUNTS, PASSWORD } from "./config.ts"

type Account = keyof typeof ACCOUNTS

/** Inicia sesión; la cookie queda guardada en `request`. */
export async function loginAs(request: APIRequestContext, account: Account) {
  const response = await request.post("/api/auth/login", {
    data: { email: ACCOUNTS[account].email, password: PASSWORD },
  })
  expect(response.status()).toBe(200)
}

/** Entra por la API, sin pasar por el formulario, y abre la app. */
export async function openAppAs(page: Page, account: Account) {
  await loginAs(page.request, account)
  await page.goto("/app")
}

export async function fillLogin(page: Page, email: string, password: string) {
  await page.getByLabel("Correo electrónico").fill(email)
  await page.getByRole("textbox", { name: "Contraseña" }).fill(password)
  await page.getByRole("button", { name: "Iniciar sesión" }).click()
}
