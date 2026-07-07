/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { CivicService } from "../types";
import { Search, Info, Clock, CreditCard, ChevronRight, CheckCircle2, Bot, CheckSquare } from "lucide-react";

interface ServicesHubProps {
  services: CivicService[];
  onAskCompanion: (serviceName: string) => void;
  onSendToLocker: (service: CivicService) => void;
  onApplyOnline: (service: CivicService) => void;
  contrastMode: "light" | "high-contrast";
}

const categories = [
  { id: "all", name: "All Services" },
  { id: "permitting", name: "Permitting & Licenses" },
  { id: "social", name: "Assistance & Welfare" },
  { id: "safety", name: "Public Health & Safety" },
  { id: "utilities", name: "Utilities & Garbage" },
  { id: "elections", name: "Elections & Voting" }
];

export default function ServicesHub({
  services,
  onAskCompanion,
  onSendToLocker,
  onApplyOnline,
  contrastMode
}: ServicesHubProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [expandedServiceId, setExpandedServiceId] = useState<string | null>(null);

  const isHighContrast = contrastMode === "high-contrast";

  const filteredServices = services.filter((service) => {
    const matchesSearch =
      service.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      service.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      service.requirements.some((req) => req.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCategory = selectedCategory === "all" || service.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const toggleExpand = (id: string) => {
    setExpandedServiceId(expandedServiceId === id ? null : id);
  };

  return (
    <div id="services-hub-wrapper" className="space-y-6">
      {/* Search and Category Filter bar */}
      <div
        id="search-and-filter-container"
        className={`p-4 rounded-xl border flex flex-col md:flex-row gap-4 justify-between items-center ${
          isHighContrast ? "bg-black border-yellow-400" : "bg-white border-slate-200 shadow-xs"
        }`}
      >
        <div className="relative w-full md:w-72" id="search-input-group">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            id="input-search-services"
            type="text"
            placeholder="Search services or documents..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`w-full pl-9 pr-4 py-2 text-sm rounded-lg border focus:outline-none focus:ring-1 focus:border-transparent ${
              isHighContrast
                ? "bg-black border-yellow-400 text-yellow-400 focus:ring-yellow-400 placeholder-yellow-600"
                : "bg-slate-50 border-slate-300 text-slate-800 focus:ring-blue-900 placeholder-slate-400"
            }`}
          />
        </div>

        {/* Categories Pills */}
        <div className="flex flex-wrap gap-2 w-full md:w-auto justify-start md:justify-end" id="category-pills">
          {categories.map((cat) => (
            <button
              key={cat.id}
              id={`btn-cat-${cat.id}`}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer transition-all ${
                selectedCategory === cat.id
                  ? isHighContrast
                    ? "bg-yellow-400 text-black border-yellow-400 font-bold"
                    : "bg-blue-900 text-white border-blue-900"
                  : isHighContrast
                    ? "bg-black border-yellow-400 text-yellow-400 hover:bg-yellow-950"
                    : "bg-white border-slate-300 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Services Grid/List */}
      <div className="space-y-4" id="services-list-container">
        {filteredServices.length === 0 ? (
          <div
            id="no-services-found"
            className={`p-8 text-center rounded-xl border ${
              isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-slate-50 border-slate-200 text-slate-500"
            }`}
          >
            <Info className="w-8 h-8 mx-auto mb-2 text-slate-400" />
            <p className="font-semibold text-sm">No municipal services found matching your query.</p>
            <p className="text-xs text-slate-400 mt-1">Try resetting the category filter or searching for simpler keywords.</p>
          </div>
        ) : (
          filteredServices.map((service) => {
            const isExpanded = expandedServiceId === service.id;
            return (
              <div
                key={service.id}
                id={`service-card-${service.id}`}
                className={`border rounded-xl transition-all duration-200 overflow-hidden ${
                  isHighContrast
                    ? "bg-black border-yellow-400 text-yellow-400"
                    : "bg-white border-slate-200 hover:border-slate-300 shadow-xs"
                }`}
              >
                {/* Header Summary Row */}
                <div
                  id={`service-header-${service.id}`}
                  onClick={() => toggleExpand(service.id)}
                  className="p-4 flex items-start justify-between gap-4 cursor-pointer hover:bg-slate-50/50 transition-all"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        id={`service-category-tag-${service.id}`}
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                          isHighContrast
                            ? "border-yellow-400 text-yellow-400"
                            : service.category === "permitting"
                              ? "bg-blue-50 text-blue-800 border-blue-200"
                              : service.category === "social"
                                ? "bg-green-50 text-green-800 border-green-200"
                                : service.category === "safety"
                                  ? "bg-red-50 text-red-800 border-red-200"
                                  : service.category === "utilities"
                                    ? "bg-amber-50 text-amber-800 border-amber-200"
                                    : "bg-purple-50 text-purple-800 border-purple-200"
                        }`}
                      >
                        {service.category === "permitting"
                          ? "Permits & Licenses"
                          : service.category === "social"
                            ? "Assistance"
                            : service.category === "safety"
                              ? "Health & Safety"
                              : service.category === "utilities"
                                ? "Utilities"
                                : "Voting & Elections"}
                      </span>
                    </div>
                    <h3 className="font-semibold text-base tracking-tight text-slate-900 pr-4">{service.name}</h3>
                    <p className="text-xs text-slate-500 line-clamp-2 md:line-clamp-none">{service.description}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <ChevronRight
                      className={`w-5 h-5 text-slate-400 transition-transform duration-200 ${
                        isExpanded ? "rotate-90" : ""
                      }`}
                    />
                  </div>
                </div>

                {/* Collapsible Expanded Details */}
                {isExpanded && (
                  <div
                    id={`service-expanded-${service.id}`}
                    className={`p-4 border-t bg-slate-50/60 transition-all ${
                      isHighContrast ? "border-yellow-400 bg-neutral-900 text-yellow-400" : "border-slate-100"
                    }`}
                  >
                    {/* Key Attributes Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4" id={`service-metrics-${service.id}`}>
                      <div className="flex items-center gap-3 p-3 rounded-lg border border-slate-200/60 bg-white">
                        <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                        <div>
                          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Processing Time</p>
                          <p className="text-xs font-semibold text-slate-700">{service.processingTime}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 p-3 rounded-lg border border-slate-200/60 bg-white">
                        <CreditCard className="w-4 h-4 text-slate-400 shrink-0" />
                        <div>
                          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Application Fees</p>
                          <p className="text-xs font-semibold text-slate-700">{service.fees}</p>
                        </div>
                      </div>
                    </div>

                    {/* Requirements checklist */}
                    <div className="space-y-2.5 mb-5" id={`service-reqs-${service.id}`}>
                      <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-slate-500" />
                        Required Application Documents
                      </h4>
                      <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                        {service.requirements.map((req, i) => (
                          <li
                            key={i}
                            className={`flex items-start gap-2 p-2 rounded-lg bg-white border border-slate-100 ${
                              isHighContrast ? "text-yellow-400 bg-black border-yellow-600" : "text-slate-600"
                            }`}
                          >
                            <span className="text-[10px] font-bold bg-slate-100 text-slate-600 w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                              {i + 1}
                            </span>
                            <span>{req}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Quick actions for service */}
                    <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-200/40" id={`service-actions-${service.id}`}>
                      {service.onlineAction && (
                        <button
                          id={`btn-apply-online-${service.id}`}
                          onClick={() => onApplyOnline(service)}
                          className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                            isHighContrast
                              ? "bg-yellow-400 text-black font-bold hover:bg-yellow-300"
                              : "bg-blue-900 hover:bg-blue-800 text-white"
                          }`}
                        >
                          {service.onlineAction}
                        </button>
                      )}

                      <button
                        id={`btn-add-locker-${service.id}`}
                        onClick={() => onSendToLocker(service)}
                        className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                          isHighContrast
                            ? "bg-black text-yellow-400 border border-yellow-400 hover:bg-yellow-950"
                            : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                        }`}
                      >
                        <CheckSquare className="w-3.5 h-3.5" />
                        <span>Add to Prep Checklist</span>
                      </button>

                      <button
                        id={`btn-ask-bot-${service.id}`}
                        onClick={() => onAskCompanion(service.name)}
                        className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                          isHighContrast
                            ? "bg-black text-yellow-400 border border-yellow-400 hover:bg-yellow-950"
                            : "bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200"
                        }`}
                      >
                        <Bot className="w-3.5 h-3.5" />
                        <span>Ask AI about Requirements</span>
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
