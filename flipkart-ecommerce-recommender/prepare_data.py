"""Prepare and clean the Amazon product dataset for the Flipkart-style recommender app."""

from __future__ import annotations

import re
import zipfile
from pathlib import Path
import pandas as pd

DEFAULT_SOURCE = Path(r"c:\Users\pedir\Documents\E-commerce\amazon_products_cleaned.csv")
DEFAULT_OUTPUT = Path(__file__).resolve().parent / "data" / "products.zip"


def _pick_canonical_label(variants: list[str]) -> str:
    """Pick the cleanest casing variant among case-insensitive duplicates."""
    # Prefer variants with deliberate acronyms / Title Case (more uppercase characters)
    return max(variants, key=lambda s: (sum(1 for c in s if c.isupper()), -len(s), s))


def _parse_price(value: str) -> float:
    cleaned = re.sub(r"[^0-9.]", "", str(value))
    return float(cleaned) if cleaned else 0.0


def _parse_int(value: str) -> int:
    cleaned = re.sub(r"[^0-9]", "", str(value))
    return int(cleaned) if cleaned else 0


def build_clean_dataset(
    source_path: Path = DEFAULT_SOURCE,
    output_path: Path = DEFAULT_OUTPUT,
) -> pd.DataFrame:
    """Load raw CSV, normalize categories/prices, deduplicate titles, and save."""
    df = pd.read_csv(source_path)

    required_cols = [
        "Product Category",
        "Product Subcategory",
        "Product Name",
        "Product URL",
        "Product Price",
        "Product Rating",
        "Total Ratings",
        "Product Image",
    ]
    df = df.dropna(subset=required_cols).copy()

    df["category"] = df["Product Category"].astype(str).str.strip()
    df["raw_subcategory"] = df["Product Subcategory"].astype(str).str.strip()
    df["title"] = df["Product Name"].astype(str).str.strip()
    df["url"] = df["Product URL"].astype(str).str.strip()
    df["image"] = df["Product Image"].astype(str).str.strip()
    df["price_display"] = df["Product Price"].astype(str).str.strip()
    df["price"] = df["price_display"].apply(_parse_price)
    df["rating"] = pd.to_numeric(df["Product Rating"], errors="coerce").fillna(0.0).round(1)
    df["total_ratings"] = df["Total Ratings"].apply(_parse_int)

    # Normalize case-only duplicate subcategories (e.g. "VR headsets" vs "VR Headsets")
    variants_by_lower: dict[str, list[str]] = {}
    for sub in df["raw_subcategory"].unique():
        variants_by_lower.setdefault(sub.lower(), []).append(sub)
    sub_map = {k: _pick_canonical_label(v) for k, v in variants_by_lower.items()}
    df["subcategory"] = df["raw_subcategory"].str.lower().map(sub_map)

    # Keep highest-rated / most-reviewed entry when a title appears multiple times
    df = df.sort_values(by=["total_ratings", "rating"], ascending=[False, False])
    df = df.drop_duplicates(subset=["title"], keep="first").reset_index(drop=True)
    df.insert(0, "id", df.index.astype(int))

    final_cols = [
        "id",
        "title",
        "category",
        "subcategory",
        "price",
        "price_display",
        "rating",
        "total_ratings",
        "url",
        "image",
    ]
    clean_df = df[final_cols]

    output_path.parent.mkdir(parents=True, exist_ok=True)
    if output_path.suffix.lower() == ".zip":
        csv_bytes = clean_df.to_csv(index=False).encode("utf-8")
        with zipfile.ZipFile(
            output_path, mode="w", compression=zipfile.ZIP_DEFLATED, compresslevel=9
        ) as zf:
            zf.writestr("products.csv", csv_bytes)
    else:
        clean_df.to_csv(output_path, index=False)
    return clean_df


if __name__ == "__main__":
    result = build_clean_dataset()
    print(f"Saved {len(result)} unique products to {DEFAULT_OUTPUT}")
    print(f"Categories: {result['category'].nunique()}, Subcategories: {result['subcategory'].nunique()}")
