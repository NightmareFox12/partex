import type { PGlite } from "@electric-sql/pglite"
import { expect, test } from "@playwright/test"

import { createDatabase } from "../support/database.ts"

// Incluye solas las tablas que agreguen las próximas migraciones.
const TABLES = `select relname from pg_class
  where relnamespace = 'public'::regnamespace and relkind in ('r', 'p')`

let db: PGlite
test.beforeAll(async () => {
  db = await createDatabase()
})
test.afterAll(() => db.close())

test("las migraciones también sirven en un Postgres sin Supabase", async () => {
  const plain = await createDatabase({ supabase: false })
  const { rows } = await plain.query(TABLES)
  expect(rows.length).toBeGreaterThan(0)
  await plain.close()
})

test("todas las tablas tienen RLS activo", async () => {
  const { rows } = await db.query(`${TABLES} and not relrowsecurity`)
  expect(rows).toEqual([])
})

test("la clave pública de Supabase no puede tocar ninguna tabla", async () => {
  const { rows } = await db.query(
    `select t.relname, r.role, p.privilege
     from (${TABLES}) t,
          unnest(array['anon', 'authenticated']) as r(role),
          unnest(array['select', 'insert', 'update', 'delete']) as p(privilege)
     where has_table_privilege(r.role, format('public.%I', t.relname), p.privilege)`
  )
  expect(rows).toEqual([])
})
