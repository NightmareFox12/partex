/** Colores que puede tener un rol. Sus valores están en `index.css`; la API
 *  acepta los mismos en `backend/src/roles.rs`. */
export const ACCENTS = [
  { id: "slate", label: "Gris" },
  { id: "blue", label: "Azul" },
  { id: "emerald", label: "Verde" },
  { id: "amber", label: "Ámbar" },
  { id: "pink", label: "Rosa" },
  { id: "violet", label: "Violeta" },
] as const

/** Valor de `data-accent`. "none" usa los colores del theme. */
export const accentOf = (color: string | null | undefined) =>
  ACCENTS.some((accent) => accent.id === color) ? color! : "none"
