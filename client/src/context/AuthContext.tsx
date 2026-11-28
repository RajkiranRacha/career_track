import * as React from "react";
import { api, getErrorMessage } from "@/lib/api";
import type { User } from "@/lib/types";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(() => {
    const raw = localStorage.getItem("careertrack_user");
    return raw ? (JSON.parse(raw) as User) : null;
  });
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    const token = localStorage.getItem("careertrack_token");
    if (!token) {
      setIsLoading(false);
      return;
    }
    api
      .get("/auth/me")
      .then((res) => {
        setUser(res.data.user);
        localStorage.setItem("careertrack_user", JSON.stringify(res.data.user));
      })
      .catch(() => {
        localStorage.removeItem("careertrack_token");
        localStorage.removeItem("careertrack_user");
        setUser(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const persistSession = (token: string, u: User) => {
    localStorage.setItem("careertrack_token", token);
    localStorage.setItem("careertrack_user", JSON.stringify(u));
    setUser(u);
  };

  const login = async (email: string, password: string) => {
    try {
      const res = await api.post("/auth/login", { email, password });
      persistSession(res.data.token, res.data.user);
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  };

  const register = async (name: string, email: string, password: string) => {
    try {
      const res = await api.post("/auth/register", { name, email, password });
      persistSession(res.data.token, res.data.user);
    } catch (error) {
      throw new Error(getErrorMessage(error));
    }
  };

  const logout = () => {
    localStorage.removeItem("careertrack_token");
    localStorage.removeItem("careertrack_user");
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>{children}</AuthContext.Provider>;
}
