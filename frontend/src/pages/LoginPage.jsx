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
  return <section><p className="eyebrow">COURIER BOOKING & TRACKING</p><h1>{register ? 'Create your account' : 'Welcome to SwiftParcel'}</h1>
    <p>Book a delivery and follow your parcel from hub to doorstep.</p>
    <form onSubmit={submit}>
      {register && <><label>Name<input required value={name} onChange={function (e) { setName(e.target.value); }} /></label>
        <label>Phone<input type="tel" value={phone} onChange={function (e) { setPhone(e.target.value); }} /></label></>}
      <label>Email<input type="email" required value={email} onChange={function (e) { setEmail(e.target.value); }} /></label>
      <label>Password<input type="password" required minLength={6} value={password} onChange={function (e) { setPassword(e.target.value); }} /></label>
      <button disabled={loading}>{loading ? 'Please wait…' : register ? 'Register' : 'Log in'}</button>
    </form><button className="secondary" onClick={function () { setRegister(!register); setMessage(''); }}>{register ? 'Back to login' : 'Create an account'}</button>
    <p role="status">{message}</p>
  </section>;
}
