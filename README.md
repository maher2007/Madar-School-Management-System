# Madar | مدار

A school management system built with Python, Flask, SQLite, HTML, CSS and JavaScript. Developed as my first university project at the Faculty of Computers and Artificial Intelligence, Benha University.

Madar (Arabic for "orbit" or "path") is an Arabic-first school platform with a right-to-left interface. It covers the daily work of a school: accounts and classes, timetables, attendance, grades and quizzes, a question bank, homework, fees, parent communication and school services. Each role signs in to its own dashboard: administration, teachers, students and parents.

[دليل التشغيل بالعربي](README.txt)

## Overview

The application is a single Flask server backed by an SQLite file. Records are stored as JSON documents, so the data model can grow without schema migrations. The front end is plain HTML, CSS and JavaScript with no build step: the server serves `static/index.html`, and the browser talks to the API over JSON requests, with live updates pushed through a server-sent events endpoint.

Two run modes are included:

- **Demo mode** starts with a small sample school (classes, teachers, students, grades, quizzes, fees) so the whole system can be explored in a few minutes.
- **Private mode** starts with an empty database and asks for an admin password on first run.

## Key features

**Administration**

- User accounts with roles (admin, teacher, student, parent) and scoped admin permissions (finance, student affairs, staff, exams, supervision, clinic)
- Classes, subjects, weekly timetable, exam schedule and substitute lessons
- Attendance and staff attendance, with QR-code student cards and manual fallback
- Grades, grade weight distribution, bonus points and point corrections
- Reports and statistics, early-warning lists, weekly digests, certificates and an audit log
- Fees, payments, discounts, expenses and salary records
- School services: buses, clinic visits, inventory and custody
- School settings: name, logo, term dates, grading rules, and a year-copy tool for rolling over to a new academic year
- Excel import and export, plus backup and restore of the database file

**Teachers**

- Subject workspace: materials, homework, quizzes and question bank
- Question bank quotas, question sharing rules and answer review
- Student roster, level analysis and behavior notes
- Grade entry, publishing, rescoring and bonus points
- Meetings with parents, messages, notices and absence excuses

**Students**

- Personal dashboard: subjects, materials, timetable and exams
- Quizzes and homework with timed attempts and per-question review
- Practice drills with automatic marking and rewards
- Progress, attendance, points and class ranking (peers shown under aliases)

**Parents**

- Children overview with grades, attendance, behavior and weekly reports
- Fees, payments and discounts
- Messages, notices, meeting requests, complaints and absence excuses

**Platform**

- Password hashing, login attempt limiting, forced password change on first sign-in, temporary passwords that expire after 24 hours, and per-session invalidation on password change
- Student portrait upload (JPG, PNG or WebP, up to 5 MB)
- English labels for navigation and common controls alongside the Arabic content

## Tech stack

| Layer | Technology |
| --- | --- |
| Backend | Python 3.12, Flask 3.1 |
| Data | SQLite (JSON documents in a single table, plus auth, files and portrait tables) |
| Front end | HTML5, CSS3, vanilla JavaScript (no framework, no build step) |
| Libraries | openpyxl (Excel import/export), qrcode (student QR codes), Pillow (image handling) |
| Tests | Python `unittest` |

## Project structure

```
Madar-School-Management-System/
├── app.py               Flask app: routes, storage, demo data, background jobs
├── restore.py           Restore a Madar backup file (used by Restore.bat)
├── test_school.py       Test suite
├── requirements.txt     Python dependencies
├── Start.bat            Windows launcher, private mode (empty school)
├── Demo.bat             Windows launcher, demo mode (sample school)
├── Restore.bat          Windows launcher for restore.py
├── Students.xlsx        Blank student import template
├── README.md            This file
├── README.txt           Arabic run guide
├── static/
│   ├── index.html       Page shell
│   ├── style.css        Layout, theme and print styles
│   ├── main.js          Screens, forms and client state
│   ├── tools.js         Shared UI helpers
│   ├── en.js            English labels for navigation and controls
│   ├── books.svg        Illustration
│   └── school.svg       Illustration
└── wheels/              Bundled Windows packages for offline setup
```

## Setup and run

### Requirements

- Python 3.12 (64-bit on Windows, so the bundled packages in `wheels/` can be used)
- No database server and no front-end build step

### Quick start on Windows

1. Install 64-bit Python 3.12 with the Python launcher.
2. Download the repository (**Code → Download ZIP**) and extract the whole archive to a writable folder.
3. Double-click **Demo.bat**. The first run creates a virtual environment and installs the dependencies from `wheels/`, then starts the server.
4. Keep the terminal window open. The browser opens automatically; otherwise go to http://127.0.0.1:5056
5. Stop the server with Ctrl+C.

Run **Start.bat** instead for private mode (empty database, port 5055). On first run it asks for an admin password of at least 12 characters.

### Run from a terminal

```sh
python -m venv .venv

# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

python -m pip install -r requirements.txt

python app.py --demo   # demo school with sample data, http://127.0.0.1:5056
python app.py          # private mode, http://127.0.0.1:5055
```

Optional environment variables:

- `MADAR_DB` sets the SQLite file path
- `NO_BROWSER=1` stops the app from opening a browser window on start

### Demo accounts

Demo mode creates these accounts with the initial password `Madar123!`:

| Login | Role |
| --- | --- |
| `admin` | School administrator |
| `teacher` | Mathematics teacher |
| `english` | English teacher |
| `student` | Student |
| `parent` | Parent of two students |

Students, teachers and parents are asked to choose a new password on first sign-in.

## Tests

```sh
python -m unittest test_school
```

The suite covers authentication and permissions, first-login password change, temporary passwords, login limits, accounts and roles, classes and timetables, attendance, grades, bonus points, quizzes and timed attempts, homework, the question bank, parent requests, portraits, reports and the year copy. It runs against a temporary database and does not touch the development data.

## Notes and limitations

- This is a local prototype for coursework. It uses Flask's development server and a local SQLite file, and it is not hardened for public deployment.
- The interface is Arabic-first and right-to-left; `static/en.js` translates navigation and common controls, while school content stays in the language it was entered in.
- Data lives in a single school database. Backups are plain SQLite files, so keep them private.
- Notifications stay inside the application. There is no email, SMS or push integration.
- Use fictional data for demos, and keep database files, backups, filled spreadsheets and credentials out of version control.
