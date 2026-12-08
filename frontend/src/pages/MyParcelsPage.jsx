import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../AuthContext';
import { api } from '../api';
import ParcelCard from '../components/ParcelCard';

export default function MyParcelsPage() {
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('All');
  const [cancelling, setCancelling] = useState('');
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
    if (cancelling) return;
    setCancelling(trackingId);
    const parcel = parcels.find(function (item) { return item.trackingId === trackingId; });
    try {
      const data = await api('/parcels/' + parcel._id + '/cancel', { method: 'PATCH' }, token);
      setParcels(function (current) { return current.map(function (item) { return item._id === data.parcel._id ? data.parcel : item; }); });
      setError('');
    } catch (error) {
      if (error.status === 401) { logout(); navigate('/'); }
      else setError(error.message);
    } finally { setCancelling(''); }
  }
  const filtered = parcels.filter(function (parcel) { return filter === 'All' || parcel.status === filter; });
  const activeCount = parcels.filter(function (parcel) { return !['delivered', 'cancelled'].includes(parcel.status); }).length;
  const deliveredCount = parcels.filter(function (parcel) { return parcel.status === 'delivered'; }).length;
  return <section><div className="page-heading"><div><p className="eyebrow">EVERY JOURNEY, IN ONE PLACE</p><h1>My parcels<span className="title-dot">.</span></h1><p className="muted">From booked to delivered. Follow every step.</p></div><Link className="button-link" to="/book">+ Book a parcel</Link></div>
    <div className="stats"><div><span className="stat-icon">▧</span><div><small>TOTAL PARCELS</small><strong>{parcels.length}</strong></div></div><div><span className="stat-icon orange">↗</span><div><small>ON THE WAY</small><strong>{activeCount}</strong></div></div><div><span className="stat-icon green">✓</span><div><small>DELIVERED</small><strong>{deliveredCount}</strong></div></div></div>
    <div className="list-toolbar"><div><h2>Your deliveries</h2><p className="muted">{filtered.length} parcel{filtered.length === 1 ? '' : 's'}{filter !== 'All' ? ' · ' + filter : ''}</p></div><label>Status filter<select value={filter} onChange={function (e) { setFilter(e.target.value); }}>
    {['All', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'].map(function (status) { return <option key={status}>{status}</option>; })}
  </select></label></div>{loading && <p className="notice">Loading your parcels…</p>}{error && <p className="notice error" role="alert">{error}</p>}
    {!loading && !error && filtered.length === 0 && <div className="empty-state"><span>▧</span><h2>No parcels here yet.</h2><p>No parcels match this filter. Your next journey starts with a booking.</p><Link className="button-link" to="/book">Book a parcel ↗</Link></div>}
    <div className="grid">{filtered.map(function (parcel) { return <ParcelCard key={parcel._id} {...parcel} onCancel={cancel} cancelling={cancelling === parcel.trackingId} />; })}</div>
  </section>;
}
