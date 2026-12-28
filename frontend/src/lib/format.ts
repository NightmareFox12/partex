// Sin decimales y con espacio fijo, para que "$" no se separe del monto.
// Un solo parámetro: Recharts pasa también el índice a los formatters.
export const formatUsd = (value: number) =>
  `$\u00A0${value.toLocaleString("es-VE", { maximumFractionDigits: 0 })}`

export const formatPercent = (value: number, decimals = 1) =>
  value.toLocaleString("es-VE", {
    style: "percent",
    maximumFractionDigits: decimals,
  })
