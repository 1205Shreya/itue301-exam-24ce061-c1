import { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../AuthContext';
import { api } from '../api';

export default function LoginPage() {
  const [register, setRegister] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault(); setLoading(true); setMessage('');
    try {
      if (register) {
        await api('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password, phone }) });
        setRegister(false); setMessage('Registered. Log in with the same details.');
      } else {
        const data = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
        login(data); navigate(data.customer.role === 'agent' ? '/agent' : '/my-parcels');
      }
    } catch (error) { setMessage(error.message); }
    finally { setLoading(false); }
  }
  return <section className="auth-layout"><div className="auth-story"><p className="eyebrow light">DELIVERING THE EVERYDAY</p><h1>Little parcels.<br />Big possibilities.</h1>
    <p>From your first booking to the final doorstep.<br />Keep every delivery moving with SwiftParcel.</p>
    <div className="parcel-art" aria-hidden="true"><span className="orbit orbit-one" /><span className="orbit orbit-two" /><div className="parcel-box"><span className="box-tape" /><span className="box-label">SWIFT<br /><b>↗</b></span></div><span className="art-tag">YOUR NEXT DELIVERY, SIMPLIFIED</span></div>
    <div className="story-footer"><span>01 / BOOK</span><span>02 / TRACK</span><span>03 / DELIVER</span></div>
    </div><div className="auth-form-panel"><span className="section-kicker">LET’S GET STARTED</span><h2>{register ? 'Create your account' : 'Welcome back.'}</h2>
    <p className="muted">{register ? 'Your next delivery starts right here.' : 'Log in to book, track and manage your parcels.'}</p>
    <form onSubmit={submit}>
      {register && <><label>Name<input required value={name} onChange={function (e) { setName(e.target.value); }} /></label>
        <label>Phone<input type="tel" value={phone} onChange={function (e) { setPhone(e.target.value); }} /></label></>}
      <label>Email address<input type="email" autoComplete="email" placeholder="you@example.com" required value={email} onChange={function (e) { setEmail(e.target.value); }} /></label>
      <label>Password<input type="password" autoComplete={register ? 'new-password' : 'current-password'} placeholder="At least 6 characters" required minLength={6} value={password} onChange={function (e) { setPassword(e.target.value); }} /></label>
      <button className="full-width" disabled={loading}>{loading ? 'Please wait…' : register ? 'Create account ↗' : 'Log in ↗'}</button>
    </form><div className="auth-switch"><span>{register ? 'Already have an account?' : 'New to SwiftParcel?'}</span><button className="text-button" onClick={function () { setRegister(!register); setMessage(''); }}>{register ? 'Log in' : 'Create an account'}</button></div>
    {message && <p className="notice" role="status">{message}</p>}
    <p className="auth-footnote">One account. Every delivery, in one place.</p>
  </div></section>;
}
