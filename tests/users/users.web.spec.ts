import { expect, test } from "@playwright/test"

import { ACCOUNTS, BRANCHES, PASSWORD } from "../support/config.ts"
import { fillLogin, openAppAs } from "../support/session.ts"

test("crea un cajero en una sucursal, y ese cajero entra", async ({ page }) => {
  await openAppAs(page, "admin")
  await page.getByRole("link", { name: "Usuarios" }).click()
  await page.getByRole("button", { name: "Nuevo usuario" }).click()
  await page.getByRole("button", { name: "Guardar" }).click()
  await expect(page.getByText("Escribe el nombre.")).toBeVisible()
  await expect(page.getByText("Elige un rol en cada fila.")).toBeVisible()

  await page.getByLabel("Nombre").fill("Pedro Pérez")
  await page.getByLabel("Correo electrónico").fill("pedro@test.local")
  await page.getByRole("textbox", { name: "Contraseña" }).fill(PASSWORD)
  await page.getByLabel("Rol 1", { exact: true }).selectOption("Cajero")
  await page.getByLabel("Sucursal del rol 1").selectOption(BRANCHES.south.name)
  await page.getByRole("button", { name: "Guardar" }).click()

  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(
    page.getByRole("list", { name: "Roles de Pedro Pérez" })
  ).toHaveText("Cajero · Sur")

  await page.getByRole("button", { name: "Cerrar sesión" }).click()
  await fillLogin(page, "pedro@test.local", PASSWORD)
  await expect(page.getByRole("button", { name: "Mi cuenta" })).toBeVisible()
  await expect(page.getByRole("link", { name: "Usuarios" })).toHaveCount(0)
})

test("la encargada solo puede nombrar gente en su sucursal", async ({
  page,
}) => {
  await openAppAs(page, "manager")
  await page.getByRole("link", { name: "Usuarios" }).click()
  await expect(page.getByText(ACCOUNTS.admin.email)).toHaveCount(0)
  await expect(page.getByRole("link", { name: "Roles" })).toHaveCount(0)

  await page.getByRole("button", { name: "Nuevo usuario" }).click()
  const roles = page.getByLabel("Rol 1", { exact: true })
  await roles.selectOption("Cajero")
  await expect(roles.getByRole("option", { name: "Admin" })).toHaveCount(0)
  await expect(
    page.getByLabel("Sucursal del rol 1").getByRole("option")
  ).toHaveText([BRANCHES.north.name])
})

test("cambiarse la propia contraseña obliga a entrar con la nueva", async ({
  page,
}) => {
  // Cuenta propia: las demás pruebas usan las compartidas.
  await openAppAs(page, "admin")
  await page.goto("/app/users")
  await page.getByRole("button", { name: "Nuevo usuario" }).click()
  await page.getByLabel("Nombre").fill("Otra Admin")
  await page.getByLabel("Correo electrónico").fill("otra@test.local")
  await page.getByRole("textbox", { name: "Contraseña" }).fill(PASSWORD)
  await page.getByLabel("Rol 1", { exact: true }).selectOption("Admin")
  await page.getByRole("button", { name: "Guardar" }).click()
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await page.getByRole("button", { name: "Cerrar sesión" }).click()

  await fillLogin(page, "otra@test.local", PASSWORD)
  await page.getByRole("link", { name: "Usuarios" }).click()
  await page
    .getByRole("button", { name: "Cambiar contraseña de Otra Admin" })
    .click()
  await page.getByLabel("Contraseña nueva").fill("OtraClaveLarga1")
  await page.getByRole("button", { name: "Guardar" }).click()

  await expect(page).toHaveURL("/login")
  await fillLogin(page, "otra@test.local", "OtraClaveLarga1")
  await expect(page).toHaveURL("/app")
})
