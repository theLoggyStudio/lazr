import type { GameEvent } from '../world/types'

interface EventFeedProps {
  events: GameEvent[]
}

const EventFeed = ({ events }: EventFeedProps) => {
  return (
    <div className="event-feed">
      <h3>Événements</h3>
      {events.length === 0 && <div className="empty">Aucun événement actif</div>}
      {events.map((event) => (
        <div key={event.id} className={`event-card biome-${event.biome}`}>
          <div className="event-type">{event.type}</div>
          <div className="event-desc">{event.description}</div>
        </div>
      ))}
    </div>
  )
}

export default EventFeed


