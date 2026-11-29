# ⚡ CampusPulse

### Student Opportunity & Career Management Platform

CampusPulse is a web-based platform designed to help students discover internship opportunities, manage applications, track important career events, and find opportunities matching their skills.

## ✨ Features

- 🔐 **User Authentication** – Student signup and login.
- 📊 **Dashboard** – View opportunity and application statistics.
- 🔍 **Explore Opportunities** – Browse, search, and filter internships.
- ❤️ **Save Opportunities** – Bookmark interesting opportunities.
- 📋 **My Applications** – Track applications and update their status.
- 🤖 **AI Career Matches** – Match student skills with opportunity requirements.
- 📅 **Calendar** – Organize interviews, workshops, exams, and deadlines.
- 🔔 **Notifications** – Receive application and deadline updates.
- 👤 **Student Profile** – Manage personal and skill information.
- ⚙️ **Settings** – Manage appearance and notification preferences.
- 🌙 **Dark Mode** – Switch between light and dark themes.

## 🛠️ Tech Stack

| Frontend | Backend | Database |
|---|---|---|
| React.js | Python | SQLite |
| Vite | FastAPI | |
| JavaScript | SQLAlchemy | |
| CSS | REST API | |

## 📁 Project Structure

```text
CampusPulse/
│
├── backend/
│   ├── main.py
│   ├── models.py
│   ├── database.py
│   ├── notifications.py
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   └── package.json
│
├── .gitignore
└── README.md
```

## ⚙️ Installation & Setup

### 1. Clone the repository

```bash
git clone https://github.com/srivallivaddadis-droid/CampusPulse.git
cd CampusPulse
```

### 2. Setup Backend

```bash
cd backend
python -m venv venv
```

Activate virtual environment on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start FastAPI server:

```bash
python -m uvicorn main:app --reload
```

Backend URL: http://127.0.0.1:8000

API Documentation: http://127.0.0.1:8000/docs

### 3. Setup Frontend

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: http://localhost:5173

## 🎯 Project Objective

The objective of CampusPulse is to provide students with a centralized platform for career opportunity discovery and application management. It helps students organize their career activities and identify opportunities based on their skills.

## 👩‍💻 Developed By

**Srivalli**

CSE – Artificial Intelligence and Machine Learning  
Pragati Engineering College

## 📌 Repository

[CampusPulse – GitHub](https://github.com/srivallivaddadis-droid/CampusPulse)

---

*CampusPulse – Discover opportunities. Track progress. Build your career.* 🚀
