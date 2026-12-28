import { expect, test } from "@playwright/test"

import { PASSWORD } from "../support/config.ts"
import { openAppAs } from "../support/session.ts"

test("clona un rol con color y, al quitarle un permiso, el menú cambia solo", async ({
  page,
  browser,
}) => {
  await openAppAs(page, "admin")
  await page.getByRole("link", { name: "Roles" }).click()
  await page.getByRole("button", { name: "Clonar rol Cajero" }).click()
  await expect(page.getByLabel("Nombre")).toHaveValue("Copia de Cajero")
  await page.getByLabel("Nombre").fill("Jefe de tienda")
  await page.getByText("Verde", { exact: true }).click()
  // Marcar "crear" incluye "ver": sin eso no se abre la pantalla.
  await page
    .getByRole("checkbox", { name: "Crear y editar sucursales y depósitos" })
    .click()
  await expect(
    page.getByRole("checkbox", { name: "Ver sucursales y depósitos" })
  ).toBeChecked()
  await page.getByRole("checkbox", { name: "Ver el panel" }).click()
  await page.getByRole("button", { name: "Guardar" }).click()
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(
    page.getByRole("heading", { name: "Jefe de tienda" })
  ).toBeVisible()

  const { roles } = await (await page.request.get("/api/roles")).json()
  const role = roles.find((r: { name: string }) => r.name === "Jefe de tienda")
  expect(role.permissions).toEqual([
    "branches.manage",
    "branches.view",
    "cash.close",
    "dashboard.view",
    "inventory.view",
    "parts.view",
    "reservations.view",
    "sales.create",
    "sales.view",
  ])
  const email = "jefe@test.local"
  await page.request.post("/api/users", {
    data: {
      full_name: "Jefe",
      email,
      password: PASSWORD,
      assignments: [{ role_id: role.id, branch_id: null }],
    },
  })

  const theirs = await (await browser.newContext()).newPage()
  await theirs.request.post("/api/auth/login", {
    data: { email, password: PASSWORD },
  })
  await theirs.goto("/app")
  await expect(theirs.locator("html")).toHaveAttribute("data-accent", "emerald")
  await expect(theirs.getByRole("link", { name: "Sucursales" })).toBeVisible()

  await page.getByRole("button", { name: "Editar rol Jefe de tienda" }).click()
  await page.getByText("Violeta", { exact: true }).click()
  // Quitar "ver" quita también el resto del módulo.
  await page
    .getByRole("checkbox", { name: "Ver sucursales y depósitos" })
    .click()
  await expect(
    page.getByRole("checkbox", {
      name: "Crear y editar sucursales y depósitos",
    })
  ).not.toBeChecked()
  await page.getByRole("button", { name: "Guardar" }).click()
  await expect(page.getByRole("dialog")).toHaveCount(0)

  // Al volver a la pestaña, sin recargar.
  await theirs.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange"))
  )
  await expect(theirs.locator("html")).toHaveAttribute("data-accent", "violet")
  await expect(theirs.getByRole("link", { name: "Sucursales" })).toHaveCount(0)
  await theirs.context().close()
})

test("elimina un rol sin uso y explica por qué no puede con uno en uso", async ({
  page,
}) => {
  await openAppAs(page, "admin")
  await page.request.post("/api/roles", {
    data: { name: "Para borrar", permissions: ["parts.view"] },
  })
  await page.goto("/app/roles")

  await page.getByRole("button", { name: "Eliminar rol Cajero" }).click()
  await expect(page.getByText("Hay usuarios con este rol.")).toBeVisible()
  await page.getByRole("button", { name: "Entendido" }).click()

  await page.getByRole("button", { name: "Eliminar rol Para borrar" }).click()
  await page.getByRole("button", { name: "Eliminar", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Para borrar" })).toHaveCount(
    0
  )
})

test("del rol Admin solo se puede cambiar el color", async ({ page }) => {
  await openAppAs(page, "admin")
  await page.goto("/app/roles")
  await expect(
    page.getByRole("button", { name: "Eliminar rol Admin" })
  ).toHaveCount(0)
  await page.getByRole("button", { name: "Editar rol Admin" }).click()
  await expect(page.getByLabel("Nombre")).toBeDisabled()
  await expect(
    page.getByRole("checkbox", { name: "Anular ventas" })
  ).toBeDisabled()
  await expect(page.getByRole("radio", { name: "Verde" })).toBeEnabled()
})
