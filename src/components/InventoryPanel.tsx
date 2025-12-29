interface InventoryPanelProps {
  inventory: Record<string, number>
}

const InventoryPanel = ({ inventory }: InventoryPanelProps) => {
  const entries = Object.entries(inventory).filter(([, amount]) => amount > 0)
  return (
    <div className="inventory-panel">
      <h3>Inventaire</h3>
      {entries.length === 0 ? (
        <div className="empty">Inventaire vide</div>
      ) : (
        <ul>
          {entries.map(([item, amount]) => (
            <li key={item}>
              <span className="item">{item}</span>
              <span className="amount">×{amount}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default InventoryPanel


