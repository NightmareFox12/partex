export const formatUsd = (value: number) =>
  `$\u00A0${value.toLocaleString("es-VE", { maximumFractionDigits: 0 })}`

export const formatPercent = (value: number) =>
  value.toLocaleString("es-VE", { style: "percent", maximumFractionDigits: 1 })
