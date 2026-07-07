/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Eye, Type, Globe, Check } from "lucide-react";

interface AccessibilityControlsProps {
  contrastMode: "light" | "high-contrast";
  setContrastMode: (mode: "light" | "high-contrast") => void;
  fontSize: "normal" | "large" | "xlarge";
  setFontSize: (size: "normal" | "large" | "xlarge") => void;
  language: string;
  setLanguage: (lang: string) => void;
}

export const languages = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "es", name: "Spanish", nativeName: "Español" },
  { code: "zh", name: "Chinese", nativeName: "中文" },
  { code: "tl", name: "Tagalog", nativeName: "Tagalog" },
  { code: "vi", name: "Vietnamese", nativeName: "Tiếng Việt" }
];

export default function AccessibilityControls({
  contrastMode,
  setContrastMode,
  fontSize,
  setFontSize,
  language,
  setLanguage
}: AccessibilityControlsProps) {
  const isHighContrast = contrastMode === "high-contrast";

  return (
    <div
      id="accessibility-controls-container"
      className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-4 transition-all duration-300 ${
        isHighContrast
          ? "bg-black border-yellow-400 text-yellow-400"
          : "bg-slate-50 border-slate-200 text-slate-700"
      }`}
    >
      {/* Contrast and Size adjustment */}
      <div className="flex flex-wrap items-center gap-3" id="acc-visual-controls">
        <button
          id="btn-toggle-contrast"
          onClick={() => setContrastMode(isHighContrast ? "light" : "high-contrast")}
          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-2 cursor-pointer transition-all ${
            isHighContrast
              ? "bg-yellow-400 text-black border-yellow-400 hover:bg-yellow-300"
              : "bg-white border-slate-300 hover:bg-slate-100 text-slate-700"
          }`}
          title="Toggle High Contrast Mode (WCAG Compliance)"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>{isHighContrast ? "Standard Contrast" : "High Contrast"}</span>
        </button>

        <div className="flex items-center gap-1.5 border rounded-lg p-1 bg-white" id="acc-font-toggles">
          <span className="text-xs font-semibold px-2 text-slate-500 flex items-center gap-1">
            <Type className="w-3.5 h-3.5" /> Size:
          </span>
          {(["normal", "large", "xlarge"] as const).map((size) => (
            <button
              key={size}
              id={`btn-font-${size}`}
              onClick={() => setFontSize(size)}
              className={`px-2 py-1 text-xs rounded font-medium capitalize cursor-pointer transition-all ${
                fontSize === size
                  ? isHighContrast
                    ? "bg-black text-yellow-400 border border-yellow-400"
                    : "bg-blue-900 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {size === "normal" ? "A" : size === "large" ? "A+" : "A++"}
            </button>
          ))}
        </div>
      </div>

      {/* Language dropdown */}
      <div className="flex items-center gap-2" id="acc-lang-selector">
        <span className="text-xs font-semibold flex items-center gap-1 text-slate-500">
          <Globe className="w-3.5 h-3.5" /> Language:
        </span>
        <div className="relative inline-block text-left">
          <select
            id="select-language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className={`text-xs font-medium rounded-lg px-2.5 py-1.5 border shadow-xs focus:outline-none focus:ring-1 cursor-pointer transition-all ${
              isHighContrast
                ? "bg-black border-yellow-400 text-yellow-400 focus:ring-yellow-400"
                : "bg-white border-slate-300 text-slate-700 focus:ring-blue-900 focus:border-blue-900"
            }`}
          >
            {languages.map((lang) => (
              <option key={lang.code} value={lang.code} className="text-black bg-white">
                {lang.nativeName} ({lang.name})
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
