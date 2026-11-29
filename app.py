"""Flipkart-inspired E-Commerce Product Recommender web application."""

from __future__ import annotations

from pathlib import Path

import uvicorn
from starlette.applications import Starlette
from starlette.requests import Request
from starlette.responses import HTMLResponse, JSONResponse
from starlette.routing import Mount, Route
from starlette.staticfiles import StaticFiles
from starlette.templating import Jinja2Templates

from recommender import ProductRecommender

BASE_DIR = Path(__file__).resolve().parent
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))
engine = ProductRecommender()


def _parse_float(value: str | None) -> float | None:
    if value is None or value == "":
        return None
    try:
        return float(value)
    except ValueError:
        return None


def _parse_int(value: str | None, default: int) -> int:
    if value is None or value == "":
        return default
    try:
        return int(value)
    except ValueError:
        return default


async def homepage(request: Request) -> HTMLResponse:
    return templates.TemplateResponse(request, "index.html")


async def api_meta(request: Request) -> JSONResponse:
    return JSONResponse(engine.get_meta())


async def api_home(request: Request) -> JSONResponse:
    return JSONResponse({"shelves": engine.get_home_showcase()})


async def api_products(request: Request) -> JSONResponse:
    params = request.query_params
    result = engine.query_products(
        department=params.get("department") or None,
        category=params.get("category") or None,
        subcategory=params.get("subcategory") or None,
        search=params.get("q") or None,
        min_price=_parse_float(params.get("min_price")),
        max_price=_parse_float(params.get("max_price")),
        min_rating=_parse_float(params.get("min_rating")),
        sort=params.get("sort") or "relevance",
        page=_parse_int(params.get("page"), 1),
        page_size=_parse_int(params.get("page_size"), 24),
    )
    return JSONResponse(result)


async def api_product_detail(request: Request) -> JSONResponse:
    product_id = int(request.path_params["product_id"])
    limit = _parse_int(request.query_params.get("limit"), 8)
    detail = engine.get_product_detail(product_id, rec_limit=limit)
    if detail is None:
        return JSONResponse({"error": "Product not found"}, status_code=404)
    return JSONResponse(detail)


async def api_suggest(request: Request) -> JSONResponse:
    q = request.query_params.get("q", "")
    return JSONResponse(engine.suggest(q))


routes = [
    Route("/", homepage),
    Route("/api/meta", api_meta),
    Route("/api/home", api_home),
    Route("/api/products", api_products),
    Route("/api/product/{product_id:int}", api_product_detail),
    Route("/api/suggest", api_suggest),
    Mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static"),
]

app = Starlette(debug=False, routes=routes)


if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)
