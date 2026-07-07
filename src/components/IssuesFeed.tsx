/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { CivicIssue, TicketComment } from "../types";
import { AlertCircle, ThumbsUp, MessageSquare, Calendar, MapPin, Check, Plus, Send, X, ArrowUpCircle } from "lucide-react";

interface IssuesFeedProps {
  issues: CivicIssue[];
  onSubmitIssue: (data: {
    title: string;
    description: string;
    location: string;
    category: string;
    photoUrl: string;
  }) => Promise<void>;
  onUpvoteIssue: (id: string) => Promise<void>;
  onAddComment: (id: string, commentText: string) => Promise<void>;
  contrastMode: "light" | "high-contrast";
  submitting: boolean;
}

const mockVisualOptions = [
  { name: "Pothole / Road Damage", url: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&w=600&q=80" },
  { name: "Broken Lamp / Darkness", url: "https://images.unsplash.com/photo-1509803874385-db7c23652552?auto=format&fit=crop&w=600&q=80" },
  { name: "Debris / Garbage Heap", url: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=600&q=80" },
  { name: "Clogged Drain / Sewer Leak", url: "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=600&q=80" },
  { name: "Generic Municipal Access", url: "https://images.unsplash.com/photo-1584824486509-112e4181ff6b?auto=format&fit=crop&w=600&q=80" }
];

export default function IssuesFeed({
  issues,
  onSubmitIssue,
  onUpvoteIssue,
  onAddComment,
  contrastMode,
  submitting
}: IssuesFeedProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("Roads & Streets");
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);

  // Filter & Sort State
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("upvotes"); // 'upvotes' | 'newest'

  // Expanded issue comments state
  const [expandedIssueId, setExpandedIssueId] = useState<string | null>(null);
  const [commentInputs, setCommentInputs] = useState<{ [key: string]: string }>({});

  const isHighContrast = contrastMode === "high-contrast";

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || !location) return;

    await onSubmitIssue({
      title,
      description,
      location,
      category,
      photoUrl: mockVisualOptions[selectedPhotoIndex].url
    });

    // Reset Form
    setTitle("");
    setDescription("");
    setLocation("");
    setCategory("Roads & Streets");
    setSelectedPhotoIndex(0);
    setIsFormOpen(false);
  };

  const handlePostComment = async (issueId: string) => {
    const text = commentInputs[issueId];
    if (!text || !text.trim()) return;

    await onAddComment(issueId, text);
    setCommentInputs({ ...commentInputs, [issueId]: "" });
  };

  // Filter/Sort Computation
  const processedIssues = issues
    .filter((issue) => {
      if (statusFilter === "all") return true;
      if (statusFilter === "open") return issue.status !== "Resolved";
      if (statusFilter === "resolved") return issue.status === "Resolved";
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "upvotes") {
        return b.upvotes - a.upvotes;
      } else {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });

  return (
    <div id="issues-feed-wrapper" className="space-y-6">
      {/* Upper Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4" id="issues-toolbar">
        <div className="flex flex-wrap items-center gap-2" id="issues-filters">
          {/* Status Selectors */}
          <button
            id="btn-filter-status-all"
            onClick={() => setStatusFilter("all")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-all ${
              statusFilter === "all"
                ? isHighContrast
                  ? "bg-yellow-400 text-black border-yellow-400 font-bold"
                  : "bg-blue-900 text-white border-blue-900"
                : isHighContrast
                  ? "bg-black text-yellow-400 border-yellow-400 hover:bg-neutral-900"
                  : "bg-white text-slate-600 hover:bg-slate-50 border-slate-200"
            }`}
          >
            All Reports ({issues.length})
          </button>
          <button
            id="btn-filter-status-open"
            onClick={() => setStatusFilter("open")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-all ${
              statusFilter === "open"
                ? isHighContrast
                  ? "bg-yellow-400 text-black border-yellow-400 font-bold"
                  : "bg-blue-900 text-white border-blue-900"
                : isHighContrast
                  ? "bg-black text-yellow-400 border-yellow-400 hover:bg-neutral-900"
                  : "bg-white text-slate-600 hover:bg-slate-50 border-slate-200"
            }`}
          >
            Active Issues ({issues.filter((i) => i.status !== "Resolved").length})
          </button>
          <button
            id="btn-filter-status-resolved"
            onClick={() => setStatusFilter("resolved")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-all ${
              statusFilter === "resolved"
                ? isHighContrast
                  ? "bg-yellow-400 text-black border-yellow-400 font-bold"
                  : "bg-blue-900 text-white border-blue-900"
                : isHighContrast
                  ? "bg-black text-yellow-400 border-yellow-400 hover:bg-neutral-900"
                  : "bg-white text-slate-600 hover:bg-slate-50 border-slate-200"
            }`}
          >
            Resolved ({issues.filter((i) => i.status === "Resolved").length})
          </button>
        </div>

        {/* Action Button & Sort */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end" id="issues-sort-and-add">
          <select
            id="select-sort-issues"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className={`text-xs font-semibold rounded-lg px-2.5 py-1.5 border focus:outline-none focus:ring-1 cursor-pointer transition-all ${
              isHighContrast
                ? "bg-black border-yellow-400 text-yellow-400 focus:ring-yellow-400"
                : "bg-white border-slate-300 text-slate-700 focus:ring-blue-900"
            }`}
          >
            <option value="upvotes">Sort: Most Voted</option>
            <option value="newest">Sort: Newest First</option>
          </select>

          <button
            id="btn-open-report-form"
            onClick={() => setIsFormOpen(!isFormOpen)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
              isFormOpen
                ? "bg-red-100 hover:bg-red-200 text-red-800"
                : isHighContrast
                  ? "bg-yellow-400 text-black font-bold hover:bg-yellow-300"
                  : "bg-blue-900 hover:bg-blue-800 text-white shadow-xs"
            }`}
          >
            {isFormOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{isFormOpen ? "Cancel Report" : "Report Issue"}</span>
          </button>
        </div>
      </div>

      {/* Submission Form Form Container */}
      {isFormOpen && (
        <form
          id="report-issue-form"
          onSubmit={handleFormSubmit}
          className={`p-5 rounded-xl border space-y-4 animate-in fade-in-50 duration-200 ${
            isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-white border-slate-200 shadow-md"
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5" id="form-header">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-slate-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-blue-950" />
              File a Public Municipal Report
            </h3>
            <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded border">
              AUTO-TRIAGED BY CIVIC AI
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="form-grid">
            <div className="space-y-3" id="form-left-column">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1" htmlFor="input-issue-title">
                  Report Title *
                </label>
                <input
                  id="input-issue-title"
                  type="text"
                  required
                  placeholder="e.g. Broken Water Valve on Elm Street"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={`w-full text-xs p-2.5 rounded-lg border focus:outline-none focus:ring-1 ${
                    isHighContrast
                      ? "bg-black border-yellow-400 text-yellow-400 focus:ring-yellow-400"
                      : "bg-slate-50 border-slate-300 text-slate-800 focus:ring-blue-900"
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1" htmlFor="input-issue-location">
                  Exact Location / Address *
                </label>
                <input
                  id="input-issue-location"
                  type="text"
                  required
                  placeholder="e.g. Near 104 Elm Street, next to fire hydrant"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className={`w-full text-xs p-2.5 rounded-lg border focus:outline-none focus:ring-1 ${
                    isHighContrast
                      ? "bg-black border-yellow-400 text-yellow-400 focus:ring-yellow-400"
                      : "bg-slate-50 border-slate-300 text-slate-800 focus:ring-blue-900"
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-2" id="form-selectors">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1" htmlFor="select-issue-category">
                    Symptom Category
                  </label>
                  <select
                    id="select-issue-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={`w-full text-xs p-2 rounded-lg border focus:outline-none focus:ring-1 cursor-pointer ${
                      isHighContrast
                        ? "bg-black border-yellow-400 text-yellow-400"
                        : "bg-slate-50 border-slate-300 text-slate-800"
                    }`}
                  >
                    <option value="Roads & Streets">Roads & Streets</option>
                    <option value="Sanitation & Waste">Sanitation & Waste</option>
                    <option value="Water & Sewer">Water & Sewer</option>
                    <option value="Parks & Trees">Parks & Trees</option>
                    <option value="Public Safety">Public Safety</option>
                    <option value="Utilities">Utilities</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1" htmlFor="photo-picker-container">
                    Mock Photo Attachment
                  </label>
                  <select
                    id="photo-picker-container"
                    value={selectedPhotoIndex}
                    onChange={(e) => setSelectedPhotoIndex(Number(e.target.value))}
                    className={`w-full text-xs p-2 rounded-lg border focus:outline-none focus:ring-1 cursor-pointer ${
                      isHighContrast
                        ? "bg-black border-yellow-400 text-yellow-400"
                        : "bg-slate-50 border-slate-300 text-slate-800"
                    }`}
                  >
                    {mockVisualOptions.map((opt, idx) => (
                      <option key={idx} value={idx}>
                        {opt.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-3 flex flex-col justify-between" id="form-right-column">
              <div className="grow">
                <label className="block text-xs font-bold text-slate-600 mb-1" htmlFor="textarea-issue-desc">
                  Detailed Description *
                </label>
                <textarea
                  id="textarea-issue-desc"
                  required
                  rows={4}
                  placeholder="Describe the problem, current hazards, and how long it has been occurring. Provide enough detail for our city agents and AI system to correctly categorize its priority."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className={`w-full text-xs p-2.5 rounded-lg border focus:outline-none focus:ring-1 h-[calc(100%-1.5rem)] ${
                    isHighContrast
                      ? "bg-black border-yellow-400 text-yellow-400 focus:ring-yellow-400"
                      : "bg-slate-50 border-slate-300 text-slate-800 focus:ring-blue-900"
                  }`}
                />
              </div>

              <button
                id="btn-submit-report"
                type="submit"
                disabled={submitting}
                className={`w-full py-2.5 rounded-lg text-xs font-bold cursor-pointer transition-all flex items-center justify-center gap-2 ${
                  submitting
                    ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                    : isHighContrast
                      ? "bg-yellow-400 text-black hover:bg-yellow-300"
                      : "bg-blue-900 hover:bg-blue-800 text-white"
                }`}
              >
                {submitting ? (
                  <>
                    <span className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-slate-400 border-t-slate-800" />
                    <span>AI Triage & Classification in progress...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Submit & Run AI Assessment</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Issues Listing */}
      <div className="space-y-4" id="issues-feed-cards">
        {processedIssues.length === 0 ? (
          <div
            id="no-issues-found-card"
            className={`p-8 text-center rounded-xl border ${
              isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-slate-50 border-slate-200 text-slate-500"
            }`}
          >
            <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-400" />
            <p className="font-semibold text-sm">No civic reports found.</p>
            <p className="text-xs text-slate-400 mt-1">Be the first to file a report in this category!</p>
          </div>
        ) : (
          processedIssues.map((issue) => {
            const isCommentsExpanded = expandedIssueId === issue.id;
            return (
              <div
                key={issue.id}
                id={`issue-ticket-${issue.id}`}
                className={`border rounded-xl overflow-hidden transition-all duration-200 ${
                  isHighContrast
                    ? "bg-black border-yellow-400 text-yellow-400"
                    : "bg-white border-slate-200 shadow-xs"
                }`}
              >
                {/* Main Card Grid */}
                <div className="p-4 flex flex-col md:flex-row gap-4" id={`issue-grid-${issue.id}`}>
                  {/* Photo Thumbnail if available */}
                  {issue.photoUrl && (
                    <div className="w-full md:w-32 h-24 rounded-lg overflow-hidden shrink-0 bg-slate-100" id={`issue-photo-${issue.id}`}>
                      <img
                        src={issue.photoUrl}
                        alt={issue.title}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}

                  {/* Text Description */}
                  <div className="grow space-y-2" id={`issue-body-${issue.id}`}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-500 uppercase">
                        {issue.id}
                      </span>
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                        {issue.category}
                      </span>

                      {/* Priority tag */}
                      <span
                        id={`issue-priority-${issue.id}`}
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                          issue.priority === "High"
                            ? "bg-red-50 text-red-700 border border-red-200"
                            : issue.priority === "Medium"
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : "bg-slate-50 text-slate-600 border border-slate-200"
                        }`}
                      >
                        {issue.priority} Priority
                      </span>

                      {/* Status badge */}
                      <span
                        id={`issue-status-${issue.id}`}
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ml-auto md:ml-0 ${
                          issue.status === "Resolved"
                            ? "bg-green-100 text-green-800"
                            : issue.status === "In Progress"
                              ? "bg-blue-100 text-blue-800"
                              : issue.status === "Scheduled"
                                ? "bg-purple-100 text-purple-800"
                                : issue.status === "Under Review"
                                  ? "bg-orange-100 text-orange-800"
                                  : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {issue.status}
                      </span>
                    </div>

                    <h4 className="font-semibold text-sm text-slate-900 tracking-tight">{issue.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2 hover:line-clamp-none transition-all">
                      {issue.description}
                    </p>

                    <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-2 text-[11px] text-slate-400" id={`issue-metadata-${issue.id}`}>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>{issue.location}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        <span>{new Date(issue.createdAt).toLocaleDateString()}</span>
                      </span>
                    </div>

                    {/* Official Municipal Department Response */}
                    {issue.officialResponse && (
                      <div
                        id={`official-response-${issue.id}`}
                        className={`mt-3 p-2.5 rounded-lg border text-xs leading-relaxed ${
                          isHighContrast
                            ? "bg-neutral-900 border-yellow-400 text-yellow-300"
                            : "bg-blue-50/50 border-blue-100/60 text-blue-900"
                        }`}
                      >
                        <p className="font-bold uppercase tracking-wider text-[9px] text-blue-950 mb-0.5 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5 text-blue-950" />
                          Official City Update
                        </p>
                        <p className="text-xs italic">{issue.officialResponse}</p>
                      </div>
                    )}
                  </div>

                  {/* Feedback Controls Column */}
                  <div className="flex md:flex-col gap-2 shrink-0 justify-between md:justify-start items-center md:items-end w-full md:w-auto pt-3 md:pt-0 border-t md:border-t-0 border-slate-100" id={`issue-interactions-${issue.id}`}>
                    <button
                      id={`btn-upvote-${issue.id}`}
                      onClick={() => onUpvoteIssue(issue.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                        isHighContrast
                          ? "bg-yellow-400 text-black font-bold hover:bg-yellow-300"
                          : "bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200"
                      }`}
                      title="Upvote this public report to flag high community interest"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>Upvote ({issue.upvotes})</span>
                    </button>

                    <button
                      id={`btn-toggle-comments-${issue.id}`}
                      onClick={() => setExpandedIssueId(isCommentsExpanded ? null : issue.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                        isCommentsExpanded
                          ? "bg-slate-200 text-slate-800"
                          : "bg-white hover:bg-slate-50 text-slate-600"
                      }`}
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Discuss ({issue.comments.length})</span>
                    </button>
                  </div>
                </div>

                {/* Expanded Collapsible Comments / Community Discussion section */}
                {isCommentsExpanded && (
                  <div
                    id={`comments-section-${issue.id}`}
                    className={`p-4 border-t bg-slate-50/50 space-y-4 ${
                      isHighContrast ? "border-yellow-400 bg-neutral-900 text-yellow-400" : "border-slate-100"
                    }`}
                  >
                    <div className="space-y-3" id={`comments-list-${issue.id}`}>
                      {issue.comments.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">No discussion yet. Leave a civil comment or constructive update below.</p>
                      ) : (
                        issue.comments.map((cmt) => (
                          <div
                            key={cmt.id}
                            id={`comment-box-${cmt.id}`}
                            className={`p-2.5 rounded-lg text-xs space-y-1 border ${
                              cmt.isOfficial
                                ? isHighContrast
                                  ? "bg-black border-yellow-400 text-yellow-400"
                                  : "bg-blue-50 border-blue-200 text-blue-900 shadow-2xs"
                                : isHighContrast
                                  ? "bg-black border-neutral-700 text-yellow-400"
                                  : "bg-white border-slate-200 text-slate-700"
                            }`}
                          >
                            <div className="flex justify-between items-center text-[10px] font-bold">
                              <span className="text-slate-800 flex items-center gap-1">
                                {cmt.author}
                                {cmt.isOfficial && (
                                  <span className="text-[8px] bg-blue-950 text-white font-black px-1 rounded">OFFICIAL STAFF</span>
                                )}
                              </span>
                              <span className="text-slate-400">{new Date(cmt.createdAt).toLocaleDateString()}</span>
                            </div>
                            <p className="leading-relaxed">{cmt.text}</p>
                          </div>
                        ))
                      )}
                    </div>

                    {/* New Comment Submission bar */}
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-200/50" id={`add-comment-bar-${issue.id}`}>
                      <input
                        id={`input-new-comment-${issue.id}`}
                        type="text"
                        placeholder="Add your civil perspective or status report..."
                        value={commentInputs[issue.id] || ""}
                        onChange={(e) =>
                          setCommentInputs({ ...commentInputs, [issue.id]: e.target.value })
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handlePostComment(issue.id);
                        }}
                        className={`grow text-xs p-2 rounded-lg border focus:outline-none focus:ring-1 ${
                          isHighContrast
                            ? "bg-black border-yellow-400 text-yellow-400 focus:ring-yellow-400"
                            : "bg-white border-slate-300 text-slate-700 focus:ring-blue-900"
                        }`}
                      />
                      <button
                        id={`btn-send-comment-${issue.id}`}
                        onClick={() => handlePostComment(issue.id)}
                        className={`p-2 rounded-lg cursor-pointer transition-all ${
                          isHighContrast
                            ? "bg-yellow-400 text-black"
                            : "bg-slate-800 hover:bg-slate-900 text-white"
                        }`}
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
