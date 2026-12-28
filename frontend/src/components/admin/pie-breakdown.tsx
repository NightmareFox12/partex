import { Pie, PieChart } from "recharts"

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
} from "@/components/ui/chart"
import { formatPercent, formatUsd } from "@/lib/format"

// Con pocas porciones se saltan tonos para que contrasten más entre sí.
const COLORS = {
  few: ["var(--chart-1)", "var(--chart-3)", "var(--chart-5)"],
  many: [1, 2, 3, 4, 5].map((n) => `var(--chart-${n})`),
}

/** Dona o pastel, para un máximo de 5 porciones (los tonos del theme). */
export function PieBreakdown({
  title,
  description,
  data,
  variant,
}: {
  title: string
  description: string
  data: { name: string; total: number }[]
  variant: "donut" | "pie"
}) {
  const sum = data.reduce((acc, row) => acc + row.total, 0)
  const colors = data.length <= 3 ? COLORS.few : COLORS.many
  const slices = data.map((row, i) => ({ ...row, fill: colors[i] }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex-row flex-wrap items-center justify-center gap-6">
        <div className="relative size-52 shrink-0">
          {variant === "donut" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-muted-foreground">Total</span>
              <span className="font-heading text-xl font-semibold">
                {formatUsd(sum)}
              </span>
            </div>
          )}
          <ChartContainer config={{}} className="aspect-square size-full">
            <PieChart>
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    hideLabel
                    formatter={(value, name) => (
                      <span className="flex w-full justify-between gap-4">
                        <span className="text-muted-foreground">{name}</span>
                        <span className="font-medium tabular-nums">
                          {formatUsd(Number(value))}
                        </span>
                      </span>
                    )}
                  />
                }
              />
              <Pie
                data={slices}
                dataKey="total"
                nameKey="name"
                innerRadius={variant === "donut" ? "68%" : 0}
                outerRadius="100%"
                startAngle={90}
                endAngle={-270}
                stroke="var(--card)"
                strokeWidth={2}
              />
            </PieChart>
          </ChartContainer>
        </div>
        <ul className="flex min-w-0 flex-1 basis-52 flex-col gap-2">
          {slices.map((slice) => (
            <li key={slice.name} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-[2px]"
                style={{ backgroundColor: slice.fill }}
              />
              <span className="flex-1">{slice.name}</span>
              <span className="tabular-nums">{formatUsd(slice.total)}</span>
              <span className="w-10 text-end text-muted-foreground tabular-nums">
                {formatPercent(slice.total / sum, 0)}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
