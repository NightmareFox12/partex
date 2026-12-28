import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { LOW_STOCK } from "@/lib/demo-data"

export function LowStockTable() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Repuestos por reponer</CardTitle>
        <CardDescription>Existencia actual bajo el mínimo</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>Repuesto</TableHead>
              <TableHead>Sucursal</TableHead>
              <TableHead>Ubicación</TableHead>
              <TableHead className="text-end">Existencia</TableHead>
              <TableHead className="text-end">Mínimo</TableHead>
              <TableHead>Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {LOW_STOCK.map((part) => (
              <TableRow key={part.sku}>
                <TableCell className="text-muted-foreground">
                  {part.sku}
                </TableCell>
                <TableCell className="font-medium">{part.name}</TableCell>
                <TableCell>{part.branch}</TableCell>
                <TableCell>{part.location}</TableCell>
                <TableCell className="text-end tabular-nums">
                  {part.stock}
                </TableCell>
                <TableCell className="text-end tabular-nums">
                  {part.minimum}
                </TableCell>
                <TableCell>
                  <Badge variant={part.stock ? "secondary" : "destructive"}>
                    {part.stock ? "Bajo" : "Agotado"}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
