import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts"

import {
  Card,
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
import { formatPercent, formatUsd } from "@/lib/format"

const config = {
  total: {
    label: "Ventas",
    theme: { light: "var(--primary)", dark: "var(--sidebar-primary)" },
  },
} satisfies ChartConfig

/** Barras horizontales para repartir las ventas entre categorías. */
export function BreakdownChart({
  title,
  description,
  data,
}: {
  title: string
  description: string
  data: { name: string; total: number }[]
}) {
  const sum = data.reduce((acc, row) => acc + row.total, 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={config} className="aspect-auto h-52 w-full">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 0, right: 64, bottom: 0, left: 0 }}
          >
            <XAxis type="number" hide domain={[0, "dataMax"]} />
            <YAxis
              type="category"
              dataKey="name"
              width={96}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)" }}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  formatter={(value) => (
                    <span className="flex w-full justify-between gap-4">
                      <span className="text-muted-foreground">Del total</span>
                      <span className="font-medium tabular-nums">
                        {formatPercent(Number(value) / sum)}
                      </span>
                    </span>
                  )}
                />
              }
            />
            <Bar
              dataKey="total"
              fill="var(--color-total)"
              radius={[0, 4, 4, 0]}
              barSize={20}
            >
              <LabelList
                dataKey="total"
                position="right"
                className="fill-foreground tabular-nums"
                formatter={(value) => formatUsd(Number(value))}
              />
            </Bar>
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
