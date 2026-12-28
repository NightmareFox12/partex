import { useState } from "react"

import { AccountMenu } from "@/components/admin/account-menu"
import { AppSidebar } from "@/components/admin/app-sidebar"
import { BreakdownChart } from "@/components/admin/breakdown-chart"
import { DashboardHelp, DashboardTip } from "@/components/admin/dashboard-help"
import { LowStockTable } from "@/components/admin/low-stock-table"
import { SalesChart } from "@/components/admin/sales-chart"
import { PieBreakdown } from "@/components/admin/pie-breakdown"
import { WeekdayChart } from "@/components/admin/weekday-chart"
import { WidgetGrid, type Widget } from "@/components/admin/widget-grid"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { useWidgetOrder } from "@/hooks/use-widget-order"
import { getSummary, LOW_STOCK, type Period } from "@/lib/demo-data"
import { formatPercent, formatUsd } from "@/lib/format"

const PERIODS: Period[] = [7, 30]

const STAT_IDS = ["sales", "profit", "tickets", "restock"] as const
const CHART_IDS = [
  "sales-by-day",
  "sales-by-category",
  "sales-by-channel",
  "sales-by-weekday",
  "sales-by-branch",
  "sales-by-payment",
  "low-stock",
] as const
const WIDGET_IDS = [...STAT_IDS, ...CHART_IDS] as const
type WidgetId = (typeof WIDGET_IDS)[number]

function Stat({
  label,
  value,
  detail,
}: {
  label: string
  value: string
  detail: string
}) {
  return (
    <Card size="sm">
      <CardContent className="gap-1">
        <p className="text-muted-foreground">{label}</p>
        <p className="font-heading text-2xl font-semibold">{value}</p>
        <p className="text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  )
}

export function AdminPage({ onLogout }: { onLogout: () => void }) {
  const [period, setPeriod] = useState<Period>(30)
  const summary = getSummary(period)
  const direction = summary.change >= 0 ? "más" : "menos"
  const { order, saveOrder, resetOrder } = useWidgetOrder(WIDGET_IDS)

  const widgets: Record<WidgetId, Omit<Widget, "id">> = {
    sales: {
      title: "Ventas",
      size: "sm",
      content: (
        <Stat
          label="Ventas"
          value={formatUsd(summary.sales)}
          detail={`${formatPercent(Math.abs(summary.change))} ${direction} que los ${period} días previos`}
        />
      ),
    },
    profit: {
      title: "Utilidad bruta",
      size: "sm",
      content: (
        <Stat
          label="Utilidad bruta"
          value={formatUsd(summary.profit)}
          detail={`${formatPercent(summary.margin)} de margen`}
        />
      ),
    },
    tickets: {
      title: "Ventas cobradas",
      size: "sm",
      content: (
        <Stat
          label="Ventas cobradas"
          value={summary.tickets.toLocaleString("es-VE")}
          detail={`${formatUsd(summary.averageTicket)} por venta en promedio`}
        />
      ),
    },
    restock: {
      title: "Por reponer",
      size: "sm",
      content: (
        <Stat
          label="Por reponer"
          value={String(LOW_STOCK.length)}
          detail={`${LOW_STOCK.filter((p) => p.stock === 0).length} agotado hoy`}
        />
      ),
    },
    "sales-by-day": {
      title: "Ventas por día",
      size: "lg",
      content: <SalesChart days={summary.days} />,
    },
    "sales-by-category": {
      title: "Ventas por categoría",
      size: "md",
      content: (
        <PieBreakdown
          variant="donut"
          title="Ventas por categoría"
          description={`Últimos ${period} días, en USD`}
          data={summary.byCategory}
        />
      ),
    },
    "sales-by-channel": {
      title: "Origen de las ventas",
      size: "md",
      content: (
        <PieBreakdown
          variant="pie"
          title="Origen de las ventas"
          description={`Últimos ${period} días, en USD`}
          data={summary.byChannel}
        />
      ),
    },
    "sales-by-weekday": {
      title: "Promedio por día de la semana",
      size: "lg",
      content: (
        <WeekdayChart
          description={`Últimos ${period} días, en USD`}
          data={summary.byWeekday}
        />
      ),
    },
    "sales-by-branch": {
      title: "Ventas por sucursal",
      size: "md",
      content: (
        <BreakdownChart
          title="Ventas por sucursal"
          description={`Últimos ${period} días, en USD`}
          data={summary.byBranch}
        />
      ),
    },
    "sales-by-payment": {
      title: "Ventas por método de pago",
      size: "md",
      content: (
        <BreakdownChart
          title="Ventas por método de pago"
          description={`Últimos ${period} días, en USD`}
          data={summary.byPayment}
        />
      ),
    },
    "low-stock": {
      title: "Repuestos por reponer",
      size: "lg",
      content: <LowStockTable />,
    },
  }

  // Dos zonas independientes: el resumen nunca se mezcla con las gráficas.
  const inZone = (zone: readonly string[]) =>
    order
      .filter((id) => zone.includes(id))
      .map((id) => ({ id, ...widgets[id as WidgetId] }))
  const stats = inZone(STAT_IDS)
  const charts = inZone(CHART_IDS)

  return (
    <SidebarProvider>
      <AppSidebar onLogout={onLogout} />
      <SidebarInset className="min-w-0">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
          <SidebarTrigger aria-label="Mostrar u ocultar el menú" />
          <Badge variant="secondary">Admin</Badge>
          <Badge variant="outline" className="ms-auto">
            Datos de ejemplo
          </Badge>
          <AccountMenu onLogout={onLogout} />
        </header>

        <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 p-4 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-heading text-2xl font-semibold">Panel</h1>
            <div className="flex items-center gap-1">
              <div role="group" aria-label="Período" className="flex gap-1">
                {PERIODS.map((days) => (
                  <Button
                    key={days}
                    size="sm"
                    variant={period === days ? "secondary" : "ghost"}
                    aria-pressed={period === days}
                    onClick={() => setPeriod(days)}
                  >
                    {days} días
                  </Button>
                ))}
              </div>
              <DashboardHelp onReset={resetOrder} />
            </div>
          </div>

          <DashboardTip />

          <WidgetGrid
            widgets={stats}
            onReorder={(ids) => saveOrder([...ids, ...charts.map((w) => w.id)])}
          />

          <div className="mt-4 flex items-center gap-4">
            <h2 className="font-heading text-lg font-semibold">Gráficas</h2>
            <Separator className="flex-1" />
          </div>

          <WidgetGrid
            widgets={charts}
            onReorder={(ids) => saveOrder([...stats.map((w) => w.id), ...ids])}
          />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
