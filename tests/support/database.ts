import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { PGlite } from "@electric-sql/pglite"

const MIGRATIONS = join(import.meta.dirname, "../../supabase/migrations")

// Peor caso de Supabase: todo lo nuevo se expone a la API pública.
const SUPABASE_ROLES = `
  create role anon;
  create role authenticated;
  grant usage on schema public to anon, authenticated;
  alter default privileges in schema public
    grant all on tables to anon, authenticated;
`

/** Postgres en memoria con todas las migraciones reales aplicadas. */
export async function createDatabase({ supabase = true } = {}) {
  const db = await PGlite.create()
  if (supabase) await db.exec(SUPABASE_ROLES)
  for (const file of readdirSync(MIGRATIONS).sort()) {
    if (!file.endsWith(".sql")) continue
    try {
      await db.exec(readFileSync(join(MIGRATIONS, file), "utf8"))
    } catch (error) {
      throw new Error(`Falló la migración ${file}`, { cause: error })
    }
  }
  return db
}
