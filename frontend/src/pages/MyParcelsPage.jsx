import { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../AuthContext';
import { api } from '../api';
import ParcelCard from '../components/ParcelCard';

export default function MyParcelsPage() {
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('All');
  const { token, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(function () {
    let active = true;
    async function load() {
      setLoading(true); setError('');
      try { const data = await api('/parcels/my', {}, token); if (active) setParcels(data.parcels); }
      catch (error) {
        if (!active) return;
        if (error.status === 401) { logout(); navigate('/'); }
        else setError('Unable to load your parcels. Please try again.');
      } finally { if (active) setLoading(false); }
    }
    load();
    return function () { active = false; };
  }, [token]);

  async function cancel(trackingId) {
    const parcel = parcels.find(function (item) { return item.trackingId === trackingId; });
    try {
      const data = await api('/parcels/' + parcel._id + '/cancel', { method: 'PATCH' }, token);
      setParcels(function (current) { return current.map(function (item) { return item._id === data.parcel._id ? data.parcel : item; }); });
      setError('');
    } catch (error) {
      if (error.status === 401) { logout(); navigate('/'); }
      else setError(error.message);
    }
  }
  const filtered = parcels.filter(function (parcel) { return filter === 'All' || parcel.status === filter; });
  return <section><h1>My parcels</h1><label>Status filter<select value={filter} onChange={function (e) { setFilter(e.target.value); }}>
    {['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'].map(function (status) { return <option key={status}>{status}</option>; })}
  </select></label>{loading && <p>Loading your parcels…</p>}<p role="alert">{error}</p>
    {!loading && !error && filtered.length === 0 && <p>No parcels match this filter.</p>}
    <div className="grid">{filtered.map(function (parcel) { return <ParcelCard key={parcel._id} {...parcel} onCancel={cancel} />; })}</div>
  </section>;
}
