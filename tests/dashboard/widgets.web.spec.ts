import { expect, test, type Page } from "@playwright/test"

import { openAppAs } from "../support/session.ts"

const STATS = ["sales", "profit", "tickets", "restock"]

const order = (page: Page) =>
  page
    .locator("[data-widget]")
    .evaluateAll((items) => items.map((item) => item.dataset.widget!))

async function drag(page: Page, from: string, to: string) {
  const handle = page.locator(`[data-widget="${from}"] [aria-label^="Mover"]`)
  const target = page.locator(`[data-widget="${to}"]`)
  const start = (await handle.boundingBox())!
  const end = (await target.boundingBox())!
  await page.mouse.move(start.x + 10, start.y + 10)
  await page.mouse.down()
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, {
    steps: 10,
  })
  await page.mouse.up()
}

test.beforeEach(async ({ page }) => {
  // Alto suficiente para arrastrar entre zonas sin hacer scroll.
  await page.setViewportSize({ width: 1440, height: 1400 })
  await openAppAs(page, "admin")
  await expect(page.locator("[data-widget]")).toHaveCount(11)
})

test("reordena una tarjeta y lo recuerda al recargar", async ({ page }) => {
  await drag(page, "tickets", "sales")
  const expected = ["tickets", "sales", "profit", "restock"]
  await expect
    .poll(async () => (await order(page)).slice(0, 4))
    .toEqual(expected)

  await page.reload()
  await expect(page.locator("[data-widget]")).toHaveCount(11)
  expect((await order(page)).slice(0, 4)).toEqual(expected)
})

test("las tarjetas y las gráficas no se mezclan", async ({ page }) => {
  const before = await order(page)
  await drag(page, "tickets", "sales-by-day")
  await drag(page, "sales-by-day", "sales")
  expect(await order(page)).toEqual(before)
  expect(before.slice(0, 4)).toEqual(STATS)
})

test("la ayuda permite restablecer el orden", async ({ page }) => {
  const before = await order(page)
  await drag(page, "tickets", "sales")
  await expect.poll(() => order(page)).not.toEqual(before)

  await page.getByRole("button", { name: "Ayuda del panel" }).click()
  await page.getByRole("button", { name: "Restablecer orden" }).click()
  await expect.poll(() => order(page)).toEqual(before)
})

test("el aviso no vuelve a salir después de cerrarlo", async ({ page }) => {
  const tip = page.getByText("Ordena el panel a tu gusto.")
  await expect(tip).toBeVisible()
  await page.getByRole("button", { name: "Entendido" }).click()
  await expect(tip).toHaveCount(0)

  await page.reload()
  await expect(page.locator("[data-widget]")).toHaveCount(11)
  await expect(tip).toHaveCount(0)
})

test("el período cambia las cifras", async ({ page }) => {
  const sales = page.locator('[data-widget="sales"]')
  await expect(sales).toContainText("30 días previos")
  const before = await sales.textContent()

  await page.getByRole("button", { name: "7 días" }).click()
  await expect(sales).toContainText("7 días previos")
  expect(await sales.textContent()).not.toBe(before)
})
