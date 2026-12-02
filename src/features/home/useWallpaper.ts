import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { isDailyFresh, readCachedDaily, refreshDaily, type DailyMeta } from '@/db/backgrounds'
import { db, kvGet } from '@/db/db'
import type { Prefs } from '@/db/schema'

export interface Wallpaper {
  src: string | null
  credit?: string
}

/**
 * Resolves the wallpaper for the current preferences.
 * Stale-while-revalidate: the cached image paints immediately, a fresh one is fetched in the
 * background and cross-fades in. Network failures keep whatever is cached.
 */
export function useWallpaper(prefs: Prefs, ready: boolean): Wallpaper {
  const [wallpaper, setWallpaper] = useState<Wallpaper>({ src: null })
  const meta = useLiveQuery(async () => (await kvGet<DailyMeta>('daily-bg-meta')) ?? null, [])
  const attempted = useRef(false)

  useEffect(() => {
    if (!ready) return
    let cancelled = false
    let objectUrl: string | null = null

    const show = (blob: Blob, credit?: string) => {
      if (cancelled) return
      const next = URL.createObjectURL(blob)
      const prev = objectUrl
      objectUrl = next
      setWallpaper({ src: next, credit })
      // Revoke the previous one after the cross-fade.
      if (prev) setTimeout(() => URL.revokeObjectURL(prev), 1500)
    }

    ;(async () => {
      if (prefs.backgroundMode === 'gradient') return setWallpaper({ src: null })

      if (prefs.backgroundMode === 'pinned' && prefs.pinnedBackgroundId) {
        const item = await db.backgrounds.get(prefs.pinnedBackgroundId)
        if (item?.blob) return show(item.blob, item.credit)
      }

      if (meta === undefined) return // still loading the cache record
      const cached = await readCachedDaily()
      if (cached) show(cached.blob, cached.meta.credit)
      if (cached && isDailyFresh(cached.meta, prefs)) return
      if (attempted.current && cached) return
      attempted.current = true
      try {
        const fresh = await refreshDaily(prefs) // rewrites kv -> re-triggers this effect
        if (!cached) show(fresh.blob, fresh.meta.credit)
      } catch {
        /* offline: keep the cached image / gradient */
      }
    })()

    return () => {
      cancelled = true
      if (objectUrl) {
        const u = objectUrl
        setTimeout(() => URL.revokeObjectURL(u), 1500)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    ready,
    prefs.backgroundMode,
    prefs.pinnedBackgroundId,
    prefs.backgroundProvider,
    prefs.unsplashQuery,
    prefs.unsplashKey,
    meta,
  ])

  return wallpaper
}
