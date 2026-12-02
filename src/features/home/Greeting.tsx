import { useNow } from '@/features/home/Clock'

const greeting = (hour: number) => (hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening')

/** Top-left hello, shown once the user has told us their name. */
export function Greeting({ name }: { name: string }) {
  const now = useNow(60_000)
  if (!name) return null
  return (
    <div className="text-on-wallpaper pointer-events-none flex h-10 items-center text-title font-medium tracking-tight select-none">
      {greeting(now.getHours())}, {name}
    </div>
  )
}
