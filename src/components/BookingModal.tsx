/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { CivicService } from "../types";
import { createBooking } from "../lib/firebaseUtils";
import { Calendar, Clock, AlertTriangle, CheckCircle, Sparkles, X, Loader2 } from "lucide-react";

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  service: CivicService | null;
  contrastMode: "light" | "high-contrast";
  onBookingSuccess: () => void;
}

export default function BookingModal({
  isOpen,
  onClose,
  service,
  contrastMode,
  onBookingSuccess
}: BookingModalProps) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [comments, setComments] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isHighContrast = contrastMode === "high-contrast";

  if (!isOpen || !service) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !time) {
      setError("Please select both a preferred date and time slot.");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      await createBooking({
        serviceId: service.id,
        serviceName: service.name,
        date,
        time,
        comments
      });
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setDate("");
        setTime("");
        setComments("");
        onBookingSuccess();
        onClose();
      }, 3000);
    } catch (err: any) {
      console.error("Booking failed:", err);
      setError(err.message || "Failed to register appointment.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      id="booking-modal-overlay"
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 transition-all duration-300 animate-fade-in"
    >
      <div
        id="booking-modal-card"
        className={`w-full max-w-lg rounded-2xl border p-6 relative shadow-2xl transition-all duration-300 ${
          isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-white border-slate-200"
        }`}
      >
        {/* Close button */}
        <button
          id="booking-modal-close-btn"
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-lg hover:bg-slate-100/10 cursor-pointer transition-all"
        >
          <X className="w-5 h-5 text-slate-400" />
        </button>

        {success ? (
          <div className="text-center py-8 space-y-4" id="booking-success-view">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-100">
              <CheckCircle className="w-10 h-10" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-extrabold text-lg text-slate-900">Appointment Registered!</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Your appointment for <span className="font-bold text-slate-800">{service.name}</span> is confirmed and saved in our Firestore system.
              </p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl max-w-xs mx-auto text-left text-xs text-slate-600 space-y-1 border">
              <p>🗓️ <strong>Date:</strong> {date}</p>
              <p>⏰ <strong>Time Slot:</strong> {time}</p>
              <p>🏢 <strong>Office:</strong> Municipal Center Building A</p>
            </div>
            <p className="text-[10px] text-emerald-600 font-bold animate-pulse">Auto-updating database records...</p>
          </div>
        ) : (
          <div className="space-y-4" id="booking-form-view">
            <div>
              <span className="text-[9px] font-bold uppercase tracking-widest text-blue-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                Action Request Form
              </span>
              <h3 className="font-extrabold text-base tracking-tight text-slate-900 mt-1.5">
                Book Service: {service.name}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">{service.description}</p>
            </div>

            {/* Document Warning Info Panel */}
            <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-100 flex gap-2.5 text-xs text-amber-800 leading-relaxed" id="booking-warning-panel">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Required Documents Reminder</p>
                <p className="text-[11px] text-amber-700 font-semibold">
                  Ensure you bring these to your booking: {service.requirements.join(", ")}. Use the <strong>Doc Locker</strong> tab to prepare them first!
                </p>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 text-red-700 text-xs font-semibold border border-red-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" id="booking-actual-form">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5" id="booking-group-date">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    Preferred Date
                  </label>
                  <input
                    id="booking-input-date"
                    type="date"
                    required
                    min={new Date().toISOString().split("T")[0]}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border focus:outline-none focus:ring-1 focus:border-transparent bg-slate-50 border-slate-300 text-slate-800"
                  />
                </div>

                <div className="space-y-1.5" id="booking-group-time">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    Preferred Time Slot
                  </label>
                  <select
                    id="booking-select-time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border focus:outline-none focus:ring-1 focus:border-transparent bg-slate-50 border-slate-300 text-slate-800 cursor-pointer"
                  >
                    <option value="">-- Choose Slot --</option>
                    <option value="09:00 AM">09:00 AM (Morning Peak)</option>
                    <option value="10:30 AM">10:30 AM</option>
                    <option value="01:00 PM">01:00 PM</option>
                    <option value="03:30 PM">03:30 PM (Evening Peak)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5" id="booking-group-comments">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Citizen Comments or Special Needs
                </label>
                <textarea
                  id="booking-input-comments"
                  placeholder="Tell us about any specific assistance or language translator requirements you may have..."
                  value={comments}
                  rows={3}
                  onChange={(e) => setComments(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border focus:outline-none focus:ring-1 focus:border-transparent bg-slate-50 border-slate-300 text-slate-800 resize-none"
                />
              </div>

              <button
                id="booking-submit-btn"
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg text-xs font-bold text-white bg-blue-900 hover:bg-blue-800 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:bg-slate-300"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Transmitting data to server...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Confirm Booking & Write to Firestore</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
