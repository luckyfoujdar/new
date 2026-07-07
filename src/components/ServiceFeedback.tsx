/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { CivicService, ServiceFeedback } from "../types";
import {
  createFeedback,
  getAllFeedbacks,
  deleteFeedback
} from "../lib/firebaseUtils";
import { auth } from "../lib/firebase";
import {
  Star,
  MessageSquare,
  Plus,
  Trash2,
  Filter,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ThumbsUp,
  TrendingUp,
  Award
} from "lucide-react";
import { motion } from "motion/react";

interface ServiceFeedbackProps {
  services: CivicService[];
  contrastMode: "light" | "high-contrast";
}

export default function ServiceFeedbackComponent({ services, contrastMode }: ServiceFeedbackProps) {
  const isHighContrast = contrastMode === "high-contrast";
  const currentUser = auth.currentUser;

  // Feedback states
  const [feedbacks, setFeedbacks] = useState<ServiceFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form states
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState("");
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Filter states
  const [serviceFilter, setServiceFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");

  // Load reviews
  const loadReviews = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAllFeedbacks();
      setFeedbacks(data || []);
    } catch (err: any) {
      console.error("Failed to load feedbacks:", err);
      setError("Unable to retrieve public reviews at this time.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  // Submit Feedback
  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setError("You must be registered or logged in to leave service reviews.");
      return;
    }

    if (!selectedServiceId) {
      setError("Please select a public service to review.");
      return;
    }

    if (!comment.trim()) {
      setError("Feedback comment cannot be empty.");
      return;
    }

    setError(null);
    setSubmitting(true);

    const selectedService = services.find((s) => s.id === selectedServiceId);
    if (!selectedService) {
      setError("Selected public service is invalid.");
      setSubmitting(false);
      return;
    }

    try {
      await createFeedback({
        serviceId: selectedServiceId,
        serviceName: selectedService.name,
        rating,
        comment: comment.trim()
      });

      setSuccess("Thank you! Your interaction feedback has been saved and made public.");
      setSelectedServiceId("");
      setRating(5);
      setComment("");
      setHoverRating(null);

      // Auto clear success
      setTimeout(() => setSuccess(null), 4000);

      // Reload
      await loadReviews();
    } catch (err: any) {
      console.error("Failed to submit feedback:", err);
      setError("Failed to post your review. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Feedback
  const handleDeleteFeedback = async (feedbackId: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this service review?")) return;
    setError(null);

    try {
      await deleteFeedback(feedbackId);
      setSuccess("Feedback review deleted successfully.");
      setTimeout(() => setSuccess(null), 3000);
      await loadReviews();
    } catch (err: any) {
      console.error("Failed to delete feedback:", err);
      setError("Could not delete feedback.");
    }
  };

  // Analytics calculations
  const calculateStatsForService = (serviceId: string) => {
    const serviceReviews = feedbacks.filter((f) => f.serviceId === serviceId);
    if (serviceReviews.length === 0) return { avg: 0, count: 0 };
    const sum = serviceReviews.reduce((acc, curr) => acc + curr.rating, 0);
    return {
      avg: parseFloat((sum / serviceReviews.length).toFixed(1)),
      count: serviceReviews.length
    };
  };

  // Overall statistics
  const totalReviewsCount = feedbacks.length;
  const overallAvgRating = totalReviewsCount
    ? parseFloat((feedbacks.reduce((acc, curr) => acc + curr.rating, 0) / totalReviewsCount).toFixed(1))
    : 0;

  // Filtered feedbacks
  const filteredFeedbacks = feedbacks.filter((f) => {
    const matchesService = serviceFilter === "all" || f.serviceId === serviceFilter;
    const matchesRating = ratingFilter === "all" || f.rating.toString() === ratingFilter;
    return matchesService && matchesRating;
  });

  return (
    <div id="service-feedback-portal" className="space-y-6">
      {/* Intro Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-yellow-500" />
            SERVICE INTERACTION FEEDBACK
          </h2>
          <p className="text-xs text-slate-500">
            Rate your interactions with municipal departments to foster transparency, accountability, and continuously improve public services.
          </p>
        </div>
      </div>

      {/* Global Alerts */}
      {error && (
        <div
          id="feedback-err-banner"
          className="p-4 rounded-xl border border-red-200 bg-red-50 text-red-800 text-xs flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          id="feedback-success-banner"
          className="p-4 rounded-xl border border-teal-200 bg-teal-50 text-teal-800 text-xs flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Aggregate Metrics & Ratings Breakdown Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="feedback-analytics-panel">
        {/* Overall Score */}
        <div
          className={`p-5 rounded-xl border flex flex-col justify-center items-center text-center ${
            isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-white border-slate-200 shadow-xs"
          }`}
        >
          <span className="text-[10px] font-extrabold tracking-widest text-slate-400 uppercase">
            Overall Citizen Satisfaction
          </span>
          <div className="flex items-baseline gap-1.5 mt-2">
            <span className="text-4xl font-black text-slate-800 tracking-tight">{overallAvgRating || "N/A"}</span>
            {overallAvgRating > 0 && <span className="text-xs text-slate-400 font-bold">/ 5.0</span>}
          </div>
          <div className="flex items-center gap-0.5 mt-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-4 h-4 ${
                  star <= Math.round(overallAvgRating)
                    ? "fill-yellow-400 text-yellow-400"
                    : "text-slate-200"
                }`}
              />
            ))}
          </div>
          <p className="text-[10px] text-slate-450 mt-2 font-medium">
            Based on {totalReviewsCount} verified citizen reviews
          </p>
        </div>

        {/* Highest Rated Departments / Services */}
        <div
          className={`p-5 rounded-xl border ${
            isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-white border-slate-200 shadow-xs"
          }`}
        >
          <span className="text-[10px] font-extrabold tracking-widest text-slate-400 uppercase block mb-3 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-blue-900" />
            Top Rated Services
          </span>
          <div className="space-y-2.5 max-h-[110px] overflow-y-auto pr-1">
            {services
              .map((srv) => ({ srv, ...calculateStatsForService(srv.id) }))
              .filter((item) => item.count > 0)
              .sort((a, b) => b.avg - a.avg || b.count - a.count)
              .slice(0, 3)
              .map(({ srv, avg, count }) => (
                <div key={srv.id} className="flex justify-between items-center text-xs border-b border-slate-50 pb-1.5 last:border-b-0 last:pb-0">
                  <span className="font-bold text-slate-800 truncate max-w-[170px]" title={srv.name}>
                    {srv.name}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-extrabold text-amber-600 flex items-center gap-0.5">
                      ★ {avg}
                    </span>
                    <span className="text-[10px] text-slate-400 font-semibold">({count} reviews)</span>
                  </div>
                </div>
              ))}
            {services.filter((srv) => calculateStatsForService(srv.id).count > 0).length === 0 && (
              <div className="text-center py-4 text-[11px] text-slate-450 italic">
                No active service ratings compiled yet.
              </div>
            )}
          </div>
        </div>

        {/* Department Response Rate */}
        <div
          className={`p-5 rounded-xl border flex flex-col justify-center ${
            isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-white border-slate-200 shadow-xs"
          }`}
        >
          <span className="text-[10px] font-extrabold tracking-widest text-slate-400 uppercase block mb-2">
            Feedback Impact
          </span>
          <div className="space-y-1.5 text-xs text-slate-650">
            <p className="flex justify-between">
              <span className="font-medium">Citizen Reviews Posted:</span>
              <span className="font-black text-slate-800">{totalReviewsCount}</span>
            </p>
            <p className="flex justify-between">
              <span className="font-medium">Constructive Suggestion Rate:</span>
              <span className="font-black text-slate-800">
                {totalReviewsCount ? `${Math.round((feedbacks.filter(f => f.comment.length > 50).length / totalReviewsCount) * 100)}%` : "0%"}
              </span>
            </p>
            <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
              <div
                className="bg-blue-900 h-1.5 rounded-full"
                style={{
                  width: totalReviewsCount
                    ? `${(feedbacks.filter(f => f.comment.length > 50).length / totalReviewsCount) * 100}%`
                    : "0%"
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Submit Feedback Form */}
      {currentUser ? (
        <div
          id="post-feedback-box"
          className={`p-5 rounded-xl border ${
            isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-white border-slate-200 shadow-xs"
          }`}
        >
          <div className="flex items-center gap-2 pb-4 border-b border-slate-100 mb-4">
            <div className="p-1.5 bg-blue-100 text-blue-900 rounded-lg">
              <MessageSquare className="w-4 h-4" />
            </div>
            <h3 className="font-extrabold text-xs text-slate-800 uppercase tracking-widest">
              Share Your Interaction Feedback
            </h3>
          </div>

          <form onSubmit={handleSubmitFeedback} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Select Service */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-550 uppercase">Public Service Utilized</label>
                <select
                  required
                  value={selectedServiceId}
                  onChange={(e) => setSelectedServiceId(e.target.value)}
                  className={`w-full p-2.5 rounded-lg border text-xs focus:ring-1 focus:ring-blue-900 ${
                    isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <option value="">-- Choose Municipal Service --</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Rating Star Selector */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-550 uppercase">Your Rating Score</label>
                <div className="flex items-center gap-1.5 h-[38px]">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const isFilled = hoverRating !== null ? star <= hoverRating : star <= rating;
                    return (
                      <button
                        key={star}
                        type="button"
                        id={`star-btn-${star}`}
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(null)}
                        className="p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            isFilled
                              ? "fill-yellow-400 text-yellow-400 animate-pulse"
                              : "text-slate-300"
                          }`}
                        />
                      </button>
                    );
                  })}
                  <span className="text-xs font-bold text-slate-500 ml-2">
                    {hoverRating !== null ? hoverRating : rating} / 5
                  </span>
                </div>
              </div>
            </div>

            {/* Comment Area */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-550 uppercase">Describe Your Experience</label>
              <textarea
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="What went well? Were the documents processed transparently and promptly? Leave constructive details..."
                maxLength={800}
                className={`w-full p-3 rounded-lg border text-xs focus:ring-1 focus:ring-blue-900 min-h-[90px] ${
                  isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-slate-50 border-slate-200"
                }`}
              />
              <div className="flex justify-between items-center text-[10px] text-slate-400 font-medium">
                <span>Maximum 800 characters</span>
                <span>{comment.length} / 800</span>
              </div>
            </div>

            {/* Submit btn */}
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={submitting}
                className={`px-5 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer transition-all disabled:opacity-50 ${
                  isHighContrast
                    ? "bg-yellow-400 text-black font-extrabold"
                    : "bg-blue-900 hover:bg-blue-800 text-white shadow-xs"
                }`}
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Publishing Review...</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>Publish Interaction Review</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="p-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-center space-y-2">
          <p className="text-xs text-slate-500 font-semibold">
            Want to rate a public service?
          </p>
          <p className="text-[11px] text-slate-400">
            Please register or sign in using the top-right account menu to publish feedback.
          </p>
        </div>
      )}

      {/* Public Reviews Stream */}
      <div
        className={`p-5 rounded-xl border ${
          isHighContrast ? "bg-black border-yellow-400" : "bg-white border-slate-200 shadow-xs"
        }`}
      >
        {/* Filters and Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 mb-5">
          <h3 className="font-extrabold text-xs text-slate-800 uppercase tracking-widest">
            Citizens Feedback stream
          </h3>

          {/* Controls */}
          <div className="flex items-center gap-3 flex-wrap" id="feedback-stream-filters">
            <div className="flex items-center gap-1 text-[11px] text-slate-400 font-bold uppercase">
              <Filter className="w-3 h-3" />
              <span>Service:</span>
            </div>
            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className={`p-1.5 rounded-lg border text-[11px] font-bold max-w-[180px] ${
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

            <div className="flex items-center gap-1 text-[11px] text-slate-400 font-bold uppercase">
              <Star className="w-3 h-3" />
              <span>Stars:</span>
            </div>
            <select
              value={ratingFilter}
              onChange={(e) => setRatingFilter(e.target.value)}
              className={`p-1.5 rounded-lg border text-[11px] font-bold ${
                isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-white border-slate-200 text-slate-700"
              }`}
            >
              <option value="all">All Ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>
          </div>
        </div>

        {/* List of feedbacks */}
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-8 h-8 text-blue-900 animate-spin" />
            <span className="text-xs text-slate-500 font-medium">Retrieving citizens review feed...</span>
          </div>
        ) : filteredFeedbacks.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400 font-medium" id="feedback-no-reviews">
            No citizen feedback posted yet matching the selected filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="feedbacks-stream-grid">
            {filteredFeedbacks.map((item, index) => {
              const isAuthor = currentUser && currentUser.uid === item.userId;
              const isAdmin = currentUser && currentUser.email === "luckyfoujdarr@gmail.com";

              return (
                <motion.div
                  key={item.feedbackId}
                  id={`feedback-card-${item.feedbackId}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(index * 0.05, 0.4) }}
                  className={`p-4 rounded-xl border relative flex flex-col justify-between transition-all ${
                    isHighContrast
                      ? "bg-black border-yellow-400 text-yellow-400 hover:bg-yellow-950/20"
                      : "bg-slate-50/50 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div>
                    {/* Card Header (Service name & Stars) */}
                    <div className="flex justify-between items-start gap-2 mb-2">
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase font-black text-blue-900 tracking-wider">
                          {item.serviceName}
                        </span>
                        <div className="flex items-center gap-0.5 mt-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-3 h-3 ${
                                star <= item.rating
                                  ? "fill-yellow-400 text-yellow-400"
                                  : "text-slate-200"
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Delete option */}
                      {(isAuthor || isAdmin) && (
                        <button
                          id={`del-feedback-btn-${item.feedbackId}`}
                          onClick={() => handleDeleteFeedback(item.feedbackId)}
                          className="text-slate-400 hover:text-red-600 p-1 rounded-lg hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                          title="Delete this review"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Card Body (Review content) */}
                    <p className="text-xs text-slate-700 italic leading-relaxed mb-4">
                      "{item.comment}"
                    </p>
                  </div>

                  {/* Card Footer (Author info) */}
                  <div className="flex justify-between items-center pt-2.5 border-t border-slate-100/80 text-[10px] text-slate-450 font-bold">
                    <span className="flex items-center gap-1">
                      👤 {item.userName}
                      {isAuthor && <span className="text-[9px] font-extrabold uppercase px-1 bg-blue-100 text-blue-900 rounded-sm">You</span>}
                      {item.userId === "admin-user" && <span className="text-[9px] font-extrabold uppercase px-1 bg-amber-100 text-amber-900 rounded-sm">Official</span>}
                    </span>
                    <span className="text-slate-400">
                      🗓️ {new Date(item.createdAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric"
                      })}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
