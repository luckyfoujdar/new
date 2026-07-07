/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { CivicService } from "../types";
import {
  getAllBookings,
  getAllUsers,
  updateBookingAdmin,
  deleteBookingAdmin,
  createBookingAsAdmin
} from "../lib/firebaseUtils";
import {
  Calendar,
  Clock,
  Check,
  X,
  Users,
  Plus,
  Trash2,
  Edit2,
  AlertCircle,
  Loader2,
  Sparkles,
  Filter,
  Search,
  CheckCircle,
  FileText,
  UserPlus
} from "lucide-react";

interface AdminPortalProps {
  services: CivicService[];
  contrastMode: "light" | "high-contrast";
  onBookingSuccess: () => void;
}

export default function AdminPortal({ services, contrastMode, onBookingSuccess }: AdminPortalProps) {
  const isHighContrast = contrastMode === "high-contrast";

  const [bookings, setBookings] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");

  // Create Booking State
  const [isCreating, setIsCreating] = useState(false);
  const [newBookingUserId, setNewBookingUserId] = useState("");
  const [newBookingServiceId, setNewBookingServiceId] = useState("");
  const [newBookingDate, setNewBookingDate] = useState("");
  const [newBookingTime, setNewBookingTime] = useState("");
  const [newBookingComments, setNewBookingComments] = useState("");
  const [newBookingStatus, setNewBookingStatus] = useState<"pending" | "confirmed" | "completed">("confirmed");
  const [submittingCreate, setSubmittingCreate] = useState(false);

  // Edit Booking State
  const [editingBooking, setEditingBooking] = useState<any | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editComments, setEditComments] = useState("");
  const [editStatus, setEditStatus] = useState<"pending" | "confirmed" | "completed">("pending");
  const [submittingEdit, setSubmittingEdit] = useState(false);

  // Fetch all data
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const allBookings = await getAllBookings();
      const allUsers = await getAllUsers();
      setBookings(allBookings || []);
      setUsers(allUsers || []);
    } catch (err: any) {
      console.error("Failed to load admin data:", err);
      setError("Failed to load registrations or users. Please check your admin privileges.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Quick success helper
  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  // Status updates
  const handleStatusChange = async (bookingId: string, status: "pending" | "confirmed" | "completed") => {
    setError(null);
    try {
      const b = bookings.find((item) => item.bookingId === bookingId);
      if (!b) return;

      await updateBookingAdmin(bookingId, {
        date: b.date,
        time: b.time,
        comments: b.comments || "",
        status
      });

      showSuccess(`Booking ${bookingId} status updated to '${status}'.`);
      await loadData();
      onBookingSuccess();
    } catch (err: any) {
      console.error("Status update failed:", err);
      setError("Failed to update booking status.");
    }
  };

  // Edit booking details submission
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;
    setError(null);
    setSubmittingEdit(true);

    try {
      await updateBookingAdmin(editingBooking.bookingId, {
        date: editDate,
        time: editTime,
        comments: editComments,
        status: editStatus
      });

      showSuccess(`Booking details updated successfully.`);
      setEditingBooking(null);
      await loadData();
      onBookingSuccess();
    } catch (err: any) {
      console.error("Save edit failed:", err);
      setError("Failed to update booking details.");
    } finally {
      setSubmittingEdit(false);
    }
  };

  // Delete booking
  const handleDeleteBooking = async (bookingId: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this civic booking?")) return;
    setError(null);

    try {
      await deleteBookingAdmin(bookingId);
      showSuccess(`Booking ${bookingId} has been deleted.`);
      await loadData();
      onBookingSuccess();
    } catch (err: any) {
      console.error("Delete failed:", err);
      setError("Failed to delete booking.");
    }
  };

  // Create booking submission
  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBookingUserId || !newBookingServiceId || !newBookingDate || !newBookingTime) {
      setError("All fields are required to register a booking.");
      return;
    }
    setError(null);
    setSubmittingCreate(true);

    const selectedService = services.find((s) => s.id === newBookingServiceId);
    if (!selectedService) {
      setError("Invalid civic service selected.");
      setSubmittingCreate(false);
      return;
    }

    try {
      await createBookingAsAdmin({
        userId: newBookingUserId,
        serviceId: newBookingServiceId,
        serviceName: selectedService.name,
        date: newBookingDate,
        time: newBookingTime,
        comments: newBookingComments,
        status: newBookingStatus
      });

      showSuccess(`Successfully registered civic booking for citizen.`);
      setIsCreating(false);
      // Reset form
      setNewBookingUserId("");
      setNewBookingServiceId("");
      setNewBookingDate("");
      setNewBookingTime("");
      setNewBookingComments("");
      setNewBookingStatus("confirmed");

      await loadData();
      onBookingSuccess();
    } catch (err: any) {
      console.error("Create booking failed:", err);
      setError("Failed to create booking.");
    } finally {
      setSubmittingCreate(false);
    }
  };

  // Helper to find a user profile's name/email by uid
  const getUserDisplayInfo = (uid: string) => {
    const user = users.find((u) => u.uid === uid);
    if (user) {
      return {
        name: user.fullName,
        email: user.email
      };
    }
    return {
      name: "Unknown Citizen",
      email: "N/A"
    };
  };

  // Filtered bookings
  const filteredBookings = bookings.filter((b) => {
    const citizenInfo = getUserDisplayInfo(b.userId);
    const matchesSearch =
      b.bookingId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.serviceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      citizenInfo.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      citizenInfo.email.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === "all" || b.status === statusFilter;
    const matchesService = serviceFilter === "all" || b.serviceId === serviceFilter;

    return matchesSearch && matchesStatus && matchesService;
  });

  // Calculate Metrics
  const totalBookings = bookings.length;
  const pendingCount = bookings.filter((b) => b.status === "pending").length;
  const confirmedCount = bookings.filter((b) => b.status === "confirmed").length;
  const completedCount = bookings.filter((b) => b.status === "completed").length;

  return (
    <div className="space-y-6">
      {/* Admin Title Block */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            MUNICIPAL ADMIN CONTROL PORTAL
          </h2>
          <p className="text-xs text-slate-500">
            Secure workspace to manage, audit, schedule and verify bookings registered across all city municipal services.
          </p>
        </div>

        <button
          id="admin-btn-toggle-create"
          onClick={() => setIsCreating(!isCreating)}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
            isCreating
              ? "bg-slate-200 text-slate-800 hover:bg-slate-300"
              : isHighContrast
              ? "bg-yellow-400 text-black hover:bg-yellow-300"
              : "bg-blue-900 hover:bg-blue-800 text-white shadow-xs"
          }`}
        >
          {isCreating ? (
            <>
              <X className="w-4 h-4" />
              <span>Cancel Register Form</span>
            </>
          ) : (
            <>
              <UserPlus className="w-4 h-4" />
              <span>Register New Civic Booking</span>
            </>
          )}
        </button>
      </div>

      {/* Error & Success indicators */}
      {error && (
        <div
          id="admin-error-banner"
          className="p-4 rounded-xl border border-red-200 bg-red-50 text-red-800 text-xs flex items-center gap-2.5 animate-pulse"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div
          id="admin-success-banner"
          className="p-4 rounded-xl border border-teal-200 bg-teal-50/85 text-teal-850 text-xs flex items-center gap-2.5 shadow-xs"
        >
          <CheckCircle className="w-4 h-4 text-teal-600 shrink-0 animate-bounce" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Metrics Banner */}
      {!loading && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="admin-metrics-grid">
          <div
            className={`p-4 rounded-xl border ${
              isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-white border-slate-200"
            }`}
          >
            <div className="text-[10px] uppercase font-extrabold tracking-wider text-slate-400">Total Bookings</div>
            <div className="text-2xl font-black mt-1 text-slate-800">{totalBookings}</div>
          </div>
          <div
            className={`p-4 rounded-xl border ${
              isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-white border-slate-200"
            }`}
          >
            <div className="text-[10px] uppercase font-extrabold tracking-wider text-amber-500">Pending Review</div>
            <div className="text-2xl font-black mt-1 text-amber-600">{pendingCount}</div>
          </div>
          <div
            className={`p-4 rounded-xl border ${
              isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-white border-slate-200"
            }`}
          >
            <div className="text-[10px] uppercase font-extrabold tracking-wider text-blue-500">Confirmed</div>
            <div className="text-2xl font-black mt-1 text-blue-600">{confirmedCount}</div>
          </div>
          <div
            className={`p-4 rounded-xl border ${
              isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-white border-slate-200"
            }`}
          >
            <div className="text-[10px] uppercase font-extrabold tracking-wider text-teal-600">Completed</div>
            <div className="text-2xl font-black mt-1 text-teal-600">{completedCount}</div>
          </div>
        </div>
      )}

      {/* Register Booking Form (Admin) */}
      {isCreating && (
        <div
          id="admin-create-booking-section"
          className={`p-5 rounded-xl border transition-all ${
            isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-white border-slate-200 shadow-sm"
          }`}
        >
          <div className="flex items-center gap-2 pb-4 border-b border-slate-100 mb-4">
            <div className="p-1.5 bg-blue-100 text-blue-900 rounded-lg">
              <Calendar className="w-4 h-4" />
            </div>
            <h3 className="font-extrabold text-xs text-slate-800 uppercase tracking-widest">
              Register Booking On Behalf Of Citizen
            </h3>
          </div>

          <form onSubmit={handleCreateBooking} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-500 uppercase">Select Registered Citizen</label>
              <select
                required
                value={newBookingUserId}
                onChange={(e) => setNewBookingUserId(e.target.value)}
                className={`w-full p-2.5 rounded-lg border text-xs focus:ring-1 focus:ring-blue-900 ${
                  isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-slate-50 border-slate-200 text-slate-800"
                }`}
              >
                <option value="">-- Choose Citizen --</option>
                {users.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.fullName} ({u.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-500 uppercase">Select Civic Service</label>
              <select
                required
                value={newBookingServiceId}
                onChange={(e) => setNewBookingServiceId(e.target.value)}
                className={`w-full p-2.5 rounded-lg border text-xs focus:ring-1 focus:ring-blue-900 ${
                  isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-slate-50 border-slate-200 text-slate-800"
                }`}
              >
                <option value="">-- Choose Civic Service --</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-500 uppercase">Appointment Date</label>
              <input
                type="date"
                required
                value={newBookingDate}
                onChange={(e) => setNewBookingDate(e.target.value)}
                className={`w-full p-2.5 rounded-lg border text-xs focus:ring-1 focus:ring-blue-900 ${
                  isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-slate-50 border-slate-200 text-slate-800"
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-500 uppercase">Appointment Time Slot</label>
              <select
                required
                value={newBookingTime}
                onChange={(e) => setNewBookingTime(e.target.value)}
                className={`w-full p-2.5 rounded-lg border text-xs focus:ring-1 focus:ring-blue-900 ${
                  isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-slate-50 border-slate-200 text-slate-800"
                }`}
              >
                <option value="">-- Select Time Slot --</option>
                <option value="09:00 AM">09:00 AM - 10:00 AM</option>
                <option value="10:00 AM">10:00 AM - 11:00 AM</option>
                <option value="11:00 AM">11:00 AM - 12:00 PM</option>
                <option value="01:00 PM">01:00 PM - 02:00 PM</option>
                <option value="02:00 PM">02:00 PM - 03:00 PM</option>
                <option value="03:00 PM">03:00 PM - 04:00 PM</option>
              </select>
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label className="text-[11px] font-bold text-slate-500 uppercase">Admin / Citizen Notes & Comments</label>
              <textarea
                value={newBookingComments}
                onChange={(e) => setNewBookingComments(e.target.value)}
                placeholder="Include verification requirements, special considerations, or citizen notes..."
                className={`w-full p-2.5 rounded-lg border text-xs focus:ring-1 focus:ring-blue-900 min-h-[70px] ${
                  isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-slate-50 border-slate-200 text-slate-800"
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-500 uppercase">Set Status</label>
              <div className="flex gap-4">
                {["pending", "confirmed", "completed"].map((st) => (
                  <label key={st} className="flex items-center gap-1.5 text-xs font-bold capitalize cursor-pointer">
                    <input
                      type="radio"
                      name="newBookingStatus"
                      value={st}
                      checked={newBookingStatus === st}
                      onChange={() => setNewBookingStatus(st as any)}
                      className="accent-blue-900"
                    />
                    <span>{st}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="md:col-span-2 flex justify-end gap-2 pt-2">
              <button
                type="submit"
                disabled={submittingCreate}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
              >
                {submittingCreate ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                <span>Confirm & Create Appointment</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Booking Dialog Overlay */}
      {editingBooking && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div
            className={`w-full max-w-lg p-6 rounded-xl border transition-all ${
              isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-white border-slate-200 shadow-xl"
            }`}
          >
            <div className="flex justify-between items-center pb-4 border-b border-slate-100 mb-4">
              <h3 className="font-extrabold text-xs text-slate-800 uppercase tracking-widest flex items-center gap-1.5">
                <Edit2 className="w-4 h-4 text-blue-900" />
                Edit Booking details: {editingBooking.bookingId}
              </h3>
              <button
                onClick={() => setEditingBooking(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Citizen Info</span>
                <p className="text-xs font-bold text-slate-800">
                  {getUserDisplayInfo(editingBooking.userId).name} ({getUserDisplayInfo(editingBooking.userId).email})
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 font-bold uppercase">Civic Service</span>
                <p className="text-xs font-bold text-slate-800">{editingBooking.serviceName}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase">Appointment Date</label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className={`w-full p-2.5 rounded-lg border text-xs ${
                      isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-slate-50 border-slate-200"
                    }`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase">Appointment Time Slot</label>
                  <select
                    required
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    className={`w-full p-2.5 rounded-lg border text-xs ${
                      isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <option value="09:00 AM">09:00 AM - 10:00 AM</option>
                    <option value="10:00 AM">10:00 AM - 11:00 AM</option>
                    <option value="11:00 AM">11:00 AM - 12:00 PM</option>
                    <option value="01:00 PM">01:00 PM - 02:00 PM</option>
                    <option value="02:00 PM">02:00 PM - 03:00 PM</option>
                    <option value="03:00 PM">03:00 PM - 04:00 PM</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase">Notes & Comments</label>
                <textarea
                  value={editComments}
                  onChange={(e) => setEditComments(e.target.value)}
                  className={`w-full p-2.5 rounded-lg border text-xs focus:ring-1 focus:ring-blue-900 min-h-[70px] ${
                    isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-slate-50 border-slate-200"
                  }`}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 uppercase">Booking Status</label>
                <div className="flex gap-4">
                  {["pending", "confirmed", "completed"].map((st) => (
                    <label key={st} className="flex items-center gap-1.5 text-xs font-bold capitalize cursor-pointer">
                      <input
                        type="radio"
                        name="editStatus"
                        value={st}
                        checked={editStatus === st}
                        onChange={() => setEditStatus(st as any)}
                        className="accent-blue-900"
                      />
                      <span>{st}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingBooking(null)}
                  className="px-4 py-2 border rounded-lg text-xs font-bold hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEdit}
                  className="px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  {submittingEdit ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bookings Table & Controls */}
      <div
        className={`p-5 rounded-xl border ${
          isHighContrast ? "bg-black border-yellow-400" : "bg-white border-slate-200 shadow-xs"
        }`}
      >
        {/* Filters Panel */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100 mb-5">
          {/* Search bar */}
          <div className="relative flex-1 max-w-md" id="admin-search-wrapper">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              id="admin-search-bookings"
              placeholder="Search by ID, citizen name, email, or service..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`w-full pl-9 pr-4 py-2 text-xs rounded-xl border focus:ring-1 focus:ring-blue-900 ${
                isHighContrast
                  ? "bg-black border-yellow-400 text-yellow-400 placeholder:text-yellow-400/60"
                  : "bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400"
              }`}
            />
          </div>

          {/* Quick Filters */}
          <div className="flex items-center gap-2 flex-wrap" id="admin-filter-group">
            <div className="flex items-center gap-1 text-[11px] text-slate-400 font-bold uppercase">
              <Filter className="w-3 h-3" />
              <span>Status:</span>
            </div>
            <select
              id="admin-filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={`p-1.5 rounded-lg border text-[11px] font-bold ${
                isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-white border-slate-200 text-slate-700"
              }`}
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
            </select>

            <div className="flex items-center gap-1 text-[11px] text-slate-400 font-bold uppercase ml-2">
              <FileText className="w-3 h-3" />
              <span>Service:</span>
            </div>
            <select
              id="admin-filter-service"
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className={`p-1.5 rounded-lg border text-[11px] font-bold max-w-[200px] ${
                isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-white border-slate-200 text-slate-700"
              }`}
            >
              <option value="all">All Services</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Data Loading */}
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
            <span className="text-xs text-slate-500 font-medium">Retrieving database records...</span>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400 font-medium" id="admin-no-bookings">
            No registered civic bookings match your specified search/filters.
          </div>
        ) : (
          <div className="overflow-x-auto" id="admin-table-container">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  <th className="pb-3 pl-2">Booking ID</th>
                  <th className="pb-3">Citizen</th>
                  <th className="pb-3">Service</th>
                  <th className="pb-3">Schedule</th>
                  <th className="pb-3">Comments</th>
                  <th className="pb-3 text-center">Status</th>
                  <th className="pb-3 text-right pr-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredBookings.map((b) => {
                  const citizen = getUserDisplayInfo(b.userId);
                  return (
                    <tr
                      key={b.bookingId}
                      id={`admin-booking-row-${b.bookingId}`}
                      className={`hover:bg-slate-50/70 transition-all ${
                        isHighContrast ? "hover:bg-yellow-400/10 text-yellow-400" : "text-slate-700"
                      }`}
                    >
                      <td className="py-3.5 pl-2 font-mono font-bold text-[11px] text-slate-400">
                        {b.bookingId}
                      </td>
                      <td className="py-3.5">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-900">{citizen.name}</span>
                          <span className="text-[10px] text-slate-400">{citizen.email}</span>
                        </div>
                      </td>
                      <td className="py-3.5">
                        <span className="font-medium">{b.serviceName}</span>
                      </td>
                      <td className="py-3.5">
                        <div className="flex flex-col text-[11px]">
                          <span className="font-semibold flex items-center gap-1">🗓️ {b.date}</span>
                          <span className="text-slate-400 flex items-center gap-1">⏰ {b.time}</span>
                        </div>
                      </td>
                      <td className="py-3.5 max-w-[200px] truncate" title={b.comments}>
                        {b.comments ? (
                          <span className="italic text-slate-500 text-[11px]">"{b.comments}"</span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                      <td className="py-3.5 text-center">
                        <span
                          className={`text-[9px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-full border ${
                            b.status === "pending"
                              ? "bg-amber-50 border-amber-200 text-amber-700"
                              : b.status === "confirmed"
                              ? "bg-blue-50 border-blue-200 text-blue-700"
                              : "bg-teal-50 border-teal-200 text-teal-700"
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-right pr-2">
                        <div className="flex items-center justify-end gap-1.5">
                          {b.status === "pending" && (
                            <button
                              id={`admin-btn-confirm-${b.bookingId}`}
                              title="Confirm booking"
                              onClick={() => handleStatusChange(b.bookingId, "confirmed")}
                              className="p-1 rounded-lg bg-blue-50 text-blue-900 border border-blue-100 hover:bg-blue-100 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {b.status === "confirmed" && (
                            <button
                              id={`admin-btn-complete-${b.bookingId}`}
                              title="Mark as completed"
                              onClick={() => handleStatusChange(b.bookingId, "completed")}
                              className="p-1 rounded-lg bg-teal-50 text-teal-900 border border-teal-100 hover:bg-teal-100 cursor-pointer"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            id={`admin-btn-edit-${b.bookingId}`}
                            title="Edit booking"
                            onClick={() => {
                              setEditingBooking(b);
                              setEditDate(b.date);
                              setEditTime(b.time);
                              setEditComments(b.comments || "");
                              setEditStatus(b.status);
                            }}
                            className="p-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            id={`admin-btn-delete-${b.bookingId}`}
                            title="Delete booking"
                            onClick={() => handleDeleteBooking(b.bookingId)}
                            className="p-1 rounded-lg bg-red-50 text-red-600 border border-red-100 hover:bg-red-100 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
