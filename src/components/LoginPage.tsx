"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/contexts/authContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { Eye, EyeOff } from "lucide-react";

const LoginPage = () => {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "forgot" | "reset">("login");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get("token");
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  // Fetch store info including logo
  const fetchStore = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("https://tahatradersbackend.vercel.app/api/store", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data?.logo) setLogoUrl(res.data.logo);
    } catch (err) {
      console.error("Failed to fetch store logo", err);
    }
  };

  useEffect(() => {
    fetchStore();
    const interval = setInterval(fetchStore, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (resetToken) setMode("reset");
  }, [resetToken]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await login(email, password);
    navigate("/");
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post(
        "https://tahatradersbackend.vercel.app/api/auth/forgot-password",
        { email }
      );
      toast.success("Password reset link sent to your email");
      setMode("login");
    } catch {
      toast.error("Failed to send reset link");
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    try {
      await axios.post("https://tahatradersbackend.vercel.app/api/auth/reset-password", {
        token: resetToken,
        password: newPassword,
      });
      toast.success("Password reset successful, please login");
      setMode("login");
      navigate("/login");
    } catch {
      toast.error("Failed to reset password");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-full max-w-md bg-card p-8 rounded-lg shadow-md">
        {/* Logo */}
        {logoUrl && (
          <div className="flex justify-center mb-6">
            <img src={logoUrl} alt="Store Logo" className="h-16 object-contain" />
          </div>
        )}

        <h1 className="text-2xl font-bold mb-6 text-center">
          {mode === "login" ? "Login" : mode === "forgot" ? "Forgot Password" : "Reset Password"}
        </h1>

        {mode === "login" && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <Label>Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <Label>Password</Label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Logging in..." : "Login"}
              </Button>
            </div>
            <p className="text-sm text-primary mt-2 cursor-pointer text-center" onClick={() => setMode("forgot")}>
              Forgot Password?
            </p>
          </form>
        )}

        {mode === "forgot" && (
          <form onSubmit={handleForgot} className="space-y-4">
            <div>
              <Label>Enter your email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full">
              Send Reset Link
            </Button>
            <p className="text-sm text-primary mt-2 cursor-pointer text-center" onClick={() => setMode("login")}>
              Back to Login
            </p>
          </form>
        )}

        {mode === "reset" && (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <Label>New Password</Label>
              <div className="relative">
                <Input
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                >
                  {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <div>
              <Label>Confirm Password</Label>
              <div className="relative">
                <Input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <Button type="submit" className="w-full">
              Reset Password
            </Button>
          </form>
        )}
      </div>
    </div>
  );
};

export default LoginPage;
