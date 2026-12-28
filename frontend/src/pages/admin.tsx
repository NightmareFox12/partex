import { useState } from "react"

import { AccountMenu } from "@/components/admin/account-menu"
import { AppSidebar } from "@/components/admin/app-sidebar"
import { BreakdownChart } from "@/components/admin/breakdown-chart"
import { LowStockTable } from "@/components/admin/low-stock-table"
import { SalesChart } from "@/components/admin/sales-chart"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { getSummary, LOW_STOCK, type Period } from "@/lib/demo-data"
import { formatPercent, formatUsd } from "@/lib/format"

const PERIODS: Period[] = [7, 30]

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
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat
              label="Ventas"
              value={formatUsd(summary.sales)}
              detail={`${formatPercent(Math.abs(summary.change))} ${direction} que los ${period} días previos`}
            />
            <Stat
              label="Utilidad bruta"
              value={formatUsd(summary.profit)}
              detail={`${formatPercent(summary.margin)} de margen`}
            />
            <Stat
              label="Ventas cobradas"
              value={summary.tickets.toLocaleString("es-VE")}
              detail={`${formatUsd(summary.averageTicket)} por venta en promedio`}
            />
            <Stat
              label="Por reponer"
              value={String(LOW_STOCK.length)}
              detail={`${LOW_STOCK.filter((p) => p.stock === 0).length} agotado hoy`}
            />
          </div>

          <SalesChart days={summary.days} />

          <div className="grid gap-4 lg:grid-cols-2">
            <BreakdownChart
              title="Ventas por sucursal"
              description={`Últimos ${period} días, en USD`}
              data={summary.byBranch}
            />
            <BreakdownChart
              title="Ventas por método de pago"
              description={`Últimos ${period} días, en USD`}
              data={summary.byPayment}
            />
          </div>

          <LowStockTable />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
