const OFFLINE = "No se pudo conectar con el servidor."

/** Error de la API, con el mensaje listo para mostrar. */
export class ApiError extends Error {
  /** 0 si el servidor no respondió. */
  readonly status: number
  /** Campo del formulario que causó el error, si aplica. */
  readonly field?: string

  constructor(message: string, status: number, field?: string) {
    super(message)
    this.status = status
    this.field = field
  }
}

export async function api<T = void>(
  path: string,
  { method = "GET", body }: { method?: string; body?: unknown } = {}
): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      ...(body !== undefined && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    })
  } catch {
    throw new ApiError(OFFLINE, 0)
  }
  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new ApiError(error?.message ?? OFFLINE, response.status, error?.field)
  }
  return response.status === 204 ? (undefined as T) : response.json()
}
