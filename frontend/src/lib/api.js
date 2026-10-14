import axios from "axios";
import useSWR, { mutate } from "swr";

export const api = axios.create({ baseURL: `${process.env.REACT_APP_BACKEND_URL}/api`, withCredentials: true });

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };
api.interceptors.response.use((r) => r, (e) => {
  if (e.response?.status === 401 && !e.config.url.includes("/auth/")) onUnauthorized();
  return Promise.reject(e);
});

const fetcher = (url) => api.get(url).then((r) => r.data);
export const useData = (url) => useSWR(url, fetcher, { revalidateOnFocus: false, keepPreviousData: true });
export const refreshAll = () => mutate(() => true);

export const errMsg = (e) => {
  const d = e?.response?.data?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((x) => x?.msg).join(" ");
  return e?.message || "Something went wrong";
};

export const crud = {
  create: (c, body) => api.post(`/c/${c}`, body).then((r) => r.data),
  update: (c, id, body) => api.put(`/c/${c}/${id}`, body).then((r) => r.data),
  remove: (c, id) => api.delete(`/c/${c}/${id}`).then((r) => r.data),
};
export const patchSolution = (id, body) => api.put(`/solutions/${id}`, body).then((r) => r.data);

export function usePortfolio() {
  const sols = useData("/solutions");
  const kpis = useData("/c/kpis");
  const links = useData("/c/solution_kpis");
  const deps = useData("/c/deployments");
  const cfg = useData("/config");
  const sum = useData("/analytics/summary");
  return {
    solutions: sols.data || [], kpis: kpis.data || [], links: links.data || [], deployments: deps.data || [],
    config: cfg.data || {}, summary: sum.data, loading: !sols.data || !sum.data || !cfg.data,
  };
}
