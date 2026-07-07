/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { CivicStats } from "../types";
import { TrendingUp, BarChart2, CheckCircle, ShieldAlert, Award, AlertCircle, RefreshCw } from "lucide-react";

interface TransparencyStatsProps {
  contrastMode: "light" | "high-contrast";
}

export default function TransparencyStats({ contrastMode }: TransparencyStatsProps) {
  const isHighContrast = contrastMode === "high-contrast";
  const [stats, setStats] = useState<CivicStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/stats");
      const data = await res.json();
      setStats(data);
    } catch (e) {
      console.error("Failed to load stats:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div id="stats-loading-box" className="p-12 text-center flex flex-col items-center justify-center space-y-3">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-slate-300 border-t-slate-800" />
        <p className="text-xs text-slate-500">Compiling real-time municipal transparency statistics...</p>
      </div>
    );
  }

  if (!stats) {
    return (
      <div id="stats-error-box" className="p-8 text-center border rounded-xl border-dashed border-slate-200">
        <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
        <p className="text-sm font-semibold text-slate-700">Failed to load statistics.</p>
        <button
          onClick={fetchStats}
          className="mt-3 px-3 py-1.5 text-xs bg-slate-800 text-white rounded-lg cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  // Calculate resolution percentage
  const total = stats.totalIssues || 1;
  const resolutionRate = Math.round((stats.resolvedIssues / total) * 100);

  // Maximum value for bar chart normalization
  const counts = Object.values(stats.categoryDistribution) as number[];
  const maxCount = counts.length > 0 ? Math.max(...counts) : 1;

  return (
    <div id="transparency-stats-wrapper" className="space-y-6">
      {/* Upper Refresh Header */}
      <div className="flex justify-between items-center pb-2 border-b border-slate-100" id="stats-header">
        <div>
          <h3 className="font-semibold text-sm uppercase tracking-wider text-slate-800">
            Municipal Efficiency & Transparency
          </h3>
          <p className="text-xs text-slate-400">Live operational benchmarks and resolution counts of public filings.</p>
        </div>

        <button
          id="btn-refresh-stats"
          onClick={fetchStats}
          className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-500 cursor-pointer transition-all flex items-center gap-1 text-[10px] font-bold"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Live</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="stats-metrics-grid">
        <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-1">
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Filed Issues</p>
          <p className="text-2xl font-bold text-slate-800">{stats.totalIssues}</p>
          <p className="text-[10px] text-slate-500">Recorded since 2026 launch</p>
        </div>

        <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-1">
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Fully Resolved</p>
          <div className="flex items-baseline gap-1.5">
            <p className="text-2xl font-bold text-emerald-600">{stats.resolvedIssues}</p>
            <span className="text-xs text-emerald-600 font-bold bg-emerald-50 px-1 py-0.5 rounded border border-emerald-100">
              {resolutionRate}% Rate
            </span>
          </div>
          <p className="text-[10px] text-slate-500">Closed & confirmed fixed</p>
        </div>

        <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-1">
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">In Active Repair</p>
          <p className="text-2xl font-bold text-blue-900">{stats.inProgressIssues}</p>
          <p className="text-[10px] text-slate-500">Municipal crews dispatched</p>
        </div>

        <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-1">
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Resolution Turnaround</p>
          <p className="text-2xl font-bold text-slate-800">{stats.averageDaysToResolve} Days</p>
          <p className="text-[10px] text-slate-500">Average response to complete</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="stats-charts-grid">
        {/* Category breakdown bar chart */}
        <div
          id="stats-category-chart"
          className={`p-5 rounded-xl border space-y-4 ${
            isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-white border-slate-200"
          }`}
        >
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <BarChart2 className="w-4 h-4 text-slate-500" />
            Report Counts By Category
          </h4>

          <div className="space-y-3.5 pt-1" id="category-bars-list">
            {Object.entries(stats.categoryDistribution).map(([category, rawCount]) => {
              const count = rawCount as number;
              const pct = maxCount > 0 ? Math.round((count / maxCount) * 100) : 0;
              return (
                <div key={category} id={`stats-bar-${category}`} className="space-y-1 text-xs">
                  <div className="flex justify-between items-center text-slate-600">
                    <span className="font-semibold text-slate-800">{category}</span>
                    <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-[10px] text-slate-500 font-bold">
                      {count} {count === 1 ? "report" : "reports"}
                    </span>
                  </div>
                  {/* Custom SVG Bar */}
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden relative">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isHighContrast
                          ? "bg-yellow-400"
                          : category === "Roads & Streets"
                            ? "bg-blue-900"
                            : category === "Public Safety"
                              ? "bg-red-700"
                              : category === "Sanitation & Waste"
                                ? "bg-amber-600"
                                : "bg-teal-600"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Resolution Speed and Award gauge */}
        <div
          id="stats-resolution-gauge"
          className={`p-5 rounded-xl border flex flex-col justify-between space-y-4 ${
            isHighContrast ? "bg-black border-yellow-400 text-yellow-400" : "bg-white border-slate-200"
          }`}
        >
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <CheckCircle className="w-4 h-4 text-slate-500" />
            Operational Resolution Index
          </h4>

          {/* Gauge representation */}
          <div className="flex items-center gap-5 py-4" id="stats-gauge-container">
            <div className="relative w-28 h-28 flex items-center justify-center shrink-0" id="stats-gauge-circle">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="56"
                  cy="56"
                  r="44"
                  strokeWidth="8"
                  stroke="rgba(0,0,0,0.05)"
                  fill="transparent"
                />
                <circle
                  cx="56"
                  cy="56"
                  r="44"
                  strokeWidth="8"
                  stroke="#16a34a"
                  fill="transparent"
                  strokeDasharray={2 * Math.PI * 44}
                  strokeDashoffset={2 * Math.PI * 44 * (1 - resolutionRate / 100)}
                />
              </svg>
              <div className="absolute text-center">
                <p className="text-lg font-bold text-slate-800">{resolutionRate}%</p>
                <p className="text-[8px] uppercase font-bold text-slate-400">Resolved</p>
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-600" id="stats-gauge-copy">
              <div className="flex items-start gap-2">
                <Award className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-800">State Standard Achieved</p>
                  <p className="text-slate-500 leading-relaxed text-[11px]">Our city ranks in the top 15% state-wide for pothole repair times and emergency lighting response.</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-blue-900 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-800">Safety Priority Pledge</p>
                  <p className="text-slate-500 leading-relaxed text-[11px]">All High-Priority issues undergo automated AI triage and dispatch within 2 hours of filing.</p>
                </div>
              </div>
            </div>
          </div>

          <div
            id="stats-citizen-advocacy"
            className={`p-3 rounded-lg border text-[11px] leading-relaxed flex items-center gap-2 ${
              isHighContrast
                ? "bg-neutral-900 border-yellow-400"
                : "bg-slate-50 border-slate-100 text-slate-500"
            }`}
          >
            <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Community engagement increased by <strong>18%</strong> this month, accelerating response times as local crews target highly voted reports first.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
