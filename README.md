# Personal Finance Tracker

[![Platform](https://img.shields.io/badge/platform-Windows%20Desktop-0078D4?logo=windows&logoColor=white)](https://www.electronjs.org/)
[![Electron](https://img.shields.io/badge/Electron-29-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![SQLite](https://img.shields.io/badge/SQLite-Local%20Database-003B57?logo=sqlite&logoColor=white)](https://www.sqlite.org/)

Personal Finance Tracker is an offline desktop personal-finance management application built with Electron, React, Material UI, Express, and SQLite. Account and finance data are stored on the local machine; the app does not require a MongoDB service or an internet connection.

## Download for Windows

[![Download the latest Windows release](https://img.shields.io/github/v/release/jayeshchaudhari-ai/PERSONAL-FINANCE-TRACKER?label=Download%20latest)](https://github.com/jayeshchaudhari-ai/PERSONAL-FINANCE-TRACKER/releases/latest)

Download the Windows x64 installer from the **Assets** section on the [latest release page](https://github.com/jayeshchaudhari-ai/PERSONAL-FINANCE-TRACKER/releases/latest). Install it and launch Personal Finance Tracker; no Node.js, MongoDB, or separate SQLite installation is needed. The app works offline after installation.

This is an early preview and the installer is not code-signed, so Windows SmartScreen may show a warning. Only download the installer attached to this repository's official GitHub Releases. Each PC stores its own accounts and finance data locally; data is not synchronized or included in the installer.

The app currently targets Windows x64. macOS and Linux installers are not provided.

## Table of Contents

- [Download for Windows](#download-for-windows)
- [Features](#features)
- [Screenshots](#screenshots)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [Building a Windows Installer](#building-a-windows-installer)
- [Publishing a GitHub Release](#publishing-a-github-release)
- [API Overview](#api-overview)
- [Data Models](#data-models)
- [Available Scripts](#available-scripts)
- [Troubleshooting](#troubleshooting)
- [Security Notes](#security-notes)
- [Contributing](#contributing)
- [License](#license)

## Features

- Secure registration and login with JWT authentication
- Encrypted password storage using bcrypt
- Income and expense transaction management
- Transaction editing and deletion
- Filtering transactions by type, category, and date range
- Dashboard balance, income, and expense summaries
- Budget creation for daily, weekly, monthly, or yearly periods
- Budget spent/remaining progress indicators
- Savings goal creation and progress tracking
- Target dates and overdue/savings status
- Pie and bar charts for financial analytics
- Category, month, and transaction-type chart filters
- Browser and Electron desktop notifications for reminders
- Reminder sound playback
- User profile management
- Profile avatar upload and update
- Light and dark Material UI themes
- Electron single-instance window protection
- Packaged Windows desktop installer

## Tech Stack

### Desktop and frontend

- Electron
- React 18
- React Router
- Material UI and MUI Icons
- Redux Toolkit
- Axios
- Recharts
- Vite

### Backend

- Node.js
- Express
- SQLite via sql.js (WebAssembly)
- JSON Web Tokens
- bcryptjs
- Multer
- CORS
- dotenv

### Packaging

- electron-builder
- NSIS Windows installer

## Architecture

```text
Electron Main Process
        |
        +-- React/Vite Renderer UI
        |       |
        |       +-- Axios REST API client
        |
        +-- Express Backend Process
                |
                +-- JWT Authentication
                +-- Multer Avatar Uploads
                +-- SQLite database file
```

The Electron main process starts the Express backend and loads the built React application. The renderer communicates with the backend at `http://127.0.0.1:5001/api`. The database and avatar uploads are stored in the user's app-data folder.

## Project Structure

```text
PFT/
├── client/
│   ├── public/
│   └── src/
│       ├── components/
│       │   ├── AnalyticsDashboard.jsx
│       │   ├── AppSidebar.jsx
│       │   ├── MainLayout.jsx
│       │   └── TransactionHistory.jsx
│       ├── pages/
│       │   ├── Analytics.jsx
│       │   ├── Budget.jsx
│       │   ├── Dashboard.jsx
│       │   ├── Goals.jsx
│       │   ├── Login.jsx
│       │   ├── Profile.jsx
│       │   ├── Register.jsx
│       │   ├── Reminders.jsx
│       │   └── Transaction.jsx
│       ├── api.js
│       ├── App.jsx
│       ├── main.jsx
│       └── theme.js
├── server/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── uploads/
│   ├── db.js
│   └── index.js
├── electron/
│   └── preload.js
├── main.js
├── preload.js
├── package.json
└── README.md
```

## Prerequisites

Install the following tools before running the project:

- [Node.js](https://nodejs.org/) 18 or later
- npm
- Windows 10 or Windows 11 for Electron desktop builds

No database server is required. The application stores its SQLite database locally.

## Installation

Clone the repository and install the dependencies:

```powershell
git clone https://github.com/<your-username>/<your-repository>.git
cd <your-repository>
npm install
```

The root `postinstall` script installs the frontend dependencies in the `client` directory.

## Environment Configuration

No environment file is required for the packaged desktop app. The backend generates and saves a JWT signing secret in the app-data folder on first launch. For development, you may set `PFT_DATA_DIR` to use a separate database folder.

The local API uses port `5001` by default. `PFT_API_PORT` can override it, but the client must use the same port. Do not commit the local database or uploaded avatar files.

## Running the Application

### Start the Electron application

From the repository root:

```powershell
npm start
```

This command:

1. Builds the React frontend with Vite.
2. Copies the backend into `server-dist`.
3. Starts the Electron desktop application.
4. Starts the Express backend as an Electron child process.

### Running frontend and backend separately

Run the backend:

```powershell
cd server
npm install
npm run dev
```

Run the React development server in another terminal:

```powershell
cd client
npm install
npm run dev
```

The frontend is configured for Vite on port `5174`, while the application API uses port `5001`.

## Building a Windows Installer

Build a distributable Windows installer from the repository root:

```powershell
npm run dist
```

The packaging process:

- Builds the React application.
- Copies backend files to `server-dist`.
- Packages Electron and the backend.
- Creates Windows output in the `dist/` directory.

Generated installers and build artifacts include:

- `Personal Finance Tracker Setup <version>.exe`
- `win-unpacked/`
- `builder-effective-config.yaml`

## Publishing a GitHub Release

Pushing a version tag such as `v1.1.0` starts the GitHub Actions workflow in `.github/workflows/release.yml`. It builds the Windows x64 installer and publishes it as an asset on the matching GitHub Release. To publish a new version:

1. Update the app version in the root `package.json` and `package-lock.json`.
2. Add release notes at `release-notes/v<version>.md`.
3. Push the code to `main`.
4. Create and push a matching version tag, for example:

   ```powershell
   git tag v1.1.0
   git push origin v1.1.0
   ```

5. Check the repository's **Actions** tab for the build. When complete, review the installer under **Releases**.

Never commit `.env` files, local SQLite databases, or personal uploads. The release workflow removes development database and upload files from the packaged backend.

## API Overview

The backend exposes the following routes:

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Register a user |
| `POST` | `/api/auth/login` | Authenticate and receive a JWT |
| `GET` | `/api/auth/me` | Get the current user profile |
| `PUT` | `/api/auth/profile` | Update profile details and avatar |

### Transactions

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/transactions` | Get user transactions with optional filters |
| `POST` | `/api/transactions` | Create a transaction |
| `PUT` | `/api/transactions/:id` | Update a transaction |
| `DELETE` | `/api/transactions/:id` | Delete a transaction |

### Budgets

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/budgets` | Get user budgets |
| `POST` | `/api/budgets` | Create a budget |
| `PUT` | `/api/budgets/:id` | Update a budget |
| `DELETE` | `/api/budgets/:id` | Delete a budget |

### Goals

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/goals` | Get user savings goals |
| `POST` | `/api/goals` | Create a savings goal |
| `PUT` | `/api/goals/:id` | Update a savings goal |
| `DELETE` | `/api/goals/:id` | Delete a savings goal |

Protected routes require this header:

```http
Authorization: Bearer <jwt-token>
```

## Data Models

### User

- Username
- Email
- Bcrypt-hashed password
- Role
- Avatar
- Creation and update timestamps

### Transaction

- User reference
- Income or expense type
- Amount
- Category
- Date
- Description

### Budget

- User reference
- Category
- Limit amount
- Spent amount
- Period
- Creation date

### Goal

- User reference
- Title
- Description
- Target amount
- Current amount
- Target date
- Creation date

## Available Scripts

### Root

| Command | Description |
|---|---|
| `npm install` | Install root dependencies and run the frontend postinstall |
| `npm start` | Build the frontend and launch Electron |
| `npm run build` | Build the React application |
| `npm run build-backend` | Copy backend files to `server-dist` |
| `npm run dist` | Build and package the Windows application |
| `npm run electron` | Launch Electron |

### Frontend

Run these commands inside `client/`:

| Command | Description |
|---|---|
| `npm run dev` | Start Vite development mode |
| `npm run build` | Create a production frontend build |
| `npm run dist` | Build and package the client Electron app |

### Backend

Run these commands inside `server/`:

| Command | Description |
|---|---|
| `npm start` | Start the Express server |
| `npm run dev` | Start the server with Nodemon |

## Troubleshooting

### Backend exits at startup

Check the Electron backend logs for a SQLite initialization or file-permission error. The database is stored under the user's app-data folder.

### Port 5001 is already in use

Stop the process using port `5001` or set `PFT_API_PORT`. The frontend API configuration must use the same port.

To find a process using a port in PowerShell:

```powershell
Get-NetTCPConnection -LocalPort 5001
```

### Login or profile requests fail

- Confirm the backend is running.
- Confirm `http://127.0.0.1:5001/api` is accessible.
- Remove stale `token` and `user` values from browser/Electron local storage.
- Verify that the JWT secret is consistent across server restarts.

### Reminders do not appear

- Allow notification permission for the application.
- Verify that the reminder title, date, and time are complete.
- Keep the application running so the reminder timer can trigger.
- Verify that notification sound playback is permitted by the operating system.

### Electron preload or navigation issues

Run the application with a fresh build:

```powershell
npm run build
npm run electron
```

## Security Notes

- The backend generates a JWT signing secret in the user's app-data folder when no custom secret is configured.
- The SQLite database is not encrypted at rest; protect the operating-system account and backups.
- Do not commit local databases, `.env` files, or secrets to Git.
- The local API binds to `127.0.0.1`; do not expose it on a network interface without reviewing authentication and CORS.
- Keep dependencies updated to reduce known-vulnerability exposure.
- Validate and sanitize all data received by the API.
- The reminder feature currently stores reminder data in browser/Electron local storage.

## Contributing

Contributions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make focused changes with descriptive commits.
4. Test frontend and backend behavior.
5. Open a pull request with setup and testing information.

Useful contribution areas include test coverage, mobile responsiveness, cloud database configuration, reminder API persistence, improved validation, and CI/CD workflows.

## License

No license file is currently included in this repository. A license should be added before distributing or accepting contributions to the project.
