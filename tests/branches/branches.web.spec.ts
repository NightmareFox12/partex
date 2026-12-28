import { expect, test } from "@playwright/test"

import { BRANCHES } from "../support/config.ts"
import { openAppAs } from "../support/session.ts"

test("crea una sucursal, le agrega un depósito y la desactiva", async ({
  page,
}) => {
  await openAppAs(page, "admin")
  await page.getByRole("link", { name: "Sucursales" }).click()
  await expect(page).toHaveURL("/app/branches")

  await page.getByRole("button", { name: "Nueva sucursal" }).click()
  await page.getByLabel("Nombre").fill("Terminal web")
  await page.getByLabel("Código").fill("web-01")
  await page.getByRole("button", { name: "Guardar" }).click()
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(
    page.getByRole("heading", { name: "Terminal web" })
  ).toBeVisible()
  await expect(page.getByText("WEB-01")).toBeVisible()

  await page
    .getByRole("button", { name: "Agregar depósito a Terminal web" })
    .click()
  await page.getByLabel("Nombre").fill("Almacén")
  await page.getByRole("button", { name: "Guardar" }).click()
  const warehouses = page.getByRole("region", {
    name: "Depósitos de Terminal web",
  })
  await expect(warehouses.getByText("Almacén")).toBeVisible()

  await page
    .getByRole("button", { name: "Editar sucursal Terminal web" })
    .click()
  await page.getByRole("switch", { name: "Sucursal activa" }).click()
  await page.getByRole("button", { name: "Guardar" }).click()
  // Otras pruebas también desactivan sucursales: se mira solo esta tarjeta.
  const inactive = page
    .locator('[data-slot="card"]')
    .filter({ has: page.getByRole("heading", { name: "Terminal web" }) })
    .getByText("Inactiva", { exact: true })
  await expect(inactive).toBeVisible()

  await page.reload()
  await expect(inactive).toBeVisible()
})

test("muestra en el campo el error de la API y no cierra", async ({ page }) => {
  await openAppAs(page, "admin")
  await page.goto("/app/branches")
  await page.getByRole("button", { name: "Nueva sucursal" }).click()
  await page.getByRole("button", { name: "Guardar" }).click()
  await expect(page.getByText("Escribe el nombre.")).toBeVisible()

  await page.getByLabel("Nombre").fill("Repetida")
  await page.getByLabel("Código").fill(BRANCHES.south.code)
  await page.getByRole("button", { name: "Guardar" }).click()
  await expect(
    page.getByText("Ya existe una sucursal con ese código.")
  ).toBeVisible()
  await expect(page.getByLabel("Código")).toBeFocused()
  await expect(page.getByLabel("Nombre")).toHaveValue("Repetida")
})

test("la encargada solo ve su sucursal y no puede crear otra", async ({
  page,
}) => {
  await openAppAs(page, "manager")
  await expect(page).toHaveURL("/app/branches")
  await expect(
    page.getByRole("heading", { name: BRANCHES.north.name })
  ).toBeVisible()
  await expect(
    page.getByRole("heading", { name: BRANCHES.south.name })
  ).toHaveCount(0)
  await expect(
    page.getByRole("button", { name: "Editar sucursal Norte" })
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Nueva sucursal" })
  ).toHaveCount(0)
  await expect(page.getByRole("link", { name: "Panel" })).toHaveCount(0)
})

test("quien no tiene permiso no la ve en el menú ni entrando directo", async ({
  page,
}) => {
  await openAppAs(page, "cashier")
  await page.goto("/app/branches")
  await expect(
    page.getByRole("heading", { name: "No tienes acceso a esta pantalla" })
  ).toBeVisible()
  await expect(page.getByRole("link", { name: "Sucursales" })).toHaveCount(0)
})

test("si la sesión termina mientras se usa, vuelve al login", async ({
  page,
}) => {
  await openAppAs(page, "admin")
  await expect(page.getByRole("heading", { name: "Panel" })).toBeVisible()
  await page.context().clearCookies()
  await page.getByRole("link", { name: "Sucursales" }).click()
  await expect(page).toHaveURL("/login")
  await expect(page.getByText("Tu sesión terminó")).toBeVisible()
})
