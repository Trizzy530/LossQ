"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "https://lossq-production.up.railway.app";
const SOUND_KEY = "lossq_request_chime";

type Alert = { id: number; request_id: number; insured_name: string; created_at: string; read: boolean };

function token() {
  return sessionStorage.getItem("lossq_tab_token") || localStorage.getItem("lossq_token");
}

function chime(context: AudioContext) {
  if (context.state !== "running") return;
  const start = context.currentTime;
  for (const [index, frequency] of [660, 880].entries()) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const time = start + index * 0.12;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.08, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(time);
    oscillator.stop(time + 0.17);
  }
}

export default function LossRunAlertBell() {
  const pathname = usePathname();
  const visible = /^\/(dashboard|carrier-workspace|loss-run-requests)(\/|$)/.test(pathname);
  const [open, setOpen] = useState(false);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [unread, setUnread] = useState(0);
  const [available, setAvailable] = useState(false);
  const [sound, setSound] = useState(false);
  const [notice, setNotice] = useState("");
  const audio = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (!visible) return;
    const controller = new AbortController();
    let latest: number | undefined;
    let account: string | null = null;
    let busy = false;

    async function refresh() {
      const credential = token();
      if (account !== credential || !credential) {
        account = credential;
        latest = undefined;
        setAvailable(false);
        setAlerts([]);
        setUnread(0);
      }
      if (!credential || busy) return;
      busy = true;
      try {
        const response = await fetch(`${API}/loss-run-requests/alerts`, {
          headers: { Authorization: `Bearer ${credential}` },
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) {
          if (response.status === 401 || response.status === 403) setAvailable(false);
          return;
        }
        const data: { items: Alert[]; unread: number } = await response.json();
        if (controller.signal.aborted || token() !== credential) return;
        if (latest !== undefined && data.items.some(item => item.id > latest! && !item.read)) {
          if (audio.current && localStorage.getItem(SOUND_KEY) === "on") chime(audio.current);
        }
        latest = Math.max(latest ?? 0, data.items[0]?.id ?? 0);
        setAlerts(data.items);
        setUnread(data.unread);
        setAvailable(true);
      } catch {
        // A subsequent refresh can recover from a transient connection failure.
      } finally {
        busy = false;
      }
    }

    void refresh();
    const interval = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
    };
  }, [visible]);

  useEffect(() => () => { void audio.current?.close(); }, []);

  async function toggleSound() {
    if (sound) {
      localStorage.removeItem(SOUND_KEY);
      setSound(false);
      return;
    }
    try {
      audio.current ??= new AudioContext();
      await audio.current.resume();
      localStorage.setItem(SOUND_KEY, "on");
      setSound(true);
      setNotice("");
      chime(audio.current);
    } catch {
      setNotice("This browser couldn’t enable the chime.");
    }
  }

  async function markRead(alert: Alert) {
    const credential = token();
    if (alert.read || !credential) return;
    try {
      const response = await fetch(`${API}/loss-run-requests/alerts/${alert.id}/read`, {
        method: "PUT", headers: { Authorization: `Bearer ${credential}` }, keepalive: true,
      });
      if (!response.ok || token() !== credential) return;
      setAlerts(items => items.map(item => item.id === alert.id ? { ...item, read: true } : item));
      setUnread(count => Math.max(0, count - 1));
    } catch {
      // Keep the alert unread until the server records the change.
    }
  }

  if (!visible || !available) return null;
  return (
    <aside className="fixed bottom-5 right-5 z-50 text-slate-100" aria-label="Loss run notifications">
      {open && <section id="lossq-alert-panel" className="mb-3 w-[min(24rem,calc(100vw-2.5rem))] rounded-xl border border-slate-700 bg-slate-950 p-4 shadow-xl">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">Loss run alerts</h2>
          <button type="button" aria-pressed={sound} onClick={toggleSound} className="text-sm text-cyan-300 underline">
            {sound ? "Mute chime" : "Enable chime"}
          </button>
        </div>
        {notice && <p role="status" className="mt-2 text-sm">{notice}</p>}
        <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto">
          {alerts.map(alert => <li key={alert.id}>
            <Link href={`/loss-run-requests#request-${alert.request_id}`} onClick={() => { void markRead(alert); setOpen(false); }}
              className={`block rounded-lg p-3 hover:bg-slate-800 ${alert.read ? "bg-slate-900" : "bg-cyan-950"}`}>
              <span className="block text-sm font-semibold">Loss run received for {alert.insured_name}</span>
              <span className="text-xs text-slate-300">{new Date(alert.created_at).toLocaleString()}{alert.read ? "" : " · Unread"}</span>
            </Link>
          </li>)}
          {!alerts.length && <li className="text-sm text-slate-400">No received loss runs yet.</li>}
        </ul>
      </section>}
      <button type="button" aria-label={`Loss run alerts, ${unread} unread`} aria-expanded={open}
        aria-controls={open ? "lossq-alert-panel" : undefined} onClick={() => setOpen(value => !value)}
        className="ml-auto flex items-center gap-2 rounded-full border border-cyan-500/50 bg-slate-950 px-4 py-3 shadow-lg hover:bg-slate-800">
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
        </svg>
        {unread > 0 && <span className="rounded-full bg-cyan-300 px-2 text-sm font-bold text-slate-950">{unread}</span>}
      </button>
    </aside>
  );
}
