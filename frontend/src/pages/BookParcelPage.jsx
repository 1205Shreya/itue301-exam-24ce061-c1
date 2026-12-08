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
  return <section><h1>Book a parcel</h1>{loading ? <p>Loading hubs…</p> :
    <form onSubmit={submit}>
      <label>Origin hub<select required value={originHubId} onChange={function (e) { setOriginHubId(e.target.value); }}><option value="">Choose a hub</option>
        {hubs.map(function (hub) { return <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>{hub.name} — {hub.city}{!hub.isOperational ? ' (closed)' : ''}</option>; })}
      </select></label>
      <label>Destination city<input required value={destinationCity} onChange={function (e) { setDestinationCity(e.target.value); }} /></label>
      <label>Weight (kg)<input type="number" min="0.1" max="30" step="0.1" required value={weightKg} onChange={function (e) { setWeightKg(e.target.value); }} /></label>
      <label>Service<select value={serviceType} onChange={function (e) { setServiceType(e.target.value); }}><option value="standard">Standard</option><option value="express">Express</option></select></label>
      <p className="estimate">Estimated charge: ₹{estimate}</p><button disabled={saving}>{saving ? 'Booking…' : 'Book parcel'}</button>
    </form>}<p role="status">{message}</p></section>;
}
