(() => {
  const ICONS = {
    grid: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>`,
    smartphone: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="2" width="12" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>`,
    laptop: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="12" rx="2"/><line x1="2" y1="20" x2="22" y2="20"/></svg>`,
    tv: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/></svg>`,
    headphones: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>`,
    watch: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 6V2h6v4M9 18v4h6v-4"/></svg>`,
    gamepad: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="10" rx="4"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="16" cy="11" r="1"/><circle cx="18" cy="13" r="1"/></svg>`,
    cpu: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="6" width="12" height="12" rx="1"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 15h3M1 9h3M1 15h3"/></svg>`,
    home: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10l9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>`,
    sofa: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 11V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M2 13a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4H2v-4z"/></svg>`,
    shoe: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 15h18v3H3zM4 15l2-6 5 2 3-2 5 4v2"/></svg>`,
    book: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`
  };

  const FALLBACK_IMG =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180"><rect width="180" height="180" fill="#f5f7fb"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#8b95a7" font-family="Arial" font-size="14">No Image</text></svg>`
    );

  const state = {
    meta: null,
    homeShelves: null,
    department: "all",
    category: "",
    subcategory: "",
    q: "",
    minPrice: "",
    maxPrice: "",
    minRating: "",
    sort: "relevance",
    page: 1,
    modalData: null,
    modalScope: "same_subcategory"
  };

  // DOM references
  const deptStripEl = document.getElementById("deptStrip");
  const homeViewEl = document.getElementById("homeView");
  const homeShelvesEl = document.getElementById("homeShelves");
  const catalogViewEl = document.getElementById("catalogView");
  const productGridEl = document.getElementById("productGrid");
  const paginationBarEl = document.getElementById("paginationBar");
  const resultSummaryEl = document.getElementById("resultSummary");
  const breadcrumbEl = document.getElementById("catalogBreadcrumb");
  const subFilterListEl = document.getElementById("subcategoryFilterList");

  const searchFormEl = document.getElementById("searchForm");
  const searchInputEl = document.getElementById("searchInput");
  const clearSearchBtn = document.getElementById("clearSearchBtn");
  const suggestDropdownEl = document.getElementById("suggestDropdown");

  const megaMenuEl = document.getElementById("megaMenu");
  const megaGridEl = document.getElementById("megaGrid");
  const megaFilterInput = document.getElementById("megaFilterInput");

  const productModalEl = document.getElementById("productModal");
  const modalBodyEl = document.getElementById("modalBody");

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeUrl(url) {
    const s = String(url || "").trim();
    return s.startsWith("http://") || s.startsWith("https://") ? s : "#";
  }

  function formatNumber(n) {
    return Number(n || 0).toLocaleString();
  }

  function isHomeMode() {
    return (
      state.department === "all" &&
      !state.category &&
      !state.subcategory &&
      !state.q &&
      !state.minPrice &&
      !state.maxPrice &&
      !state.minRating
    );
  }

  function createProductCard(item, options = {}) {
    const card = document.createElement("article");
    card.className = "product-card";

    const matchHtml =
      options.showMatch && typeof item.match_percent === "number"
        ? `<span class="match-badge">${item.match_percent}% Match</span>`
        : "";

    card.innerHTML = `
      <div class="card-img-wrap" data-open-id="${item.id}">
        ${matchHtml}
        <img src="${esc(item.image)}" alt="${esc(item.title)}" loading="lazy" />
      </div>
      <span class="card-subcat">${esc(item.subcategory)}</span>
      <h3 class="card-title" data-open-id="${item.id}" title="${esc(item.title)}">${esc(item.title)}</h3>
      <div class="card-rating-row">
        <span class="rating-pill">${item.rating.toFixed(1)} ★</span>
        <span class="rating-count">(${formatNumber(item.total_ratings)})</span>
      </div>
      <div class="card-price">${esc(item.price_display)}</div>
      <div class="card-actions">
        <button type="button" class="btn-similar" data-open-id="${item.id}">
          ${options.similarLabel || "Similar Picks"}
        </button>
        <a class="btn-link" href="${esc(safeUrl(item.url))}" target="_blank" rel="noopener noreferrer">
          Product Link ↗
        </a>
      </div>
    `;

    const img = card.querySelector("img");
    img.addEventListener("error", () => {
      img.src = FALLBACK_IMG;
    });

    card.querySelectorAll("[data-open-id]").forEach((el) => {
      el.addEventListener("click", () => openProductModal(item.id));
    });

    return card;
  }

  function renderDeptStrip() {
    if (!state.meta) return;
    deptStripEl.innerHTML = "";
    state.meta.departments.forEach((dept) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `dept-btn ${state.department === dept.id && !state.category && !state.subcategory ? "active" : ""}`;
      btn.innerHTML = `
        <span class="dept-icon">${ICONS[dept.icon] || ICONS.grid}</span>
        <span>${esc(dept.label)}</span>
      `;
      btn.addEventListener("click", () => {
        state.department = dept.id;
        state.category = "";
        state.subcategory = "";
        state.page = 1;
        megaMenuEl.classList.add("hidden");
        refreshView();
      });
      deptStripEl.appendChild(btn);
    });
  }

  function renderMegaMenu(filterText = "") {
    if (!state.meta) return;
    const q = filterText.trim().toLowerCase();
    megaGridEl.innerHTML = "";

    state.meta.categories.forEach((cat) => {
      const catMatches = !q || cat.name.toLowerCase().includes(q);
      const matchingSubs = q
        ? cat.subcategories.filter((s) => s.name.toLowerCase().includes(q))
        : cat.subcategories;

      if (!catMatches && matchingSubs.length === 0) return;

      const card = document.createElement("div");
      card.className = "mega-cat-card";

      const titleBtn = document.createElement("button");
      titleBtn.type = "button";
      titleBtn.className = "mega-cat-title";
      titleBtn.innerHTML = `<span>${esc(cat.name)}</span><span>${formatNumber(cat.count)}</span>`;
      titleBtn.addEventListener("click", () => {
        state.department = "all";
        state.category = cat.name;
        state.subcategory = "";
        state.page = 1;
        megaMenuEl.classList.add("hidden");
        refreshView();
      });
      card.appendChild(titleBtn);

      const subList = document.createElement("div");
      subList.className = "mega-sub-list";
      const subsToShow = catMatches && !q ? cat.subcategories.slice(0, 12) : matchingSubs.slice(0, 18);
      subsToShow.forEach((sub) => {
        const pill = document.createElement("button");
        pill.type = "button";
        pill.className = "mega-sub-pill";
        pill.textContent = `${sub.name} (${sub.count})`;
        pill.addEventListener("click", () => {
          state.department = "all";
          state.category = cat.name;
          state.subcategory = sub.name;
          state.page = 1;
          megaMenuEl.classList.add("hidden");
          refreshView();
        });
        subList.appendChild(pill);
      });

      card.appendChild(subList);
      megaGridEl.appendChild(card);
    });
  }

  async function renderHomeShelves() {
    if (!state.homeShelves) {
      const res = await fetch("/api/home");
      const data = await res.json();
      state.homeShelves = data.shelves || [];
    }

    homeShelvesEl.innerHTML = "";
    state.homeShelves.forEach((shelf) => {
      const section = document.createElement("section");
      section.className = "shelf-card";

      section.innerHTML = `
        <div class="shelf-header">
          <div>
            <h2>${esc(shelf.title)}</h2>
            <p>${esc(shelf.subtitle)} · ${formatNumber(shelf.total_count)} items</p>
          </div>
          <button type="button" class="view-all-btn">VIEW ALL ▸</button>
        </div>
        <div class="shelf-row"></div>
      `;

      section.querySelector(".view-all-btn").addEventListener("click", () => {
        state.department = shelf.department || "all";
        state.category = "";
        state.subcategory = shelf.subcategory || "";
        state.page = 1;
        refreshView();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });

      const rowEl = section.querySelector(".shelf-row");
      shelf.items.forEach((item) => {
        rowEl.appendChild(createProductCard(item));
      });

      homeShelvesEl.appendChild(section);
    });
  }

  function renderSubcategorySidebar(subcategories) {
    subFilterListEl.innerHTML = "";
    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = `sub-filter-btn ${!state.subcategory ? "active" : ""}`;
    allBtn.innerHTML = `<span>All Subcategories</span>`;
    allBtn.addEventListener("click", () => {
      state.subcategory = "";
      state.page = 1;
      loadCatalog();
    });
    subFilterListEl.appendChild(allBtn);

    subcategories.forEach((sub) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `sub-filter-btn ${state.subcategory === sub.name ? "active" : ""}`;
      btn.innerHTML = `<span>${esc(sub.name)}</span><span class="sub-count">${formatNumber(sub.count)}</span>`;
      btn.addEventListener("click", () => {
        state.subcategory = sub.name;
        state.page = 1;
        loadCatalog();
      });
      subFilterListEl.appendChild(btn);
    });
  }

  function renderPagination(page, totalPages) {
    paginationBarEl.innerHTML = "";
    if (totalPages <= 1) return;

    const makeBtn = (label, targetPage, disabled = false, active = false) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `page-btn ${active ? "active" : ""}`;
      btn.textContent = label;
      btn.disabled = disabled;
      btn.addEventListener("click", () => {
        state.page = targetPage;
        loadCatalog();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      return btn;
    };

    paginationBarEl.appendChild(makeBtn("‹ Prev", page - 1, page <= 1));

    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, page + 2);
    if (start > 1) {
      paginationBarEl.appendChild(makeBtn("1", 1, false, page === 1));
      if (start > 2) {
        const dots = document.createElement("span");
        dots.textContent = "…";
        paginationBarEl.appendChild(dots);
      }
    }
    for (let p = start; p <= end; p++) {
      paginationBarEl.appendChild(makeBtn(String(p), p, false, p === page));
    }
    if (end < totalPages) {
      if (end < totalPages - 1) {
        const dots = document.createElement("span");
        dots.textContent = "…";
        paginationBarEl.appendChild(dots);
      }
      paginationBarEl.appendChild(makeBtn(String(totalPages), totalPages, false, page === totalPages));
    }

    paginationBarEl.appendChild(makeBtn("Next ›", page + 1, page >= totalPages));
  }

  async function loadCatalog() {
    const params = new URLSearchParams();
    if (state.department && state.department !== "all") params.set("department", state.department);
    if (state.category) params.set("category", state.category);
    if (state.subcategory) params.set("subcategory", state.subcategory);
    if (state.q) params.set("q", state.q);
    if (state.minPrice !== "") params.set("min_price", state.minPrice);
    if (state.maxPrice !== "") params.set("max_price", state.maxPrice);
    if (state.minRating !== "") params.set("min_rating", state.minRating);
    params.set("sort", state.sort);
    params.set("page", String(state.page));
    params.set("page_size", "24");

    productGridEl.innerHTML = `<div class="empty-state">Loading products...</div>`;

    const res = await fetch(`/api/products?${params.toString()}`);
    const data = await res.json();

    // Update breadcrumb & summary
    const crumbs = ["Home"];
    if (state.department !== "all" && state.meta) {
      const dept = state.meta.departments.find((d) => d.id === state.department);
      if (dept) crumbs.push(dept.label);
    }
    if (state.category) crumbs.push(state.category);
    if (state.subcategory) crumbs.push(state.subcategory);
    if (state.q) crumbs.push(`Search: "${state.q}"`);
    breadcrumbEl.textContent = crumbs.join(" › ");

    const startIdx = data.total === 0 ? 0 : (data.page - 1) * data.page_size + 1;
    const endIdx = Math.min(data.total, data.page * data.page_size);
    resultSummaryEl.textContent = `Showing ${startIdx} – ${endIdx} of ${formatNumber(data.total)} products`;

    renderSubcategorySidebar(data.subcategories || []);

    productGridEl.innerHTML = "";
    if (!data.items || data.items.length === 0) {
      productGridEl.innerHTML = `
        <div class="empty-state">
          <h3>No matching products found</h3>
          <p>Try clearing filters or searching another keyword.</p>
        </div>
      `;
    } else {
      data.items.forEach((item) => {
        productGridEl.appendChild(
          createProductCard(item, { showMatch: Boolean(state.q) })
        );
      });
    }

    renderPagination(data.page, data.total_pages);
  }

  async function refreshView() {
    renderDeptStrip();
    clearSearchBtn.classList.toggle("hidden", !searchInputEl.value);

    if (isHomeMode()) {
      homeViewEl.classList.remove("hidden");
      catalogViewEl.classList.add("hidden");
      await renderHomeShelves();
    } else {
      homeViewEl.classList.add("hidden");
      catalogViewEl.classList.remove("hidden");
      await loadCatalog();
    }
  }

  function renderModalRecommendations() {
    if (!state.modalData) return;
    const recContainer = document.getElementById("modalRecGrid");
    if (!recContainer) return;

    const list = state.modalData.recommendations[state.modalScope] || [];
    recContainer.innerHTML = "";
    if (list.length === 0) {
      recContainer.innerHTML = `<div class="empty-state">No additional recommendations in this scope. Try "Same Category" or "Across All Stores".</div>`;
      return;
    }

    list.forEach((rec) => {
      recContainer.appendChild(
        createProductCard(rec, {
          showMatch: true,
          similarLabel: "Compare Similar"
        })
      );
    });
  }

  async function openProductModal(productId) {
    productModalEl.classList.remove("hidden");
    modalBodyEl.innerHTML = `<div class="empty-state">Computing TF-IDF &amp; cosine similarity recommendations...</div>`;

    const res = await fetch(`/api/product/${productId}?limit=8`);
    const data = await res.json();
    if (!res.ok || !data.product) {
      modalBodyEl.innerHTML = `<div class="empty-state">Product could not be loaded.</div>`;
      return;
    }

    state.modalData = data;
    state.modalScope =
      (data.recommendations.same_subcategory || []).length > 0
        ? "same_subcategory"
        : "all_categories";

    const p = data.product;
    modalBodyEl.innerHTML = `
      <div class="modal-hero">
        <div class="modal-img-box">
          <img id="modalProductImg" src="${esc(p.image)}" alt="${esc(p.title)}" />
        </div>
        <div>
          <div class="modal-crumbs">${esc(p.category)} › ${esc(p.subcategory)}</div>
          <h2 id="modalTitle" class="modal-title">${esc(p.title)}</h2>
          <div class="card-rating-row">
            <span class="rating-pill">${p.rating.toFixed(1)} ★</span>
            <span class="rating-count">${formatNumber(p.total_ratings)} Ratings</span>
          </div>
          <div class="modal-price">${esc(p.price_display)}</div>
          <div class="modal-cta-row">
            <a class="btn-buy-primary" href="${esc(safeUrl(p.url))}" target="_blank" rel="noopener noreferrer">
              OPEN PRODUCT PAGE ↗
            </a>
            <button type="button" class="btn-similar" id="modalFilterSubBtn">
              Browse All ${esc(p.subcategory)}
            </button>
          </div>
        </div>
      </div>

      <div class="rec-section">
        <div class="rec-header">
          <h3>Similar Products (TF-IDF + Cosine Similarity)</h3>
          <div class="scope-tabs">
            <button type="button" class="scope-tab ${state.modalScope === "same_subcategory" ? "active" : ""}" data-scope="same_subcategory">
              Same Subcategory (${esc(p.subcategory)})
            </button>
            <button type="button" class="scope-tab ${state.modalScope === "same_category" ? "active" : ""}" data-scope="same_category">
              Same Category (${esc(p.category)})
            </button>
            <button type="button" class="scope-tab ${state.modalScope === "all_categories" ? "active" : ""}" data-scope="all_categories">
              Across All Stores
            </button>
          </div>
        </div>
        <div id="modalRecGrid" class="rec-grid"></div>
      </div>
    `;

    const modalImg = document.getElementById("modalProductImg");
    modalImg.addEventListener("error", () => {
      modalImg.src = FALLBACK_IMG;
    });

    document.getElementById("modalFilterSubBtn").addEventListener("click", () => {
      state.department = "all";
      state.category = p.category;
      state.subcategory = p.subcategory;
      state.page = 1;
      productModalEl.classList.add("hidden");
      refreshView();
    });

    modalBodyEl.querySelectorAll(".scope-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.modalScope = tab.dataset.scope;
        modalBodyEl.querySelectorAll(".scope-tab").forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        renderModalRecommendations();
      });
    });

    renderModalRecommendations();
  }

  // Event listeners
  document.getElementById("brandHomeBtn").addEventListener("click", () => {
    state.department = "all";
    state.category = "";
    state.subcategory = "";
    state.q = "";
    state.minPrice = "";
    state.maxPrice = "";
    state.minRating = "";
    state.page = 1;
    searchInputEl.value = "";
    refreshView();
  });

  document.getElementById("browseAllCategoriesBtn").addEventListener("click", () => {
    megaMenuEl.classList.toggle("hidden");
    if (!megaMenuEl.classList.contains("hidden")) {
      renderMegaMenu(megaFilterInput.value);
      megaFilterInput.focus();
    }
  });

  document.getElementById("closeMegaMenuBtn").addEventListener("click", () => {
    megaMenuEl.classList.add("hidden");
  });

  megaFilterInput.addEventListener("input", () => {
    renderMegaMenu(megaFilterInput.value);
  });

  document.querySelectorAll(".hero-tag").forEach((tag) => {
    tag.addEventListener("click", () => {
      state.department = tag.dataset.dept;
      state.category = "";
      state.subcategory = "";
      state.page = 1;
      refreshView();
    });
  });

  searchFormEl.addEventListener("submit", (e) => {
    e.preventDefault();
    state.q = searchInputEl.value.trim();
    state.page = 1;
    suggestDropdownEl.classList.add("hidden");
    refreshView();
  });

  clearSearchBtn.addEventListener("click", () => {
    searchInputEl.value = "";
    state.q = "";
    state.page = 1;
    suggestDropdownEl.classList.add("hidden");
    refreshView();
  });

  let suggestTimer = null;
  searchInputEl.addEventListener("input", () => {
    clearSearchBtn.classList.toggle("hidden", !searchInputEl.value);
    clearTimeout(suggestTimer);
    const val = searchInputEl.value.trim();
    if (val.length < 2) {
      suggestDropdownEl.classList.add("hidden");
      return;
    }
    suggestTimer = setTimeout(async () => {
      const res = await fetch(`/api/suggest?q=${encodeURIComponent(val)}`);
      const data = await res.json();
      const subs = data.subcategories || [];
      const prods = data.products || [];
      if (subs.length === 0 && prods.length === 0) {
        suggestDropdownEl.classList.add("hidden");
        return;
      }

      suggestDropdownEl.innerHTML = "";
      if (subs.length > 0) {
        const lbl = document.createElement("div");
        lbl.className = "suggest-section-label";
        lbl.textContent = "Categories";
        suggestDropdownEl.appendChild(lbl);
        subs.forEach((s) => {
          const item = document.createElement("div");
          item.className = "suggest-item";
          item.innerHTML = `<span class="suggest-title">In <strong>${esc(s.name)}</strong></span><span class="suggest-meta">${s.count} items</span>`;
          item.addEventListener("click", () => {
            state.department = "all";
            state.category = "";
            state.subcategory = s.name;
            state.q = "";
            searchInputEl.value = "";
            state.page = 1;
            suggestDropdownEl.classList.add("hidden");
            refreshView();
          });
          suggestDropdownEl.appendChild(item);
        });
      }

      if (prods.length > 0) {
        const lbl = document.createElement("div");
        lbl.className = "suggest-section-label";
        lbl.textContent = "Products";
        suggestDropdownEl.appendChild(lbl);
        prods.forEach((p) => {
          const item = document.createElement("div");
          item.className = "suggest-item";
          item.innerHTML = `
            <img class="suggest-thumb" src="${esc(p.image)}" alt="" />
            <span class="suggest-title">${esc(p.title)}</span>
            <span class="suggest-meta">${esc(p.price_display)}</span>
          `;
          item.addEventListener("click", () => {
            suggestDropdownEl.classList.add("hidden");
            openProductModal(p.id);
          });
          suggestDropdownEl.appendChild(item);
        });
      }

      suggestDropdownEl.classList.remove("hidden");
    }, 180);
  });

  document.addEventListener("click", (e) => {
    if (!searchFormEl.contains(e.target) && !suggestDropdownEl.contains(e.target)) {
      suggestDropdownEl.classList.add("hidden");
    }
  });

  // Price & Rating filters
  document.querySelectorAll(".price-presets .chip-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".price-presets .chip-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.minPrice = btn.dataset.min;
      state.maxPrice = btn.dataset.max;
      document.getElementById("minPriceInput").value = state.minPrice;
      document.getElementById("maxPriceInput").value = state.maxPrice;
      state.page = 1;
      loadCatalog();
    });
  });

  document.getElementById("applyPriceBtn").addEventListener("click", () => {
    state.minPrice = document.getElementById("minPriceInput").value;
    state.maxPrice = document.getElementById("maxPriceInput").value;
    document.querySelectorAll(".price-presets .chip-btn").forEach((b) => b.classList.remove("active"));
    state.page = 1;
    loadCatalog();
  });

  document.querySelectorAll("input[name='minRating']").forEach((radio) => {
    radio.addEventListener("change", () => {
      state.minRating = radio.value;
      state.page = 1;
      loadCatalog();
    });
  });

  document.querySelectorAll(".sort-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".sort-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      state.sort = tab.dataset.sort;
      state.page = 1;
      loadCatalog();
    });
  });

  document.getElementById("resetFiltersBtn").addEventListener("click", () => {
    state.subcategory = "";
    state.minPrice = "";
    state.maxPrice = "";
    state.minRating = "";
    state.page = 1;
    document.getElementById("minPriceInput").value = "";
    document.getElementById("maxPriceInput").value = "";
    document.querySelectorAll(".price-presets .chip-btn").forEach((b, i) => b.classList.toggle("active", i === 0));
    const allRadio = document.querySelector("input[name='minRating'][value='']");
    if (allRadio) allRadio.checked = true;
    refreshView();
  });

  document.getElementById("closeModalBtn").addEventListener("click", () => {
    productModalEl.classList.add("hidden");
  });

  productModalEl.addEventListener("click", (e) => {
    if (e.target === productModalEl) {
      productModalEl.classList.add("hidden");
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      productModalEl.classList.add("hidden");
      megaMenuEl.classList.add("hidden");
      suggestDropdownEl.classList.add("hidden");
    }
  });

  async function init() {
    const res = await fetch("/api/meta");
    state.meta = await res.json();

    document.getElementById("totalCategoriesBadge").textContent = state.meta.total_categories;
    document.getElementById("heroCatCount").textContent = state.meta.total_categories;
    document.getElementById("megaMenuStats").textContent =
      `${formatNumber(state.meta.total_products)} unique products across ${state.meta.total_categories} categories and ${formatNumber(state.meta.total_subcategories)} subcategories`;
    document.getElementById("footerStats").textContent =
      `${formatNumber(state.meta.total_products)} Products · ${state.meta.total_categories} Categories · ${formatNumber(state.meta.total_subcategories)} Subcategories`;

    await refreshView();
  }

  init();
})();
