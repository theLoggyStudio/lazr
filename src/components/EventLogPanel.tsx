export interface EventLogEntry {
  id: string
  timestamp: number
  message: string
  biome?: string
  kind?: 'harvest' | 'build' | 'faune' | 'info'
}

interface EventLogPanelProps {
  events: EventLogEntry[]
}

const formatTime = (timestamp: number) => {
  const date = new Date(timestamp)
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

const EventLogPanel = ({ events }: EventLogPanelProps) => (
  <div className="event-log-panel">
    <h3>Journal</h3>
    {events.length === 0 ? (
      <div className="empty">Aucune action pour le moment.</div>
    ) : (
      <ul>
        {events
          .slice(-12)
          .reverse()
          .map((event) => (
            <li key={event.id} className={event.kind ? `kind-${event.kind}` : undefined}>
              <span className="time">{formatTime(event.timestamp)}</span>
              <span className="message">{event.message}</span>
              {event.biome && <span className="biome">{event.biome}</span>}
            </li>
          ))}
      </ul>
    )}
  </div>
)

export default EventLogPanel


