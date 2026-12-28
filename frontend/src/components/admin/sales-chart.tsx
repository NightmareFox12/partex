import { useState } from "react"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { DaySales } from "@/lib/demo-data"
import { formatUsd } from "@/lib/format"

const config = {
  total: {
    label: "Ventas",
    theme: { light: "var(--primary)", dark: "var(--sidebar-primary)" },
  },
} satisfies ChartConfig

export function SalesChart({ days }: { days: DaySales[] }) {
  const [asTable, setAsTable] = useState(false)
  const data = days.map((day) => ({
    label: format(day.date, "d MMM", { locale: es }),
    total: day.total,
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ventas por día</CardTitle>
        <CardDescription>Todas las sucursales, en USD</CardDescription>
        <CardAction>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setAsTable(!asTable)}
          >
            {asTable ? "Ver gráfica" : "Ver tabla"}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {asTable ? (
          <div className="h-72 overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Día</TableHead>
                  <TableHead className="text-end">Ventas</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((row) => (
                  <TableRow key={row.label}>
                    <TableCell>{row.label}</TableCell>
                    <TableCell className="text-end tabular-nums">
                      {formatUsd(row.total)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <ChartContainer config={config} className="aspect-auto h-72 w-full">
            <AreaChart data={data} margin={{ top: 8, right: 12, left: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tick={{ fill: "var(--muted-foreground)" }}
                tickMargin={8}
                minTickGap={32}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fill: "var(--muted-foreground)" }}
                width={60}
                tickCount={4}
                tickFormatter={formatUsd}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value) => (
                      <span className="flex w-full justify-between gap-4">
                        <span className="text-muted-foreground">Ventas</span>
                        <span className="font-medium tabular-nums">
                          {formatUsd(Number(value))}
                        </span>
                      </span>
                    )}
                  />
                }
              />
              <Area
                dataKey="total"
                type="linear"
                stroke="var(--color-total)"
                strokeWidth={2}
                fill="var(--color-total)"
                fillOpacity={0.12}
                activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }}
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
