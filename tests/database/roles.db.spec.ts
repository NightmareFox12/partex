import type { PGlite } from "@electric-sql/pglite"
import { expect, test } from "@playwright/test"

import { createDatabase } from "../support/database.ts"

let db: PGlite
test.beforeEach(async () => {
  db = await createDatabase()
  await db.exec(`
    insert into users (full_name, email) values ('Ana', 'ana@test.local');
    insert into branches (code, name) values ('CCS', 'Centro');
    insert into user_roles (user_id, role_id)
      select u.id, r.id from users u, roles r where r.name = 'Cajero';
  `)
})
test.afterEach(() => db.close())

const rolesWith = async (permission: string) => {
  const { rows } = await db.query<{ name: string }>(
    `select r.name from roles r
     join role_permissions rp on rp.role_id = r.id
     where rp.permission_key = $1 order by 1`,
    [permission]
  )
  return rows.map((row) => row.name)
}

test("Admin tiene todos los permisos", async () => {
  const { rows } = await db.query(
    `select key from permissions except
     select rp.permission_key from role_permissions rp
     join roles r on r.id = rp.role_id where r.name = 'Admin'`
  )
  expect(rows).toEqual([])
})

test("solo Admin puede hacer lo delicado", async () => {
  for (const permission of [
    "parts.view_cost",
    "sales.void",
    "sales.discount",
    "users.manage",
    "roles.manage",
  ]) {
    expect(await rolesWith(permission), permission).toEqual(["Admin"])
  }
})

test("no repite el mismo rol global a un usuario", async () => {
  await expect(
    db.exec(`insert into user_roles (user_id, role_id)
             select user_id, role_id from user_roles`)
  ).rejects.toThrow(/duplicate key/)
})

test("permite el mismo rol en una sucursal específica", async () => {
  await db.exec(`insert into user_roles (user_id, role_id, branch_id)
                 select ur.user_id, ur.role_id, b.id from user_roles ur, branches b`)
  const { rows } = await db.query("select id from user_roles")
  expect(rows).toHaveLength(2)
})

test("no deja borrar un rol que alguien está usando", async () => {
  await expect(
    db.exec("delete from roles where name = 'Cajero'")
  ).rejects.toThrow(/user_roles_role_id_fkey/)
})
