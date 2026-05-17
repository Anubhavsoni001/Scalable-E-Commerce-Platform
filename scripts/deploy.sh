#!/bin/bash

# Deploy script for local dev

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo "Starting deploy script..."

# Check Docker
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker is not installed!${NC}"
    echo "Install it: brew install --cask docker"
    echo "Then open Docker Desktop and run this script again."
    exit 1
fi

if ! docker info &> /dev/null; then
    echo -e "${RED}❌ Docker Desktop is not running!${NC}"
    echo "Open Docker Desktop from Applications and wait for it to start."
    exit 1
fi

echo -e "${GREEN}✅ Docker is running${NC}"

# Check .env
if [ ! -f .env ]; then
    echo -e "${YELLOW}📄 Creating .env from .env.example...${NC}"
    cp .env.example .env
fi

ACTION=${1:-start}

case $ACTION in
    start)
        echo -e "\n${BLUE}🚀 Starting all services...${NC}"
        echo "This will take 2-5 minutes on first run (downloading images + building)."
        echo ""
        docker compose up -d --build

        echo -e "\n${YELLOW}⏳ Waiting 20 seconds for services to initialize...${NC}"
        sleep 20

        echo -e "\n${GREEN}✅ All services started!${NC}"
        echo ""
        echo -e "API Gateway: http://localhost"
        echo -e "Grafana: http://localhost:3000 (admin/admin123)"
        echo -e "Run ${YELLOW}./scripts/deploy.sh test${NC} to verify all services."
        ;;

    stop)
        echo -e "${YELLOW}🛑 Stopping all services...${NC}"
        docker compose down
        echo -e "${GREEN}✅ All services stopped${NC}"
        ;;

    restart)
        echo -e "${YELLOW}🔄 Restarting all services...${NC}"
        docker compose down
        docker compose up -d --build
        echo -e "${GREEN}✅ All services restarted${NC}"
        ;;

    clean)
        echo -e "${RED}🧹 Stopping and removing all data (volumes)...${NC}"
        docker compose down -v
        echo -e "${GREEN}✅ Everything cleaned up${NC}"
        ;;

    test)
        echo -e "\n${BLUE}🧪 Testing all services...${NC}\n"

        SERVICES=("localhost:3001:User" "localhost:3002:Product" "localhost:3003:Cart" "localhost:3004:Order" "localhost:3005:Payment" "localhost:3006:Notification")
        ALL_OK=true

        for SERVICE in "${SERVICES[@]}"; do
            HOST=$(echo $SERVICE | cut -d: -f1,2)
            NAME=$(echo $SERVICE | cut -d: -f3)
            if curl -sf "http://$HOST/health" > /dev/null 2>&1; then
                echo -e "  ${GREEN}✅ $NAME Service - healthy${NC}"
            else
                echo -e "  ${RED}❌ $NAME Service - not responding${NC}"
                ALL_OK=false
            fi
        done

        # Test API Gateway
        if curl -sf "http://localhost/health" > /dev/null 2>&1; then
            echo -e "  ${GREEN}✅ API Gateway - healthy${NC}"
        else
            echo -e "  ${RED}❌ API Gateway - not responding${NC}"
            ALL_OK=false
        fi

        echo ""
        if $ALL_OK; then
            echo -e "${GREEN}🎉 All services are healthy!${NC}"
        else
            echo -e "${YELLOW}⚠️  Some services are still starting. Wait 30 seconds and try again.${NC}"
        fi
        ;;

    logs)
        SERVICE=${2:-""}
        if [ -z "$SERVICE" ]; then
            docker compose logs -f --tail=50
        else
            docker compose logs -f --tail=50 "$SERVICE"
        fi
        ;;

    status)
        docker compose ps
        ;;

    *)
        echo "Usage: ./scripts/deploy.sh [command]"
        echo ""
        echo "Commands:"
        echo "  start    - Start all services (default)"
        echo "  stop     - Stop all services"
        echo "  restart  - Restart all services"
        echo "  clean    - Stop and remove all data"
        echo "  test     - Health check all services"
        echo "  logs     - View logs (optional: service name)"
        echo "  status   - Show container status"
        ;;
esac
