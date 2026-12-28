import { expect, test, type APIRequestContext } from "@playwright/test"

import { API_URL, BRANCHES } from "../support/config.ts"
import { loginAs } from "../support/session.ts"

test.use({ baseURL: API_URL })

type Branch = {
  id: string
  code: string
  name: string
  warehouses: { id: string; name: string; is_active: boolean }[]
}

const list = async (request: APIRequestContext): Promise<Branch[]> =>
  (await request.get("/api/branches")).json()

const find = async (request: APIRequestContext, code: string) =>
  (await list(request)).find((branch) => branch.code === code)!

const create = (request: APIRequestContext, data: object) =>
  request.post("/api/branches", { data })

test("sin sesión no se ve ni se cambia nada", async ({ request }) => {
  expect((await request.get("/api/branches")).status()).toBe(401)
  const response = await create(request, { code: "X1", name: "Sin sesión" })
  expect(response.status()).toBe(401)
})

test("un rol sin el permiso recibe 403", async ({ request }) => {
  await loginAs(request, "cashier")
  expect((await request.get("/api/branches")).status()).toBe(403)
  const response = await create(request, { code: "X2", name: "Sin permiso" })
  expect(response.status()).toBe(403)
})

test.describe("Admin", () => {
  test.beforeEach(({ request }) => loginAs(request, "admin"))

  test("crea una sucursal y limpia lo que se escribió", async ({ request }) => {
    const response = await create(request, {
      code: " api-01 ",
      name: "  Creada por API ",
      address: "Av. Principal",
      phone: "   ",
    })
    expect(response.status()).toBe(201)
    expect(await find(request, "API-01")).toEqual({
      id: (await response.json()).id,
      code: "API-01",
      name: "Creada por API",
      address: "Av. Principal",
      phone: null,
      is_active: true,
      warehouses: [],
    })
  })

  test("edita y desactiva sin borrar", async ({ request }) => {
    const { id } = await (
      await create(request, { code: "EDIT", name: "Por editar" })
    ).json()
    const response = await request.put(`/api/branches/${id}`, {
      data: { code: "EDIT-2", name: "Editada", is_active: false },
    })
    expect(response.status()).toBe(204)
    expect(await find(request, "EDIT-2")).toMatchObject({
      id,
      name: "Editada",
      is_active: false,
    })
  })

  test("no repite el código ni el nombre, y dice cuál falló", async ({
    request,
  }) => {
    const { code, name } = BRANCHES.south
    const sameCode = await create(request, { code, name: "Otra" })
    expect(sameCode.status()).toBe(409)
    expect((await sameCode.json()).field).toBe("code")

    const sameName = await create(request, { code: "OTRA", name })
    expect(sameName.status()).toBe(409)
    expect((await sameName.json()).field).toBe("name")
  })

  for (const [name, data, field] of [
    ["un código con acentos", { code: "ÑÁ", name: "A" }, "code"],
    ["un código muy corto", { code: "A", name: "A" }, "code"],
    ["un nombre en blanco", { code: "OK", name: "  " }, "name"],
    ["un nombre larguísimo", { code: "OK", name: "a".repeat(81) }, "name"],
  ] as const) {
    test(`rechaza ${name}`, async ({ request }) => {
      const response = await create(request, data)
      expect(response.status()).toBe(422)
      expect((await response.json()).field).toBe(field)
    })
  }

  test("agrega, renombra y desactiva un depósito", async ({ request }) => {
    const { id } = await (
      await create(request, { code: "DEPO", name: "Con depósitos" })
    ).json()
    const added = await request.post(`/api/branches/${id}/warehouses`, {
      data: { name: "Mostrador" },
    })
    expect(added.status()).toBe(201)
    const warehouse = await added.json()

    const edited = await request.put(`/api/warehouses/${warehouse.id}`, {
      data: { name: "Almacén", is_active: false },
    })
    expect(edited.status()).toBe(204)
    expect((await find(request, "DEPO")).warehouses).toEqual([
      { id: warehouse.id, name: "Almacén", is_active: false },
    ])
  })

  test("no repite un depósito dentro de la misma sucursal", async ({
    request,
  }) => {
    const { id } = await find(request, BRANCHES.south.code)
    const response = await request.post(`/api/branches/${id}/warehouses`, {
      data: { name: "Mostrador" },
    })
    expect(response.status()).toBe(409)
    expect((await response.json()).field).toBe("name")
  })

  test("responde 404 si la sucursal o el depósito no existe", async ({
    request,
  }) => {
    const id = "00000000-0000-4000-8000-000000000000"
    const responses = await Promise.all([
      request.put(`/api/branches/${id}`, { data: { code: "NO", name: "No" } }),
      request.post(`/api/branches/${id}/warehouses`, { data: { name: "No" } }),
      request.put(`/api/warehouses/${id}`, { data: { name: "No" } }),
    ])
    expect(responses.map((r) => r.status())).toEqual([404, 404, 404])
  })
})

test.describe("Encargada de una sola sucursal", () => {
  test("ve y edita la suya", async ({ request }) => {
    await loginAs(request, "manager")
    const branches = await list(request)
    expect(branches.map((branch) => branch.code)).toEqual([BRANCHES.north.code])

    const response = await request.put(`/api/branches/${branches[0].id}`, {
      data: { ...BRANCHES.north, phone: "0212-555-0101" },
    })
    expect(response.status()).toBe(204)
  })

  test("no puede crear sucursales", async ({ request }) => {
    await loginAs(request, "manager")
    const response = await create(request, { code: "MIA", name: "Mía" })
    expect(response.status()).toBe(403)
  })

  test("no puede tocar otra sucursal ni sus depósitos", async ({ request }) => {
    await loginAs(request, "admin")
    const south = await find(request, BRANCHES.south.code)
    await loginAs(request, "manager")

    const responses = await Promise.all([
      request.put(`/api/branches/${south.id}`, {
        data: { code: "HACK", name: "Hackeada" },
      }),
      request.post(`/api/branches/${south.id}/warehouses`, {
        data: { name: "Intruso" },
      }),
      request.put(`/api/warehouses/${south.warehouses[0].id}`, {
        data: { name: "Hackeado" },
      }),
    ])
    expect(responses.map((r) => r.status())).toEqual([404, 404, 404])

    await loginAs(request, "admin")
    expect(await find(request, BRANCHES.south.code)).toEqual(south)
  })
})
