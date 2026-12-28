/** Para roles que ya pueden entrar pero cuya pantalla aún no existe. */
export function NoViewPage() {
  return (
    <div className="flex flex-col gap-2 p-6">
      <h1 className="font-heading text-2xl font-semibold">
        Tu pantalla todavía no está lista
      </h1>
      <p className="text-muted-foreground">
        Tu sesión funciona, pero este rol aún no tiene una vista propia.
      </p>
    </div>
  )
}

/** Para una dirección que existe, pero que el rol no permite abrir. */
export function NoAccessPage() {
  return (
    <div className="flex flex-col gap-2 p-6">
      <h1 className="font-heading text-2xl font-semibold">
        No tienes acceso a esta pantalla
      </h1>
      <p className="text-muted-foreground">
        Tu rol no la incluye. Si la necesitas, pídesela a un administrador.
      </p>
    </div>
  )
}
