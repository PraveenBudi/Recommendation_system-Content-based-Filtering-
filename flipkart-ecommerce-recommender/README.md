# FlipPick — Flipkart-Style Product Recommender (TF-IDF + Cosine Similarity)

A dynamic category-separated e-commerce storefront and content-based product recommender powered by **TF-IDF** and **Cosine Similarity**.

## Features
- **Separated Categories & Departments**: Quick navigation strip for **Smartphones**, **Laptops**, **Smart TVs**, **Audio**, **Tablets & Watches**, **Gaming**, **Electronics**, **Appliances**, **Furniture**, **Footwear**, and **Books**, plus an **All Categories** mega-drawer covering all **30 categories** and **886 subcategories**.
- **Flipkart-Style Product Cards**: Displays product images, subcategory tags, green star rating pills (`4.3 ★`), review counts, formatted prices, and direct external product links (`Product Link ↗`).
- **Content-Based Recommendations (TF-IDF + Cosine Similarity)**: Click any product or **Similar Picks** to view recommended items with cosine similarity match percentages across:
  - Same Subcategory (e.g., Smartphones → Smartphones, Laptops → Laptops)
  - Same Category (e.g., Electronics)
  - Across All Stores
- **Dynamic Search & Filters**: Live search autocomplete, TF-IDF semantic search ranking, subcategory filters, price range presets & custom bounds, rating filters, and sorting.

## Project Structure
- `app.py` — Starlette + Uvicorn web server & JSON API endpoints
- `recommender.py` — TF-IDF vectorization, cosine similarity engine, category separation & search
- `prepare_data.py` — Cleans & normalizes `amazon_products_cleaned.csv` into `data/products.zip`
- `data/products.zip` — Zip-compressed deduplicated catalog (32,361 products)
- `templates/index.html` — Storefront layout
- `static/styles.css` & `static/app.js` — Flipkart-inspired UI & interactive filtering

## How to Run
Using the existing virtual environment from your original `E-commerce` folder:
```powershell
C:\Users\pedir\Documents\E-commerce\venv\Scripts\python.exe app.py
```
Then open http://127.0.0.1:8000 in your browser (or double-click `run_app.bat`).
