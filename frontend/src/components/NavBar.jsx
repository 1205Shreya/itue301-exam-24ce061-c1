import { useContext } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AuthContext } from '../AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  function signOut() { logout(); navigate('/'); }
  return <header className="site-header"><nav><Link className="brand" to="/"><span className="logo-icon">S</span>SwiftParcel<span className="brand-dot">.</span></Link>
    <div className="nav-links">{token && role === 'customer' && <><NavLink to="/my-parcels">My parcels</NavLink><NavLink to="/book">Book a parcel</NavLink></>}
      {token && role === 'agent' && <NavLink to="/agent">Agent panel</NavLink>}</div>
    {token ? <div className="nav-account"><span className="avatar">{customer.name.slice(0, 1).toUpperCase()}</span><span className="account-name">{customer.name}<small>{role}</small></span>
      <button className="logout" onClick={signOut}>Log out ↗</button></div> : <span className="nav-note">A better way to send.</span>}
  </nav></header>;
}
