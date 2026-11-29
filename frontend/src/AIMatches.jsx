
import { useEffect, useState } from "react";
import "./AIMatches.css";

const API = "http://127.0.0.1:8000";

function AIMatches({ token }) {
  const [opportunities, setOpportunities] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (token) loadMatches();
  }, [token]);

  async function loadMatches() {
    try {
      setLoading(true);
      setError("");

      const [opportunityResponse, profileResponse] =
        await Promise.all([
          fetch(`${API}/opportunities`),
          fetch(`${API}/profile`, {
            headers: {
              Authorization: `Bearer ${token}`
            }
          })
        ]);

      if (profileResponse.status === 401) {
        throw new Error("Session expired. Please login again.");
      }

      if (!opportunityResponse.ok || !profileResponse.ok) {
        throw new Error("Unable to load data");
      }

      const opportunityData = await opportunityResponse.json();
      const profileData = await profileResponse.json();

      const validOpportunities = Array.isArray(opportunityData)
        ? opportunityData.filter(item =>
            item &&
            item.title &&
            item.company &&
            item.title.toLowerCase() !== "string" &&
            item.company.toLowerCase() !== "string"
          )
        : [];

      const uniqueOpportunities = Array.from(
        new Map(
          validOpportunities.map(item => [
            `${item.title.trim().toLowerCase()}-${item.company.trim().toLowerCase()}`,
            item
          ])
        ).values()
      );

      setOpportunities(uniqueOpportunities);
      setProfile(profileData);
    } catch (err) {
      setError(err.message || "Could not load AI matches.");
    } finally {
      setLoading(false);
    }
  }

  function getSkills(value) {
    if (Array.isArray(value)) {
      return value.map(skill => String(skill).trim().toLowerCase()).filter(Boolean);
    }

    if (typeof value === "string") {
      return value.split(",").map(skill => skill.trim().toLowerCase()).filter(Boolean);
    }

    return [];
  }

  function calculateMatch(opportunity) {
    const studentSkills = getSkills(profile?.skills);
    const requiredSkills = getSkills(opportunity.skills);

    if (!requiredSkills.length || !studentSkills.length) return 0;

    const matched = requiredSkills.filter(skill =>
      studentSkills.some(studentSkill =>
        studentSkill === skill ||
        studentSkill.includes(skill) ||
        skill.includes(studentSkill)
      )
    );

    return Math.round((matched.length / requiredSkills.length) * 100);
  }

  async function applyOpportunity(opportunity) {
    try {
      const response = await fetch(`${API}/applications`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: opportunity.title,
          company: opportunity.company,
          status: "Applied",
          opportunity_id: opportunity.id
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Application failed");
      }

      alert("Application submitted successfully!");
    } catch (err) {
      alert(err.message || "Unable to apply. Please try again.");
    }
  }

  if (!token) {
    return <div className="ai-error">Please login to view AI matches.</div>;
  }

  if (loading) {
    return <div className="ai-loading">Finding your best matches...</div>;
  }

  if (error) {
    return (
      <div className="ai-error">
        {error}
        <button onClick={loadMatches}>Try Again</button>
      </div>
    );
  }

  const sortedMatches = [...opportunities].sort(
    (a, b) => calculateMatch(b) - calculateMatch(a)
  );

  const goodMatches = sortedMatches.filter(
    item => calculateMatch(item) >= 50
  ).length;

  const studentSkills = getSkills(profile?.skills);

  return (
    <div className="ai-matches">
      <div className="ai-header">
        <div>
          <h1>🤖 AI Career Matches</h1>
          <p>Discover opportunities matching your skills.</p>
        </div>

        <button onClick={loadMatches}>Refresh Matches</button>
      </div>

      <div className="ai-summary">
        <div className="ai-stat">
          <h2>{opportunities.length}</h2>
          <p>Total Opportunities</p>
        </div>

        <div className="ai-stat">
          <h2>{goodMatches}</h2>
          <p>Good Matches</p>
        </div>

        <div className="ai-stat">
          <h2>{studentSkills.length}</h2>
          <p>Your Skills</p>
        </div>
      </div>

      <h2 className="ai-section-title">Recommended For You</h2>

      {sortedMatches.length === 0 ? (
        <p className="ai-empty">
          No opportunities available. Add opportunities in Explore.
        </p>
      ) : (
        <div className="ai-grid">
          {sortedMatches.map(opportunity => {
            const score = calculateMatch(opportunity);

            return (
              <div className="ai-card" key={opportunity.id}>
                <div className="ai-card-top">
                  <span className="ai-category">
                    {opportunity.category || "Opportunity"}
                  </span>

                  <span className="ai-score">{score}% Match</span>
                </div>

                <h3>{opportunity.title}</h3>

                <p className="ai-company">{opportunity.company}</p>

                <div className="ai-progress">
                  <div style={{ width: `${score}%` }} />
                </div>

                <p className="ai-skills">
                  <strong>Required Skills:</strong>{" "}
                  {getSkills(opportunity.skills).join(", ") || "Not specified"}
                </p>

                <p className="ai-description">
                  {opportunity.description || "Explore this opportunity."}
                </p>

                <button
                  className="ai-apply"
                  onClick={() => applyOpportunity(opportunity)}
                >
                  Apply Now
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default AIMatches;
