# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  Termishop — Development Makefile
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#
#  Usage:
#    make dev          Start everything (docker + backend + frontend)
#    make stop         Stop everything
#    make docker       Start Postgres container only
#    make backend      Build & run all Rust microservices
#    make frontend     Install deps & start Vite dev server
#    make build        Production build (backend release + frontend dist)
#    make clean        Stop containers, remove volumes & build artifacts
#    make logs         Tail all backend service logs
#    make status       Show running services
#    make help         Show this help
#
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

.PHONY: help dev stop docker docker-stop backend frontend build clean logs status \
        db-up db-wait auth-service user-service catalog-service api-gateway \
        frontend-install frontend-dev frontend-build backend-build

# ── Colors ────────────────────────────────────────────────
GREEN  := \033[0;32m
CYAN   := \033[0;36m
YELLOW := \033[0;33m
RED    := \033[0;31m
RESET  := \033[0m

# ── Paths ─────────────────────────────────────────────────
ROOT       := $(shell pwd)
BACKEND    := $(ROOT)/backend
FRONTEND   := $(ROOT)/frontend
PID_DIR    := $(ROOT)/.pids

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  Main targets
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## Start the full development stack
dev: docker db-wait backend frontend
	@echo ""
	@echo "$(GREEN)━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━$(RESET)"
	@echo "$(GREEN)  ✓ Termishop is running!$(RESET)"
	@echo "$(GREEN)━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━$(RESET)"
	@echo ""
	@echo "  $(CYAN)Frontend:$(RESET)   http://localhost:5173"
	@echo "  $(CYAN)API Gateway:$(RESET) http://localhost:8080"
	@echo "  $(CYAN)Postgres:$(RESET)    localhost:5432"
	@echo ""
	@echo "  $(YELLOW)Run 'make stop' to shut everything down.$(RESET)"
	@echo "  $(YELLOW)Run 'make logs' to tail backend logs.$(RESET)"
	@echo ""

## Stop all running services
stop: 
	@echo "$(YELLOW)Stopping services...$(RESET)"
	@if [ -d "$(PID_DIR)" ]; then \
		for pidfile in $(PID_DIR)/*.pid; do \
			if [ -f "$$pidfile" ]; then \
				pid=$$(cat "$$pidfile"); \
				name=$$(basename "$$pidfile" .pid); \
				if kill -0 $$pid 2>/dev/null; then \
					kill $$pid 2>/dev/null && echo "  $(RED)✗$(RESET) Stopped $$name (PID $$pid)"; \
				fi; \
				rm -f "$$pidfile"; \
			fi; \
		done; \
		rmdir "$(PID_DIR)" 2>/dev/null || true; \
	fi
	@docker compose down 2>/dev/null || true
	@echo "$(GREEN)  ✓ All services stopped.$(RESET)"

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  Docker / Database
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## Start Postgres container
docker: db-up

db-up:
	@echo "$(CYAN)Starting Postgres...$(RESET)"
	@docker compose up -d
	@echo "  $(GREEN)✓$(RESET) Postgres container started."

## Wait for Postgres to be ready
db-wait:
	@echo "$(CYAN)Waiting for Postgres to be ready...$(RESET)"
	@until docker compose exec -T postgres pg_isready -U termishop_user -d termishop_db > /dev/null 2>&1; do \
		sleep 1; \
	done
	@echo "  $(GREEN)✓$(RESET) Postgres is ready."

## Stop Docker containers only
docker-stop:
	@echo "$(YELLOW)Stopping Docker containers...$(RESET)"
	@docker compose down
	@echo "  $(GREEN)✓$(RESET) Containers stopped."

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  Backend (Rust microservices)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## Build & start all backend services in the background
backend: auth-service user-service catalog-service api-gateway
	@echo "  $(GREEN)✓$(RESET) All backend services started."

auth-service:
	@mkdir -p $(PID_DIR)
	@echo "$(CYAN)Starting auth-service...$(RESET)"
	@cd $(BACKEND) && cargo run -p auth-service > $(PID_DIR)/auth-service.log 2>&1 & echo $$! > $(PID_DIR)/auth-service.pid
	@echo "  $(GREEN)✓$(RESET) auth-service  (PID $$(cat $(PID_DIR)/auth-service.pid))"

user-service:
	@mkdir -p $(PID_DIR)
	@echo "$(CYAN)Starting user-service...$(RESET)"
	@cd $(BACKEND) && cargo run -p user-service > $(PID_DIR)/user-service.log 2>&1 & echo $$! > $(PID_DIR)/user-service.pid
	@echo "  $(GREEN)✓$(RESET) user-service  (PID $$(cat $(PID_DIR)/user-service.pid))"

catalog-service:
	@mkdir -p $(PID_DIR)
	@echo "$(CYAN)Starting catalog-service...$(RESET)"
	@cd $(BACKEND) && cargo run -p catalog-service > $(PID_DIR)/catalog-service.log 2>&1 & echo $$! > $(PID_DIR)/catalog-service.pid
	@echo "  $(GREEN)✓$(RESET) catalog-service (PID $$(cat $(PID_DIR)/catalog-service.pid))"

api-gateway:
	@mkdir -p $(PID_DIR)
	@echo "$(CYAN)Starting api-gateway...$(RESET)"
	@cd $(BACKEND) && cargo run -p api-gateway > $(PID_DIR)/api-gateway.log 2>&1 & echo $$! > $(PID_DIR)/api-gateway.pid
	@echo "  $(GREEN)✓$(RESET) api-gateway   (PID $$(cat $(PID_DIR)/api-gateway.pid))"

## Build all backend services (release mode)
backend-build:
	@echo "$(CYAN)Building backend (release)...$(RESET)"
	@cd $(BACKEND) && cargo build --release
	@echo "  $(GREEN)✓$(RESET) Backend built."

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  Frontend (Vite + React)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## Install deps & start Vite dev server
frontend: frontend-install frontend-dev

frontend-install:
	@echo "$(CYAN)Installing frontend dependencies...$(RESET)"
	@cd $(FRONTEND) && npm install --silent
	@echo "  $(GREEN)✓$(RESET) Dependencies installed."

frontend-dev:
	@mkdir -p $(PID_DIR)
	@echo "$(CYAN)Starting Vite dev server...$(RESET)"
	@cd $(FRONTEND) && npm run dev > $(PID_DIR)/frontend.log 2>&1 & echo $$! > $(PID_DIR)/frontend.pid
	@echo "  $(GREEN)✓$(RESET) Frontend      (PID $$(cat $(PID_DIR)/frontend.pid)) → http://localhost:5173"

## Production build
frontend-build:
	@echo "$(CYAN)Building frontend (production)...$(RESET)"
	@cd $(FRONTEND) && npm run build
	@echo "  $(GREEN)✓$(RESET) Frontend built → frontend/dist/"

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  Production build (everything)
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## Full production build
build: backend-build frontend-build
	@echo ""
	@echo "$(GREEN)  ✓ Full production build complete.$(RESET)"

# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
#  Utilities
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

## Tail all backend service logs
logs:
	@echo "$(CYAN)Tailing logs (Ctrl+C to stop)...$(RESET)"
	@tail -f $(PID_DIR)/*.log 2>/dev/null || echo "$(RED)No logs found. Are services running?$(RESET)"

## Show status of all services
status:
	@echo ""
	@echo "$(CYAN)Service Status$(RESET)"
	@echo "──────────────────────────────────────────"
	@if docker compose ps --status running 2>/dev/null | grep -q postgres; then \
		echo "  $(GREEN)●$(RESET) postgres         (docker)"; \
	else \
		echo "  $(RED)○$(RESET) postgres         (stopped)"; \
	fi
	@for svc in auth-service user-service catalog-service api-gateway frontend; do \
		pidfile="$(PID_DIR)/$$svc.pid"; \
		if [ -f "$$pidfile" ] && kill -0 $$(cat "$$pidfile") 2>/dev/null; then \
			echo "  $(GREEN)●$(RESET) $$svc  (PID $$(cat $$pidfile))"; \
		else \
			echo "  $(RED)○$(RESET) $$svc  (stopped)"; \
		fi; \
	done
	@echo ""

## Stop everything, remove containers, volumes & build artifacts
clean: stop
	@echo "$(YELLOW)Cleaning up...$(RESET)"
	@docker compose down -v 2>/dev/null || true
	@rm -rf $(PID_DIR)
	@rm -rf $(FRONTEND)/dist
	@echo "  $(GREEN)✓$(RESET) Cleaned."

## Show this help
help:
	@echo ""
	@echo "$(CYAN)Termishop Development Commands$(RESET)"
	@echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
	@echo ""
	@echo "  $(GREEN)make dev$(RESET)            Start everything (Docker + Backend + Frontend)"
	@echo "  $(GREEN)make stop$(RESET)           Stop all running services"
	@echo "  $(GREEN)make status$(RESET)         Show status of all services"
	@echo "  $(GREEN)make logs$(RESET)           Tail all backend logs"
	@echo ""
	@echo "  $(YELLOW)make docker$(RESET)         Start Postgres container only"
	@echo "  $(YELLOW)make docker-stop$(RESET)    Stop Docker containers"
	@echo "  $(YELLOW)make backend$(RESET)        Start all Rust microservices"
	@echo "  $(YELLOW)make frontend$(RESET)       Install deps & start Vite dev server"
	@echo ""
	@echo "  $(CYAN)make build$(RESET)          Full production build (release + dist)"
	@echo "  $(CYAN)make clean$(RESET)          Stop all, remove volumes & build artifacts"
	@echo ""
