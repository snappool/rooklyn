"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";

const HANDLES_KEY = "rooklyn:handles";

export default function ProfilePage() {
  const [userId, setUserId] = useState("");
  const [cc, setCc] = useState("");
  const [li, setLi] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(HANDLES_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { userId?: string; cc?: string; li?: string };
      setUserId(parsed.userId ?? "");
      setCc(parsed.cc ?? "");
      setLi(parsed.li ?? "");
    } catch {
      // ignore
    }
  }, []);

  function save() {
    window.localStorage.setItem(
      HANDLES_KEY,
      JSON.stringify({ userId: userId.trim(), cc: cc.trim(), li: li.trim() })
    );
    setSaved(true);
  }

  return (
    <div className="p-6 max-w-4xl space-y-4">
      <h1 className="text-xl font-semibold">Profile</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 space-y-2">
          <div className="font-semibold text-sm">Rooklyn</div>
          <Input value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="User ID" />
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 space-y-2">
          <div className="font-semibold text-sm">Chess.com</div>
          <Input value={cc} onChange={(e) => setCc(e.target.value)} placeholder="Username" />
        </div>
        <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 space-y-2">
          <div className="font-semibold text-sm">Lichess</div>
          <Input value={li} onChange={(e) => setLi(e.target.value)} placeholder="Username" />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button
          onClick={save}
          className="rounded-md border border-zinc-700 px-3 py-1.5 text-xs hover:bg-zinc-800"
        >
          Save
        </button>
        {saved && <span className="text-xs text-emerald-400">Saved</span>}
      </div>
    </div>
  );
}