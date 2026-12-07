"use client";

import { useCallback, useEffect, useState } from "react";
import {
  listHabitActivities,
  updateHabitActivityMedia,
  uploadImage,
  uploadVideo,
  type HabitActivityAdmin,
} from "@/lib/api";

interface Props {
  notify: (msg: string, type?: "ok" | "err") => void;
}

export default function HabitActivitiesPanel({ notify }: Props) {
  const [items, setItems] = useState<HabitActivityAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listHabitActivities();
      setItems(list);
    } catch (e) {
      notify(e instanceof Error ? e.message : "خطا در دریافت موقعیت‌های واقعی", "err");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void load();
  }, [load]);

  function updateLocal(id: string, patch: Partial<HabitActivityAdmin>) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }

  async function handleUploadImage(id: string, file: File) {
    setUploadingKey(`${id}:img`);
    try {
      const url = await uploadImage(file);
      updateLocal(id, { image_url: url });
      notify("تصویر آپلود شد — برای ثبت نهایی دکمه ذخیره را بزنید");
    } catch (e) {
      notify(e instanceof Error ? e.message : "آپلود تصویر ناموفق بود", "err");
    } finally {
      setUploadingKey(null);
    }
  }

  async function handleUploadVideo(id: string, file: File) {
    setUploadingKey(`${id}:vid`);
    try {
      const url = await uploadVideo(file);
      updateLocal(id, { video_url: url });
      notify("ویدیوی ۲۰ ثانیه‌ای آپلود شد — برای ثبت نهایی دکمه ذخیره را بزنید");
    } catch (e) {
      notify(e instanceof Error ? e.message : "آپلود ویدیو ناموفق بود", "err");
    } finally {
      setUploadingKey(null);
    }
  }

  async function handleSave(item: HabitActivityAdmin) {
    setSavingId(item.id);
    try {
      const updated = await updateHabitActivityMedia(item.id, {
        image_url: item.image_url || "",
        video_url: item.video_url || "",
      });
      updateLocal(item.id, updated);
      notify(`رسانه «${item.name_fa}» ذخیره شد`);
    } catch (e) {
      notify(e instanceof Error ? e.message : "ذخیره ناموفق بود", "err");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="panel-wrap" dir="rtl">
      <div className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>🎬 موقعیت‌های واقعی — ویدیوهای آموزشی ۲۰ ثانیه‌ای</h2>
        <p style={{ margin: "6px 0 0", opacity: 0.75, fontSize: 13 }}>
          برای هر موقعیت واقعی (عادت زبانی)، عکس پایه و ویدیوی ۲۰ ثانیه‌ای ساخته‌شده در Google Flow را آپلود و ذخیره کنید تا در اپ به کاربر نمایش داده شود.
        </p>
      </div>

      {loading ? (
        <div className="card">در حال بارگذاری…</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 16 }}>
          {items.map((item) => {
            const busyImg = uploadingKey === `${item.id}:img`;
            const busyVid = uploadingKey === `${item.id}:vid`;
            const saving = savingId === item.id;

            return (
              <div key={item.id} className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>{item.name_fa}</div>
                    <div style={{ fontSize: 12, opacity: 0.7 }}>
                      {item.name_en} · <code>{item.code}</code>
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: 11,
                      padding: "3px 8px",
                      borderRadius: 999,
                      background: item.video_url ? "#DCFCE7" : "#FEF3C7",
                      color: item.video_url ? "#166534" : "#92400E",
                      fontWeight: 600,
                    }}
                  >
                    {item.video_url ? "ویدیو دارد" : "بدون ویدیو"}
                  </span>
                </div>

                {/* تصویر پایه */}
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                    تصویر پایه (Thumbnail)
                  </label>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input
                      className="input"
                      style={{ flex: 1 }}
                      dir="ltr"
                      placeholder="/uploads/..."
                      value={item.image_url || ""}
                      onChange={(e) => updateLocal(item.id, { image_url: e.target.value })}
                    />
                    <label className="btn btn-ghost btn-sm" style={{ cursor: "pointer", whiteSpace: "nowrap" }}>
                      {busyImg ? "در حال آپلود…" : "آپلود عکس"}
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        disabled={busyImg}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleUploadImage(item.id, f);
                          e.currentTarget.value = "";
                        }}
                      />
                    </label>
                  </div>
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt={item.name_en}
                      style={{ width: "100%", height: 130, objectFit: "cover", borderRadius: 10, marginTop: 8 }}
                    />
                  )}
                </div>

                {/* ویدیوی ۲۰ ثانیه‌ای */}
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                    ویدیوی آموزشی ۲۰ ثانیه‌ای (MP4)
                  </label>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input
                      className="input"
                      style={{ flex: 1 }}
                      dir="ltr"
                      placeholder="/uploads/...mp4"
                      value={item.video_url || ""}
                      onChange={(e) => updateLocal(item.id, { video_url: e.target.value })}
                    />
                    <label className="btn btn-ghost btn-sm" style={{ cursor: "pointer", whiteSpace: "nowrap" }}>
                      {busyVid ? "در حال آپلود…" : "آپلود ویدیو"}
                      <input
                        type="file"
                        accept="video/*"
                        hidden
                        disabled={busyVid}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleUploadVideo(item.id, f);
                          e.currentTarget.value = "";
                        }}
                      />
                    </label>
                  </div>
                  {item.video_url && (
                    <video
                      src={item.video_url}
                      controls
                      preload="metadata"
                      style={{ width: "100%", maxHeight: 180, borderRadius: 10, marginTop: 8, background: "#000" }}
                    />
                  )}
                </div>

                <button
                  className="btn btn-primary"
                  disabled={saving || busyImg || busyVid}
                  onClick={() => void handleSave(item)}
                >
                  {saving ? "در حال ذخیره…" : "ذخیره تغییرات"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

