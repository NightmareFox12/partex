// DATOS DE EJEMPLO. Se reemplazan por la API cuando exista.
import { startOfToday, subDays } from "date-fns"

export const BRANCHES = ["Centro", "Zona Industrial", "Terminal"] as const

// Peso de venta y participación por sucursal; domingo se vende poco.
const BRANCH_BASE = [820, 560, 390]
const WEEKDAY = [0.25, 1.05, 0.95, 1, 1.05, 1.25, 1.35]
const MARGIN = 0.31
const TICKET = 38

const PAYMENT_SHARE = [
  { name: "Pago móvil", share: 0.34 },
  { name: "Efectivo $", share: 0.27 },
  { name: "Punto", share: 0.21 },
  { name: "Zelle", share: 0.12 },
  { name: "Efectivo Bs", share: 0.06 },
]

export type DaySales = { date: Date; total: number; branches: number[] }

const DAYS: DaySales[] = Array.from({ length: 60 }, (_, i) => {
  const date = subDays(startOfToday(), 59 - i)
  const branches = BRANCH_BASE.map((base, b) => {
    // Variación fija (no aleatoria) para que no cambie al recargar.
    const wave = 1 + 0.14 * Math.sin(i * 1.7 + b * 2) + i * 0.002
    return Math.round(base * WEEKDAY[date.getDay()] * wave)
  })
  return { date, branches, total: branches.reduce((a, b) => a + b, 0) }
})

const sum = (days: DaySales[]) => days.reduce((acc, d) => acc + d.total, 0)

export type Period = 7 | 30

export function getSummary(period: Period) {
  const days = DAYS.slice(-period)
  const sales = sum(days)
  const previous = sum(DAYS.slice(-period * 2, -period))

  return {
    days,
    sales,
    change: (sales - previous) / previous,
    profit: sales * MARGIN,
    margin: MARGIN,
    tickets: Math.round(sales / TICKET),
    averageTicket: TICKET,
    byBranch: BRANCHES.map((name, b) => ({
      name,
      total: days.reduce((acc, d) => acc + d.branches[b], 0),
    })).sort((a, b) => b.total - a.total),
    byPayment: PAYMENT_SHARE.map(({ name, share }) => ({
      name,
      total: Math.round(sales * share),
    })),
  }
}

export const LOW_STOCK = [
  {
    sku: "FRE-0142",
    name: "Pastillas de freno delanteras, Corolla 2009-2013",
    branch: "Centro",
    location: "P2 / E4 / G1",
    stock: 0,
    minimum: 6,
  },
  {
    sku: "FIL-0031",
    name: "Filtro de aceite, Aveo 1.6",
    branch: "Terminal",
    location: "P1 / E2 / G5",
    stock: 3,
    minimum: 20,
  },
  {
    sku: "ENC-0088",
    name: "Bujía de iridio, Hilux 2.7",
    branch: "Zona Industrial",
    location: "P1 / E6 / G3",
    stock: 5,
    minimum: 16,
  },
  {
    sku: "MOT-0210",
    name: "Kit de tiempo, Optra 1.8",
    branch: "Centro",
    location: "P3 / E1 / G2",
    stock: 1,
    minimum: 3,
  },
]
