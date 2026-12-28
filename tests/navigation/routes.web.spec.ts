import { expect, test } from "@playwright/test"

import { openAppAs } from "../support/session.ts"

for (const path of ["/", "/app"]) {
  test(`${path} sin sesión lleva al login`, async ({ page }) => {
    await page.goto(path)
    await expect(page).toHaveURL("/login")
  })
}

for (const path of ["/", "/login"]) {
  test(`${path} con sesión lleva a la app`, async ({ page }) => {
    await openAppAs(page, "admin")
    await page.goto(path)
    await expect(page).toHaveURL("/app")
  })
}

test("una dirección que no existe muestra el 404 y permite volver", async ({
  page,
}) => {
  await page.goto("/no-existe")
  await expect(page.getByText("404")).toBeVisible()
  await page.getByRole("link", { name: "Volver al inicio" }).click()
  await expect(page).toHaveURL("/login")
})
