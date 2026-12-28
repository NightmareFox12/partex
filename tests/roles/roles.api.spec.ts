import { expect, test, type APIRequestContext } from "@playwright/test"

import { ACCOUNTS, API_URL, PASSWORD } from "../support/config.ts"
import { loginAs } from "../support/session.ts"

test.use({ baseURL: API_URL })

type Role = {
  id: string
  name: string
  theme_color: string | null
  is_system: boolean
  permissions: string[]
  user_count: number
}

const find = async (request: APIRequestContext, name: string) => {
  const { roles } = await (await request.get("/api/roles")).json()
  return (roles as Role[]).find((role) => role.name === name)!
}

const create = (request: APIRequestContext, data: object) =>
  request.post("/api/roles", { data })

test("exige el permiso en todas las sucursales", async ({ request }) => {
  expect((await request.get("/api/roles")).status()).toBe(401)
  for (const account of ["cashier", "manager"] as const) {
    await loginAs(request, account)
    expect((await request.get("/api/roles")).status()).toBe(403)
    const response = await create(request, {
      name: "Colado",
      permissions: ["roles.manage"],
    })
    expect(response.status()).toBe(403)
  }
})

test.describe("Admin", () => {
  test.beforeEach(({ request }) => loginAs(request, "admin"))

  test("crea, edita y elimina un rol", async ({ request }) => {
    const created = await create(request, {
      name: " Supervisor ",
      theme_color: "violet",
      permissions: ["sales.view", "sales.void"],
    })
    expect(created.status()).toBe(201)
    const { id } = await created.json()
    expect(await find(request, "Supervisor")).toMatchObject({
      id,
      theme_color: "violet",
      is_system: false,
      permissions: ["sales.view", "sales.void"],
      user_count: 0,
    })

    const edited = await request.put(`/api/roles/${id}`, {
      data: {
        name: "Supervisora",
        theme_color: null,
        permissions: ["sales.view", "cash.close"],
      },
    })
    expect(edited.status()).toBe(204)
    expect(await find(request, "Supervisora")).toMatchObject({
      theme_color: null,
      permissions: ["cash.close", "sales.view"],
    })

    expect((await request.delete(`/api/roles/${id}`)).status()).toBe(204)
    expect(await find(request, "Supervisora")).toBeUndefined()
  })

  test("quitar un permiso vale de inmediato en las sesiones abiertas", async ({
    request,
    playwright,
  }) => {
    const role = { name: "Temporal", permissions: ["branches.view"] }
    const { id } = await (await create(request, role)).json()
    const email = "temporal@test.local"
    await request.post("/api/users", {
      data: {
        full_name: "Temporal",
        email,
        password: PASSWORD,
        assignments: [{ role_id: id, branch_id: null }],
      },
    })
    const theirs = await playwright.request.newContext({ baseURL: API_URL })
    await theirs.post("/api/auth/login", {
      data: { email, password: PASSWORD },
    })
    expect((await theirs.get("/api/branches")).status()).toBe(200)

    await request.put(`/api/roles/${id}`, {
      data: { ...role, permissions: ["parts.view"] },
    })
    expect((await theirs.get("/api/branches")).status()).toBe(403)
    await theirs.dispose()

    const inUse = await request.delete(`/api/roles/${id}`)
    expect(inUse.status()).toBe(409)
    expect((await find(request, "Temporal")).user_count).toBe(1)
  })

  test("Admin no pierde permisos ni se elimina; solo cambia de color", async ({
    request,
  }) => {
    const before = await find(request, "Admin")
    const save = (theme_color: string | null) =>
      request.put(`/api/roles/${before.id}`, {
        data: { name: "Nadie", theme_color, permissions: ["parts.view"] },
      })
    expect((await save("pink")).status()).toBe(204)
    const after = await find(request, "Admin")
    // Se deja como estaba: otras pruebas usan esta cuenta.
    await save(before.theme_color)
    expect(after).toMatchObject({
      name: "Admin",
      theme_color: "pink",
      permissions: before.permissions,
    })
    expect((await request.delete(`/api/roles/${before.id}`)).status()).toBe(403)
  })

  for (const [name, data, status, field] of [
    ["un nombre repetido", { name: "Cajero" }, 409, "name"],
    ["un nombre en blanco", { name: "" }, 422, "name"],
    ["un rol sin permisos", { permissions: [] }, 422, "permissions"],
    ["un permiso inventado", { permissions: ["a.b"] }, 422, "permissions"],
    ["un color fuera de la lista", { theme_color: "#fff" }, 422, "theme_color"],
  ] as const) {
    test(`rechaza ${name}`, async ({ request }) => {
      const response = await create(request, {
        name: "Inválido",
        permissions: ["parts.view"],
        ...data,
      })
      expect(response.status()).toBe(status)
      expect((await response.json()).field).toBe(field)
    })
  }
})

test("quien administra roles no puede crear uno con más poder que el suyo", async ({
  request,
}) => {
  await loginAs(request, "admin")
  const { id } = await (
    await create(request, {
      name: "Jefe de personal",
      permissions: ["roles.manage", "users.view", "users.manage"],
    })
  ).json()
  const email = "personal@test.local"
  await request.post("/api/users", {
    data: {
      full_name: "Personal",
      email,
      password: PASSWORD,
      assignments: [{ role_id: id, branch_id: null }],
    },
  })
  const admin = await find(request, "Admin")
  const users = await (await request.get("/api/users")).json()
  const target = users.find(
    (user: { email: string }) => user.email === ACCOUNTS.admin.email
  )
  await request.post("/api/auth/login", { data: { email, password: PASSWORD } })

  const permissions = ["roles.manage", "sales.void"]
  const stronger = await create(request, { name: "Más fuerte", permissions })
  expect(stronger.status()).toBe(422)
  const own = await request.put(`/api/roles/${id}`, {
    data: { name: "Jefe de personal", permissions },
  })
  expect(own.status()).toBe(422)
  const system = await request.put(`/api/roles/${admin.id}`, {
    data: { name: "Admin", theme_color: "pink", permissions },
  })
  expect(system.status()).toBe(403)
  const takeover = await request.put(`/api/users/${target.id}/password`, {
    data: { password: "ClaveRobada123" },
  })
  expect(takeover.status()).toBe(403)
})
