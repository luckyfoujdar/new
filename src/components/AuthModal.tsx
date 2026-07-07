/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { auth } from "../lib/firebase";
import { saveUserProfile } from "../lib/firebaseUtils";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider
} from "firebase/auth";
import { ShieldCheck, Mail, Lock, User, Sparkles, X, Loader2 } from "lucide-react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: any) => void;
  contrastMode: "light" | "high-contrast";
}

export default function AuthModal({ isOpen, onClose, onSuccess, contrastMode }: AuthModalProps) {
  const [activeTab, setActiveTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isHighContrast = contrastMode === "high-contrast";

  if (!isOpen) return null;

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (activeTab === "signup") {
        if (!fullName.trim()) {
          throw new Error("Full legal name is required for civic registration.");
        }
        // Sign up user
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        // Create user profile document in Firestore
        await saveUserProfile(credential.user.uid, email, fullName.trim());
        onSuccess(credential.user);
      } else {
        // Sign in user
        const credential = await signInWithEmailAndPassword(auth, email, password);
        onSuccess(credential.user);
      }
      onClose();
    } catch (err: any) {
      console.error("Auth action failed:", err);
      let errMsg = err.message || "An error occurred during authentication.";
      if (err.code === "auth/email-already-in-use") {
        errMsg = "This email address is already registered.";
      } else if (err.code === "auth/wrong-password" || err.code === "auth/user-not-found") {
        errMsg = "Invalid email or password. Please verify and try again.";
      } else if (err.code === "auth/invalid-credential") {
        errMsg = "Invalid sign-in credentials.";
      } else if (err.code === "auth/weak-password") {
        errMsg = "Password must be at least 6 characters long.";
      }
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const credential = await signInWithPopup(auth, provider);
      // Create user profile document in Firestore with displayName as fallback
      const displayName = credential.user.displayName || "Registered Citizen";
      await saveUserProfile(credential.user.uid, credential.user.email || "", displayName);
      onSuccess(credential.user);
      onClose();
    } catch (err: any) {
      console.error("Google Sign-In failed:", err);
      if (err.code !== "auth/popup-closed-by-user") {
        setError(err.message || "Google Authentication failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      id="auth-modal-overlay"
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 transition-all duration-300 animate-fade-in"
    >
      <div
        id="auth-modal-card"
        className={`w-full max-w-md rounded-2xl border p-6 relative shadow-2xl transition-all duration-300 ${
          isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-white border-slate-200"
        }`}
      >
        {/* Close Button */}
        <button
          id="auth-modal-close-btn"
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-lg hover:bg-slate-100/10 cursor-pointer transition-all"
        >
          <X className="w-5 h-5 text-slate-400" />
        </button>

        {/* Modal Branding Header */}
        <div className="flex flex-col items-center text-center space-y-2 mb-6" id="auth-header">
          <div className="p-3 rounded-full bg-blue-900/10 text-blue-900 border border-blue-900/20">
            <ShieldCheck className="w-7 h-7 text-blue-900" />
          </div>
          <div>
            <h3 className="font-extrabold text-base tracking-tight flex items-center justify-center gap-1">
              Secure Civic Identity
              <Sparkles className="w-4 h-4 text-amber-500 fill-amber-500" />
            </h3>
            <p className="text-xs text-slate-400">
              Access digital appointments & legal checklists securely.
            </p>
          </div>
        </div>

        {/* Tab Selection */}
        <div
          id="auth-tabs"
          className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl mb-5"
        >
          <button
            id="auth-tab-signin"
            onClick={() => {
              setActiveTab("signin");
              setError(null);
            }}
            className={`py-2 text-xs font-bold rounded-lg cursor-pointer transition-all ${
              activeTab === "signin"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Citizen Sign In
          </button>
          <button
            id="auth-tab-signup"
            onClick={() => {
              setActiveTab("signup");
              setError(null);
            }}
            className={`py-2 text-xs font-bold rounded-lg cursor-pointer transition-all ${
              activeTab === "signup"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            New Registration
          </button>
        </div>

        {/* Error Alert Box */}
        {error && (
          <div
            id="auth-error-alert"
            className="p-3 rounded-lg bg-red-50 text-red-700 text-xs font-semibold mb-4 border border-red-200"
          >
            {error}
          </div>
        )}

        {/* Auth form */}
        <form onSubmit={handleEmailAuth} className="space-y-4" id="auth-email-form">
          {activeTab === "signup" && (
            <div className="space-y-1.5" id="auth-group-fullname">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Full Legal Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="auth-input-fullname"
                  type="text"
                  required
                  placeholder="John Doe"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 text-xs rounded-lg border focus:outline-none focus:ring-1 focus:border-transparent bg-slate-50 border-slate-300 text-slate-800"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5" id="auth-group-email">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                id="auth-input-email"
                type="email"
                required
                placeholder="citizen@city.gov"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 text-xs rounded-lg border focus:outline-none focus:ring-1 focus:border-transparent bg-slate-50 border-slate-300 text-slate-800"
              />
            </div>
          </div>

          <div className="space-y-1.5" id="auth-group-password">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Secret Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                id="auth-input-password"
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 text-xs rounded-lg border focus:outline-none focus:ring-1 focus:border-transparent bg-slate-50 border-slate-300 text-slate-800"
              />
            </div>
          </div>

          <button
            id="auth-submit-btn"
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg text-xs font-bold text-white bg-blue-900 hover:bg-blue-800 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:bg-slate-300 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <span>{activeTab === "signin" ? "Sign In to Hub" : "Complete Civic Registration"}</span>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="relative my-6" id="auth-divider">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-widest">
            <span className="bg-white px-2 text-slate-400">Or Continue With</span>
          </div>
        </div>

        {/* Google Sign-in */}
        <button
          id="auth-google-btn"
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full py-2.5 rounded-lg text-xs font-bold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.9h6.6c-.28 1.5-.1.1.9 2.5-1.11 2.3-3.23 3.9-5.71 3.9-3.4 0-6.17-2.77-6.17-6.17S8.4 4.23 11.8 4.23c1.5 0 2.86.51 3.93 1.5l2.9-2.9C16.88 1.23 14.5 0 11.8 0 5.28 0 0 5.28 0 11.8S5.28 23.6 11.8 23.6c6.8 0 12.2-4.9 12.2-11.8.005-.18-.01-.35-.055-.53z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>
      </div>
    </div>
  );
}
