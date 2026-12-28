import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts"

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
import { formatUsd } from "@/lib/format"

const config = {
  average: { label: "Promedio", color: "var(--chart-3)" },
} satisfies ChartConfig

const tick = { fill: "var(--muted-foreground)" }

export function WeekdayChart({
  data,
  description,
}: {
  data: { day: string; average: number }[]
  description: string
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Promedio por día de la semana</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={config} className="aspect-auto h-64 w-full">
          <BarChart data={data} margin={{ top: 20, right: 0, left: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="day"
              interval={0}
              tickLine={false}
              axisLine={false}
              tick={tick}
              tickMargin={8}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={tick}
              width={60}
              tickCount={4}
              tickFormatter={formatUsd}
              className="max-sm:hidden"
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  formatter={(value) => (
                    <span className="flex w-full justify-between gap-4">
                      <span className="text-muted-foreground">Promedio</span>
                      <span className="font-medium tabular-nums">
                        {formatUsd(Number(value))}
                      </span>
                    </span>
                  )}
                />
              }
            />
            <Bar
              dataKey="average"
              fill="var(--color-average)"
              radius={[4, 4, 0, 0]}
              maxBarSize={56}
            >
              <LabelList
                dataKey="average"
                position="top"
                className="fill-foreground tabular-nums max-sm:hidden"
                formatter={(value) => formatUsd(Number(value))}
              />
            </Bar>
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
