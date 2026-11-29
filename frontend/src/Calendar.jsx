
import { useEffect, useState } from "react";

const API = "http://127.0.0.1:8000";

export default function Calendar({ token }) {
  const [events, setEvents] = useState([]);
  const [title, setTitle] = useState("");
  const [eventType, setEventType] = useState("Other");
  const [eventDate, setEventDate] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (token) loadEvents();
  }, [token]);

  async function loadEvents() {
    try {
      const response = await fetch(`${API}/calendar`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load events");
      }

      setEvents(Array.isArray(data) ? data : []);
    } catch (error) {
      setMessage(error.message);
    }
  }

  function resetForm() {
    setTitle("");
    setEventType("Other");
    setEventDate("");
    setEditingId(null);
  }

  async function saveEvent(e) {
    e.preventDefault();

    if (!title.trim() || !eventDate) {
      setMessage("Please enter event title and date.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const isEditing = editingId !== null;

      const response = await fetch(
        isEditing
          ? `${API}/calendar/${editingId}`
          : `${API}/calendar`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            title: title.trim(),
            event_type: eventType,
            event_date: eventDate
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to save event");
      }

      setMessage(isEditing ? "Event updated successfully!" : "Event added successfully!");
      resetForm();
      await loadEvents();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  function editEvent(event) {
    setTitle(event.title);
    setEventType(event.event_type || "Other");
    setEventDate(event.event_date);
    setEditingId(event.id);
    setMessage("");
  }

  async function deleteEvent(id) {
    if (!window.confirm("Are you sure you want to delete this event?")) {
      return;
    }

    try {
      const response = await fetch(`${API}/calendar/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Unable to delete event");
      }

      setMessage("Event deleted successfully!");

      if (editingId === id) resetForm();

      await loadEvents();
    } catch (error) {
      setMessage(error.message);
    }
  }

  if (!token) return <p>Please login to view your calendar.</p>;

  const sortedEvents = [...events].sort(
    (a, b) => new Date(a.event_date) - new Date(b.event_date)
  );

  return (
    <section className="page-container">
      <h1>My Calendar 📅</h1>
      <p className="muted">Plan and manage your important career events.</p>

      <form
        onSubmit={saveEvent}
        className="stat-card"
        style={{ maxWidth: 650, display: "grid", gap: 15, marginTop: 25 }}
      >
        <h2>{editingId ? "Edit Event ✏️" : "Add New Event"}</h2>

        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Event title"
          required
          style={inputStyle}
        />

        <select
          value={eventType}
          onChange={e => setEventType(e.target.value)}
          style={inputStyle}
        >
          <option>Other</option>
          <option>Interview</option>
          <option>Exam</option>
          <option>Deadline</option>
          <option>Workshop</option>
          <option>Meeting</option>
        </select>

        <input
          type="date"
          value={eventDate}
          onChange={e => setEventDate(e.target.value)}
          required
          style={inputStyle}
        />

        <div style={{ display: "flex", gap: 10 }}>
          <button className="primary-btn" type="submit" disabled={loading}>
            {loading
              ? "Saving..."
              : editingId
                ? "Update Event"
                : "+ Add Event"}
          </button>

          {editingId !== null && (
            <button type="button" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>

        {message && <p>{message}</p>}
      </form>

      <div style={{ marginTop: 30 }}>
        <h2>Upcoming Events</h2>

        {sortedEvents.length === 0 ? (
          <p>No events added yet.</p>
        ) : (
          sortedEvents.map(event => (
            <div
              key={event.id}
              className="stat-card"
              style={{ marginTop: 15, maxWidth: 650 }}
            >
              <h3>{event.title}</h3>
              <p>
                {event.event_type} · {event.event_date}
              </p>

              <button onClick={() => editEvent(event)}>
                Edit ✏️
              </button>

              <button
                onClick={() => deleteEvent(event.id)}
                style={{ marginLeft: 10 }}
              >
                Delete
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

const inputStyle = {
  width: "100%",
  padding: 12,
  border: "1px solid #ddd",
  borderRadius: 8,
  boxSizing: "border-box"
};
