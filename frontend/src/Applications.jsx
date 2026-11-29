
import { useEffect, useState } from "react";
import "./App.css";

const API = "http://127.0.0.1:8000";

function Applications({ token }) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      loadApplications();
    }
  }, [token]);

  async function loadApplications() {
    try {
      setLoading(true);

      const response = await fetch(`${API}/applications`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load applications");
      }

      setApplications(Array.isArray(data) ? data : []);
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(id, status) {
    try {
      const response = await fetch(`${API}/applications/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Status update failed");
      }

      setApplications(oldApplications =>
        oldApplications.map(app =>
          app.id === id ? data : app
        )
      );

      alert("Application status updated successfully!");
    } catch (error) {
      alert(error.message);
    }
  }

  async function deleteApplication(id) {
    if (!window.confirm("Are you sure you want to delete?")) {
      return;
    }

    try {
      const response = await fetch(`${API}/applications/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Delete failed");
      }

      setApplications(oldApplications =>
        oldApplications.filter(app => app.id !== id)
      );

      alert("Application deleted successfully!");
    } catch (error) {
      alert(error.message);
    }
  }

  if (!token) {
    return <p>Please login to view your applications.</p>;
  }

  if (loading) {
    return <h2>Loading Applications...</h2>;
  }

  return (
    <div className="page-container">
      <h1>My Applications 📋</h1>
      <p>Track and manage your opportunity applications.</p>

      {applications.length === 0 ? (
        <p>No applications found.</p>
      ) : (
        applications.map(app => (
          <div
            key={app.id}
            style={{
              background: "white",
              padding: "20px",
              margin: "15px 0",
              borderRadius: "12px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
            }}
          >
            <h2>{app.title}</h2>
            <p>{app.company}</p>
            <p>Applied date: {app.applied_date}</p>
            <p>
              <strong>Current Status: {app.status}</strong>
            </p>

            <label>Update Status: </label>

            <select
              value={app.status}
              onChange={e =>
                updateStatus(app.id, e.target.value)
              }
              style={{
                padding: "10px",
                margin: "10px",
                borderRadius: "6px"
              }}
            >
              <option value="Applied">Applied</option>
              <option value="Under Review">Under Review</option>
              <option value="Interview">Interview</option>
              <option value="Selected">Selected</option>
              <option value="Rejected">Rejected</option>
            </select>

            <button
              onClick={() => deleteApplication(app.id)}
              style={{
                padding: "10px 15px",
                cursor: "pointer"
              }}
            >
              Delete
            </button>
          </div>
        ))
      )}
    </div>
  );
}

export default Applications;
