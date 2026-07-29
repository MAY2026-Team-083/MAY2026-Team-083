import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";

export const ResolutionHubPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const woId = id ?? "WO-2024-0892";

  // State
  const [resolutionNotes, setResolutionNotes] = useState<string>("");
  const [messages, setMessages] = useState([
    { id: 1, sender: "Suresh K.", initials: "SK", text: "Arrival on site in 10 mins. Bringing the heavy excavator.", time: "09:12 AM", isMe: false },
    { id: 2, sender: "Me", initials: "JD", text: "Copy that. Traffic is heavy near the circle, take the service road.", time: "09:15 AM", isMe: true },
  ]);
  const [newMessage, setNewMessage] = useState<string>("");
  const [isResolving, setIsResolving] = useState<boolean>(false);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    setMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        sender: "Me",
        initials: "JD",
        text: newMessage,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        isMe: true,
      },
    ]);
    setNewMessage("");
    // TODO: Connect live team messaging
  };

  const handleMarkResolved = () => {
    setIsResolving(true);
    // TODO: Connect completion proof upload endpoint
    setTimeout(() => {
      setIsResolving(false);
      navigate(`/work-orders/${woId}`);
    }, 600);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* ── Breadcrumb ────────────────────────────────────────────────────── */}
      <nav className="flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant/70" aria-label="Breadcrumb">
        <button type="button" onClick={() => navigate("/work-orders")} className="hover:text-primary transition-colors uppercase tracking-wider">
          WORK ORDERS
        </button>
        <span className="material-symbols-outlined text-[14px]">chevron_right</span>
        <span className="text-primary font-bold">{woId}</span>
      </nav>

      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Broken Water Main - Sector 4
          </h1>
          <div className="flex items-center gap-3 mt-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-red-600" />
              Critical Priority
            </span>
            <span className="px-3 py-0.5 rounded-md bg-blue-100 text-blue-800 text-xs font-bold">
              In Progress
            </span>
            <span className="text-xs text-on-surface-variant font-medium flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">schedule</span>
              Assigned 2h ago
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="md"
            className="h-10 px-4 rounded-xl border-outline-variant/60 font-semibold text-on-surface flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">edit_note</span>
            Add Progress Note
          </Button>

          <Button
            type="button"
            variant="primary"
            size="md"
            className="h-10 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">directions_walk</span>
            On-site
          </Button>
        </div>
      </div>

      {/* ── 2x2 Grid (Desktop 2 cols) ────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* ════════════════════ LEFT COLUMN ════════════════════ */}
        <div className="space-y-6">
          {/* Complaint Context */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-title-md font-extrabold text-on-surface">Complaint Context</h3>
              <span className="material-symbols-outlined text-on-surface-variant/60 text-[20px]">info</span>
            </div>

            <p className="text-body-md text-on-surface-variant leading-relaxed">
              Multiple residents reported a major leak near the community center. The water pressure in blocks A and B has dropped significantly. Visual inspection suggests a primary pipe burst beneath the sidewalk.
            </p>

            <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 text-body-sm">
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">REPORTER</p>
                <p className="font-bold text-on-surface mt-0.5">Amit Sharma (Resident)</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">CONTACT</p>
                <p className="font-bold text-on-surface mt-0.5">+91 98765 43210</p>
              </div>
            </div>
          </div>

          {/* Resolution Hub */}
          <div className="bg-surface rounded-2xl border-l-4 border-l-amber-600 border border-outline-variant/50 p-6 shadow-sm space-y-4">
            <h3 className="text-title-md font-extrabold text-on-surface">Resolution Hub</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Photo Upload Zone */}
              <label className="p-6 border-2 border-dashed border-outline-variant/70 rounded-2xl cursor-pointer hover:border-amber-600 hover:bg-amber-50/20 transition-all flex flex-col items-center justify-center text-center">
                <span className="material-symbols-outlined text-[32px] text-on-surface-variant/60 mb-2">photo_camera</span>
                <p className="text-body-sm font-bold text-on-surface">Upload Completion Photos</p>
                <p className="text-[11px] text-on-surface-variant mt-1">JPG, PNG up to 10MB</p>
                <input type="file" multiple accept="image/*" className="hidden" />
              </label>

              {/* Resolution Notes & CTA */}
              <div className="flex flex-col justify-between space-y-3">
                <textarea
                  rows={4}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Describe the final resolution..."
                  className="w-full p-3 text-body-sm bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none flex-1"
                />

                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  onClick={handleMarkResolved}
                  isLoading={isResolving}
                  className="w-full h-11 bg-amber-800 hover:bg-amber-900 text-white font-extrabold rounded-xl shadow-md flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">check_circle</span>
                  Mark as Resolved
                </Button>
              </div>
            </div>
            {/* TODO: Connect completion proof upload endpoint */}
          </div>
        </div>

        {/* ════════════════════ RIGHT COLUMN ════════════════════ */}
        <div className="space-y-6">
          {/* Map Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm overflow-hidden relative">
            <div className="h-52 bg-[#e8eedc] relative overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=600&auto=format&fit=crop&q=70"
                alt="Map preview"
                className="w-full h-full object-cover"
              />
              <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded-xl text-xs font-bold text-on-surface shadow-md flex items-center gap-1.5">
                <span className="material-symbols-outlined text-blue-600 text-[16px]">navigation</span>
                Sector 4 Main Road
              </div>
            </div>
            {/* TODO: Connect GIS service */}
          </div>

          {/* Team Comms Panel */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-4 flex flex-col justify-between min-h-[340px]">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/30">
              <h3 className="text-title-sm font-bold text-on-surface">Team Comms</h3>
              <div className="flex items-center gap-1">
                <div className="w-6 h-6 rounded-full bg-slate-700 text-white text-[10px] font-bold flex items-center justify-center">SK</div>
                <div className="w-6 h-6 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center -ml-2">JD</div>
                <span className="text-xs text-on-surface-variant font-bold ml-1">+2</span>
              </div>
            </div>

            {/* Chat Messages */}
            <div className="space-y-3 flex-1 overflow-y-auto max-h-[220px] pr-1">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex items-start gap-2.5 ${msg.isMe ? "justify-end" : "justify-start"}`}>
                  {!msg.isMe && (
                    <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center justify-center shrink-0">
                      {msg.initials}
                    </div>
                  )}

                  <div className={`max-w-[80%] space-y-1 ${msg.isMe ? "text-right" : "text-left"}`}>
                    <div className={`p-3 rounded-2xl text-body-sm leading-relaxed ${
                      msg.isMe
                        ? "bg-blue-600 text-white rounded-tr-none"
                        : "bg-surface-container-low text-on-surface rounded-tl-none border border-outline-variant/40"
                    }`}>
                      {msg.text}
                    </div>
                    <p className="text-[10px] text-on-surface-variant font-medium">
                      {!msg.isMe && `${msg.sender} • `}{msg.time}
                    </p>
                  </div>

                  {msg.isMe && (
                    <div className="w-7 h-7 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                      {msg.initials}
                    </div>
                  )}
                </div>
              ))}

              <div className="flex justify-center pt-2">
                <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-[10px] font-extrabold tracking-wider uppercase">
                  WORK STATUS: ON-SITE
                </span>
              </div>
            </div>

            {/* Message Input */}
            <form onSubmit={handleSendMessage} className="flex items-center gap-2 pt-3 border-t border-outline-variant/30">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Send a message..."
                className="flex-1 px-4 h-10 text-body-sm bg-surface-container-lowest border border-outline-variant rounded-full text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                type="submit"
                className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center hover:bg-blue-700 transition-colors shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]">send</span>
              </button>
            </form>
            {/* TODO: Connect live team messaging */}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResolutionHubPage;
