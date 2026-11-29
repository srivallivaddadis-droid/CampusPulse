
import { useEffect, useState } from "react";
import "./App.css";

import Explore from "./Explore";
import Applications from "./Applications";
import Calendar from "./Calendar";
import Profile from "./Profile";
import AIMatches from "./AIMatches";
import Login from "./Login";
import Signup from "./Signup";

const API = "http://127.0.0.1:8000";

export default function App() {
  const [page, setPage] = useState("Dashboard");
  const [authPage, setAuthPage] = useState("login");
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(
    () => localStorage.getItem("campuspulse_token")
  );
  const [authLoading, setAuthLoading] = useState(true);

  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("campuspulse_theme") === "dark"
  );

  const [notifications, setNotifications] = useState(
    () => localStorage.getItem("campuspulse_notifications") !== "off"
  );

  const [stats, setStats] = useState({
    opportunities: 0,
    saved: 0,
    applications: 0,
    events: 0
  });

  useEffect(() => {
    async function restoreSession() {
      if (!token) {
        setAuthLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API}/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (!response.ok) throw new Error("Session expired");

        const student = await response.json();
        setUser(student);
      } catch {
        localStorage.removeItem("campuspulse_token");
        setToken(null);
        setUser(null);
      } finally {
        setAuthLoading(false);
      }
    }

    restoreSession();
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "campuspulse_theme",
      darkMode ? "dark" : "light"
    );
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem(
      "campuspulse_notifications",
      notifications ? "on" : "off"
    );
  }, [notifications]);

  async function loadStats(currentToken = token) {
    if (!currentToken) return;

    try {
      const response = await fetch(`${API}/stats`, {
        headers: { Authorization: `Bearer ${currentToken}` }
      });

      if (response.status === 401) {
        handleLogout();
        return;
      }

      if (response.ok) {
        const data = await response.json();
        setStats({
          opportunities: data.opportunities ?? 0,
          saved: data.saved ?? 0,
          applications: data.applications ?? 0,
          events: data.events ?? 0
        });
      }
    } catch (error) {
      console.error("Dashboard loading failed:", error);
    }
  }

  useEffect(() => {
    if (user && token) loadStats(token);
  }, [user, token]);

  function handleLogin(student, newToken) {
    localStorage.setItem("campuspulse_token", newToken);
    setToken(newToken);
    setUser(student);
    setPage("Dashboard");
    setAuthPage("login");
  }

  function handleLogout() {
    localStorage.removeItem("campuspulse_token");
    setToken(null);
    setUser(null);
    setPage("Dashboard");
    setAuthPage("login");
    setStats({
      opportunities: 0,
      saved: 0,
      applications: 0,
      events: 0
    });
  }

  if (authLoading) {
    return (
      <div className="auth-page">
        <h2>Loading CampusPulse...</h2>
      </div>
    );
  }

  if (!user) {
    return authPage === "signup" ? (
      <Signup
        onLogin={handleLogin}
        onShowLogin={() => setAuthPage("login")}
      />
    ) : (
      <Login
        onLogin={handleLogin}
        onShowSignup={() => setAuthPage("signup")}
      />
    );
  }

  const menu = [
    { name: "Dashboard", icon: "▦" },
    { name: "Explore", icon: "🔍" },
    { name: "My Applications", icon: "📋" },
    { name: "AI Matches", icon: "🤖" },
    { name: "Calendar", icon: "📅" },
    { name: "Profile", icon: "👤" },
    { name: "Settings", icon: "⚙️" }
  ];

  return (
    <div className={`app-layout ${darkMode ? "dark-theme" : ""}`}>
      <aside className="sidebar">
        <h2 className="brand">⚡ CampusPulse</h2>
        <p className="menu-title">MENU</p>

        {menu.map(item => (
          <button
            key={item.name}
            className={`menu-item ${page === item.name ? "active" : ""}`}
            onClick={() => {
              setPage(item.name);
              loadStats();
            }}
          >
            {item.icon} {item.name}
          </button>
        ))}

        <div className="sidebar-footer">
          <span>CampusPulse v1.0</span>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <h3>{page}</h3>

          <div className="user-section">
            <span>Welcome, {user.name}</span>
            <button
              className="icon-btn"
              title="Settings"
              onClick={() => setPage("Settings")}
            >
              ⚙️
            </button>
            <button className="logout-btn" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        {page === "Dashboard" && (
          <section>
            <h1>Welcome to CampusPulse 🚀</h1>
            <p className="muted">
              Your student opportunity dashboard
            </p>

            <div className="stats-grid">
              <div className="stat-card">
                <span>Total Opportunities</span>
                <h2>{stats.opportunities}</h2>
              </div>
              <div className="stat-card">
                <span>Saved Opportunities</span>
                <h2>{stats.saved}</h2>
              </div>
              <div className="stat-card">
                <span>Applications</span>
                <h2>{stats.applications}</h2>
              </div>
              <div className="stat-card">
                <span>Calendar Events</span>
                <h2>{stats.events}</h2>
              </div>
            </div>

            <div className="welcome-card">
              <h2>Build your career with CampusPulse</h2>
              <p>
                Explore internships, track applications and discover
                opportunities matching your skills.
              </p>
              <button
                className="primary-btn"
                onClick={() => setPage("Explore")}
              >
                Explore Opportunities
              </button>
            </div>
          </section>
        )}

        {page === "Explore" && <Explore token={token} />}
        {page === "My Applications" && (
          <Applications token={token} />
        )}
        {page === "AI Matches" && <AIMatches token={token} />}
        {page === "Calendar" && <Calendar token={token} />}
        {page === "Profile" && (
          <Profile token={token} onUserUpdate={setUser} />
        )}

        {page === "Settings" && (
          <section className="settings-page">
            <h1>Settings ⚙️</h1>
            <p className="muted">
              Manage your CampusPulse preferences
            </p>

            <div className="settings-card">
              <div className="settings-info">
                <div className="settings-icon">👤</div>
                <div>
                  <h3>Account Information</h3>
                  <p>{user.name}</p>
                  <small>{user.email}</small>
                </div>
              </div>
              <button
                className="settings-action"
                onClick={() => setPage("Profile")}
              >
                Edit Profile →
              </button>
            </div>

            <div className="settings-card">
              <div className="settings-info">
                <div className="settings-icon">🌙</div>
                <div>
                  <h3>Appearance</h3>
                  <p>Switch between light and dark mode</p>
                </div>
              </div>
              <button
                className={`toggle-btn ${darkMode ? "toggle-on" : ""}`}
                onClick={() => setDarkMode(!darkMode)}
              >
                {darkMode ? "Dark Mode: ON" : "Light Mode: ON"}
              </button>
            </div>

            <div className="settings-card">
              <div className="settings-info">
                <div className="settings-icon">🔔</div>
                <div>
                  <h3>Notifications</h3>
                  <p>Notification preference (display setting)</p>
                </div>
              </div>
              <button
                className={`toggle-btn ${notifications ? "toggle-on" : ""}`}
                onClick={() => setNotifications(!notifications)}
              >
                {notifications ? "Enabled" : "Disabled"}
              </button>
            </div>

            <div className="settings-card">
              <div className="settings-info">
                <div className="settings-icon">🔒</div>
                <div>
                  <h3>Privacy & Security</h3>
                  <p>Your account session is protected by login</p>
                </div>
              </div>
              <button
                className="settings-action"
                onClick={handleLogout}
              >
                Logout →
              </button>
            </div>

            <div className="settings-about">
              <h3>⚡ CampusPulse</h3>
              <p>Student Opportunity & Career Management Platform</p>
              <small>Version 1.0.0</small>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
