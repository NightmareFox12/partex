export const API_URL = "http://127.0.0.1:3900"
export const WEB_URL = "http://127.0.0.1:5273"

export const PASSWORD = "ClaveDePrueba1"

/** Cuentas que existen en cada corrida. Cada spec usa las suyas. */
export const ACCOUNTS = {
  admin: { email: "admin@test.local", name: "Ana Admin", role: "Admin" },
  cashier: { email: "cajero@test.local", name: "Caro Caja", role: "Cajero" },
  /** Su rol solo vale en la sucursal Norte. */
  manager: {
    email: "encargada@test.local",
    name: "Eva Norte",
    role: "Encargado",
  },
  /** Solo para probar el bloqueo: termina bloqueada. */
  blocked: {
    email: "bloqueo@test.local",
    name: "Beto Bloqueo",
    role: "Cajero",
  },
  /** Desactivada después de iniciar sesión. */
  inactive: { email: "inactivo@test.local", name: "Ina Activa", role: "Admin" },
} as const

/** Sucursales que existen en cada corrida, con un depósito cada una. */
export const BRANCHES = {
  north: { code: "NORTE", name: "Norte" },
  south: { code: "SUR", name: "Sur" },
} as const

/** Tokens de sesión preparados en la base de prueba. */
export const TOKENS = {
  valid: "token-vigente",
  expired: "token-vencido",
  inactiveUser: "token-de-usuario-inactivo",
} as const
