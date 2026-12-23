"use client";

import type { AdminUserRow } from "@/lib/types";

const MANUAL_FA: Record<string, string> = {
  beginner: "مبتدی (دستی)",
  intermediate: "متوسط (دستی)",
  advanced: "پیشرفته (دستی)",
};

export default function UserLevelBadge({ user }: { user: AdminUserRow }) {
  const manualText = user.manual_level ? MANUAL_FA[user.manual_level] || user.manual_level : "";

  if (!user.has_tested) {
    return (
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
        <span className="hint" style={{ color: "#94a3b8" }}>
          تست نداده
        </span>
        {manualText && (
          <span className="hint" style={{ color: "#f59e0b" }}>
            · {manualText}
          </span>
        )}
      </div>
    );
  }

  const scoreText = user.test_score !== null ? `${Math.round(user.test_score)}%` : "—";
  const subLevels = [
    user.listening_level ? `شنیدن ${user.listening_level}` : "",
    user.speaking_level ? `گفتار ${user.speaking_level}` : "",
    user.vocab_size > 0 ? `لغت ~${user.vocab_size}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
      <span className="hint" style={{ color: "var(--primary, #6366f1)", fontWeight: 600 }}>
        سطح تست: {user.placement_level || "—"} (نمره {scoreText})
      </span>
      {subLevels && <span className="hint">[{subLevels}]</span>}
      {manualText && (
        <span className="hint" style={{ color: "#f59e0b" }}>
          · {manualText}
        </span>
      )}
    </div>
  );
}

