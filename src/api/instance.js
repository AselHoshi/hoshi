import axios from "axios";

export const instance = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "https://anilibria.top/api/v1",
});

export const searchReleases = async (query) => {
  const { data } = await instance.get("/app/search/releases", {
    params: { query },
  });
  return Array.isArray(data) ? data : data?.data ?? data?.releases ?? [];
};

export const getCatalogPage = async ({ query = "", page = 1, limit = 50 } = {}) => {
  const params = { page, limit };
  if (query.trim()) params["f[search]"] = query.trim();
  const { data } = await instance.get("/anime/catalog/releases", { params });
  return {
    releases: Array.isArray(data) ? data : data?.data ?? [],
    pagination: data?.meta?.pagination ?? null,
  };
};

export const getRelease = async (id) => {
  const { data } = await instance.get(`/anime/releases/${id}`);
  return data;
};
