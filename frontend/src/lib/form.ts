export type FieldErrors = Record<string, string>

/** Texto de un campo, sin espacios a los lados. */
export const text = (data: FormData, name: string) =>
  String(data.get(name) ?? "").trim()

export const isEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value)

export const MIN_PASSWORD = 10
export const PASSWORD_HINT = `Mínimo ${MIN_PASSWORD} caracteres.`
/** El mensaje de error, o undefined si sirve. */
export const passwordError = (data: FormData) =>
  String(data.get("password") ?? "").length < MIN_PASSWORD
    ? `Usa mínimo ${MIN_PASSWORD} caracteres.`
    : undefined
