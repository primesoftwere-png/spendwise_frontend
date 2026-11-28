import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api" });

let activeRequests = 0;
const loadingListeners = new Set();

const notifyListeners = () => {
  const isLoading = activeRequests > 0;
  loadingListeners.forEach(listener => {
    try {
      listener(isLoading);
    } catch (e) {
      console.error(e);
    }
  });
};

export const subscribeLoading = listener => {
  loadingListeners.add(listener);
  listener(activeRequests > 0);
  return () => {
    loadingListeners.delete(listener);
  };
};

api.interceptors.request.use(
  config => {
    activeRequests++;
    notifyListeners();
    const token = localStorage.getItem("spendwise_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  error => {
    activeRequests = Math.max(0, activeRequests - 1);
    notifyListeners();
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  r => {
    activeRequests = Math.max(0, activeRequests - 1);
    notifyListeners();
    return r;
  },
  error => {
    activeRequests = Math.max(0, activeRequests - 1);
    notifyListeners();
    if (error.response?.status === 401) {
      localStorage.removeItem("spendwise_token");
      localStorage.removeItem("spendwise_user");
    }
    return Promise.reject(error);
  }
);

export const money = n => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(n || 0));
export const today = () => new Date().toISOString().slice(0, 10);
export default api;

