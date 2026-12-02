import { AnimatePresence, motion } from 'motion/react'
import type { Wallpaper as WallpaperState } from './useWallpaper'

/** Calm default when there is no photo (gradient mode, first run, offline). */
const AURORA = [
  'radial-gradient(60% 50% at 20% 10%, rgba(88, 86, 214, 0.55), transparent 70%)',
  'radial-gradient(50% 60% at 85% 20%, rgba(10, 132, 255, 0.45), transparent 70%)',
  'radial-gradient(55% 55% at 60% 95%, rgba(255, 55, 95, 0.35), transparent 70%)',
  'linear-gradient(160deg, #14141c, #0b0b10)',
].join(',')

export function Wallpaper({ wallpaper, dim }: { wallpaper: WallpaperState; dim: number }) {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-[#0b0b0f]" aria-hidden>
      <div className="absolute inset-0" style={{ background: AURORA }} />
      <AnimatePresence initial={false}>
        {wallpaper.src && (
          <motion.img
            key={wallpaper.src}
            src={wallpaper.src}
            alt=""
            decoding="async"
            className="absolute inset-0 size-full object-cover"
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: [0.32, 0.72, 0, 1] }}
          />
        )}
      </AnimatePresence>
      {/* Readability: flat dim + soft top/bottom vignette. */}
      <div className="absolute inset-0 bg-black" style={{ opacity: dim / 100 }} />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.28),transparent_28%,transparent_62%,rgba(0,0,0,0.45))]" />
    </div>
  )
}
