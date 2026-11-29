export default function MetricCards({ items }) {
  return (
    <div className="admin-metrics">
      {items.map(({ label, value, note, icon: Icon, tone = "purple" }) => (
        <article className="admin-metric" key={label}>
          <span className={`admin-metric-icon ${tone}`}><Icon size={20} /></span>
          <div className="admin-metric-copy">
            <small>{label}</small>
            <strong>{value}</strong>
            <span>{note}</span>
          </div>
        </article>
      ))}
    </div>
  );
}
