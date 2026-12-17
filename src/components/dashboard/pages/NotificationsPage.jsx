import React, { useState } from "react";
import { API_BASE_URL } from "../utils/apiConfig";
import { authedFetch } from "../../../auth";
import "./notifications.css";

/** Admin push composer: broadcast to every device, or one user by id. */
export default function NotificationsPage() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [userId, setUserId] = useState("");
  const [status, setStatus] = useState(null); // { ok, text }

  async function send(e) {
    e.preventDefault();
    setStatus(null);
    const res = await authedFetch(`${API_BASE_URL}/api/notifications/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        body,
        ...(userId.trim() ? { userId: Number(userId.trim()) } : {}),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setStatus({ ok: false, text: data.message || `HTTP ${res.status}` });
      return;
    }
    setStatus({
      ok: true,
      text: `Terkirim: ${data.sent} perangkat, gagal: ${data.failed}`,
    });
    setTitle("");
    setBody("");
    setUserId("");
  }

  return (
    <>
      <header className="dashboard-header chapter-header">
        <h1>Push Notifications</h1>
        <p>Kirim notifikasi push ke semua user atau satu user.</p>
      </header>
      <section className="chapter-page notif-page">
        <form className="notif-card" onSubmit={send}>
          <label className="notif-label">
            Title
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={100}
            />
          </label>
          <label className="notif-label">
            Message
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
              maxLength={500}
              rows={4}
            />
          </label>
          <label className="notif-label">
            User ID (kosong = kirim ke semua)
            <input
              value={userId}
              onChange={(e) => setUserId(e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              placeholder="mis. 12"
            />
          </label>
          <button type="submit" className="notif-send">
            Kirim notifikasi
          </button>
          {status && (
            <p className={status.ok ? "notif-ok" : "notif-error"} role="status">
              {status.text}
            </p>
          )}
        </form>
      </section>
    </>
  );
}
