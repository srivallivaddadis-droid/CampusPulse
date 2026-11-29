
import { useEffect, useState } from "react";

const API = "http://127.0.0.1:8000";

export default function Explore({ token }) {
  const [opportunities, setOpportunities] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [saved, setSaved] = useState([]);
  const [applied, setApplied] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(null);
  const [message, setMessage] = useState("");

  async function loadData() {
    try {
      setLoading(true);
      setMessage("");

      const headers = {
        Authorization: `Bearer ${token}`
      };

      const [opRes, savedRes, appRes] = await Promise.all([
        fetch(`${API}/opportunities`),
        fetch(`${API}/saved-opportunities`, { headers }),
        fetch(`${API}/applications`, { headers })
      ]);

      if (
        opRes.status === 401 ||
        savedRes.status === 401 ||
        appRes.status === 401
      ) {
        throw new Error("Session expired. Please login again.");
      }

      if (!opRes.ok || !savedRes.ok || !appRes.ok) {
        throw new Error("Could not load data.");
      }

      const opData = await opRes.json();
      const savedData = await savedRes.json();
      const appData = await appRes.json();

      // Remove duplicate and invalid sample opportunities
      const unique = new Map();

      (Array.isArray(opData) ? opData : []).forEach(item => {
        const title = String(item.title || "").trim();
        const company = String(item.company || "").trim();

        if (
          !title ||
          !company ||
          title.toLowerCase() === "string" ||
          company.toLowerCase() === "string"
        ) {
          return;
        }

        const key = `${title.toLowerCase()}-${company.toLowerCase()}`;

        if (!unique.has(key)) {
          unique.set(key, item);
        }
      });

      setOpportunities([...unique.values()]);

      setSaved(
        Array.isArray(savedData)
          ? savedData.map(item => Number(item.opportunity_id))
          : []
      );

      setApplied(
        Array.isArray(appData)
          ? appData.map(item => ({
              id: item.opportunity_id,
              title: item.title,
              company: item.company
            }))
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

      const isSaved = saved.includes(Number(id));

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
        throw new Error("Save action failed.");
      }

      setSaved(previous =>
        isSaved
          ? previous.filter(item => item !== Number(id))
          : [...previous, Number(id)]
      );

      setMessage(
        isSaved
          ? "Opportunity removed from saved list."
          : "Opportunity saved successfully!"
      );

    } catch (error) {
      setMessage(error.message);
    }
  }

  async function applyOpportunity(item) {
    try {
      setApplying(item.id);
      setMessage("");

      const response = await fetch(`${API}/applications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          opportunity_id: item.id,
          title: item.title,
          company: item.company,
          status: "Applied"
        })
      });

      if (response.status === 401) {
        throw new Error("Session expired. Please login again.");
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.detail || "Could not apply. Please try again."
        );
      }

      const newApplication = await response.json();

      setApplied(previous => [
        ...previous,
        {
          id: newApplication.opportunity_id ?? item.id,
          title: newApplication.title ?? item.title,
          company: newApplication.company ?? item.company
        }
      ]);

      setMessage("Application submitted successfully!");

    } catch (error) {
      setMessage(error.message);
    } finally {
      setApplying(null);
    }
  }

  function isApplied(item) {
    return applied.some(application =>
      (
        application.id != null &&
        Number(application.id) === Number(item.id)
      ) ||
      (
        application.title?.trim().toLowerCase() ===
          item.title?.trim().toLowerCase() &&
        application.company?.trim().toLowerCase() ===
          item.company?.trim().toLowerCase()
      )
    );
  }

  const categories = [
    "All",
    ...new Set(
      opportunities.map(item => item.category).filter(Boolean)
    )
  ];

  const filtered = opportunities.filter(item => {
    const skills = Array.isArray(item.skills)
      ? item.skills.join(" ")
      : item.skills || "";

    const text =
      `${item.title} ${item.company} ${skills}`.toLowerCase();

    const matchesSearch = text.includes(search.toLowerCase());

    const matchesCategory =
      category === "All" || item.category === category;

    return matchesSearch && matchesCategory;
  });

  if (!token) {
    return <p>Please login to explore opportunities.</p>;
  }

  return (
    <section className="explore-page">

      <div className="explore-heading">
        <div>
          <h1>Explore Opportunities 🔍</h1>
          <p className="muted">
            Find internships and opportunities for your career.
          </p>
        </div>

        <button
          className="explore-refresh"
          onClick={loadData}
          disabled={loading}
        >
          {loading ? "Loading..." : "↻ Refresh"}
        </button>
      </div>

      <div className="explore-toolbar">
        <input
          className="explore-search"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by title, company or skill..."
        />

        <select
          className="explore-category"
          value={category}
          onChange={e => setCategory(e.target.value)}
        >
          {categories.map(item => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      {message && (
        <p className="explore-message">
          {message}
        </p>
      )}

      {loading ? (
        <p>Loading opportunities...</p>
      ) : (
        <>
          <p className="explore-count">
            Showing {filtered.length} opportunities
          </p>

          {filtered.length === 0 ? (
            <div className="explore-empty">
              <h2>No opportunities found</h2>
              <p>Try another search or category.</p>
            </div>
          ) : (
            <div className="opportunity-grid">
              {filtered.map(item => {
                const isSaved = saved.includes(Number(item.id));
                const hasApplied = isApplied(item);

                const skills = Array.isArray(item.skills)
                  ? item.skills
                  : String(item.skills || "")
                      .split(",")
                      .map(skill => skill.trim())
                      .filter(Boolean);

                return (
                  <article
                    className="opportunity-card"
                    key={item.id}
                  >
                    <div className="opportunity-top">
                      <span className="opportunity-category">
                        {item.category || "Internship"}
                      </span>

                      <button
                        className={`save-btn ${isSaved ? "saved" : ""}`}
                        onClick={() => toggleSave(item.id)}
                      >
                        {isSaved ? "♥ Saved" : "♡ Save"}
                      </button>
                    </div>

                    <h2 className="opportunity-title">
                      {item.title}
                    </h2>

                    <h4 className="opportunity-company">
                      {item.company}
                    </h4>

                    <p className="opportunity-description">
                      {item.description ||
                        "Explore this opportunity and learn more."}
                    </p>

                    <div className="opportunity-skills">
                      <strong>Required Skills</strong>

                      <div className="skill-tags">
                        {skills.length > 0 ? (
                          skills.map((skill, index) => (
                            <span key={`${skill}-${index}`}>
                              {skill}
                            </span>
                          ))
                        ) : (
                          <span>Not specified</span>
                        )}
                      </div>
                    </div>

                    <div className="opportunity-deadline">
                      <span>📅 Application Deadline</span>
                      <strong>
                        {item.deadline || "Not specified"}
                      </strong>
                    </div>

                    <div className="opportunity-buttons">
                      <button
                        className={`apply-btn ${
                          hasApplied ? "applied" : ""
                        }`}
                        onClick={() => applyOpportunity(item)}
                        disabled={
                          hasApplied || applying === item.id
                        }
                      >
                        {applying === item.id
                          ? "Applying..."
                          : hasApplied
                          ? "Applied ✓"
                          : "Apply Now"}
                      </button>

                      {item.application_link && (
                        <a
                          className="external-btn"
                          href={item.application_link}
                          target="_blank"
                          rel="noreferrer"
                        >
                          External Link ↗
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
