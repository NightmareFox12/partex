// Levanta la API real contra un Postgres en memoria con cuentas de prueba.
import { spawn } from "node:child_process"
import { copyFileSync, mkdirSync, readdirSync, statSync } from "node:fs"
import { join } from "node:path"
import { PGLiteSocketServer } from "@electric-sql/pglite-socket"

import { ACCOUNTS, API_URL, BRANCHES, PASSWORD, TOKENS } from "./config.ts"
import { createDatabase } from "./database.ts"

// Con este puerto la API usa una sola conexión, lo único que admite PGlite.
const DB_PORT = 6543

const root = join(import.meta.dirname, "../..")
const exe = process.platform === "win32" ? "backend.exe" : "backend"

/** Copia el ejecutable para no bloquear el original mientras bacon compila. */
function prepareApi() {
  const built = join(root, "backend/target/debug", exe)
  const builtAt = statSync(built, { throwIfNoEntry: false })?.mtimeMs ?? 0
  const src = join(root, "backend/src")
  const changedAt = Math.max(
    ...readdirSync(src, { recursive: true, encoding: "utf8" }).map(
      (file) => statSync(join(src, file)).mtimeMs
    )
  )
  if (builtAt < changedAt) {
    throw new Error(
      "La API no está compilada con los últimos cambios: abre bacon (o corre cargo build) en backend/."
    )
  }
  const dir = join(root, "tests/.tmp/api")
  mkdirSync(dir, { recursive: true })
  copyFileSync(built, join(dir, exe))
  return join(dir, exe)
}

const api = prepareApi()
const db = await createDatabase()
const server = new PGLiteSocketServer({
  db,
  host: "127.0.0.1",
  port: DB_PORT,
  maxConnections: 10,
})
await server.start()

const env = {
  ...process.env,
  // Pisa lo que haya en backend/.env: las pruebas nunca usan Supabase.
  DATABASE_URL: `postgresql://postgres:x@127.0.0.1:${DB_PORT}/postgres?sslmode=disable`,
  API_HOST: new URL(API_URL).hostname,
  API_PORT: new URL(API_URL).port,
  RUST_LOG: "error",
}

function createUser({
  email,
  name,
  role,
}: (typeof ACCOUNTS)["admin" | "cashier"]) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(api, ["create-user", email, name, role], {
      env,
      stdio: ["pipe", "ignore", "inherit"],
    })
    child.on("error", reject)
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`No se pudo crear ${email}`))
    )
    child.stdin.end(`${PASSWORD}\n`)
  })
}

await db.exec(`
  insert into roles (name) values ('Encargado');
  insert into role_permissions (role_id, permission_key)
    select id, unnest(array['branches.view', 'branches.manage',
                            'users.view', 'users.manage'])
    from roles where name = 'Encargado';
  -- También lo que puede un cajero, para poder nombrar cajeros.
  insert into role_permissions (role_id, permission_key)
    select e.id, rp.permission_key
    from roles e, roles c join role_permissions rp on rp.role_id = c.id
    where e.name = 'Encargado' and c.name = 'Cajero';
`)
for (const { code, name } of Object.values(BRANCHES)) {
  await db.query(
    `with branch as (insert into branches (code, name) values ($1, $2) returning id)
     insert into warehouses (branch_id, name) select id, 'Mostrador' from branch`,
    [code, name]
  )
}

for (const account of Object.values(ACCOUNTS)) {
  await createUser(account as (typeof ACCOUNTS)["admin"])
}

// La línea de comandos asigna roles globales; este vale en una sucursal.
await db.query(
  `update user_roles set branch_id = (select id from branches where code = $1)
   where user_id = (select id from users where email = $2)`,
  [BRANCHES.north.code, ACCOUNTS.manager.email]
)

const session = `insert into sessions (token_hash, user_id, created_at, expires_at)
  select sha256(convert_to($1, 'UTF8')), id, now() - interval '2 days',
         now() + $3::interval
  from users where email = $2`
await db.query(session, [TOKENS.valid, ACCOUNTS.admin.email, "1 day"])
await db.query(session, [TOKENS.expired, ACCOUNTS.admin.email, "-1 day"])
await db.query(session, [TOKENS.inactiveUser, ACCOUNTS.inactive.email, "1 day"])
await db.query("update users set is_active = false where email = $1", [
  ACCOUNTS.inactive.email,
])

const running = spawn(api, { env, stdio: "inherit" })
running.on("exit", (code) => process.exit(code ?? 1))
process.on("exit", () => running.kill())
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => process.exit())
}
