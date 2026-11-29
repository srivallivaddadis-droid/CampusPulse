
import { useState } from "react";
import "./Login.css";

const API = "http://127.0.0.1:8000";

function Signup({ onLogin, onShowLogin }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    college: "",
    branch: "",
    graduation_year: "2028",
    skills: ""
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API}/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : "Registration failed. Please check your details."
        );
      }

      localStorage.setItem("campuspulse_token", data.token);
      onLogin(data.student, data.token);

    } catch (err) {
      setError(err.message || "Unable to connect to server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSignup}>
        <h1>Join CampusPulse</h1>
        <p>Create your student account.</p>

        {[
          ["name", "Full Name", "text"],
          ["email", "Email Address", "email"],
          ["password", "Password", "password"],
          ["college", "College", "text"],
          ["branch", "Branch", "text"],
          ["graduation_year", "Graduation Year", "text"],
          ["skills", "Skills (comma separated)", "text"]
        ].map(([name, label, type]) => (
          <div key={name}>
            <label>{label}</label>
            <input
              type={type}
              name={name}
              value={form[name]}
              onChange={handleChange}
              placeholder={`Enter ${label.toLowerCase()}`}
              required
            />
          </div>
        ))}

        {error && <div className="auth-error">{error}</div>}

        <button type="submit" disabled={loading}>
          {loading ? "Creating Account..." : "Create Account"}
        </button>

        <div className="auth-switch">
          Already have an account?{" "}
          <span onClick={onShowLogin}>Login</span>
        </div>
      </form>
    </div>
  );
}

export default Signup;
