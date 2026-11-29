
import { useEffect, useState } from "react";
import "./App.css";

import Explore from "./Explore";
import Applications from "./Applications";
import Calendar from "./Calendar";
import Profile from "./Profile";
import AIMatches from "./AIMatches";
import Notifications from "./Notifications";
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
    events: 0,
    unread_notifications: 0
  });

  // RESTORE LOGIN SESSION
  useEffect(() => {
    async function restoreSession() {
      if (!token) {
        setAuthLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API}/me`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (!response.ok) {
          throw new Error("Session expired");
        }

        const student = await response.json();
        setUser(student);
      } catch (error) {
        localStorage.removeItem("campuspulse_token");
        setToken(null);
        setUser(null);
      } finally {
        setAuthLoading(false);
      }
    }

    restoreSession();
  }, []);

  // SAVE THEME
  useEffect(() => {
    localStorage.setItem(
      "campuspulse_theme",
      darkMode ? "dark" : "light"
    );
  }, [darkMode]);

  // SAVE NOTIFICATION PREFERENCE
  useEffect(() => {
    localStorage.setItem(
      "campuspulse_notifications",
      notifications ? "on" : "off"
    );
  }, [notifications]);

  // LOAD DASHBOARD STATISTICS
  async function loadStats(currentToken = token) {
    if (!currentToken) return;

    try {
      const response = await fetch(`${API}/stats`, {
        headers: {
          Authorization: `Bearer ${currentToken}`
        }
      });

      if (response.status === 401) {
        handleLogout();
        return;
      }

      if (!response.ok) {
        throw new Error("Could not load dashboard statistics");
      }

      const data = await response.json();

      setStats({
        opportunities: data.opportunities ?? 0,
        saved: data.saved ?? 0,
        applications: data.applications ?? 0,
        events: data.events ?? 0,
        unread_notifications: data.unread_notifications ?? 0
      });
    } catch (error) {
      console.error("Dashboard loading failed:", error);
    }
  }

  // REFRESH STATS AFTER LOGIN
  useEffect(() => {
    if (user && token) {
      loadStats(token);
    }
  }, [user, token]);

  // LOGIN
  function handleLogin(student, newToken) {
    localStorage.setItem("campuspulse_token", newToken);

    setToken(newToken);
    setUser(student);
    setPage("Dashboard");
    setAuthPage("login");
  }

  // LOGOUT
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
      events: 0,
      unread_notifications: 0
    });
  }

  // CHANGE PAGE
  function openPage(pageName) {
    setPage(pageName);
    loadStats(token);
  }

  // LOADING SCREEN
  if (authLoading) {
    return (
      <div className="auth-page">
        <h2>Loading CampusPulse...</h2>
      </div>
    );
  }

  // LOGIN AND SIGNUP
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

  // SIDEBAR MENU
  const menu = [
    { name: "Dashboard", icon: "▦" },
    { name: "Explore", icon: "🔍" },
    { name: "My Applications", icon: "📋" },
    { name: "AI Matches", icon: "🤖" },
    { name: "Calendar", icon: "📅" },
    { name: "Notifications", icon: "🔔" },
    { name: "Profile", icon: "👤" },
    { name: "Settings", icon: "⚙️" }
  ];

  return (
    <div className={`app-layout ${darkMode ? "dark-theme" : ""}`}>

      {/* SIDEBAR */}
      <aside className="sidebar">
        <h2 className="brand">⚡ CampusPulse</h2>

        <p className="menu-title">MENU</p>

        {menu.map(item => (
          <button
            key={item.name}
            className={`menu-item ${
              page === item.name ? "active" : ""
            }`}
            onClick={() => openPage(item.name)}
          >
            {item.icon} {item.name}

            {item.name === "Notifications" &&
              notifications &&
              stats.unread_notifications > 0 && (
                <span className="sidebar-notification-badge">
                  {stats.unread_notifications}
                </span>
              )}
          </button>
        ))}

        <div className="sidebar-footer">
          <span>CampusPulse v1.0</span>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        {/* TOPBAR */}
        <header className="topbar">
          <h3>{page}</h3>

          <div className="user-section">
            <span>Welcome, {user.name}</span>

            {/* NOTIFICATION BELL */}
            {notifications && (
              <button
                className="icon-btn notification-bell"
                title="Notifications"
                onClick={() => openPage("Notifications")}
              >
                🔔

                {stats.unread_notifications > 0 && (
                  <span className="notification-badge">
                    {stats.unread_notifications}
                  </span>
                )}
              </button>
            )}

            <button
              className="icon-btn"
              title="Settings"
              onClick={() => openPage("Settings")}
            >
              ⚙️
            </button>

            <button
              className="logout-btn"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </header>

        {/* DASHBOARD */}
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
                onClick={() => openPage("Explore")}
              >
                Explore Opportunities
              </button>
            </div>
          </section>
        )}

        {/* EXPLORE */}
        {page === "Explore" && (
          <Explore token={token} />
        )}

        {/* APPLICATIONS */}
        {page === "My Applications" && (
          <Applications token={token} />
        )}

        {/* AI MATCHES */}
        {page === "AI Matches" && (
          <AIMatches token={token} />
        )}

        {/* CALENDAR */}
        {page === "Calendar" && (
          <Calendar token={token} />
        )}

        {/* NOTIFICATIONS */}
        {page === "Notifications" && (
          <Notifications
            token={token}
            enabled={notifications}
            onChange={() => loadStats(token)}
          />
        )}

        {/* PROFILE */}
        {page === "Profile" && (
          <Profile
            token={token}
            onUserUpdate={setUser}
          />
        )}

        {/* SETTINGS */}
        {page === "Settings" && (
          <section className="settings-page">

            <h1>Settings ⚙️</h1>

            <p className="muted">
              Manage your CampusPulse preferences
            </p>

            {/* ACCOUNT */}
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
                onClick={() => openPage("Profile")}
              >
                Edit Profile →
              </button>
            </div>

            {/* APPEARANCE */}
            <div className="settings-card">
              <div className="settings-info">
                <div className="settings-icon">🌙</div>

                <div>
                  <h3>Appearance</h3>
                  <p>Switch between light and dark mode</p>
                </div>
              </div>

              <button
                className={`toggle-btn ${
                  darkMode ? "toggle-on" : ""
                }`}
                onClick={() => setDarkMode(previous => !previous)}
              >
                {darkMode ? "Dark Mode: ON" : "Light Mode: ON"}
              </button>
            </div>

            {/* NOTIFICATIONS */}
            <div className="settings-card">
              <div className="settings-info">
                <div className="settings-icon">🔔</div>

                <div>
                  <h3>Notifications</h3>
                  <p>Show or hide notifications in CampusPulse</p>
                </div>
              </div>

              <button
                className={`toggle-btn ${
                  notifications ? "toggle-on" : ""
                }`}
                onClick={() => setNotifications(previous => !previous)}
              >
                {notifications ? "Enabled" : "Disabled"}
              </button>
            </div>

            {/* PRIVACY */}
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

            {/* ABOUT */}
            <div className="settings-about">
              <h3>⚡ CampusPulse</h3>

              <p>
                Student Opportunity & Career Management Platform
              </p>

              <small>Version 1.0.0</small>
            </div>

          </section>
        )}

      </main>
    </div>
  );
}
