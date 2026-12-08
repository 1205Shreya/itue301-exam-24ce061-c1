import React, { createContext, useState, useEffect } from "react";

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [token, setToken] = useState('');
  const [role, setRole] = useState('');

  function login(data) {
    setCustomer(data.customer);
    setToken(data.token);
    setRole(data.customer.role);
  }
  function logout() {
    setCustomer(null);
    setToken('');
    setRole('');
  }
  return <AuthContext.Provider value={{ customer, token, role, login, logout }}>{children}</AuthContext.Provider>;
}
