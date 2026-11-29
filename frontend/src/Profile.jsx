
import { useEffect, useState } from "react";

const API = "http://127.0.0.1:8000";

export default function Profile({ token, onUserUpdate }) {
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    college: "",
    branch: "",
    graduation_year: "",
    skills: ""
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (token) {
      loadProfile();
    }
  }, [token]);

  async function loadProfile() {
    try {
      setLoading(true);
      setMessage("");

      const response = await fetch(`${API}/profile`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load profile");
      }

      setProfile({
        name: data.name || "",
        email: data.email || "",
        college: data.college || "",
        branch: data.branch || "",
        graduation_year: data.graduation_year || "",
        skills: data.skills || ""
      });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  function handleChange(e) {
    const { name, value } = e.target;

    setProfile(previous => ({
      ...previous,
      [name]: value
    }));
  }

  async function updateProfile(e) {
    e.preventDefault();

    try {
      setSaving(true);
      setMessage("");

      const response = await fetch(`${API}/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: profile.name,
          college: profile.college,
          branch: profile.branch,
          graduation_year: profile.graduation_year,
          skills: profile.skills
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Profile update failed");
      }

      setProfile(previous => ({
        ...previous,
        ...data
      }));

      if (onUserUpdate) {
        onUserUpdate(previous => ({
          ...previous,
          ...data
        }));
      }

      setMessage("Profile updated successfully!");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  if (!token) {
    return <p>Please login to view your profile.</p>;
  }

  if (loading) {
    return <h2>Loading Profile...</h2>;
  }

  return (
    <section className="page-container">
      <h1>My Profile 👤</h1>
      <p className="muted">
        View and update your student details.
      </p>

      <form
        onSubmit={updateProfile}
        className="stat-card"
        style={{
          display: "grid",
          gap: 16,
          maxWidth: 650,
          marginTop: 25
        }}
      >
        <div>
          <label>Full Name</label>
          <input
            name="name"
            value={profile.name}
            onChange={handleChange}
            placeholder="Enter your full name"
            required
            style={inputStyle}
          />
        </div>

        <div>
          <label>Email Address</label>
          <input
            type="email"
            value={profile.email}
            readOnly
            style={{
              ...inputStyle,
              background: "#f1f5f9"
            }}
          />
        </div>

        <div>
          <label>College</label>
          <input
            name="college"
            value={profile.college}
            onChange={handleChange}
            placeholder="Enter your college"
            style={inputStyle}
          />
        </div>

        <div>
          <label>Branch</label>
          <input
            name="branch"
            value={profile.branch}
            onChange={handleChange}
            placeholder="Enter your branch"
            style={inputStyle}
          />
        </div>

        <div>
          <label>Graduation Year</label>
          <input
            name="graduation_year"
            value={profile.graduation_year}
            onChange={handleChange}
            placeholder="Example: 2028"
            style={inputStyle}
          />
        </div>

        <div>
          <label>Skills</label>
          <textarea
            name="skills"
            value={profile.skills}
            onChange={handleChange}
            placeholder="Python, Java, HTML, CSS"
            rows={4}
            style={{
              ...inputStyle,
              resize: "vertical"
            }}
          />
        </div>

        {message && (
          <p style={{ color: message.includes("successfully") ? "green" : "red" }}>
            {message}
          </p>
        )}

        <button
          className="primary-btn"
          type="submit"
          disabled={saving}
        >
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </form>
    </section>
  );
}

const inputStyle = {
  width: "100%",
  padding: 13,
  marginTop: 7,
  border: "1px solid #ddd",
  borderRadius: 8,
  boxSizing: "border-box"
};
