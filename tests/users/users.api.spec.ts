import { expect, test, type APIRequestContext } from "@playwright/test"

import { ACCOUNTS, API_URL, BRANCHES, PASSWORD } from "../support/config.ts"
import { loginAs } from "../support/session.ts"

test.use({ baseURL: API_URL })

type Assignment = { role_id: string; branch_id: string | null }
type User = {
  id: string
  full_name: string
  email: string
  is_active: boolean
  is_self: boolean
  can_manage: boolean
  assignments: (Assignment & { role: string; branch_name: string | null })[]
}
type Option = { id: string; name: string }

const json = async (request: APIRequestContext, path: string) =>
  (await request.get(path)).json()

const find = async (request: APIRequestContext, email: string) =>
  ((await json(request, "/api/users")) as User[]).find(
    (user) => user.email === email
  )!

/** Ids que solo ve un admin, para probar después con otras cuentas. */
async function ids(request: APIRequestContext) {
  await loginAs(request, "admin")
  const { roles } = await json(request, "/api/roles")
  const branches = await json(request, "/api/branches")
  return {
    role: (name: string) =>
      (roles as Option[]).find((r) => r.name === name)!.id,
    branch: (name: string) =>
      (branches as Option[]).find((b) => b.name === name)!.id,
  }
}

const create = (
  request: APIRequestContext,
  email: string,
  assignments: Assignment[],
  extra: object = {}
) =>
  request.post("/api/users", {
    data: {
      full_name: "Usuario de prueba",
      email,
      password: PASSWORD,
      assignments,
      ...extra,
    },
  })

const canLogin = async (
  request: APIRequestContext,
  email: string,
  password: string
) => {
  const data = { email, password }
  return (await request.post("/api/auth/login", { data })).status()
}

test("sin el permiso no se ve ni se cambia nada", async ({ request }) => {
  expect((await request.get("/api/users")).status()).toBe(401)
  await loginAs(request, "cashier")
  const responses = await Promise.all([
    request.get("/api/users"),
    request.get("/api/users/options"),
    create(request, "x@test.local", []),
  ])
  expect(responses.map((r) => r.status())).toEqual([403, 403, 403])
})

test.describe("Admin", () => {
  test("crea un usuario que puede entrar, y nunca ve su contraseña", async ({
    request,
  }) => {
    const { role, branch } = await ids(request)
    const response = await create(request, " Nuevo@Test.local ", [
      { role_id: role("Cajero"), branch_id: branch(BRANCHES.south.name) },
      { role_id: role("Mostrador"), branch_id: null },
    ])
    expect(response.status()).toBe(201)

    const user = await find(request, "nuevo@test.local")
    expect(user).toMatchObject({ is_active: true, is_self: false })
    expect(user.assignments.map((a) => [a.role, a.branch_name])).toEqual([
      ["Cajero", BRANCHES.south.name],
      ["Mostrador", null],
    ])
    expect(await (await request.get("/api/users")).text()).not.toContain(
      "argon2"
    )
    expect(await canLogin(request, "nuevo@test.local", PASSWORD)).toBe(200)
  })

  test("cambia los roles y conserva los que no tocó", async ({ request }) => {
    const { role } = await ids(request)
    const cashier = { role_id: role("Cajero"), branch_id: null }
    const email = "cambia-rol@test.local"
    const { id } = await (await create(request, email, [cashier])).json()

    const stock = { role_id: role("Almacenista"), branch_id: null }
    const response = await request.put(`/api/users/${id}`, {
      data: { full_name: "Con dos", email, assignments: [stock, cashier] },
    })
    expect(response.status()).toBe(204)
    const user = await find(request, email)
    expect(user.full_name).toBe("Con dos")
    expect(user.assignments.map((a) => a.role)).toEqual([
      "Cajero",
      "Almacenista",
    ])
  })

  test("al desactivar o cambiar la contraseña, saca a la persona", async ({
    request,
    playwright,
  }) => {
    const { role } = await ids(request)
    const email = "sale@test.local"
    const assignments = [{ role_id: role("Cajero"), branch_id: null }]
    const { id } = await (await create(request, email, assignments)).json()
    const theirs = await playwright.request.newContext({ baseURL: API_URL })

    expect(await canLogin(theirs, email, PASSWORD)).toBe(200)
    const password = "OtraClaveLarga1"
    const changed = await request.put(`/api/users/${id}/password`, {
      data: { password },
    })
    expect(changed.status()).toBe(204)
    expect((await theirs.get("/api/auth/me")).status()).toBe(401)
    expect(await canLogin(theirs, email, PASSWORD)).toBe(401)
    expect(await canLogin(theirs, email, password)).toBe(200)

    const profile = { full_name: "Sale", email, assignments }
    for (const is_active of [false, true]) {
      await request.put(`/api/users/${id}`, { data: { ...profile, is_active } })
      // Al reactivarla, la sesión vieja no revive.
      expect((await theirs.get("/api/auth/me")).status()).toBe(401)
    }
    await theirs.dispose()
  })

  test("no puede desactivarse ni quitarse sus propios roles", async ({
    request,
  }) => {
    const { role } = await ids(request)
    const { email, name } = ACCOUNTS.admin
    const self = await find(request, email)
    expect(self.is_self).toBe(true)
    const own = self.assignments.map(({ role_id, branch_id }) => ({
      role_id,
      branch_id,
    }))
    const save = (data: object) =>
      request.put(`/api/users/${self.id}`, {
        data: { full_name: name, email, assignments: own, ...data },
      })

    const inactive = await save({ is_active: false })
    expect(inactive.status()).toBe(422)
    expect((await inactive.json()).field).toBe("is_active")
    const demoted = await save({
      assignments: [{ role_id: role("Cajero"), branch_id: null }],
    })
    expect(demoted.status()).toBe(422)
    expect((await demoted.json()).field).toBe("assignments")
    expect((await save({ phone: "0212-555-0101" })).status()).toBe(204)
  })

  test("no repite un correo", async ({ request }) => {
    const { role } = await ids(request)
    const response = await create(request, ACCOUNTS.cashier.email, [
      { role_id: role("Cajero"), branch_id: null },
    ])
    expect(response.status()).toBe(409)
    expect((await response.json()).field).toBe("email")
  })

  for (const [name, extra, field] of [
    ["un nombre en blanco", { full_name: " " }, "full_name"],
    ["un correo sin dominio", { email: "ana@tienda" }, "email"],
    ["una contraseña corta", { password: "corta" }, "password"],
    ["un usuario sin rol", { assignments: [] }, "assignments"],
  ] as const) {
    test(`rechaza ${name}`, async ({ request }) => {
      const { role } = await ids(request)
      const assignments = [{ role_id: role("Cajero"), branch_id: null }]
      const response = await create(
        request,
        "invalido@test.local",
        assignments,
        extra
      )
      expect(response.status()).toBe(422)
      expect((await response.json()).field).toBe(field)
    })
  }
})

test.describe("Encargada de una sola sucursal", () => {
  test("solo ve a su gente y solo ofrece lo que puede dar", async ({
    request,
  }) => {
    await loginAs(request, "manager")
    const users: User[] = await json(request, "/api/users")
    const emails = users.map((user) => user.email)
    expect(emails).toContain(ACCOUNTS.manager.email)
    expect(emails).not.toContain(ACCOUNTS.admin.email)

    const options = await json(request, "/api/users/options")
    expect(options.branches.map((b: Option) => b.name)).toEqual([
      BRANCHES.north.name,
    ])
    // Otras pruebas crean roles: aquí solo importan estos.
    const roles = new Map(
      options.roles.map((r: Option & { all_branches: boolean }) => [
        r.name,
        r.all_branches,
      ])
    )
    expect(roles.get("Cajero")).toBe(false)
    expect(roles.has("Admin")).toBe(false)
    expect(roles.has("Almacenista")).toBe(false)
  })

  test("nombra un cajero en la suya, pero nada que la supere", async ({
    request,
  }) => {
    const { role, branch } = await ids(request)
    const north = branch(BRANCHES.north.name)
    await loginAs(request, "manager")

    const allowed = await create(request, "cajero-norte@test.local", [
      { role_id: role("Cajero"), branch_id: north },
    ])
    expect(allowed.status()).toBe(201)

    for (const [index, assignment] of [
      { role_id: role("Admin"), branch_id: north },
      { role_id: role("Admin"), branch_id: null },
      { role_id: role("Cajero"), branch_id: null },
      { role_id: role("Cajero"), branch_id: branch(BRANCHES.south.name) },
    ].entries()) {
      const response = await create(request, `escala-${index}@test.local`, [
        { role_id: role("Cajero"), branch_id: north },
        assignment,
      ])
      expect(response.status()).toBe(422)
      expect((await response.json()).field).toBe("assignments")
    }
  })

  test("no puede tocar a un administrador, ni al de su propia sucursal", async ({
    request,
  }) => {
    const { role, branch } = await ids(request)
    const email = "admin-norte@test.local"
    const assignments = [
      { role_id: role("Admin"), branch_id: branch(BRANCHES.north.name) },
    ]
    await create(request, email, assignments)
    const local = await find(request, email)
    const admin = await find(request, ACCOUNTS.admin.email)
    await loginAs(request, "manager")

    // Al global ni lo ve; al de su sucursal lo ve, pero no lo administra.
    expect((await find(request, email)).can_manage).toBe(false)
    for (const [target, status] of [
      [admin, 404],
      [local, 403],
    ] as const) {
      const password = await request.put(`/api/users/${target.id}/password`, {
        data: { password: "ClaveRobada123" },
      })
      expect(password.status()).toBe(status)
      const profile = await request.put(`/api/users/${target.id}`, {
        data: { full_name: "Yo", email: "robado@test.local", assignments },
      })
      expect(profile.status()).toBe(status)
    }
    expect(await canLogin(request, email, PASSWORD)).toBe(200)
  })
})
