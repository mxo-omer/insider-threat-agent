from fastapi import FastAPI, Request
from fastapi.templating import Jinja2Templates
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from fastapi.routing import APIRouter

import mock_data

app = FastAPI(title="Insider Threat Platform")
app.mount("/static", StaticFiles(directory="static"), name="static")
templates = Jinja2Templates(directory="templates")

api = APIRouter(prefix="/api")


@api.get("/stats")
async def get_stats() -> dict:
    """Return dashboard KPI stats."""
    return mock_data.STATS


@api.get("/risky-users")
async def get_risky_users() -> list:
    """Return top risk users for the dashboard overview table."""
    return mock_data.RISKY_USERS


@api.get("/events")
async def get_events() -> list:
    """Return recent behavioral events feed."""
    return mock_data.EVENTS


@api.get("/investigations")
async def get_investigations() -> list:
    """Return all open investigations."""
    return mock_data.INVESTIGATIONS


@api.get("/users")
async def get_users() -> list:
    """Return full user identity registry."""
    return mock_data.USERS


@api.get("/alerts")
async def get_alerts() -> list:
    """Return alert feed sorted by severity."""
    return mock_data.ALERTS


app.include_router(api)


@app.get("/", response_class=HTMLResponse)
async def dashboard(request: Request) -> HTMLResponse:
    """Serve the dashboard shell."""
    return templates.TemplateResponse(
        request=request,
        name="dashboard.html",
        context={"active_page": "dashboard"},
    )


@app.get("/investigations", response_class=HTMLResponse)
async def investigations_page(request: Request) -> HTMLResponse:
    """Serve the investigations shell."""
    return templates.TemplateResponse(
        request=request,
        name="investigations.html",
        context={"active_page": "investigations"},
    )


@app.get("/users", response_class=HTMLResponse)
async def users_page(request: Request) -> HTMLResponse:
    """Serve the users shell."""
    return templates.TemplateResponse(
        request=request,
        name="users.html",
        context={"active_page": "users"},
    )


@app.get("/alerts", response_class=HTMLResponse)
async def alerts_page(request: Request) -> HTMLResponse:
    """Serve the alerts shell."""
    return templates.TemplateResponse(
        request=request,
        name="alerts.html",
        context={"active_page": "alerts"},
    )
