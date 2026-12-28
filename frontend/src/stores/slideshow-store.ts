import { create } from "zustand"
import { persist } from "zustand/middleware"

type SlideshowState = {
  index: number
  playing: boolean
  next: (total: number) => void
  togglePlaying: () => void
}

/** Foto actual y pausa del login; se conservan al recargar. */
export const useSlideshowStore = create<SlideshowState>()(
  persist(
    (set) => ({
      index: 0,
      // Quien pide menos movimiento en su sistema empieza con la foto fija.
      playing: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      next: (total) => set((state) => ({ index: (state.index + 1) % total })),
      togglePlaying: () => set((state) => ({ playing: !state.playing })),
    }),
    {
      name: "partex.login-slideshow",
      partialize: ({ index, playing }) => ({ index, playing }),
    }
  )
)
