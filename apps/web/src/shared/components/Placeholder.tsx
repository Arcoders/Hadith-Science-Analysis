/**
 * Empty-state primitive for pages under construction.
 * Each feature replaces this placeholder with its real content in its phase.
 */
interface PlaceholderProps {
  title: string
  phase: string
  description: string
}

export function Placeholder({ title, phase, description }: PlaceholderProps) {
  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>{title}</h2>
      <p className="muted">{description}</p>
      <p className="mini muted" style={{ marginTop: 10 }}>
        <span className="pill info">{phase}</span> — pendiente de implementación.
      </p>
    </div>
  )
}
