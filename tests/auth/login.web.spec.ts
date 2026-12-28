import { expect, test } from "@playwright/test"

import { ACCOUNTS, PASSWORD } from "../support/config.ts"
import { fillLogin, openAppAs } from "../support/session.ts"

test("entra, sigue dentro al recargar y puede salir", async ({ page }) => {
  await page.goto("/login")
  await fillLogin(page, ACCOUNTS.admin.email, PASSWORD)

  await expect(page).toHaveURL("/app")
  await expect(page.getByText("Sesión iniciada")).toBeVisible()
  await expect(page.getByRole("heading", { name: "Panel" })).toBeVisible()

  await page.reload()
  await expect(page.getByRole("heading", { name: "Panel" })).toBeVisible()

  await page.getByRole("button", { name: "Cerrar sesión" }).click()
  await expect(page).toHaveURL("/login")
  await page.goto("/app")
  await expect(page).toHaveURL("/login")
})

test("pide los campos vacíos y enfoca el primero", async ({ page }) => {
  await page.goto("/login")
  await page.getByRole("button", { name: "Iniciar sesión" }).click()

  await expect(page.getByText("Escribe tu correo.")).toBeVisible()
  await expect(page.getByText("Escribe tu contraseña.")).toBeVisible()
  await expect(page.getByLabel("Correo electrónico")).toBeFocused()
})

test("avisa si la contraseña es incorrecta y deja reintentar", async ({
  page,
}) => {
  await page.goto("/login")
  await fillLogin(page, "nadie-web@test.local", "incorrecta")

  await expect(page.getByText("Correo o contraseña incorrectos.")).toBeVisible()
  await expect(page).toHaveURL("/login")
  await expect(
    page.getByRole("button", { name: "Iniciar sesión" })
  ).toBeEnabled()
})

test("muestra el nombre y el rol de quien entró", async ({ page }) => {
  await openAppAs(page, "cashier")
  const header = page.locator("header")
  await expect(header.getByText(ACCOUNTS.cashier.name)).toBeVisible()
  await expect(header.getByText("Cajero", { exact: true })).toBeVisible()
})

test("un rol sin permiso no ve el panel", async ({ page }) => {
  await openAppAs(page, "cashier")
  await expect(
    page.getByRole("heading", { name: "Tu pantalla todavía no está lista" })
  ).toBeVisible()
  await expect(page.getByText("Utilidad bruta")).toHaveCount(0)
})

test("Simular Login no existe en la versión de producción", async ({
  page,
}) => {
  await page.goto("/login")
  await expect(page.getByLabel("Correo electrónico")).toBeVisible()
  await expect(page.getByText("Simular Login")).toHaveCount(0)
})
