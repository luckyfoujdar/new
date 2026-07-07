/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { CivicIssue, CivicService, ChatMessage } from "./types";
import AccessibilityControls from "./components/AccessibilityControls";
import ServicesHub from "./components/ServicesHub";
import IssuesFeed from "./components/IssuesFeed";
import DocumentLocker from "./components/DocumentLocker";
import TransparencyStats from "./components/TransparencyStats";
import AiCompanion from "./components/AiCompanion";
import AuthModal from "./components/AuthModal";
import BookingModal from "./components/BookingModal";
import AdminPortal from "./components/AdminPortal";
import ServiceFeedbackComponent from "./components/ServiceFeedback";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "./lib/firebase";
import { getUserProfile, getUserBookings } from "./lib/firebaseUtils";
import { Building2, AlertCircle, FileText, BarChart3, Bot, Sparkles, Phone, ShieldAlert, HeartHandshake, User, LogOut, LogIn, ShieldCheck, MessageSquare } from "lucide-react";

export default function App() {
  // Accessibility States
  const [contrastMode, setContrastMode] = useState<"light" | "high-contrast">("light");
  const [fontSize, setFontSize] = useState<"normal" | "large" | "xlarge">("normal");
  const [language, setLanguage] = useState<string>("en");

  // Core Data States
  const [services, setServices] = useState<CivicService[]>([]);
  const [issues, setIssues] = useState<CivicIssue[]>([]);
  const [activeTab, setActiveTab] = useState<"services" | "issues" | "locker" | "stats" | "feedback" | "admin">("services");

  // Document Locker active states
  const [activeServiceId, setActiveServiceId] = useState<string>("");
  const [documentChecklist, setDocumentChecklist] = useState<any>(null);

  // Auth & Booking States
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [bookings, setBookings] = useState<any[]>([]);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [bookingService, setBookingService] = useState<CivicService | null>(null);

  // Chat/Companion States
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const [issueSubmitting, setIssueSubmitting] = useState<boolean>(false);

  // Load Initial Data
  const loadInitialData = async () => {
    try {
      const srvRes = await fetch("/api/services");
      const srvData = await srvRes.json();
      setServices(srvData);
      if (srvData.length > 0 && !activeServiceId) {
        setActiveServiceId(srvData[0].id);
      }

      const issRes = await fetch("/api/issues");
      const issData = await issRes.json();
      setIssues(issData);
    } catch (e) {
      console.error("Error loading initial municipal data:", e);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // Firebase Auth State Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        try {
          const profile = await getUserProfile(user.uid);
          setUserProfile(profile);
          const userBookings = await getUserBookings();
          setBookings(userBookings || []);
          
          if (user.email !== "luckyfoujdarr@gmail.com" && activeTab === "admin") {
            setActiveTab("services");
          }
        } catch (err) {
          console.error("Failed to load user records from Firestore:", err);
        }
      } else {
        setUserProfile(null);
        setBookings([]);
        if (activeTab === "admin") {
          setActiveTab("services");
        }
      }
    });
    return () => unsubscribe();
  }, [activeTab]);

  const handleBookingSuccess = async () => {
    if (currentUser) {
      try {
        const userBookings = await getUserBookings();
        setBookings(userBookings || []);
      } catch (err) {
        console.error("Failed to refresh bookings:", err);
      }
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("Sign out failed:", e);
    }
  };

  const handleApplyOnline = (service: CivicService) => {
    setBookingService(service);
    if (!currentUser) {
      setIsAuthOpen(true);
    } else {
      setIsBookingOpen(true);
    }
  };

  const handleAuthSuccess = async (user: any) => {
    setCurrentUser(user);
    try {
      const profile = await getUserProfile(user.uid);
      setUserProfile(profile);
      const userBookings = await getUserBookings();
      setBookings(userBookings || []);
      
      if (bookingService) {
        setIsBookingOpen(true);
      }
    } catch (err) {
      console.error("Auth sync failed:", err);
    }
  };

  // Sync state helpers

  // 1. Submit a reported issue and fetch automatically triaged values
  const handleReportIssue = async (data: {
    title: string;
    description: string;
    location: string;
    category: string;
    photoUrl: string;
  }) => {
    setIssueSubmitting(true);
    try {
      const res = await fetch("/api/issues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      const newIssue = await res.json();
      setIssues((prev) => [newIssue, ...prev]);

      // Inform AI companion that the citizen filed a report, so the AI can acknowledge
      const triggerMessage: ChatMessage = {
        id: "sys-" + Date.now(),
        role: "user",
        text: `I just filed a public report about: "${data.title}" at "${data.location}". Category is "${data.category}". Could you explain how the city typically handles this and what I should track?`,
        timestamp: new Date().toISOString()
      };
      setChatMessages((prev) => [...prev, triggerMessage]);
      await runCompanionResponse([...chatMessages, triggerMessage]);
    } catch (e) {
      console.error("Filing issue failed:", e);
    } finally {
      setIssueSubmitting(false);
    }
  };

  // 2. Upvote an issue
  const handleUpvoteIssue = async (id: string) => {
    try {
      const res = await fetch(`/api/issues/${id}/upvote`, { method: "POST" });
      const updated = await res.json();
      setIssues((prev) => prev.map((item) => (item.id === id ? updated : item)));
    } catch (e) {
      console.error("Upvoting issue failed:", e);
    }
  };

  // 3. Add comment to an issue
  const handleAddComment = async (id: string, text: string) => {
    try {
      const res = await fetch(`/api/issues/${id}/comment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ author: "Guest Citizen", text, isOfficial: false })
      });
      const updated = await res.json();
      setIssues((prev) => prev.map((item) => (item.id === id ? updated : item)));
    } catch (e) {
      console.error("Adding comment failed:", e);
    }
  };

  // 4. Send Message to AI companion
  const handleSendMessage = async (text: string) => {
    const userMsg: ChatMessage = {
      id: "usr-" + Date.now(),
      role: "user",
      text,
      timestamp: new Date().toISOString()
    };
    const updatedMessages = [...chatMessages, userMsg];
    setChatMessages(updatedMessages);
    await runCompanionResponse(updatedMessages);
  };

  // 5. Query server side Gemini and handle results
  const runCompanionResponse = async (messages: ChatMessage[]) => {
    setChatLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: messages.map((m) => ({ role: m.role, text: m.text })),
          selectedServiceId: activeServiceId
        })
      });

      const data = await res.json();

      const assistantMsg: ChatMessage = {
        id: "ast-" + Date.now(),
        role: "model",
        text: data.reply,
        timestamp: new Date().toISOString(),
        recommendedServices: data.recommendedServices,
        suggestedChecklist: data.suggestedChecklist
      };

      setChatMessages((prev) => [...prev, assistantMsg]);
    } catch (e) {
      console.error("AI companion chat error:", e);
    } finally {
      setChatLoading(false);
    }
  };

  // Sync trigger: Ask AI Companion about a specific service
  const handleAskCompanion = async (serviceName: string) => {
    const text = `How do I apply for the ${serviceName}? What are the precise guidelines and document requirements?`;
    await handleSendMessage(text);
  };

  // Sync trigger: Send service from hub to document locker
  const handleSendToLocker = (service: CivicService) => {
    setActiveServiceId(service.id);
    // Force re-initialization of checklist
    const initialItems = service.requirements.map((req) => ({
      name: req,
      required: true,
      status: "pending" as const,
      note: "",
      attachmentName: ""
    }));
    setDocumentChecklist({
      serviceId: service.id,
      items: initialItems
    });
    setActiveTab("locker");
  };

  // Sync trigger: Sync Recommended service from Companion widget
  const handleSyncServiceToLocker = (serviceId: string) => {
    const srv = services.find((s) => s.id === serviceId);
    if (srv) {
      handleSendToLocker(srv);
    }
  };

  // Sync trigger: Sync AI generated checklist into the Locker
  const handleSyncChecklistToLocker = (suggestedChecklist: any) => {
    setDocumentChecklist({
      serviceId: activeServiceId, // attach to current active service
      items: suggestedChecklist.items.map((it: any) => ({
        name: it.name,
        required: it.required,
        status: it.status,
        note: "Suggested by AI companion",
        attachmentName: ""
      }))
    });
    setActiveTab("locker");
  };

  const isHighContrast = contrastMode === "high-contrast";

  // Dynamic Font Size Class mapping
  const getFontSizeClass = () => {
    if (fontSize === "large") return "text-lg";
    if (fontSize === "xlarge") return "text-xl";
    return "text-sm";
  };

  return (
    <div
      id="app-container"
      className={`min-h-screen flex flex-col font-sans transition-all duration-300 ${
        isHighContrast ? "bg-black text-yellow-400" : "bg-slate-50 text-slate-800"
      }`}
    >
      {/* Official Gov Hub Banner */}
      <div
        id="gov-masthead"
        className={`px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 border-b shrink-0 ${
          isHighContrast
            ? "border-yellow-400 bg-neutral-900 text-yellow-400"
            : "bg-blue-950 text-slate-300 border-blue-900"
        }`}
      >
        <span className="w-2 h-2 rounded-full bg-yellow-400" />
        <span>Official Government Services & Civic Engagement Portal</span>
      </div>

      {/* Main Core Header */}
      <header
        id="main-app-header"
        className={`px-6 py-4 border-b flex flex-col sm:flex-row justify-between items-center gap-4 shrink-0 ${
          isHighContrast ? "border-yellow-400 bg-black" : "bg-white border-slate-200/60"
        }`}
      >
        {/* Brand title */}
        <div className="flex items-center gap-3" id="brand-group">
          <div className="p-2.5 rounded-xl bg-blue-900 text-white shadow-xs shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900 flex items-center gap-1.5">
              CIVIC CONNECT
              <Sparkles className="w-4 h-4 text-amber-500 fill-amber-500" />
            </h1>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
              Digital Municipal Office
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 flex-wrap" id="header-actions">
          {/* Emergency/Help contacts row */}
          <div className="hidden lg:flex items-center gap-5 text-[11px] text-slate-500 mr-2" id="header-hotlines">
            <div className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-blue-900" />
              <span>City Hotline: <strong>311</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
              <span>Emergency: <strong>911</strong></span>
            </div>
          </div>

          {/* User Auth Action Trigger */}
          <div id="auth-header-trigger" className="flex items-center gap-2">
            {currentUser ? (
              <div className="flex items-center gap-2.5" id="user-logged-in-profile">
                <div className="hidden sm:flex flex-col text-right">
                  <span className="text-[11px] font-extrabold text-slate-800 leading-none">
                    {userProfile?.fullName || currentUser.displayName || "Citizen"}
                  </span>
                  <span className="text-[9px] text-slate-400 font-mono">
                    {currentUser.email}
                  </span>
                </div>
                <div className="p-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-900">
                  <User className="w-4 h-4" />
                </div>
                <button
                  id="header-logout-btn"
                  onClick={handleSignOut}
                  className="px-3 py-1.5 rounded-lg text-[10px] font-bold border hover:bg-red-50 text-red-600 cursor-pointer transition-all flex items-center gap-1 border-slate-200 bg-white"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Log Out</span>
                </button>
              </div>
            ) : (
              <button
                id="header-login-btn"
                onClick={() => {
                  setBookingService(null);
                  setIsAuthOpen(true);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-1.5 ${
                  isHighContrast
                    ? "bg-yellow-400 text-black font-extrabold hover:bg-yellow-300"
                    : "bg-blue-900 hover:bg-blue-800 text-white shadow-xs"
                }`}
              >
                <LogIn className="w-4 h-4" />
                <span>Register / Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Interactive Grid Layout */}
      <main className="grow grid grid-cols-1 xl:grid-cols-12 gap-6 p-6 max-w-7xl mx-auto w-full overflow-hidden" id="main-grid">
        {/* Left Column: Interactive Tab Panels (Takes 7 Cols out of 12 on large viewports) */}
        <section className="xl:col-span-7 flex flex-col space-y-6 overflow-hidden h-full" id="interactive-panel-column">
          {/* Accessibility Widgets Box */}
          <AccessibilityControls
            contrastMode={contrastMode}
            setContrastMode={setContrastMode}
            fontSize={fontSize}
            setFontSize={setFontSize}
            language={language}
            setLanguage={setLanguage}
          />

          {/* Core Tab Navigations */}
          <div
            id="tab-navigation-bar"
            className={`p-1 rounded-xl border flex flex-wrap gap-1 ${
              isHighContrast ? "bg-black border-yellow-400" : "bg-slate-200/60 border-slate-200"
            }`}
          >
            <button
              id="tab-btn-services"
              onClick={() => setActiveTab("services")}
              className={`flex-1 min-w-[100px] py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
                activeTab === "services"
                  ? isHighContrast
                    ? "bg-yellow-400 text-black font-extrabold"
                    : "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Services Directory</span>
            </button>

            <button
              id="tab-btn-issues"
              onClick={() => setActiveTab("issues")}
              className={`flex-1 min-w-[100px] py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
                activeTab === "issues"
                  ? isHighContrast
                    ? "bg-yellow-400 text-black font-extrabold"
                    : "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
              }`}
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Report Issues</span>
            </button>

            <button
              id="tab-btn-locker"
              onClick={() => setActiveTab("locker")}
              className={`flex-1 min-w-[100px] py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
                activeTab === "locker"
                  ? isHighContrast
                    ? "bg-yellow-400 text-black font-extrabold"
                    : "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Doc Locker</span>
            </button>

            <button
              id="tab-btn-stats"
              onClick={() => setActiveTab("stats")}
              className={`flex-1 min-w-[100px] py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
                activeTab === "stats"
                  ? isHighContrast
                    ? "bg-yellow-400 text-black font-extrabold"
                    : "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Transparency Live</span>
            </button>

            <button
              id="tab-btn-feedback"
              onClick={() => setActiveTab("feedback")}
              className={`flex-1 min-w-[100px] py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
                activeTab === "feedback"
                  ? isHighContrast
                    ? "bg-yellow-400 text-black font-extrabold"
                    : "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Service Feedback</span>
            </button>

            {currentUser?.email === "luckyfoujdarr@gmail.com" && (
              <button
                id="tab-btn-admin"
                onClick={() => setActiveTab("admin")}
                className={`flex-1 min-w-[100px] py-2 px-3 rounded-lg text-xs font-bold cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === "admin"
                    ? isHighContrast
                      ? "bg-yellow-400 text-black font-extrabold"
                      : "bg-blue-900 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                <span>Admin Portal</span>
              </button>
            )}
          </div>

          {/* Active Tab Panel viewport */}
          <div
            id="active-panel-viewport"
            className={`grow overflow-y-auto max-h-[calc(100vh-270px)] pr-1.5 ${getFontSizeClass()}`}
          >
            {activeTab === "services" && (
              <ServicesHub
                services={services}
                onAskCompanion={handleAskCompanion}
                onSendToLocker={handleSendToLocker}
                onApplyOnline={handleApplyOnline}
                contrastMode={contrastMode}
              />
            )}

            {activeTab === "issues" && (
              <IssuesFeed
                issues={issues}
                onSubmitIssue={handleReportIssue}
                onUpvoteIssue={handleUpvoteIssue}
                onAddComment={handleAddComment}
                contrastMode={contrastMode}
                submitting={issueSubmitting}
              />
            )}

            {activeTab === "locker" && (
              <DocumentLocker
                services={services}
                activeServiceId={activeServiceId}
                setActiveServiceId={setActiveServiceId}
                documentChecklist={documentChecklist}
                setDocumentChecklist={setDocumentChecklist}
                contrastMode={contrastMode}
                currentUserBookings={bookings}
              />
            )}

            {activeTab === "stats" && (
              <TransparencyStats
                contrastMode={contrastMode}
              />
            )}

            {activeTab === "feedback" && (
              <ServiceFeedbackComponent
                services={services}
                contrastMode={contrastMode}
              />
            )}

            {activeTab === "admin" && currentUser?.email === "luckyfoujdarr@gmail.com" && (
              <AdminPortal
                services={services}
                contrastMode={contrastMode}
                onBookingSuccess={handleBookingSuccess}
              />
            )}
          </div>
        </section>

        {/* Right Column: AI Assistant (Takes 5 Cols out of 12) */}
        <section className="xl:col-span-5 h-[calc(100vh-140px)] xl:h-auto min-h-[480px] xl:sticky xl:top-6" id="ai-assistant-column">
          <AiCompanion
            messages={chatMessages}
            onSendMessage={handleSendMessage}
            loading={chatLoading}
            services={services}
            onSyncServiceToLocker={handleSyncServiceToLocker}
            onSyncChecklistToLocker={handleSyncChecklistToLocker}
            contrastMode={contrastMode}
          />
        </section>
      </main>

      {/* Footer copyright */}
      <footer
        id="app-footer"
        className={`mt-auto px-6 py-4 text-center text-[10px] border-t shrink-0 ${
          isHighContrast
            ? "border-yellow-400 bg-black text-yellow-400"
            : "bg-white border-slate-100 text-slate-400"
        }`}
      >
        <p>© 2026 Municipal Digital Services Commission. All data stored securely client-side and backed in container storage. Powered by Gemini Generative AI.</p>
      </footer>

      {/* Auth Modal overlay */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={handleAuthSuccess}
        contrastMode={contrastMode}
      />

      {/* Booking Modal overlay */}
      <BookingModal
        isOpen={isBookingOpen}
        onClose={() => {
          setIsBookingOpen(false);
          setBookingService(null);
        }}
        service={bookingService}
        onBookingSuccess={handleBookingSuccess}
        contrastMode={contrastMode}
      />
    </div>
  );
}
