import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useWorkOrderDetail } from "../hooks/useWorkOrderDetail";
import { useUploadCompletionProof } from "../hooks/useUploadCompletionProof";
import { Button } from "@/components/ui/Button";

const DRAFT_STORAGE_PREFIX = "civicsaathi_wo_proof_draft_";

export const UploadCompletionProofPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const woId = id ?? "WO-2026-000801";

  const { data: workOrder } = useWorkOrderDetail(woId);
  const { mutateAsync: uploadProof, isPending } = useUploadCompletionProof(woId);

  // Form state
  const [remarks, setRemarks] = useState<string>("");
  const [areaBarricaded, setAreaBarricaded] = useState<boolean>(true);
  const [safetyEquipment, setSafetyEquipment] = useState<boolean>(true);
  const [debrisCleared, setDebrisCleared] = useState<boolean>(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([
    "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&auto=format&fit=crop&q=70",
    "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&auto=format&fit=crop&q=70",
  ]);

  // Load saved draft on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`${DRAFT_STORAGE_PREFIX}${woId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.remarks !== undefined) setRemarks(parsed.remarks);
        if (parsed.areaBarricaded !== undefined) setAreaBarricaded(parsed.areaBarricaded);
        if (parsed.safetyEquipment !== undefined) setSafetyEquipment(parsed.safetyEquipment);
        if (parsed.debrisCleared !== undefined) setDebrisCleared(parsed.debrisCleared);
      }
    } catch {
      // Ignore storage errors
    }
  }, [woId]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      setSelectedFiles((prev) => [...prev, ...newFiles]);
      const newPreviews = newFiles.map((file) => URL.createObjectURL(file));
      setPreviews((prev) => [...prev, ...newPreviews]);
    }
  };

  const handleRemoveImage = (index: number) => {
    setPreviews((prev) => prev.filter((_, i) => i !== index));
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveDraft = () => {
    try {
      const draftData = {
        remarks,
        areaBarricaded,
        safetyEquipment,
        debrisCleared,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(`${DRAFT_STORAGE_PREFIX}${woId}`, JSON.stringify(draftData));
      toast.success("Draft saved successfully.");
    } catch {
      toast.error("Failed to save draft.");
    }
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      if (selectedFiles.length > 0) {
        formData.append("after_file", selectedFiles[0]);
      }
      if (remarks) {
        formData.append("remarks", remarks);
      }

      await uploadProof(formData);
      try {
        localStorage.removeItem(`${DRAFT_STORAGE_PREFIX}${woId}`);
      } catch {
        // Ignore storage clear errors
      }
      toast.success("Completion proof submitted successfully!");
      navigate(`/work-orders/${woId}`);
    } catch (err: any) {
      console.error("Failed to submit completion proof:", err);
      toast.error(err?.message || "Failed to submit completion proof.");
    }
  };

  const orderNumber = workOrder?.orderNumber ?? (woId.startsWith("WO-") ? woId : `WO-2026-000${woId}`);

  return (
    <div className="space-y-6 pb-16">
      {/* ── Breadcrumb ────────────────────────────────────────────────────── */}
      <nav className="flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant/70" aria-label="Breadcrumb">
        <button type="button" onClick={() => navigate("/work-orders")} className="hover:text-primary transition-colors">
          My Work Orders
        </button>
        <span className="material-symbols-outlined text-[14px]">chevron_right</span>
        <button type="button" onClick={() => navigate(`/work-orders/${woId}`)} className="hover:text-primary transition-colors">
          {orderNumber}
        </button>
        <span className="material-symbols-outlined text-[14px]">chevron_right</span>
        <span className="text-primary font-bold">Upload Proof</span>
      </nav>

      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
          Upload Completion Proof — {orderNumber}
        </h1>
        <p className="text-body-sm text-on-surface-variant mt-1">
          Provide detailed visual and written evidence of the resolved task for verification.
        </p>
      </div>

      {/* ── 30 / 70 Grid ──────────────────────────────────────────────────── */}
      <form onSubmit={handleSubmitProof} className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 items-start">
        {/* ════════════════════ LEFT PANEL ════════════════════ */}
        <div className="space-y-6">
          {/* Complaint Info Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-blue-700 pb-3 border-b border-outline-variant/30">
              <span className="material-symbols-outlined text-[20px]">warning</span>
              <h3 className="text-title-sm font-bold text-on-surface">Complaint Info</h3>
            </div>

            <div>
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-0.5">SUBJECT</p>
              <p className="text-body-sm font-bold text-on-surface">
                {workOrder?.title ?? "Severe Pothole Cluster - MG Road North"}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-0.5">PRIORITY</p>
              <div className="flex items-center gap-1.5 font-bold text-red-600 text-body-sm">
                <span className="w-2 h-2 rounded-full bg-red-600" />
                Critical
              </div>
            </div>

            <div>
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-0.5">ASSIGNED CONTRACTOR</p>
              <p className="text-body-sm font-semibold text-on-surface">
                {workOrder?.workerName ?? "Infrastructure Dev Corp."}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 flex items-center gap-2 text-body-sm text-on-surface-variant">
              <span className="material-symbols-outlined text-primary text-[18px]">location_on</span>
              <span className="font-semibold text-on-surface text-xs">Coordinates: 12.9716° N, 77.5946° E</span>
            </div>
          </div>

          {/* Submission Rules Card */}
          <div className="bg-amber-50/60 rounded-2xl border border-amber-200/80 p-5 shadow-sm space-y-3">
            <h4 className="text-title-sm font-bold text-amber-900">Submission Rules</h4>

            <ul className="space-y-2.5 text-xs text-amber-900 font-medium">
              <li className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[16px] text-amber-700 shrink-0 mt-0.5">info</span>
                <span>Minimum 2 photos from different angles required.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[16px] text-amber-700 shrink-0 mt-0.5">info</span>
                <span>Geo-tagging must be enabled on images.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[16px] text-amber-700 shrink-0 mt-0.5">info</span>
                <span>Ensure workers are not in the frame of "After" photos.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* ════════════════════ RIGHT PANEL ════════════════════ */}
        <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-6">
          {/* After-Work Photos Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-title-sm font-bold text-on-surface">After-Work Photos</h3>
              <span className="text-xs font-bold text-red-600">* Required</span>
            </div>

            {/* Drag & Drop Upload Zone */}
            <label className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-outline-variant/70 rounded-2xl cursor-pointer hover:border-primary/60 hover:bg-blue-50/20 transition-all text-center">
              <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                <span className="material-symbols-outlined text-[24px]">photo_camera</span>
              </div>
              <p className="text-body-md font-bold text-on-surface">Click to capture or drag photos</p>
              <p className="text-xs text-on-surface-variant mt-1">JPEG or PNG, Max 10MB per file</p>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {/* Photo Grid Previews */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {previews.map((src, index) => (
                <div key={index} className="relative group rounded-xl overflow-hidden aspect-video bg-slate-100 border border-outline-variant/40">
                  <img src={src} alt={`Uploaded proof ${index + 1}`} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-between p-2">
                    <span className="text-[10px] text-white font-mono bg-black/60 px-2 py-0.5 rounded">
                      IMG_00{index + 1}_GEO.jpg
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(index)}
                      className="w-7 h-7 rounded-full bg-red-600 text-white flex items-center justify-center shadow hover:bg-red-700"
                    >
                      <span className="material-symbols-outlined text-[16px]">close</span>
                    </button>
                  </div>
                </div>
              ))}

              {/* Add More Slot */}
              <label className="aspect-video rounded-xl border-2 border-dashed border-outline-variant/60 flex flex-col items-center justify-center cursor-pointer hover:border-primary/60 transition-colors text-on-surface-variant hover:text-primary">
                <span className="material-symbols-outlined text-[24px] mb-1">add_circle</span>
                <span className="text-xs font-bold">Add more</span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
            {/* TODO: Connect upload endpoint */}
          </div>

          {/* Remarks / Notes */}
          <div className="space-y-2">
            <label htmlFor="remarks" className="text-title-sm font-bold text-on-surface block">
              Remarks / Notes
            </label>
            <textarea
              id="remarks"
              rows={4}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Describe the work completed, any materials used, or specific challenges encountered during the process..."
              className="w-full p-4 text-body-sm bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary resize-none"
            />
          </div>

          {/* Safety & Cleanliness Checklist */}
          <div className="space-y-3">
            <h3 className="text-title-sm font-bold text-on-surface">Safety &amp; Cleanliness Checklist</h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { label: "Area barricaded", state: areaBarricaded, toggle: () => setAreaBarricaded(!areaBarricaded) },
                { label: "Safety equipment used", state: safetyEquipment, toggle: () => setSafetyEquipment(!safetyEquipment) },
                { label: "Debris cleared", state: debrisCleared, toggle: () => setDebrisCleared(!debrisCleared) },
              ].map(({ label, state, toggle }) => (
                <button
                  key={label}
                  type="button"
                  onClick={toggle}
                  className={`p-3.5 rounded-xl border font-bold text-xs text-left flex items-center gap-3 transition-all ${
                    state
                      ? "bg-blue-50/60 border-blue-600 text-blue-900"
                      : "bg-surface border-outline-variant/60 text-on-surface-variant hover:border-outline"
                  }`}
                  aria-pressed={state}
                >
                  <div className={`w-5 h-5 rounded flex items-center justify-center shrink-0 border ${
                    state ? "bg-blue-600 border-blue-600 text-white" : "border-outline-variant/60 bg-surface"
                  }`}>
                    {state && <span className="material-symbols-outlined text-[14px]">check</span>}
                  </div>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-outline-variant/30">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => navigate(-1)}
              className="h-11 px-5 rounded-xl border-outline-variant/60 font-semibold text-on-surface"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={handleSaveDraft}
              className="h-11 px-5 rounded-xl border-outline-variant/60 font-semibold text-on-surface"
            >
              Save Draft
            </Button>
            {/* TODO: Connect Save Draft endpoint */}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isPending}
              className="h-11 px-6 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl shadow-md flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">check_circle</span>
              Submit Completion Proof
            </Button>
            {/* TODO: Connect completion proof endpoint */}
          </div>
        </div>
      </form>
    </div>
  );
};

export default UploadCompletionProofPage;
