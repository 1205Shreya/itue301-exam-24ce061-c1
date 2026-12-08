const baseUrl = import.meta.env.VITE_API_URL;

export async function api(path, options = {}, token = '') {
  if (!baseUrl) throw new Error('Set VITE_API_URL in frontend/.env and restart Vite');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch(baseUrl + path, { ...options, headers });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.message || 'Request failed');
    error.status = response.status;
    throw error;
  }
  return data;
}
