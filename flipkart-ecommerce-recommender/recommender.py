"""Content-based TF-IDF and cosine similarity product recommender engine."""

from __future__ import annotations

import math
import zipfile
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

DATA_DIR = Path(__file__).resolve().parent / "data"
DATA_PATH = DATA_DIR / "products.zip"
FALLBACK_CSV_PATH = DATA_DIR / "products.csv"

CURATED_DEPARTMENTS: list[dict[str, Any]] = [
    {
        "id": "all",
        "label": "All Stores",
        "icon": "grid",
        "subcategories": [],
        "categories": [],
    },
    {
        "id": "smartphones",
        "label": "Smartphones",
        "icon": "smartphone",
        "subcategories": ["Smartphones"],
        "categories": [],
    },
    {
        "id": "laptops",
        "label": "Laptops",
        "icon": "laptop",
        "subcategories": ["Laptops", "Gaming laptops"],
        "categories": [],
    },
    {
        "id": "tvs",
        "label": "Smart TVs",
        "icon": "tv",
        "subcategories": ["Smart TVs"],
        "categories": [],
    },
    {
        "id": "audio",
        "label": "Audio",
        "icon": "headphones",
        "subcategories": [
            "Headphones",
            "Wireless Earbuds",
            "Bluetooth Speakers",
            "Noise-canceling headphones",
            "Portable Bluetooth speakers",
        ],
        "categories": [],
    },
    {
        "id": "wearables",
        "label": "Tablets & Watches",
        "icon": "watch",
        "subcategories": ["Tablets", "Smartwatches", "Fitness Trackers"],
        "categories": [],
    },
    {
        "id": "gaming",
        "label": "Gaming",
        "icon": "gamepad",
        "subcategories": ["Gaming Consoles"],
        "categories": ["Gaming & Accessories"],
    },
    {
        "id": "electronics",
        "label": "Electronics",
        "icon": "cpu",
        "subcategories": [],
        "categories": ["Electronics"],
    },
    {
        "id": "appliances",
        "label": "Appliances",
        "icon": "home",
        "subcategories": [],
        "categories": ["Home Appliances"],
    },
    {
        "id": "furniture",
        "label": "Furniture",
        "icon": "sofa",
        "subcategories": [],
        "categories": ["Furniture"],
    },
    {
        "id": "footwear",
        "label": "Footwear",
        "icon": "shoe",
        "subcategories": [],
        "categories": ["Footwear"],
    },
    {
        "id": "books",
        "label": "Books",
        "icon": "book",
        "subcategories": [],
        "categories": ["Books"],
    },
]

DEPARTMENT_MAP: dict[str, dict[str, Any]] = {
    dept["id"]: dept for dept in CURATED_DEPARTMENTS
}


def _load_catalog_dataframe(data_path: Path) -> pd.DataFrame:
    """Load product catalog from a zip-compressed CSV or plain CSV file."""
    target = data_path
    if not target.exists() and target == DATA_PATH and FALLBACK_CSV_PATH.exists():
        target = FALLBACK_CSV_PATH

    if target.suffix.lower() == ".zip":
        with zipfile.ZipFile(target, "r") as zf:
            csv_names = [name for name in zf.namelist() if name.lower().endswith(".csv")]
            if not csv_names:
                raise FileNotFoundError(f"No CSV file found inside {target}")
            with zf.open(csv_names[0]) as fh:
                return pd.read_csv(fh)
    return pd.read_csv(target)


class ProductRecommender:
    """Manages catalog loading, category separation, and TF-IDF cosine recommendations."""

    def __init__(self, csv_path: Path = DATA_PATH) -> None:
        self.df = _load_catalog_dataframe(csv_path)
        self.df["id"] = self.df["id"].astype(int)
        self.df["title"] = self.df["title"].fillna("").astype(str)
        self.df["category"] = self.df["category"].fillna("").astype(str)
        self.df["subcategory"] = self.df["subcategory"].fillna("").astype(str)
        self.df["price"] = pd.to_numeric(self.df["price"], errors="coerce").fillna(0.0)
        self.df["price_display"] = self.df["price_display"].fillna("$0.00").astype(str)
        self.df["rating"] = pd.to_numeric(self.df["rating"], errors="coerce").fillna(0.0)
        self.df["total_ratings"] = (
            pd.to_numeric(self.df["total_ratings"], errors="coerce").fillna(0).astype(int)
        )
        self.df["url"] = self.df["url"].fillna("").astype(str)
        self.df["image"] = self.df["image"].fillna("").astype(str)

        # Precompute popularity score for default sorting
        self.df["popularity"] = self.df["rating"] * np.log1p(self.df["total_ratings"])

        # Fast id -> row position lookup
        self.id_to_pos: dict[int, int] = {
            int(pid): pos for pos, pid in enumerate(self.df["id"].tolist())
        }

        # Build TF-IDF matrix combining title, subcategory, and category
        corpus = (
            self.df["title"]
            + " "
            + self.df["subcategory"]
            + " "
            + self.df["category"]
        )
        self.vectorizer = TfidfVectorizer(
            stop_words="english",
            max_features=12000,
            ngram_range=(1, 2),
            sublinear_tf=True,
        )
        self.matrix = self.vectorizer.fit_transform(corpus)

        # Precompute category -> subcategories metadata
        self.categories_meta = self._build_categories_meta()

    def _build_categories_meta(self) -> list[dict[str, Any]]:
        grouped = (
            self.df.groupby(["category", "subcategory"])
            .size()
            .reset_index(name="count")
            .sort_values(["category", "count", "subcategory"], ascending=[True, False, True])
        )
        categories: dict[str, dict[str, Any]] = {}
        for _, row in grouped.iterrows():
            cat = row["category"]
            if cat not in categories:
                categories[cat] = {"name": cat, "count": 0, "subcategories": []}
            categories[cat]["count"] += int(row["count"])
            categories[cat]["subcategories"].append(
                {"name": row["subcategory"], "count": int(row["count"])}
            )
        return sorted(categories.values(), key=lambda c: (-c["count"], c["name"]))

    def _row_to_dict(self, row: pd.Series, score: float | None = None) -> dict[str, Any]:
        item = {
            "id": int(row["id"]),
            "title": row["title"],
            "category": row["category"],
            "subcategory": row["subcategory"],
            "price": float(row["price"]),
            "price_display": row["price_display"],
            "rating": float(row["rating"]),
            "total_ratings": int(row["total_ratings"]),
            "url": row["url"],
            "image": row["image"],
        }
        if score is not None:
            item["similarity"] = round(float(score), 4)
            item["match_percent"] = int(round(max(0.0, min(1.0, float(score))) * 100))
        return item

    def _apply_filters(
        self,
        department: str | None = None,
        category: str | None = None,
        subcategory: str | None = None,
        min_price: float | None = None,
        max_price: float | None = None,
        min_rating: float | None = None,
    ) -> pd.Series:
        mask = pd.Series(True, index=self.df.index)

        if department and department in DEPARTMENT_MAP and department != "all":
            dept = DEPARTMENT_MAP[department]
            dept_mask = pd.Series(False, index=self.df.index)
            if dept["subcategories"]:
                dept_mask |= self.df["subcategory"].isin(dept["subcategories"])
            if dept["categories"]:
                dept_mask |= self.df["category"].isin(dept["categories"])
            mask &= dept_mask

        if category:
            mask &= self.df["category"] == category

        if subcategory:
            mask &= self.df["subcategory"] == subcategory

        if min_price is not None:
            mask &= self.df["price"] >= float(min_price)

        if max_price is not None:
            mask &= self.df["price"] <= float(max_price)

        if min_rating is not None:
            mask &= self.df["rating"] >= float(min_rating)

        return mask

    def get_meta(self) -> dict[str, Any]:
        dept_counts = []
        for dept in CURATED_DEPARTMENTS:
            if dept["id"] == "all":
                count = len(self.df)
            else:
                count = int(self._apply_filters(department=dept["id"]).sum())
            dept_counts.append(
                {
                    "id": dept["id"],
                    "label": dept["label"],
                    "icon": dept["icon"],
                    "count": count,
                    "subcategories": dept["subcategories"],
                    "categories": dept["categories"],
                }
            )
        return {
            "total_products": int(len(self.df)),
            "total_categories": int(self.df["category"].nunique()),
            "total_subcategories": int(self.df["subcategory"].nunique()),
            "departments": dept_counts,
            "categories": self.categories_meta,
        }

    def get_home_showcase(self) -> list[dict[str, Any]]:
        """Build Flipkart-style curated category rows for the landing storefront."""
        shelves_spec = [
            {
                "id": "smartphones",
                "title": "Smartphones",
                "subtitle": "Top-rated unlocked phones & 5G flagships",
                "department": "smartphones",
                "subcategory": "Smartphones",
            },
            {
                "id": "laptops",
                "title": "Laptops & Gaming Laptops",
                "subtitle": "Workstations, ultrabooks & gaming rigs",
                "department": "laptops",
                "subcategory": None,
            },
            {
                "id": "tvs",
                "title": "Smart TVs",
                "subtitle": "4K UHD, QLED & smart streaming displays",
                "department": "tvs",
                "subcategory": "Smart TVs",
            },
            {
                "id": "audio",
                "title": "Headphones & Wireless Audio",
                "subtitle": "Earbuds, noise-canceling cans & Bluetooth speakers",
                "department": "audio",
                "subcategory": None,
            },
            {
                "id": "wearables",
                "title": "Tablets & Smartwatches",
                "subtitle": "Wearables, fitness trackers & iPads/tablets",
                "department": "wearables",
                "subcategory": None,
            },
            {
                "id": "appliances",
                "title": "Home Appliances",
                "subtitle": "Smart home essentials, kitchen & cooling",
                "department": "appliances",
                "subcategory": None,
            },
        ]

        shelves: list[dict[str, Any]] = []
        for spec in shelves_spec:
            mask = self._apply_filters(
                department=spec["department"], subcategory=spec["subcategory"]
            )
            sub_df = self.df[mask].sort_values(by="popularity", ascending=False).head(8)
            shelves.append(
                {
                    "id": spec["id"],
                    "title": spec["title"],
                    "subtitle": spec["subtitle"],
                    "department": spec["department"],
                    "subcategory": spec["subcategory"],
                    "total_count": int(mask.sum()),
                    "items": [self._row_to_dict(row) for _, row in sub_df.iterrows()],
                }
            )
        return shelves

    def query_products(
        self,
        department: str | None = None,
        category: str | None = None,
        subcategory: str | None = None,
        search: str | None = None,
        min_price: float | None = None,
        max_price: float | None = None,
        min_rating: float | None = None,
        sort: str = "relevance",
        page: int = 1,
        page_size: int = 24,
    ) -> dict[str, Any]:
        mask = self._apply_filters(
            department=department,
            category=category,
            subcategory=subcategory,
            min_price=min_price,
            max_price=max_price,
            min_rating=min_rating,
        )
        filtered = self.df[mask].copy()

        # Compute TF-IDF cosine similarity when user searches
        query_text = (search or "").strip()
        if query_text and len(filtered) > 0:
            q_vec = self.vectorizer.transform([query_text])
            indices = filtered.index.to_numpy()
            sim_scores = cosine_similarity(q_vec, self.matrix[indices]).flatten()

            # Light exact-phrase bonus so direct title/subcategory hits surface cleanly
            lower_q = query_text.lower()
            exact_bonus = (
                filtered["title"].str.lower().str.contains(lower_q, regex=False).astype(float) * 0.25
                + filtered["subcategory"].str.lower().str.contains(lower_q, regex=False).astype(float)
                * 0.20
            )
            combined_scores = sim_scores + exact_bonus.to_numpy()
            filtered["search_score"] = combined_scores
            # Keep items with any positive semantic or keyword overlap
            matched = filtered[filtered["search_score"] > 0.01]
            filtered = matched if len(matched) > 0 else filtered.head(0)
        else:
            filtered["search_score"] = 0.0

        total = int(len(filtered))

        # Build dynamic subcategory facets for the current category/department slice
        facet_subcategories = (
            filtered["subcategory"]
            .value_counts()
            .head(25)
            .reset_index()
            .rename(columns={"subcategory": "name", "count": "count"})
            .to_dict(orient="records")
            if total > 0
            else []
        )

        # Sorting
        if sort == "price_asc":
            filtered = filtered.sort_values(by=["price", "rating"], ascending=[True, False])
        elif sort == "price_desc":
            filtered = filtered.sort_values(by=["price", "rating"], ascending=[False, False])
        elif sort == "rating":
            filtered = filtered.sort_values(by=["rating", "total_ratings"], ascending=[False, False])
        elif sort == "popular":
            filtered = filtered.sort_values(by=["total_ratings", "rating"], ascending=[False, False])
        else:
            if query_text:
                filtered = filtered.sort_values(
                    by=["search_score", "popularity"], ascending=[False, False]
                )
            else:
                filtered = filtered.sort_values(by="popularity", ascending=False)

        page_size = max(1, min(60, int(page_size)))
        total_pages = max(1, math.ceil(total / page_size))
        page = max(1, min(total_pages, int(page)))
        start = (page - 1) * page_size
        page_df = filtered.iloc[start : start + page_size]

        items = []
        for _, row in page_df.iterrows():
            score = float(row["search_score"]) if query_text else None
            items.append(self._row_to_dict(row, score=score if query_text else None))

        return {
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": total_pages,
            "subcategories": facet_subcategories,
            "items": items,
        }

    def recommend(
        self,
        product_id: int,
        limit: int = 8,
        scope: str = "subcategory",
    ) -> list[dict[str, Any]]:
        """Return top-N TF-IDF cosine similarity recommendations for a product."""
        if product_id not in self.id_to_pos:
            return []

        pos = self.id_to_pos[product_id]
        target = self.df.iloc[pos]

        if scope == "subcategory":
            candidate_mask = (self.df["subcategory"] == target["subcategory"]) & (
                self.df["id"] != product_id
            )
        elif scope == "category":
            candidate_mask = (self.df["category"] == target["category"]) & (
                self.df["id"] != product_id
            )
        else:
            candidate_mask = self.df["id"] != product_id

        candidate_positions = np.flatnonzero(candidate_mask.to_numpy())
        if len(candidate_positions) == 0:
            return []

        scores = cosine_similarity(
            self.matrix[pos], self.matrix[candidate_positions]
        ).flatten()

        top_k = min(limit, len(candidate_positions))
        top_local_idx = np.argsort(scores)[::-1][:top_k]

        results: list[dict[str, Any]] = []
        for local_i in top_local_idx:
            cand_pos = int(candidate_positions[local_i])
            results.append(
                self._row_to_dict(self.df.iloc[cand_pos], score=float(scores[local_i]))
            )
        return results

    def get_product_detail(self, product_id: int, rec_limit: int = 8) -> dict[str, Any] | None:
        if product_id not in self.id_to_pos:
            return None
        pos = self.id_to_pos[product_id]
        product = self._row_to_dict(self.df.iloc[pos])
        return {
            "product": product,
            "recommendations": {
                "same_subcategory": self.recommend(
                    product_id, limit=rec_limit, scope="subcategory"
                ),
                "same_category": self.recommend(
                    product_id, limit=rec_limit, scope="category"
                ),
                "all_categories": self.recommend(
                    product_id, limit=rec_limit, scope="all"
                ),
            },
        }

    def suggest(self, query: str, limit: int = 8) -> dict[str, Any]:
        q = query.strip().lower()
        if len(q) < 2:
            return {"subcategories": [], "products": []}

        # Matching subcategories
        all_subs = self.df["subcategory"].value_counts()
        matching_subs = [
            {"name": sub, "count": int(cnt)}
            for sub, cnt in all_subs.items()
            if q in sub.lower()
        ][:5]

        # Matching product titles sorted by popularity
        prod_mask = self.df["title"].str.lower().str.contains(q, regex=False)
        prod_df = (
            self.df[prod_mask]
            .sort_values(by="popularity", ascending=False)
            .head(limit)
        )
        products = [
            {
                "id": int(r["id"]),
                "title": r["title"],
                "subcategory": r["subcategory"],
                "price_display": r["price_display"],
                "image": r["image"],
            }
            for _, r in prod_df.iterrows()
        ]
        return {"subcategories": matching_subs, "products": products}
