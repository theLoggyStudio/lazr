interface CorruptionIndicatorProps {
  corruptionLevel: number
  needsLight: boolean
}

const CorruptionIndicator = ({ corruptionLevel, needsLight }: CorruptionIndicatorProps) => {
  const percent = Math.round(corruptionLevel * 100)
  return (
    <div className="corruption-indicator">
      <div className="header">
        <span>Corruption</span>
        {needsLight && <span className="badge">Lumière requise</span>}
      </div>
      <div className="bar">
        <div className="fill" style={{ width: `${percent}%` }} />
      </div>
      <div className="footer">{percent}%</div>
    </div>
  )
}

export default CorruptionIndicator


