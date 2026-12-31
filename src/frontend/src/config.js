// The API with indexes listens on 5001. Set VITE_API_URL to use the other server on 5000.
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
