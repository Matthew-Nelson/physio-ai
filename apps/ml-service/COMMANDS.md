# 🚀 ML Service - Quick Commands

## Start/Stop Commands

### Start ML Service (Recommended - Nx way)
```bash
nx run ml-service:start
```

### Start ML Service (Manual)
```bash
cd apps/ml-service
source venv/bin/activate
uvicorn src.main:app --reload --port 8000
```

### Stop ML Service
```bash
# Press Ctrl+C in the terminal where it's running

# OR if running in background:
pkill -f "uvicorn src.main:app"
```

### Start in Background (Production mode)
```bash
nx run ml-service:start-prod &

# OR manually:
cd apps/ml-service && venv/bin/uvicorn src.main:app --host 0.0.0.0 --port 8000 &
```

---

## Testing Commands

### Check if Service is Running
```bash
curl http://localhost:8000/
```

### Health Check
```bash
curl http://localhost:8000/health
```

### Test with Sample Image
```bash
# 1. Convert image to base64
base64 -i path/to/image.jpg -o test.b64

# 2. Call API
curl -X POST http://localhost:8000/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "test-123",
    "frames": [{
      "base64Data": "'$(cat test.b64)'",
      "width": 640,
      "height": 480,
      "timestamp": 1234567890
    }]
  }' | jq
```

---

## Development Workflow

### 1. Start Development Server
```bash
# Terminal 1: Start ML service
nx run ml-service:start

# The service auto-reloads on code changes
```

### 2. View API Documentation
```bash
# Open in browser
open http://localhost:8000/docs

# OR
open http://localhost:8000/redoc
```

### 3. Make Code Changes
- Edit `apps/ml-service/src/main.py`
- Service automatically reloads
- Test with curl or API docs

---

## Port Information

- **ML Service:** http://localhost:8000
- **Node.js Backend:** http://localhost:4000 (when running)
- **Mobile Metro:** http://localhost:8081 (when running)

---

## Useful Aliases (Optional)

Add to your `~/.zshrc` or `~/.bashrc`:

```bash
# ML Service shortcuts
alias ml-start="nx run ml-service:start"
alias ml-stop="pkill -f 'uvicorn src.main:app'"
alias ml-test="curl http://localhost:8000/"
alias ml-health="curl http://localhost:8000/health"
alias ml-docs="open http://localhost:8000/docs"

# Full stack shortcuts
alias start-backend="nx run backend:serve"
alias start-ml="nx run ml-service:start"
alias start-mobile="nx run mobile-app:start"
```

Then reload:
```bash
source ~/.zshrc  # or source ~/.bashrc
```

---

## Troubleshooting

### Port Already in Use
```bash
# Find process using port 8000
lsof -ti:8000

# Kill process
kill -9 $(lsof -ti:8000)
```

### Service Won't Start
```bash
# Check if venv is activated
which python
# Should show: /Users/.../physio-ai/apps/ml-service/venv/bin/python

# Reinstall dependencies
nx run ml-service:install
```

### Import Errors
```bash
# Make sure you're using Python 3.12
python --version

# Reinstall
rm -rf apps/ml-service/venv
nx run ml-service:install
```

---

## Quick Reference

| Command | Purpose |
|---------|---------|
| `nx run ml-service:install` | Install dependencies |
| `nx run ml-service:start` | Start dev server (auto-reload) |
| `nx run ml-service:start-prod` | Start production server |
| `pkill -f "uvicorn src.main:app"` | Stop service |
| `curl http://localhost:8000/` | Test if running |
| `open http://localhost:8000/docs` | View API docs |

---

**Next:** Backend integration (Day 2)

