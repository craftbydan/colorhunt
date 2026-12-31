import { useParams } from 'react-router'

export function RoomPage() {
  const { code } = useParams()

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-3 py-6">
      <h1 className="text-3xl font-bold tracking-tight text-text">Room</h1>
      {code ? <p className="font-mono text-lg font-semibold text-text">{code}</p> : null}
      <p className="text-text-muted">Coming soon.</p>
    </section>
  )
}
