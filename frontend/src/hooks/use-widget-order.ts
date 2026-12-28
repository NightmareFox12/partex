import { useState } from "react"

const KEY = "partex.dashboard-order"

function load(defaults: readonly string[]) {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    if (!Array.isArray(saved)) return [...defaults]
    // Ignora widgets que ya no existen y agrega al final los nuevos.
    const known = [...new Set(saved)].filter((id) => defaults.includes(id))
    return [...known, ...defaults.filter((id) => !known.includes(id))]
  } catch {
    return [...defaults]
  }
}

/** Orden de los widgets del panel, guardado en este navegador. */
export function useWidgetOrder(defaults: readonly string[]) {
  const [order, setOrder] = useState(() => load(defaults))

  return {
    order,
    saveOrder(next: string[]) {
      localStorage.setItem(KEY, JSON.stringify(next))
      setOrder(next)
    },
    resetOrder() {
      localStorage.removeItem(KEY)
      setOrder([...defaults])
    },
  }
}
