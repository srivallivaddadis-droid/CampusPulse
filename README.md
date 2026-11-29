# CampusPulse 🚀

**Student Opportunity and Career Management Platform built using React and FastAPI.**

CampusPulse helps students discover internships and opportunities, manage applications, track important events, and find opportunities that match their skills.

## ✨ Features

- Student Signup and Login
- Dashboard with opportunity statistics
- Explore internship and career opportunities
- Save interesting opportunities
- Track job and internship applications
- AI-Based Skill Matching
- Calendar for important events and deadlines
- Student Profile Management
- Light and Dark Mode

## 🛠️ Tech Stack

**Frontend**
- React.js
- Vite
- JavaScript
- CSS

**Backend**
- Python
- FastAPI
- SQLAlchemy
- SQLite

## 📁 Project Structure

```text
CampusPulse/
│
├── backend/
│   ├── main.py
│   ├── models.py
│   ├── database.py
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
└── .gitignore
```

## ⚙️ How to Run the Project

### 1. Clone the repository

```bash
git clone https://github.com/srivallivaddadis-droid/CampusPulse.git
cd CampusPulse
```

### 2. Start the Backend

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:

**Windows PowerShell**
```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the server:

```bash
python -m uvicorn main:app --reload
```

Backend URL: http://127.0.0.1:8000

API Documentation: http://127.0.0.1:8000/docs

### 3. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: http://localhost:5173

## 🎯 Project Objective

The main objective of CampusPulse is to provide students with a centralized platform to discover career opportunities, organize applications, and manage their professional growth.

## 👩‍💻 Developed By

**Srivalli**  
CSE – Artificial Intelligence and Machine Learning  
Pragati Engineering College
