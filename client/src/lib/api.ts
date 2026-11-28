import axios from "axios";

export const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("careertrack_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("careertrack_token");
      localStorage.removeItem("careertrack_user");
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message ?? error.message ?? "Something went wrong";
  }
  if (error instanceof Error) return error.message;
  return "Something went wrong";
}

// Resume files are protected (owner-only), so they must be fetched with the
// Authorization header via axios rather than linked to directly — a bare
// <a href> or new-tab URL can't carry that header, and we avoid putting the
// JWT in a query string (which would leak into history/logs/referrers).
export async function openResumeFile(resumeId: string, download: boolean, downloadName?: string) {
  const response = await api.get(`/resumes/${resumeId}/file`, {
    params: { download },
    responseType: "blob",
  });
  const blobUrl = URL.createObjectURL(response.data);

  if (download) {
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = downloadName ?? "resume";
    document.body.appendChild(link);
    link.click();
    link.remove();
  } else {
    window.open(blobUrl, "_blank", "noopener,noreferrer");
  }

  setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
}
