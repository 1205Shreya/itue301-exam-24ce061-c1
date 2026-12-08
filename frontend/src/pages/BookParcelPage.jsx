import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../AuthContext';
import { api } from '../api';

export default function BookParcelPage() {
  const [hubs, setHubs] = useState([]);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const { token, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const estimate = Math.round((50 + 20 * Number(weightKg)) * (serviceType === 'express' ? 1.5 : 1));

  useEffect(function () {
    async function load() {
      try { const data = await api('/hubs'); setHubs(data.hubs); }
      catch (error) { setMessage(error.message); }
      finally { setLoading(false); }
    }
    load();
  }, []);

  async function submit(event) {
    event.preventDefault(); setSaving(true); setMessage('');
    try {
      const data = await api('/parcels', { method: 'POST', body: JSON.stringify({ originHubId, destinationCity, weightKg: Number(weightKg), serviceType }) }, token);
      setMessage('Booked! Tracking ID: ' + data.parcel.trackingId);
    } catch (error) {
      if (error.status === 401) { logout(); navigate('/'); }
      else setMessage(error.message);
    } finally { setSaving(false); }
  }
  const chosenHub = hubs.find(function (hub) { return hub._id === originHubId; });
  return <section><div className="page-heading"><div><p className="eyebrow">SEND SOMETHING GOOD</p><h1>Book a parcel<span className="title-dot">.</span></h1><p className="muted">A few details. A new journey. We’ll take it from here.</p></div><span className="page-number">01 / BOOKING</span></div>
    <div className="booking-layout"><div className="surface booking-form"><div className="surface-heading"><span className="step-number">01</span><div><h2>Delivery details</h2><p>Tell us where your parcel is headed.</p></div></div>{loading ? <p className="notice">Loading hubs…</p> :
    <form onSubmit={submit}>
      <label>Origin hub<select required value={originHubId} onChange={function (e) { setOriginHubId(e.target.value); }}><option value="">Choose a hub</option>
        {hubs.map(function (hub) { return <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>{hub.name} — {hub.city}{!hub.isOperational ? ' (closed)' : ''}</option>; })}
      </select></label>
      <label>Destination city<input required placeholder="Where are we delivering?" value={destinationCity} onChange={function (e) { setDestinationCity(e.target.value); }} /></label>
      <div className="form-row"><label>Weight (kg)<input type="number" min="0.1" max="30" step="0.1" required value={weightKg} onChange={function (e) { setWeightKg(e.target.value); }} /></label>
      <label>Service<select value={serviceType} onChange={function (e) { setServiceType(e.target.value); }}><option value="standard">Standard</option><option value="express">Express</option></select></label>
      </div><p className="field-hint">Parcels from 0.1 kg to 30 kg are accepted.</p><button className="full-width" disabled={saving}>{saving ? 'Booking…' : 'Confirm booking ↗'}</button>
    </form>}{message && <p className="notice" role="status">{message}</p>}</div>
    <aside className="booking-summary"><p className="eyebrow light">YOUR DELIVERY, AT A GLANCE</p><h2>Ready for takeoff.</h2><div className="route-preview"><span className="route-dot" /><div><small>FROM</small><strong>{chosenHub ? chosenHub.city : 'Choose an origin hub'}</strong></div><span className="route-line" /><span className="route-dot destination" /><div><small>TO</small><strong>{destinationCity || 'Your destination'}</strong></div></div><div className="summary-details"><span>Service</span><strong>{serviceType === 'express' ? 'Express' : 'Standard'}</strong><span>Parcel weight</span><strong>{weightKg || '0'} kg</strong></div><div className="estimate"><span>Estimated charge</span><strong>₹{estimate}</strong></div><p className="summary-note">₹50 base + ₹20 per kg{serviceType === 'express' ? ' · Express × 1.5' : ''}<br />Calculated again when you book.</p></aside></div></section>;
}
