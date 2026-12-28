import { Toaster as Sonner, type ToasterProps } from "sonner"

import { useTheme } from "@/components/theme-provider"

/** Avisos con color por tipo: success, error, info y warning. */
export function Toaster(props: ToasterProps) {
  const { theme } = useTheme()

  return (
    <Sonner
      theme={theme}
      position="top-center"
      richColors
      closeButton
      containerAriaLabel="Notificaciones"
      style={
        {
          "--border-radius": "var(--radius)",
          fontFamily: "var(--font-sans)",
        } as React.CSSProperties
      }
      toastOptions={{ closeButtonAriaLabel: "Cerrar aviso" }}
      {...props}
    />
  )
}
