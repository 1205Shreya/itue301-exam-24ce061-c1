import { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  function signOut() { logout(); navigate('/'); }
  return <nav><Link className="brand" to="/">SwiftParcel</Link>
    {token ? <><span>{customer.name}</span>
      {role === 'customer' && <><Link to="/book">Book parcel</Link><Link to="/my-parcels">My parcels</Link></>}
      {role === 'agent' && <Link to="/agent">Agent panel</Link>}
      <button onClick={signOut}>Log out</button></> : <Link to="/">Log in</Link>}
  </nav>;
}
