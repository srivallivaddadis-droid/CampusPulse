
import { useEffect, useState } from "react";

const API = "http://127.0.0.1:8000";

export default function Explore({ token }) {
  const [opportunities, setOpportunities] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [saved, setSaved] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  async function loadData() {
    try {
      setLoading(true);
      setMessage("");

      const [opRes, savedRes] = await Promise.all([
        fetch(`${API}/opportunities`),
        fetch(`${API}/saved-opportunities`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        })
      ]);

      if (!opRes.ok) {
        throw new Error("Could not load opportunities");
      }

      if (savedRes.status === 401) {
        throw new Error("Session expired. Please login again.");
      }

      if (!savedRes.ok) {
        throw new Error("Could not load saved opportunities");
      }

      const opData = await opRes.json();
      const savedData = await savedRes.json();

      setOpportunities(Array.isArray(opData) ? opData : []);
      setSaved(
        Array.isArray(savedData)
          ? savedData.map(item => item.opportunity_id)
          : []
      );
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) {
      loadData();
    }
  }, [token]);

  async function toggleSave(id) {
    try {
      setMessage("");

      const isSaved = saved.includes(id);

      const response = await fetch(
        `${API}/saved-opportunities/${id}`,
        {
          method: isSaved ? "DELETE" : "POST",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.status === 401) {
        throw new Error("Session expired. Please login again.");
      }

      if (!response.ok) {
        throw new Error("Save action failed");
      }

      setSaved(previous =>
        isSaved
          ? previous.filter(item => item !== id)
          : [...previous, id]
      );

      setMessage(
        isSaved
          ? "Opportunity removed from saved list"
          : "Opportunity saved successfully"
      );
    } catch (error) {
      setMessage(error.message);
    }
  }

  const categories = [
    "All",
    ...new Set(
      opportunities.map(item => item.category).filter(Boolean)
    )
  ];

  const filtered = opportunities.filter(item => {
    const text =
      `${item.title} ${item.company} ${item.skills}`.toLowerCase();

    const matchesSearch = text.includes(search.toLowerCase());

    const matchesCategory =
      category === "All" || item.category === category;

    return matchesSearch && matchesCategory;
  });

  if (!token) {
    return <p>Please login to explore opportunities.</p>;
  }

  return (
    <section>
      <h1>Explore Opportunities 🔍</h1>

      <p className="muted">
        Find internships and opportunities for your career.
      </p>

      <div
        style={{
          display: "flex",
          gap: 12,
          marginBottom: 24,
          flexWrap: "wrap"
        }}
      >
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by title, company or skill..."
          style={{
            flex: 1,
            minWidth: 200,
            padding: 13,
            border: "1px solid #ddd",
            borderRadius: 8
          }}
        />

        <select
          value={category}
          onChange={e => setCategory(e.target.value)}
          style={{
            padding: 13,
            border: "1px solid #ddd",
            borderRadius: 8
          }}
        >
          {categories.map(item => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      {message && (
        <p style={{ marginBottom: 15 }}>{message}</p>
      )}

      {loading ? (
        <p>Loading opportunities...</p>
      ) : filtered.length === 0 ? (
        <p>No opportunities found.</p>
      ) : (
        <div className="opportunity-grid">
          {filtered.map(item => (
            <article
              key={item.id}
              style={{
                background: "white",
                padding: 22,
                borderRadius: 13,
                border: "1px solid #e5e7eb",
                marginBottom: 16
              }}
            >
              <span style={{ color: "#4f46e5", fontSize: 13 }}>
                {item.category}
              </span>

              <h2 style={{ margin: "12px 0" }}>
                {item.title}
              </h2>

              <h4 style={{ color: "#64748b" }}>
                {item.company}
              </h4>

              <p style={{ margin: "14px 0", lineHeight: 1.6 }}>
                {item.description ||
                  "Explore this opportunity and learn more."}
              </p>

              <p style={{ fontSize: 14, color: "#64748b" }}>
                Skills: {item.skills || "Not specified"}
              </p>

              <p style={{ margin: "12px 0", fontSize: 14 }}>
                Deadline: {item.deadline || "Not specified"}
              </p>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  onClick={() => toggleSave(item.id)}
                  style={{
                    padding: "10px 16px",
                    borderRadius: 8,
                    border: "1px solid #4f46e5",
                    background: saved.includes(item.id)
                      ? "#e0e7ff"
                      : "white",
                    color: "#3730a3"
                  }}
                >
                  {saved.includes(item.id) ? "♥ Saved" : "♡ Save"}
                </button>

                {item.application_link && (
                  <a
                    href={item.application_link}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      padding: "10px 16px",
                      background: "#4f46e5",
                      color: "white",
                      borderRadius: 8,
                      textDecoration: "none"
                    }}
                  >
                    View Application
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
