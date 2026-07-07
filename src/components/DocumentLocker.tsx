/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { CivicService } from "../types";
import { CheckSquare, Square, FileText, Upload, Trash2, Edit2, Plus, Info, RefreshCw, CheckCircle, Calendar } from "lucide-react";

interface DocumentLockerProps {
  services: CivicService[];
  activeServiceId: string;
  setActiveServiceId: (id: string) => void;
  // Shared state of document checklist
  documentChecklist: {
    serviceId: string;
    items: { name: string; required: boolean; status: "pending" | "supplied" | "missing"; note?: string; attachmentName?: string }[];
  } | null;
  setDocumentChecklist: (checklist: any) => void;
  contrastMode: "light" | "high-contrast";
  currentUserBookings: any[];
}

export default function DocumentLocker({
  services,
  activeServiceId,
  setActiveServiceId,
  documentChecklist,
  setDocumentChecklist,
  contrastMode,
  currentUserBookings
}: DocumentLockerProps) {
  const isHighContrast = contrastMode === "high-contrast";

  const [newCustomDoc, setNewCustomDoc] = useState("");
  const [editingNoteIndex, setEditingNoteIndex] = useState<number | null>(null);
  const [tempNoteText, setTempNoteText] = useState("");

  const activeService = services.find((s) => s.id === activeServiceId);

  // Initialize checklist when active service ID changes
  useEffect(() => {
    if (activeService) {
      // If we don't have a checklist, or the checklist belongs to a different service, initialize it!
      if (!documentChecklist || documentChecklist.serviceId !== activeServiceId) {
        const initialItems = activeService.requirements.map((req) => ({
          name: req,
          required: true,
          status: "pending" as const,
          note: "",
          attachmentName: ""
        }));
        setDocumentChecklist({
          serviceId: activeServiceId,
          items: initialItems
        });
      }
    }
  }, [activeServiceId, activeService]);

  const toggleDocStatus = (index: number) => {
    if (!documentChecklist) return;
    const updatedItems = [...documentChecklist.items];
    const current = updatedItems[index].status;
    updatedItems[index].status = current === "supplied" ? "pending" : "supplied";
    setDocumentChecklist({
      ...documentChecklist,
      items: updatedItems
    });
  };

  const addCustomDoc = () => {
    if (!newCustomDoc || !newCustomDoc.trim() || !documentChecklist) return;
    const updatedItems = [...documentChecklist.items, {
      name: newCustomDoc.trim(),
      required: false,
      status: "pending" as const,
      note: "",
      attachmentName: ""
    }];
    setDocumentChecklist({
      ...documentChecklist,
      items: updatedItems
    });
    setNewCustomDoc("");
  };

  const removeDoc = (index: number) => {
    if (!documentChecklist) return;
    const updatedItems = documentChecklist.items.filter((_, idx) => idx !== index);
    setDocumentChecklist({
      ...documentChecklist,
      items: updatedItems
    });
  };

  const startEditingNote = (index: number) => {
    if (!documentChecklist) return;
    setEditingNoteIndex(index);
    setTempNoteText(documentChecklist.items[index].note || "");
  };

  const saveNote = (index: number) => {
    if (!documentChecklist) return;
    const updatedItems = [...documentChecklist.items];
    updatedItems[index].note = tempNoteText;
    setDocumentChecklist({
      ...documentChecklist,
      items: updatedItems
    });
    setEditingNoteIndex(null);
  };

  // Mock document attachment upload
  const simulateAttachment = (index: number) => {
    if (!documentChecklist) return;
    const updatedItems = [...documentChecklist.items];
    const item = updatedItems[index];

    // Simulate mock PDF/Image uploads
    const extension = item.name.toLowerCase().includes("id") || item.name.toLowerCase().includes("passport") ? "jpg" : "pdf";
    const baseName = item.name.split(" ")[0].replace(/[^a-zA-Z]/g, "").toLowerCase() || "doc";
    item.attachmentName = `verified_${baseName}_2026.${extension}`;
    item.status = "supplied";

    setDocumentChecklist({
      ...documentChecklist,
      items: updatedItems
    });
  };

  const removeAttachment = (index: number) => {
    if (!documentChecklist) return;
    const updatedItems = [...documentChecklist.items];
    updatedItems[index].attachmentName = "";
    setDocumentChecklist({
      ...documentChecklist,
      items: updatedItems
    });
  };

  // Stats calculation
  const totalDocs = documentChecklist?.items.length || 0;
  const suppliedDocs = documentChecklist?.items.filter((item) => item.status === "supplied").length || 0;
  const percentComplete = totalDocs > 0 ? Math.round((suppliedDocs / totalDocs) * 100) : 0;

  return (
    <div id="document-locker-wrapper" className="space-y-6">
      {/* Service Selector Header */}
      <div
        id="locker-header"
        className={`p-4 rounded-xl border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 ${
          isHighContrast ? "bg-black border-yellow-400" : "bg-white border-slate-200 shadow-xs"
        }`}
      >
        <div className="space-y-1">
          <h3 className="font-semibold text-sm uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-slate-700" />
            Personal Document Checklist
          </h3>
          <p className="text-xs text-slate-400">Compile your requirements before visiting municipal offices or filing online.</p>
        </div>

        <div className="relative w-full sm:w-64" id="select-service-locker-group">
          <select
            id="select-locker-service"
            value={activeServiceId}
            onChange={(e) => setActiveServiceId(e.target.value)}
            className={`w-full text-xs font-semibold rounded-lg px-2.5 py-1.5 border focus:outline-none focus:ring-1 cursor-pointer transition-all ${
              isHighContrast
                ? "bg-black border-yellow-400 text-yellow-400"
                : "bg-slate-50 border-slate-300 text-slate-800 focus:ring-blue-900"
            }`}
          >
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {documentChecklist && (
        <div className="space-y-6" id="locker-main-content">
          {/* Progress Tracker Card */}
          <div
            id="locker-progress-card"
            className={`p-5 rounded-xl border flex flex-col md:flex-row items-center justify-between gap-6 ${
              isHighContrast
                ? "bg-black border-yellow-400"
                : "bg-slate-900 text-white border-slate-800"
            }`}
          >
            <div className="space-y-2 text-center md:text-left w-full md:w-auto" id="locker-progress-meta">
              <h4 className="text-sm font-semibold tracking-tight">Preparation Completeness</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                You have compiled <span className="font-bold text-teal-400">{suppliedDocs}</span> of{" "}
                <span className="font-bold text-teal-400">{totalDocs}</span> documents required for{" "}
                <span className="italic">{activeService?.name}</span>.
              </p>
              {percentComplete === 100 && (
                <div className="flex items-center gap-1.5 text-xs text-green-400 font-bold bg-green-950/40 p-1.5 rounded-lg border border-green-800/40 w-fit" id="all-supplied-alert">
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  <span>Perfect! Ready to submit online or in-person.</span>
                </div>
              )}
            </div>

            {/* Circular/Visual Progress indicator */}
            <div className="flex flex-col items-center gap-1.5 shrink-0" id="locker-progress-visual">
              <div className="relative w-20 h-20 flex items-center justify-center">
                {/* Progress bar background */}
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="40"
                    cy="40"
                    r="32"
                    strokeWidth="5"
                    stroke="rgba(255,255,255,0.1)"
                    fill="transparent"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r="32"
                    strokeWidth="5"
                    stroke="#14b8a6"
                    fill="transparent"
                    strokeDasharray={2 * Math.PI * 32}
                    strokeDashoffset={2 * Math.PI * 32 * (1 - percentComplete / 100)}
                    className="transition-all duration-300"
                  />
                </svg>
                <span className="absolute text-sm font-bold">{percentComplete}%</span>
              </div>
            </div>
          </div>

          {/* Checklist Entries */}
          <div className="space-y-3" id="locker-checklist-entries">
            {documentChecklist.items.map((item, index) => {
              const isSupplied = item.status === "supplied";
              const isEditingNote = editingNoteIndex === index;

              return (
                <div
                  key={index}
                  id={`locker-item-row-${index}`}
                  className={`p-3.5 rounded-xl border flex flex-col space-y-3 transition-all duration-200 ${
                    isHighContrast
                      ? "bg-black border-yellow-400 text-yellow-400"
                      : isSupplied
                        ? "bg-emerald-50/30 border-emerald-100"
                        : "bg-white border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4" id={`locker-item-header-${index}`}>
                    {/* Checkbox and Label */}
                    <div className="flex items-start gap-3 cursor-pointer grow" onClick={() => toggleDocStatus(index)}>
                      <button
                        id={`btn-checkbox-${index}`}
                        className="mt-0.5 shrink-0 cursor-pointer"
                        title={isSupplied ? "Mark as missing" : "Mark as supplied"}
                      >
                        {isSupplied ? (
                          <CheckSquare className="w-5 h-5 text-emerald-600" />
                        ) : (
                          <Square className="w-5 h-5 text-slate-300" />
                        )}
                      </button>

                      <div className="space-y-0.5">
                        <span
                          className={`text-xs font-semibold ${
                            isSupplied ? "line-through text-slate-400" : "text-slate-800"
                          }`}
                        >
                          {item.name}
                        </span>
                        {item.required ? (
                          <span className="text-[9px] uppercase font-bold text-red-500 bg-red-50/50 px-1.5 py-0.5 rounded border border-red-100 ml-2">
                            Required
                          </span>
                        ) : (
                          <span className="text-[9px] uppercase font-bold text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100 ml-2">
                            Custom Add
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Right side actions (Upload, Delete custom) */}
                    <div className="flex items-center gap-1.5 shrink-0" id={`locker-item-actions-${index}`}>
                      <button
                        id={`btn-locker-upload-${index}`}
                        onClick={() => simulateAttachment(index)}
                        className={`p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer transition-all flex items-center gap-1 text-[10px] font-bold border border-slate-200`}
                        title="Simulate secure document verification/upload"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Attach Copy</span>
                      </button>

                      {!item.required && (
                        <button
                          id={`btn-locker-delete-${index}`}
                          onClick={() => removeDoc(index)}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 cursor-pointer transition-all border border-red-100"
                          title="Remove custom requirement"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Attachment metadata */}
                  {item.attachmentName && (
                    <div
                      id={`locker-item-attachment-${index}`}
                      className="text-[11px] bg-slate-100/50 p-2 rounded-lg flex items-center justify-between border border-dashed border-slate-200"
                    >
                      <span className="text-slate-600 font-mono flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{item.attachmentName}</span>
                      </span>
                      <button
                        id={`btn-remove-attachment-${index}`}
                        onClick={() => removeAttachment(index)}
                        className="text-xs text-red-600 font-bold hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  )}

                  {/* Notes panel */}
                  <div className="pt-2 border-t border-slate-100 text-[11px]" id={`locker-item-notes-${index}`}>
                    {isEditingNote ? (
                      <div className="flex gap-2 items-center" id={`locker-note-form-${index}`}>
                        <input
                          id={`input-locker-note-${index}`}
                          type="text"
                          placeholder="e.g. Need to photocopy today, file at Main St Hall."
                          value={tempNoteText}
                          onChange={(e) => setTempNoteText(e.target.value)}
                          className="grow p-1.5 text-xs rounded-lg border focus:outline-none focus:ring-1 bg-white border-slate-300"
                        />
                        <button
                          id={`btn-save-note-${index}`}
                          onClick={() => saveNote(index)}
                          className="px-2.5 py-1 text-xs bg-slate-800 text-white font-semibold rounded-lg hover:bg-slate-900 cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-slate-500 leading-relaxed" id={`locker-note-text-row-${index}`}>
                        {item.note ? (
                          <span className="italic">
                            <span className="font-bold text-slate-700">Note:</span> {item.note}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">No preparation notes logged.</span>
                        )}
                        <button
                          id={`btn-edit-note-${index}`}
                          onClick={() => startEditingNote(index)}
                          className="text-blue-900 font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>{item.note ? "Edit" : "Add Note"}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add custom document bar */}
          <div
            id="add-custom-document-bar"
            className={`p-3 rounded-xl border flex items-center gap-2 bg-slate-50/50 ${
              isHighContrast ? "border-yellow-400" : "border-slate-200"
            }`}
          >
            <input
              id="input-new-custom-doc"
              type="text"
              placeholder="Add other custom required file (e.g. Power of Attorney, Trust Deed)..."
              value={newCustomDoc}
              onChange={(e) => setNewCustomDoc(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") addCustomDoc();
              }}
              className={`grow text-xs p-2 rounded-lg border focus:outline-none focus:ring-1 ${
                isHighContrast
                  ? "bg-black border-yellow-400 text-yellow-400"
                  : "bg-white border-slate-300 text-slate-700 focus:ring-blue-900"
              }`}
            />
            <button
              id="btn-add-custom-doc"
              onClick={addCustomDoc}
              className={`px-3 py-2 rounded-lg text-xs font-bold shrink-0 cursor-pointer transition-all flex items-center gap-1 ${
                isHighContrast
                  ? "bg-yellow-400 text-black font-bold hover:bg-yellow-300"
                  : "bg-slate-800 hover:bg-slate-900 text-white"
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Add</span>
            </button>
          </div>

          {/* Bookings Section */}
          {currentUserBookings && currentUserBookings.length > 0 && (
            <div id="locker-bookings-section" className="mt-8 space-y-4 pt-6 border-t border-slate-200">
              <h4 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-blue-900" />
                My Registered Civic Bookings
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {currentUserBookings.map((b: any, idx: number) => (
                  <div
                    key={b.bookingId || idx}
                    id={`booking-card-row-${b.bookingId || idx}`}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                      isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-white border-slate-200"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-teal-600 bg-teal-50 px-2 py-0.5 rounded border border-teal-100">
                          {b.status}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">{b.bookingId}</span>
                      </div>
                      <h5 className="font-bold text-xs text-slate-800 leading-snug">{b.serviceName}</h5>
                      <div className="flex gap-4 text-[11px] text-slate-500 pt-1">
                        <span>🗓️ {b.date}</span>
                        <span>⏰ {b.time}</span>
                      </div>
                      {b.comments && (
                        <p className="text-[11px] text-slate-400 italic bg-slate-50 p-2 rounded border mt-2 line-clamp-2">
                          "{b.comments}"
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
