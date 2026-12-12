import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { jwtDecode } from "jwt-decode";
import axios from "axios";
import { router } from "expo-router";
import { Alert } from "react-native";

type User = {
  accessToken: string;
  role: string;
  fullName: string;
  email: string;
  id: string;
};

type AuthContextType = {
  user: User | null;
  isAuthenticated: boolean;
  login: (data: User) => Promise<void>;
  logout: () => Promise<void>;
  loading: boolean;
};

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      const stored = await AsyncStorage.getItem("customerData");

      if (!stored) {
        setLoading(false);
        return;
      }

      try {
        const parsed = JSON.parse(stored);
        const decoded: any = jwtDecode(parsed.accessToken);

        const expired = Date.now() >= decoded.exp * 1000;
        if (expired) {
          await AsyncStorage.removeItem("customerData");
          setUser(null);
        } else {
          setUser(parsed);
        }
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  const login = async (data: User) => {
    await AsyncStorage.setItem("customerData", JSON.stringify(data));
    setUser(data);
  };

  const logout = async () => {
    await AsyncStorage.removeItem("customerData");
    setUser(null);
  };

  // Login sessions expire on the server after 30 days. When a signed-in call
  // comes back 401, the session is over: sign out and go to the login screen.
  // Login and sign-up requests are skipped because a 401 there means wrong
  // credentials, which those screens report themselves.
  useEffect(() => {
    let handling = false;
    const id = axios.interceptors.response.use(undefined, async (error) => {
      const status = error?.response?.status;
      const url: string = error?.config?.url ?? "";
      const auth = String(error?.config?.headers?.Authorization ?? "");
      const sentToken = auth.startsWith("Bearer ") && auth.length > 7;
      if (status === 401 && sentToken && !url.includes("/auth/") && !handling) {
        handling = true;
        await AsyncStorage.removeItem("customerData");
        setUser(null);
        Alert.alert("Session expired", "Please log in again to continue.");
        router.replace("/login");
        setTimeout(() => {
          handling = false;
        }, 2000);
      }
      return Promise.reject(error);
    });
    return () => axios.interceptors.response.eject(id);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        login,
        logout,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};
