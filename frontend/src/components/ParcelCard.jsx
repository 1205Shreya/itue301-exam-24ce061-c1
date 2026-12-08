const colors = { booked: '#1858b8', 'in-transit': '#995000', 'out-for-delivery': '#7934a0', delivered: '#187348', cancelled: '#59616b' };

export default function ParcelCard({ trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel, cancelling = false }) {
  return <article className="card">
    <div className="card-top"><span className="parcel-symbol" aria-hidden="true">▧</span><span className="badge" style={{ backgroundColor: colors[status] }}>{status}</span></div>
    <p className="card-label">TRACKING ID</p><h2 className="tracking-id">{trackingId}</h2>
    <div className="card-destination"><span className="muted">Delivering to</span><h3>{destinationCity} <span>↗</span></h3></div>
    <div className="parcel-details"><div><small>WEIGHT</small><strong>{weightKg} kg</strong></div><div><small>SERVICE</small><strong>{serviceType}</strong></div><div><small>CHARGE</small><strong>₹{charge}</strong></div></div>
    <div className="card-bottom">{serviceType === 'express' ? <strong className="express">↗ EXPRESS</strong> : <span className="muted">Standard delivery</span>}
    {status === 'booked' && <button className="cancel-button" disabled={cancelling} onClick={function () { onCancel(trackingId); }}>{cancelling ? 'Cancelling…' : 'Cancel'}</button>}</div>
  </article>;
}
