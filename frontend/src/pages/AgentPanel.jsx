import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../AuthContext';
import { api } from '../api';

export default function AgentPanel() {
  const { token, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [trackingId, setTrackingId] = useState('');
  const [status, setStatus] = useState('in-transit');
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');

  function showError(error) {
    if (error.status === 401) { logout(); navigate('/'); }
    else setMessage(error.message);
  }
  useEffect(function () {
    async function load() {
      try { const data = await api('/hubs'); setHubs(data.hubs); }
      catch (error) { showError(error); }
      finally { setLoading(false); }
    }
    load();
  }, []);

  async function updateStatus(event) {
    event.preventDefault(); setBusy('status'); setMessage('');
    try {
      const data = await api('/parcels/' + encodeURIComponent(trackingId.trim()) + '/status', { method: 'PATCH', body: JSON.stringify({ status }) }, token);
      setMessage(data.parcel.trackingId + ' is now ' + data.parcel.status + '.');
    } catch (error) { showError(error); }
    finally { setBusy(''); }
  }
  async function toggleHub(id) {
    if (busy) return;
    setBusy(id); setMessage('');
    try {
      const data = await api('/hubs/' + id, { method: 'PATCH' }, token);
      setHubs(function (current) { return current.map(function (hub) { return hub._id === id ? data.hub : hub; }); });
      setMessage(data.hub.name + ' is now ' + (data.hub.isOperational ? 'operational.' : 'closed.'));
    } catch (error) { showError(error); }
    finally { setBusy(''); }
  }
  return <section><div className="page-heading"><div><p className="eyebrow">DELIVERY OPERATIONS</p><h1>Agent panel<span className="title-dot">.</span></h1><p className="muted">Keep parcels moving and your hubs ready.</p></div><span className="page-number">AGENT WORKSPACE</span></div>
    {message && <p className="notice" role="status">{message}</p>}
    <div className="agent-layout"><div className="surface"><div className="surface-heading"><span className="step-number">01</span><div><h2>Update a delivery</h2><p>Move a parcel to its next stage.</p></div></div>
      <form onSubmit={updateStatus}><label>Tracking ID<input required placeholder="Enter the parcel tracking ID" value={trackingId} onChange={function (e) { setTrackingId(e.target.value); }} /></label>
        <label>Next status<select value={status} onChange={function (e) { setStatus(e.target.value); }}><option value="in-transit">In transit</option><option value="out-for-delivery">Out for delivery</option><option value="delivered">Delivered</option></select></label>
        <button className="full-width" disabled={!!busy}>{busy === 'status' ? 'Updating…' : 'Update status ↗'}</button></form>
      <p className="flow-note">booked → in-transit → out-for-delivery → delivered<br />Move one step at a time. Delivered and cancelled parcels cannot advance.</p>
    </div><div className="surface"><div className="surface-heading"><span className="step-number">02</span><div><h2>Hub availability</h2><p>Choose which hubs accept bookings.</p></div></div>
      {loading && <p className="muted">Loading hubs…</p>}{hubs.map(function (hub) { return <div className="hub-row" key={hub._id}><div><strong>{hub.name}</strong><small>{hub.city} · {hub.pincode}</small></div><button className={'hub-toggle' + (hub.isOperational ? '' : ' closed')} disabled={!!busy} onClick={function () { toggleHub(hub._id); }}>{busy === hub._id ? 'Updating…' : hub.isOperational ? 'Open · Close hub' : 'Closed · Open hub'}</button></div>; })}
    </div></div></section>;
}
