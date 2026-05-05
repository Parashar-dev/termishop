<p align="center">
  <img src=".github/banner.png" alt="Termishop Banner" width="100%" />
</p>

<h1 align="center">Termishop</h1>

<p align="center">
  <strong>A terminal-themed e-commerce platform — shop like a hacker.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-React%2019%20%2B%20TypeScript-61DAFB?style=flat-square&logo=react" />
  <img src="https://img.shields.io/badge/Backend-Rust%20%2B%20gRPC-DEA584?style=flat-square&logo=rust" />
  <img src="https://img.shields.io/badge/Database-PostgreSQL%2015-4169E1?style=flat-square&logo=postgresql" />
  <img src="https://img.shields.io/badge/Gateway-Axum%20REST-000?style=flat-square" />
  <img src="https://img.shields.io/badge/Infra-Docker%20Compose-2496ED?style=flat-square&logo=docker" />
</p>

---

## What is Termishop?

Termishop replaces the typical e-commerce UI with a **fully interactive terminal emulator** in the browser. Users type commands to browse products, manage their cart, set up delivery addresses, and pay via UPI — all through a CRT-style interface with scanlines, glowing text, and a blinking block cursor.

Under the hood, it's a **production-grade microservices architecture** — four Rust services communicating over gRPC, fronted by an Axum REST gateway, and backed by PostgreSQL.

<br />

## ✨ Features

| Category | Details |
|---|---|
| **Terminal UI** | ASCII banner, block cursor, command history (↑/↓), dynamic prompts, scanline overlay |
| **Authentication** | Login/register with animated modal, JWT tokens, session management |
| **Catalog** | Browse products in a styled data table, search by ID |
| **Shopping Cart** | Add/remove items, quantity tracking, running totals |
| **Checkout Flow** | Address selection → UPI payment request → confirmation |
| **Profile System** | Display name, phone, multiple delivery addresses (add/remove) |
| **Command Palette** | `help`, `catalog`, `buy`, `cart`, `remove`, `checkout`, `profile`, `whoami`, `clear` |

<br />

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     BROWSER (React + TS)                        │
│  Terminal UI → TerminalOutput / TerminalInput / AuthModal        │
│  Hooks → useTerminal, useAuth, useCart, useProfile               │
│  Commands → registry.ts (command dispatch)                       │
└───────────────────────────┬─────────────────────────────────────┘
                            │ HTTP REST
                            ▼
               ┌─────────────────────────┐
               │    API Gateway (Axum)    │
               │    :8080                 │
               └───┬───────┬─────────┬───┘
                   │ gRPC  │ gRPC    │ gRPC
                   ▼       ▼         ▼
          ┌────────────┐ ┌──────┐ ┌─────────┐
          │ Auth       │ │ User │ │ Catalog  │
          │ Service    │ │ Svc  │ │ Service  │
          │ :50051     │ │:50052│ │ :50053   │
          │ (JWT/UUID) │ │(sqlx)│ │ (sqlx)   │
          └────────────┘ └──┬───┘ └────┬─────┘
                            │          │
                            ▼          ▼
                     ┌──────────────────────┐
                     │   PostgreSQL 15       │
                     │   (Docker) :5432      │
                     └──────────────────────┘
```

<br />

## 📂 Project Structure

```
termishop/
├── Makefile                       # One-command dev orchestration
├── docker-compose.yml             # Postgres container
│
├── backend/
│   ├── Cargo.toml                 # Rust workspace
│   ├── shared-proto/              # Protobuf definitions (auth, catalog, user, order)
│   ├── auth-service/              # JWT authentication (tonic gRPC)
│   ├── user-service/              # User profiles & addresses (sqlx + Postgres)
│   ├── catalog-service/           # Product inventory (sqlx + Postgres)
│   └── api-gateway/               # REST → gRPC router (Axum + tower-http CORS)
│
└── frontend/
    ├── tsconfig.json              # Strict TypeScript config
    ├── vite.config.js             # Vite bundler
    └── src/
        ├── types/index.ts         # Shared type definitions
        ├── constants/index.ts     # BANNER, MOTD, API_URL
        ├── hooks/                 # Custom React hooks
        │   ├── useTerminal.ts     #   Terminal history & print helpers
        │   ├── useAuth.ts         #   Token, login, register, logout
        │   ├── useCart.ts         #   Cart + product cache
        │   ├── useProfile.ts      #   Profile & delivery addresses
        │   └── useCommandHistory.ts #  Arrow-key history cycling
        ├── commands/
        │   └── registry.ts        # Command dispatch & special input modes
        ├── components/
        │   ├── Terminal/           # TerminalOutput, TerminalInput
        │   └── Auth/              # AuthModal (login/register)
        ├── App.tsx                # Thin orchestrator (~90 lines)
        └── main.tsx               # Entry point
```

<br />

## 🛠️ Tech Stack

### Backend
| Technology | Usage |
|---|---|
| **Rust** | All microservices |
| **Tonic** | gRPC server/client |
| **Axum** | REST API gateway |
| **SQLx** | Async Postgres queries |
| **jsonwebtoken** | JWT auth tokens |
| **Protobuf** | Service-to-service contracts |
| **tower-http** | CORS middleware |

### Frontend
| Technology | Usage |
|---|---|
| **React 19** | UI framework |
| **TypeScript** | Strict type safety |
| **Vite 8** | Dev server & bundler |
| **Framer Motion** | Animations (modal, output lines) |
| **Lucide React** | Icons |

### Infrastructure
| Technology | Usage |
|---|---|
| **Docker Compose** | PostgreSQL 15-alpine container |
| **Make** | Dev orchestration (single-command startup) |

<br />

## 🚀 Quick Start

### Prerequisites

- [Rust](https://rustup.rs/) (stable)
- [Node.js](https://nodejs.org/) ≥ 18
- [Docker](https://docs.docker.com/get-docker/) & Docker Compose
- `protoc` (Protocol Buffers compiler)

### One command to rule them all

```bash
make dev
```

This will:
1. Start the **Postgres** container via Docker Compose
2. Wait for the database to be healthy
3. Launch all **4 Rust microservices** in the background
4. Install frontend deps and start the **Vite dev server**

```
  ✓ Termishop is running!

  Frontend:    http://localhost:5173
  API Gateway: http://localhost:8080
  Postgres:    localhost:5432
```

### Other commands

```bash
make stop       # Stop all services
make status     # Show ● / ○ status of each service
make logs       # Tail all backend logs
make build      # Production build (cargo release + vite dist)
make clean      # Stop + remove volumes + delete artifacts
make help       # Show all available commands
```

### Manual startup (without Make)

```bash
# 1. Database
docker compose up -d

# 2. Backend (each in a separate terminal)
cd backend && cargo run -p auth-service
cd backend && cargo run -p user-service
cd backend && cargo run -p catalog-service
cd backend && cargo run -p api-gateway

# 3. Frontend
cd frontend && npm install && npm run dev
```

<br />

## 💻 Usage

Once running, open **http://localhost:5173** and type commands:

```bash
help                    # Show all commands
login                   # Open auth modal
register                # Create account
catalog                 # Browse products
buy p1                  # Add item to cart
cart                    # View cart
checkout                # Start payment flow
profile                 # View your profile
profile set name        # Set display name
profile add address     # Add delivery address
whoami                  # Show current session
clear                   # Clear terminal
logout                  # Destroy session
```

<br />

## 🔌 API Endpoints

The API gateway exposes REST endpoints on `:8080`:

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Authenticate with username/password |
| `POST` | `/api/auth/register` | Create new account |
| `GET` | `/api/products` | List all products |
| `GET` | `/api/products/:id` | Get product by ID |

<br />

## 🔒 gRPC Services

| Service | Port | Proto | Description |
|---|---|---|---|
| Auth | `:50051` | `auth.proto` | JWT token generation & validation |
| User | `:50052` | `user.proto` | Profile management |
| Catalog | `:50053` | `catalog.proto` | Product CRUD |

<br />

## 📝 License

This project is open source and available under the [MIT License](LICENSE).

---

<p align="center">
  <sub>Built with 🦀 Rust, ⚛️ React, and a love for terminals.</sub>
</p>
