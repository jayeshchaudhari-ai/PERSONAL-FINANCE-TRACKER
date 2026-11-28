# Personal Finance Tracker

[![Platform](https://img.shields.io/badge/platform-Windows%20Desktop-0078D4?logo=windows&logoColor=white)](https://www.electronjs.org/)
[![Electron](https://img.shields.io/badge/Electron-29-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)

Personal Finance Tracker is a desktop personal-finance management application built with Electron, React, Material UI, Express, and MongoDB. It helps users record income and expenses, monitor budgets, set savings goals, view financial analytics, manage profile information, and receive local bill reminders.

## Table of Contents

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

## Screenshots

Screenshots are not currently included in this repository. After running the application, screenshots can be placed in a `screenshots/` directory and linked here.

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
- MongoDB
- Mongoose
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
                +-- Mongoose Models
                        |
                        +-- MongoDB
```

The Electron main process starts the Express backend and loads the built React application. The renderer communicates with the backend over HTTP at `http://localhost:5001/api`.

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
- [MongoDB Community Server](https://www.mongodb.com/try/download/community)
- Windows 10 or Windows 11 for Electron desktop builds

MongoDB must be running locally before the application backend starts.

## Installation

Clone the repository and install the dependencies:

```powershell
git clone https://github.com/<your-username>/<your-repository>.git
cd <your-repository>
npm install
```

The root `postinstall` script installs the frontend dependencies in the `client` directory.

## Environment Configuration

Create `server/.env`:

```dotenv
JWT_SECRET=replace-with-a-long-random-secret
MONGO_URI=mongodb://127.0.0.1:27017/finance-tracker
PORT=5001
NODE_ENV=development
```

Configuration notes:

- `JWT_SECRET` is required for registration, login, and protected API routes.
- The backend currently uses `mongodb://localhost:27017/finance-tracker` when connecting.
- The API listens on port `5001` by default.
- `MONGO_URI` and `PORT` should be configured in `server/.env`.
- Do not commit real secrets or uploaded avatar files.

To generate a suitable JWT secret in PowerShell:

```powershell
$bytes = New-Object byte[] 64
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
[Convert]::ToBase64String($bytes)
```

## Running the Application

### 1. Start MongoDB

Ensure MongoDB is running on:

```text
mongodb://localhost:27017
```

The application database name is `finance-tracker`.

### 2. Start the Electron application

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

Generated installers and build artifacts may include:

- `Personal Finance Tracker Setup 1.0.0.exe`
- `win-unpacked/`
- `builder-effective-config.yaml`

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

### MongoDB connection fails

- Verify that MongoDB is installed and running.
- Confirm that MongoDB is available at `mongodb://localhost:27017`.
- Verify database permissions and firewall settings.
- Restart the application after starting MongoDB.

### Backend exits at startup

Confirm `JWT_SECRET` and `MONGO_URI` are present in `server/.env`, or ensure `JWT_SECRET` is available in the backend process environment.

### Port 5001 is already in use

Stop the process using port `5001` or change the `PORT` value. The frontend API configuration must use the same port.

To find a process using a port in PowerShell:

```powershell
Get-NetTCPConnection -LocalPort 5001
```

### Login or profile requests fail

- Confirm the backend is running.
- Confirm `http://localhost:5001/api` is accessible.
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

- Use a strong, unique `JWT_SECRET` in production.
- Do not commit `.env` files or secrets to Git.
- Do not expose the MongoDB database publicly without authentication and network restrictions.
- Keep dependencies updated to reduce known-vulnerability exposure.
- Validate and sanitize all data received by the API.
- Use HTTPS and restrict CORS origins when deploying the API outside local development.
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
