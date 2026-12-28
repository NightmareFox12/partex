import { cn } from "cn"
import {
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from "react"
import { toast } from "sonner"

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
import { FieldGroup } from "@/components/ui/field"
import { ApiError } from "@/lib/api"
import type { FieldErrors } from "@/lib/form"

/**
 * Diálogo con formulario. Los errores que la API asocia a un campo se muestran
 * en ese campo (el id del input debe ser el nombre del campo); el resto, en un
 * aviso.
 */
export function FormDialog({
  trigger,
  title,
  description,
  validate,
  onSubmit,
  success,
  size = "default",
  children,
}: {
  trigger: ReactElement
  title: string
  description: string
  validate: (data: FormData) => FieldErrors
  onSubmit: (data: FormData) => Promise<unknown>
  success: string
  size?: "default" | "lg"
  children: (errors: FieldErrors) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [pending, setPending] = useState(false)
  const form = useRef<HTMLFormElement>(null)

  function showErrors(next: FieldErrors) {
    setErrors(next)
    const [first] = Object.keys(next)
    if (first) {
      form.current?.querySelector<HTMLElement>(`#${CSS.escape(first)}`)?.focus()
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const data = new FormData(event.currentTarget)
    const invalid = validate(data)
    showErrors(invalid)
    if (Object.keys(invalid).length > 0) return

    setPending(true)
    try {
      await onSubmit(data)
      setOpen(false)
      toast.success(success)
    } catch (error) {
      if (error instanceof ApiError && error.field) {
        showErrors({ [error.field]: error.message })
      } else {
        toast.error("No se pudo guardar", {
          description: (error as Error).message,
        })
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // Mientras guarda no se cierra: se perdería el error, si lo hay.
        if (pending) return
        setErrors({})
        setOpen(next)
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent
        className={cn(
          "max-h-[calc(100svh-2rem)] overflow-y-auto",
          size === "lg" && "sm:max-w-2xl"
        )}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form
          ref={form}
          noValidate
          onSubmit={handleSubmit}
          className="flex flex-col gap-6"
        >
          <FieldGroup className="gap-5">{children(errors)}</FieldGroup>
          <DialogFooter>
            <DialogClose
              render={
                <Button type="button" variant="outline" disabled={pending} />
              }
            >
              Cancelar
            </DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? "Guardando…" : "Guardar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
