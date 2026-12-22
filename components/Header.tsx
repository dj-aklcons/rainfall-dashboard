"use client";
import { useState, useRef, useEffect } from "react";
import { Icons } from "./Icons";
import { fmtRel } from "@/lib/utils";
import type { Theme, DataSources } from "@/lib/types";

interface Props {
  lastUpdated: Date;
  refreshing: boolean;
  onRefresh: () => void;
  theme: Theme;
  onThemeToggle: () => void;
  dataSources?: DataSources;
}

const NAMES: Record<string, string> = {
  central:   "Auckland Central",
  waitakere: "Waitakere",
  takapuna:  "Takapuna",
  manukau:   "Manukau",
};
const ALL_IDS = ["central", "waitakere", "takapuna", "manukau"];

const BUILD_SHA = (process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 7) || "local";
const BUILD_REF = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF ?? "dev";

function fmtSourceTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (isToday) return `today · ${time}`;
  return d.toLocaleDateString([], { day: "numeric", month: "short" }) + ` · ${time}`;
}

export default function Header({ lastUpdated, refreshing, onRefresh, theme, onThemeToggle, dataSources }: Props) {
  const [showInfo, setShowInfo] = useState(false);
  const infoRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const [popupPos, setPopupPos] = useState<{ top: number; left: number } | null>(null);

  const [showBuild, setShowBuild] = useState(false);
  const versionRef = useRef<HTMLSpanElement>(null);
  const [buildPos, setBuildPos] = useState<{ top: number; left: number } | null>(null);

  // Close status popup on outside click
  useEffect(() => {
    if (!showInfo) return;
    function handler(e: MouseEvent) {
      if (infoRef.current && !infoRef.current.contains(e.target as Node)) {
        setShowInfo(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showInfo]);

  // Close build popup on outside click
  useEffect(() => {
    if (!showBuild) return;
    function handler(e: MouseEvent) {
      if (versionRef.current && !versionRef.current.contains(e.target as Node)) {
        setShowBuild(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showBuild]);

  const hasData = !!(dataSources?.cache || dataSources?.live);
  const coveredIds = new Set([
    ...(dataSources?.cache?.stationIds ?? []),
    ...(dataSources?.live?.stationIds ?? []),
  ]);
  const noDataIds = ALL_IDS.filter(id => !coveredIds.has(id));

  function handlePillClick() {
    if (!hasData) return;
    if (!showInfo) {
      const rect = pillRef.current?.getBoundingClientRect();
      if (rect) {
        // Right-align popup with pill's right edge, clamped so left edge stays on screen.
        const POPUP_W = 220;
        const idealLeft = rect.right - POPUP_W;
        setPopupPos({ top: rect.bottom + 6, left: Math.max(8, idealLeft) });
      }
    }
    setShowInfo(v => !v);
  }

  function handleVersionClick() {
    if (!showBuild) {
      const rect = versionRef.current?.getBoundingClientRect();
      if (rect) {
        setBuildPos({ top: rect.bottom + 4, left: rect.left });
      }
    }
    setShowBuild(v => !v);
  }

  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          <Icons.dropColor />
        </div>
        <div className="brand-text">
          <strong>Auckland Rainfall</strong>
          <span>LIBRARIES · CONSERVATION MONITORING</span>
        </div>
        <span
          ref={versionRef}
          onClick={handleVersionClick}
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: 10,
            color: "var(--text-muted)",
            opacity: showBuild ? 1 : 0.5,
            marginLeft: 8,
            alignSelf: "flex-end",
            paddingBottom: 2,
            cursor: "pointer",
            userSelect: "none",
          }}
        >
          v19
        </span>

        {showBuild && buildPos && (
          <div style={{
            position: "fixed",
            top: buildPos.top,
            left: buildPos.left,
            background: "var(--surface-card, #fff)",
            border: "1px solid var(--border)",
            borderRadius: 6,
            padding: "8px 12px",
            fontSize: 11,
            fontFamily: "var(--font-mono)",
            lineHeight: 1.7,
            zIndex: 200,
            boxShadow: "0 4px 20px rgba(0,0,0,0.18)",
            whiteSpace: "nowrap",
          }}>
            <div style={{ color: "var(--text-muted)", letterSpacing: "0.06em", fontSize: 9, marginBottom: 2 }}>
              BUILD
            </div>
            <div style={{ color: "var(--text-soft)", letterSpacing: "0.08em" }}>
              {BUILD_SHA}
            </div>
            {BUILD_REF !== "dev" && (
              <div style={{ color: "var(--text-muted)", fontSize: 9, letterSpacing: "0.04em" }}>
                {BUILD_REF}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="topbar-right">
        {/* Tappable status pill with source detail popup */}
        <div style={{ position: "relative" }} ref={infoRef}>
          <div
            ref={pillRef}
            className="status-pill"
            title={hasData ? "Tap for data source details" : "Connected to hydrotel telemetry feed"}
            onClick={handlePillClick}
            style={{ cursor: hasData ? "pointer" : "default", userSelect: "none" }}
          >
            <span className={`status-dot${refreshing ? " loading" : ""}`} />
            <span style={hasData ? { textDecoration: showInfo ? "underline" : undefined } : undefined}>
              {refreshing ? "Refreshing…" : `Updated ${fmtRel(lastUpdated)}`}
            </span>
          </div>

          {showInfo && popupPos && (
            <div style={{
              position: "fixed",
              top: popupPos.top,
              left: popupPos.left,
              width: 220,
              background: "var(--surface-card, #fff)",
              border: "1px solid var(--border)",
              borderRadius: 6,
              padding: "10px 12px",
              fontSize: 11,
              fontFamily: "var(--font-mono)",
              lineHeight: 1.6,
              zIndex: 200,
              boxShadow: "0 4px 20px rgba(0,0,0,0.18)",
            }}>

              {dataSources?.cache && (
                <div style={{ marginBottom: (dataSources.live || noDataIds.length) ? 8 : 0 }}>
                  <div style={{ color: "var(--text-muted)", letterSpacing: "0.06em", marginBottom: 2, fontSize: 10 }}>
                    CRON · {fmtSourceTime(dataSources.cache.fetchedAt)}
                  </div>
                  {dataSources.cache.stationIds.length > 0
                    ? dataSources.cache.stationIds.map(id => (
                        <div key={id} style={{ color: "var(--text-soft)", paddingLeft: 8 }}>
                          · {NAMES[id] ?? id}
                        </div>
                      ))
                    : <div style={{ color: "var(--text-muted)", paddingLeft: 8, opacity: 0.6 }}>none</div>
                  }
                </div>
              )}

              {dataSources?.live && (
                <div style={{ marginBottom: noDataIds.length ? 8 : 0 }}>
                  <div style={{ color: "var(--text-muted)", letterSpacing: "0.06em", marginBottom: 2, fontSize: 10 }}>
                    LIVE · {fmtSourceTime(dataSources.live.fetchedAt)}
                  </div>
                  {dataSources.live.stationIds.map(id => (
                    <div key={id} style={{ color: "var(--text-soft)", paddingLeft: 8 }}>
                      · {NAMES[id] ?? id}
                    </div>
                  ))}
                </div>
              )}

              {noDataIds.length > 0 && (
                <div>
                  <div style={{ color: "var(--warn)", letterSpacing: "0.06em", marginBottom: 2, fontSize: 10 }}>
                    NO DATA
                  </div>
                  {noDataIds.map(id => (
                    <div key={id} style={{ color: "var(--text-muted)", paddingLeft: 8 }}>
                      · {NAMES[id] ?? id}
                    </div>
                  ))}
                </div>
              )}

            </div>
          )}
        </div>

        <button className={`icon-btn${refreshing ? " spinning" : ""}`} onClick={onRefresh}
          title="Refresh data" aria-label="Refresh">
          <Icons.refresh />
        </button>
        <button className="icon-btn" onClick={onThemeToggle}
          title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`} aria-label="Toggle theme">
          {theme === "dark" ? <Icons.sun /> : <Icons.moon />}
        </button>
      </div>
    </header>
  );
}
