
import { useEffect, useState } from "react";

const API = "http://127.0.0.1:8000";

export default function Notifications({ token, enabled = true, onChange }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadNotifications() {
    if (!token || !enabled) {
      setItems([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/notifications`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error("Could not load notifications");
      }

      const data = await response.json();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotifications();
  }, [token, enabled]);

  async function markAsRead(id) {
    try {
      const response = await fetch(`${API}/notifications/${id}/read`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error("Could not mark notification as read");
      }

      await loadNotifications();
      if (onChange) onChange();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteNotification(id) {
    try {
      const response = await fetch(`${API}/notifications/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error("Could not delete notification");
      }

      await loadNotifications();
      if (onChange) onChange();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!enabled) {
    return (
      <section>
        <h1>Notifications 🔔</h1>
        <p className="muted">
          Notifications are disabled in Settings.
        </p>
      </section>
    );
  }

  return (
    <section className="notifications-page">
      <div className="notifications-heading">
        <div>
          <h1>Notifications 🔔</h1>
          <p className="muted">Stay updated with your CampusPulse activity.</p>
        </div>

        <button className="primary-btn" onClick={loadNotifications}>
          Refresh
        </button>
      </div>

      {loading && <p>Loading notifications...</p>}

      {error && <p className="notification-error">{error}</p>}

      {!loading && !error && items.length === 0 && (
        <div className="welcome-card">
          <h2>You're all caught up! 🎉</h2>
          <p>No notifications available right now.</p>
        </div>
      )}

      {!loading && items.length > 0 && (
        <div className="notification-list">
          {items.map(item => (
            <article
              className={`notification-card ${
                item.is_read ? "read" : "unread"
              }`}
              key={item.id}
            >
              <div className="notification-content">
                <div className="notification-title-row">
                  <h3>{item.title}</h3>
                  {!item.is_read && (
                    <span className="notification-unread-label">
                      New
                    </span>
                  )}
                </div>

                <p>{item.message}</p>

                <small>
                  {item.notification_type || "General"}
                  {item.created_at
                    ? ` • ${new Date(item.created_at).toLocaleString()}`
                    : ""}
                </small>
              </div>

              <div className="notification-actions">
                {!item.is_read && (
                  <button
                    className="settings-action"
                    onClick={() => markAsRead(item.id)}
                  >
                    Mark as Read
                  </button>
                )}

                <button
                  className="notification-delete"
                  onClick={() => deleteNotification(item.id)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
