import { useState } from "react"
import {
  IconGripVertical,
  IconHelp,
  IconInfoCircle,
  IconRestore,
} from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

const TIP_KEY = "partex.dashboard-tip-seen"

/** Aviso de primera vez; al cerrarlo no vuelve a salir en este navegador. */
export function DashboardTip() {
  const [visible, setVisible] = useState(() => !localStorage.getItem(TIP_KEY))
  if (!visible) return null

  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4 text-sm"
    >
      <IconInfoCircle className="size-5 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1 basis-48">
        <span className="font-medium">Ordena el panel a tu gusto.</span>{" "}
        <span className="text-muted-foreground">
          Arrastra cualquier tarjeta o gráfica desde los seis puntos{" "}
          <IconGripVertical className="inline size-4" aria-hidden="true" /> de
          su esquina.
        </span>
      </p>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          localStorage.setItem(TIP_KEY, "1")
          setVisible(false)
        }}
      >
        Entendido
      </Button>
    </div>
  )
}

export function DashboardHelp({ onReset }: { onReset: () => void }) {
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Ayuda del panel"
            title="Ayuda del panel"
          />
        }
      >
        <IconHelp />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cómo ordenar tu panel</DialogTitle>
          <DialogDescription>
            Las tarjetas del resumen se ordenan entre ellas, y las gráficas
            entre ellas.
          </DialogDescription>
        </DialogHeader>
        <ol className="flex list-decimal flex-col gap-2 ps-5">
          <li>
            Mantén presionados los seis puntos{" "}
            <IconGripVertical className="inline size-4" aria-hidden="true" /> en
            la esquina de una tarjeta o gráfica.
          </li>
          <li>
            Arrástrala hasta el lugar de otra de su misma sección, que se
            marcará con un borde.
          </li>
          <li>Suéltala. El orden queda guardado en este navegador.</li>
        </ol>
        <p className="text-muted-foreground">
          Con teclado: enfoca los seis puntos, pulsa Espacio, muévete con las
          flechas y pulsa Espacio para soltar. Escape cancela.
        </p>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />} onClick={onReset}>
            <IconRestore data-icon="inline-start" />
            Restablecer orden
          </DialogClose>
          <DialogClose render={<Button />}>Entendido</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
