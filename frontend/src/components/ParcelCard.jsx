const colors = { booked: '#1858b8', 'in-transit': '#995000', 'out-for-delivery': '#7934a0', delivered: '#187348', cancelled: '#59616b' };

export default function ParcelCard({ trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel }) {
  return <article className="card">
    <h2>{trackingId}</h2>
    <span className="badge" style={{ backgroundColor: colors[status] }}>{status}</span>
    {serviceType === 'express' && <strong className="express">EXPRESS</strong>}
    <p>Destination: {destinationCity}</p><p>Weight: {weightKg} kg</p>
    <p>Service: {serviceType}</p><p>Charge: ₹{charge}</p>
    {status === 'booked' && <button onClick={function () { onCancel(trackingId); }}>Cancel</button>}
  </article>;
}
