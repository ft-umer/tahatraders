"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import axios from "axios";
import { toast } from "sonner";

interface AuthContextType {
    user: any;
    token: string | null;
    userId: string | null;  // 👈 add this
    login: (email: string, password: string) => Promise<void>;
    logout: () => void;
    loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<any>(null);
    const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
    const [loading, setLoading] = useState(false);

    const [userId, setUserId] = useState<string | null>(localStorage.getItem("userId"));

    useEffect(() => {
        if (token) {
            axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
            fetchUser();
        }
    }, [token]);

    const fetchUser = async () => {
        try {
            setLoading(true);
            const res = await axios.get("https://tahatradersbackend.vercel.app/api/auth/me");
            setUser(res.data);
            setUserId(res.data._id);

            localStorage.setItem("userId", res.data._id);  // 👈 also save here
        } catch (err) {
            console.error(err);
            logout();
        } finally {
            setLoading(false);
        }
    };

    const login = async (email: string, password: string) => {
        try {
            setLoading(true);
            const res = await axios.post("https://tahatradersbackend.vercel.app/api/auth/login", { email, password });

            localStorage.setItem("token", res.data.token);
            localStorage.setItem("userId", res.data.user._id);   // 👈 VERY IMPORTANT
            setToken(res.data.token);
            setUser(res.data.user);
            setUserId(res.data.user._id);


            toast.success("Login successful!");
        } catch (err: any) {
            console.error(err);
            toast.error(err.response?.data?.message || "Login failed");
        } finally {
            setLoading(false);
        }
    };

    const logout = () => {
        localStorage.removeItem("token");
        setToken(null);
        setUser(null);
        delete axios.defaults.headers.common["Authorization"];
    };



    return (
        <AuthContext.Provider value={{ user, token,userId, login, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be used within AuthProvider");
    return context;
};
