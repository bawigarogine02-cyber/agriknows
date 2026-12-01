"use client";

import { Crop } from "@/lib/db/repository";
import { BookOpen, LoaderCircle, Sparkles, Upload, X } from "lucide-react";
import { useState } from "react";
import type { ResearchPublication } from "@/lib/db/repository";

interface PublishResearchModalProps {
  isOpen: boolean;
  crops: Crop[];
  userRole?: string;
  initialPublication?: ResearchPublication | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function PublishResearchModal({
  isOpen,
  crops,
  userRole,
  initialPublication = null,
  onClose,
  onSuccess,
}: PublishResearchModalProps) {
  const [title, setTitle] = useState(() => initialPublication?.title || "");
  const [abstract, setAbstract] = useState(() => initialPublication?.abstract || "");
  const [cropType, setCropType] = useState(() => initialPublication?.crop_type || crops[0]?.name || "");
  const [soilType, setSoilType] = useState(() => initialPublication?.soil_type || "");
  const [pdfUrl, setPdfUrl] = useState(() => initialPublication?.pdf_url || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  const isAdmin = userRole === "admin";

  if (!isOpen) return null;

  async function handleAiAutofill() {
    if (!title.trim() || !cropType) {
      setError("Enter a study title and target crop type before using AI autofill.");
      return;
    }
    if (
      abstract.trim() &&
      !window.confirm("AI autofill will replace the current abstract. Continue?")
    ) {
      return;
    }

    setError("");
    setIsGenerating(true);
    try {
      const response = await fetch("/api/research/compose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "research",
          title,
          crop: cropType,
          soil: soilType,
          existing_abstract: abstract,
        }),
      });
      const data: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof data === "object" &&
          data !== null &&
          "error" in data &&
          typeof data.error === "string"
            ? data.error
            : "Unable to generate an AI draft.";
        throw new Error(message);
      }
      if (
        typeof data !== "object" ||
        data === null ||
        !("draft" in data) ||
        typeof data.draft !== "object" ||
        data.draft === null ||
        !("abstract" in data.draft) ||
        typeof data.draft.abstract !== "string"
      ) {
        throw new Error("Gemini returned an incomplete abstract draft. Please try again.");
      }

      setAbstract(data.draft.abstract);
    } catch (generationError) {
      setError(
        generationError instanceof Error
          ? generationError.message
          : "Unable to generate an AI draft."
      );
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isGenerating) return;
    if (!title.trim() || !abstract.trim() || !cropType) {
      setError("Please fill out study title, abstract summary, and crop type.");
      return;
    }
    setError("");
    setIsSubmitting(true);

    try {
      const res = await fetch(
        initialPublication
          ? isAdmin
            ? `/api/admin/research/${initialPublication.id}`
            : `/api/publications/${initialPublication.id}`
          : "/api/publications",
        {
        method: initialPublication ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          abstract: abstract.trim(),
          crop_type: cropType,
          soil_type: soilType,
          pdf_url: pdfUrl.trim()
        })
      });

      if (!res.ok) {
        const data: { error?: string } = await res.json();
        throw new Error(data.error || `Failed to ${initialPublication ? "update" : "publish"} research paper.`);
      }

      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save the research paper.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e0f5eb] text-[#16875f]">
              <BookOpen size={22} />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-[#123d35]">
                {initialPublication ? "Update Agricultural Research Paper" : "Publish Agricultural Research Paper"}
              </h2>
              <p className="text-xs text-slate-500">Contribute peer-reviewed agricultural findings.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting || isGenerating}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {error && <div className="mt-4 rounded-xl bg-[#fff5ef] p-3 text-sm text-[#9a3c20]">{error}</div>}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f3faf6] p-3">
          <p className="text-xs text-slate-600">AI drafts need review; study methods and findings are not invented.</p>
          <button
            type="button"
            onClick={() => void handleAiAutofill()}
            disabled={isSubmitting || isGenerating}
            className="inline-flex items-center gap-2 rounded-lg border border-[#16875f] px-3 py-2 text-xs font-bold text-[#16875f] hover:bg-[#e0f5eb] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isGenerating ? <LoaderCircle size={15} className="animate-spin" /> : <Sparkles size={15} />}
            {isGenerating ? "Generating..." : "Autofill with AI"}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <fieldset disabled={isSubmitting || isGenerating} className="contents">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">Study Title *</label>
            <input
              type="text"
              required
              placeholder="e.g. Comparative Analysis of Bio-Fertilization in Tropical Maize Cultivation"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#16875f]"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">Target Crop Type *</label>
              <select
                required
                value={cropType}
                onChange={(e) => setCropType(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-[#16875f]"
              >
                {!cropType && <option value="" disabled>Select a crop</option>}
                {crops.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">Soil Type Tag</label>
              <input
                type="text"
                placeholder="e.g. Acidic Clay / Loam"
                value={soilType}
                onChange={(e) => setSoilType(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#16875f]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">Abstract Summary *</label>
            <textarea
              rows={4}
              required
              placeholder="Provide a concise summary of your research methodology, field trials, and core findings..."
              value={abstract}
              onChange={(e) => setAbstract(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 p-3.5 text-sm outline-none focus:border-[#16875f]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">PDF / Publication Link (Optional)</label>
            <input
              type="url"
              placeholder="https://journal.agrikms.org/papers/bio-fertilization-2026.pdf"
              value={pdfUrl}
              onChange={(e) => setPdfUrl(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#16875f]"
            />
          </div>

          <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isGenerating}
              className="inline-flex items-center gap-2 rounded-xl bg-[#16875f] px-6 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#064b3b] disabled:opacity-50"
            >
              <Upload size={16} />
              {isSubmitting ? "Saving..." : initialPublication ? "Update Research" : "Publish Research"}
            </button>
          </div>
          </fieldset>
        </form>
      </div>
    </div>
  );
}
