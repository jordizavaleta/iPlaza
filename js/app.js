/* ==========================================================================
   iPlaza — Encuentra lo que buscas.
   Sitio Web Multipágina Minimalista · Perfil propio · Enlaces compartibles
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "iplaza_trujillo_site_v5";
  const ADMIN_WHATSAPP = "51926292514"; // WhatsApp de administración y reportes iPlaza
  const ADMIN_EMAIL = "contacto@iplaza.pe";
  const BASE = window.IPLAZA_DATA;
  const PAGE = document.body.dataset.page || "home";

  const WA_ICON_SVG = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 00-8.66 15l-1.2 4.38 4.5-1.18A10 10 0 1012 2zm5.16 14.12c-.22.62-1.28 1.18-1.78 1.24-.46.06-1.05.08-1.7-.12-.39-.12-.9-.29-1.55-.57-2.73-1.18-4.51-3.95-4.65-4.13-.14-.18-1.11-1.48-1.11-2.82s.7-2 .95-2.27c.25-.27.55-.34.73-.34h.52c.17 0 .4-.06.62.47.22.54.76 1.86.83 2 .07.14.11.3.02.48-.09.18-.14.3-.27.46-.14.16-.29.35-.41.47-.14.14-.28.29-.12.56.16.27.71 1.17 1.52 1.9 1.05.93 1.93 1.22 2.2 1.36.27.14.43.11.59-.07.16-.18.68-.79.86-1.06.18-.27.36-.23.61-.14.25.09 1.59.75 1.86.89.27.14.45.2.52.32.07.11.07.66-.15 1.28z"/></svg>`;

  const state = {
    selectedDistrictId: "all",
    selectedCategory: "all",
    quickFilter: "all",
    sortBy: "featured",
    searchQuery: "",
    storesTypeFilter: "all",
    stores: [],
    products: [],
    myStoreId: null,
    recentChats: [],
    demandRequests: [],
    pendingProductImage: ""
  };

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  function formatPEN(amount) {
    return "S/ " + Number(amount || 0).toFixed(2);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getParam(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  function getDistrictById(id) {
    if (id === "all") return { id: "all", name: "Todo Trujillo", shortName: "Trujillo" };
    return BASE.districts.find((d) => d.id === id) || { id: "all", name: "Todo Trujillo", shortName: "Trujillo" };
  }

  function getStoreById(id) {
    return state.stores.find((s) => s.id === id) || null;
  }

  function getMyStore() {
    return state.myStoreId ? state.stores.find((s) => s.id === state.myStoreId) || null : null;
  }

  function getProductById(id) {
    return state.products.find((p) => p.id === id) || null;
  }

  function getCategoryById(id) {
    return BASE.categories.find((c) => c.id === id) || null;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        state.selectedDistrictId = saved.selectedDistrictId || "all";
        state.myStoreId = saved.myStoreId || null;
        state.recentChats = Array.isArray(saved.recentChats) ? saved.recentChats : [];
        state.demandRequests = Array.isArray(saved.demandRequests) ? saved.demandRequests : [];
        const customStores = Array.isArray(saved.customStores) ? saved.customStores : [];
        const customProducts = Array.isArray(saved.customProducts) ? saved.customProducts : [];
        state.stores = [...customStores, ...BASE.stores];
        state.products = [...customProducts, ...BASE.products];
        return;
      }
    } catch (err) {
      console.warn("Error cargando estado local:", err);
    }
    state.stores = [...BASE.stores];
    state.products = [...BASE.products];
  }

  function saveState() {
    try {
      const baseStoreIds = new Set(BASE.stores.map((s) => s.id));
      const baseProdIds = new Set(BASE.products.map((p) => p.id));
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          selectedDistrictId: state.selectedDistrictId,
          myStoreId: state.myStoreId,
          recentChats: state.recentChats,
          demandRequests: state.demandRequests,
          customStores: state.stores.filter((s) => !baseStoreIds.has(s.id)),
          customProducts: state.products.filter((p) => !baseProdIds.has(p.id))
        })
      );
    } catch (err) {
      console.warn("Error guardando estado local:", err);
    }
  }

  function showToast(message, type = "info") {
    const container = $("#toastContainer");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = `toast ${type === "success" ? "is-success" : ""}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.25s ease";
      setTimeout(() => toast.remove(), 260);
    }, 2600);
  }

  async function copyShareLink(url, label = "Enlace copiado") {
    try {
      await navigator.clipboard.writeText(url);
      showToast(label, "success");
    } catch {
      showToast("Copia la URL desde la barra del navegador");
    }
  }

  // =========================================================================
  // WHATSAPP
  // =========================================================================
  function buildWhatsAppUrl(store, text) {
    return `https://wa.me/${store.whatsapp}?text=${encodeURIComponent(text)}`;
  }

  function buildDefaultProductMessage(prod, store, price) {
    return `Hola ${store.name}, vi "${prod.name}" (${formatPEN(price)}) en iPlaza Trujillo. ¿Sigue disponible?`;
  }

  function logRecentChat(store, prod, price) {
    state.recentChats.unshift({
      date: new Date().toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short" }),
      storeName: store.name,
      productName: prod ? prod.name : "Consulta general",
      price: price ?? null
    });
    state.recentChats = state.recentChats.slice(0, 10);
    saveState();
  }

  // =========================================================================
  // LAYOUT COMPARTIDO (HEADER, FOOTER, MÓVIL Y MODALES COMUNES)
  // =========================================================================
  function mountSharedChrome() {
    const headerMount = $("#siteHeaderMount");
    const footerMount = $("#siteFooterMount");
    const dist = getDistrictById(state.selectedDistrictId);

    if (headerMount) {
      headerMount.outerHTML = `
        <header class="site-header" id="siteHeader">
          <div class="container header-inner">
            <a href="index.html" class="brand" aria-label="iPlaza Inicio">
              <div class="brand-icon" aria-hidden="true">
                <svg viewBox="0 0 48 48" fill="none">
                  <rect width="48" height="48" rx="12" fill="url(#iplazaBagGrad)"/>
                  <path d="M16.5 18V14.5C16.5 10.36 19.86 7 24 7C28.14 7 31.5 10.36 31.5 14.5V18" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/>
                  <path d="M11.5 18H36.5L38.8 38.2C39 40.3 37.35 42 35.25 42H12.75C10.65 42 9 40.3 9.2 38.2L11.5 18Z" fill="#FFFFFF" fill-opacity="0.18" stroke="#FFFFFF" stroke-width="2.4" stroke-linejoin="round"/>
                  <path d="M18.5 27C20.4 30 27.6 30 29.5 27" stroke="#FACC15" stroke-width="2.8" stroke-linecap="round"/>
                  <defs>
                    <linearGradient id="iplazaBagGrad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#276FF0"/>
                      <stop offset="1" stop-color="#1443AB"/>
                    </linearGradient>
                  </defs>
                </svg>
              </div>
              <div class="brand-text">
                <span class="brand-name">iPlaza</span>
                <span class="brand-tagline">Encuentra lo que buscas.</span>
              </div>
            </a>

            <div class="search-cluster">
              <div class="search-wrapper" id="searchWrapper">
                <form class="search-form" id="searchForm" role="search" autocomplete="off">
                  <span class="search-icon-left" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                      <circle cx="11" cy="11" r="7"/>
                      <path d="M20 20l-3.5-3.5" stroke-linecap="round"/>
                    </svg>
                  </span>
                  <input
                    type="search"
                    id="searchInput"
                    class="search-input"
                    placeholder="Buscar productos o vendedores..."
                    aria-label="Buscar productos o vendedores"
                  />
                  <button type="button" class="search-clear" id="searchClear" aria-label="Limpiar" hidden>&times;</button>
                </form>
                <div class="search-suggestions" id="searchSuggestions" hidden></div>
              </div>
            </div>

            <div class="header-actions">
              <nav class="header-nav" aria-label="Navegación principal">
                <a href="index.html" class="header-nav-link ${PAGE === "home" ? "is-active" : ""}">Inicio</a>
                <a href="productos.html" class="header-nav-link ${PAGE === "products" || PAGE === "product" ? "is-active" : ""}">Productos</a>
                <a href="vendedores.html" class="header-nav-link ${PAGE === "stores" || PAGE === "store" ? "is-active" : ""}">Vendedores</a>
              </nav>

              <a href="publicar.html" class="btn-publish-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6">
                  <path d="M12 5v14M5 12h14" stroke-linecap="round"/>
                </svg>
                <span>Publicar</span>
              </a>

              <button type="button" class="header-account-btn" id="openAccountBtn" aria-label="Mi cuenta" title="Mi cuenta">
                <span class="account-avatar" id="headerAccountAvatar" aria-hidden="true"></span>
              </button>
            </div>
          </div>
        </header>
      `;
    }

    if (footerMount) {
      footerMount.innerHTML = `
        <footer class="site-footer">
          <div class="container footer-trust-layout">
            <div>
              <div class="footer-brand-line">
                © 2026 <strong class="footer-brand">iPlaza</strong> · Encuentra lo que buscas. · Trujillo, Perú
              </div>
              <p class="footer-disclaimer">
                iPlaza conecta a compradores con vendedores locales; cada acuerdo de compra, pago y entrega se realiza directamente entre las partes.
              </p>
            </div>
            <div class="footer-utility-links">
              <button type="button" class="footer-util-btn" id="openSafetyModalBtn">Consejos de seguridad</button>
              <button type="button" class="footer-util-btn" id="openContactModalBtn">Contacto</button>
            </div>
          </div>
        </footer>

        <nav class="mobile-bottom-nav" aria-label="Navegación móvil">
          <a href="index.html" class="mobile-nav-btn ${PAGE === "home" ? "is-active" : ""}">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3l9-8z"/></svg>
            <span>Inicio</span>
          </a>
          <a href="productos.html" class="mobile-nav-btn ${PAGE === "products" || PAGE === "product" ? "is-active" : ""}">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 6a2 2 0 012-2h4a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h4a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"/></svg>
            <span>Productos</span>
          </a>
          <a href="vendedores.html" class="mobile-nav-btn ${PAGE === "stores" || PAGE === "store" ? "is-active" : ""}">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 7l1.5-3h13L20 7v2a3 3 0 01-3 3 3 3 0 01-2.5-1.35A3 3 0 0112 12a3 3 0 01-2.5-1.35A3 3 0 017 12a3 3 0 01-3-3V7zm1 7h14v6a1 1 0 01-1 1h-4v-5H10v5H6a1 1 0 01-1-1v-6z"/></svg>
            <span>Vendedores</span>
          </a>
          <a href="publicar.html" class="mobile-nav-btn is-publish ${PAGE === "publish" ? "is-active" : ""}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8" stroke-linecap="round"/></svg>
            <span>Publicar</span>
          </a>
        </nav>

        <div class="backdrop" id="globalBackdrop" hidden></div>

        <div class="modal" id="accountModal" role="dialog" aria-modal="true" hidden>
          <div class="modal-dialog modal-md">
            <div class="modal-header">
              <h3>Mi cuenta</h3>
              <button type="button" class="icon-close-btn" data-close-modal aria-label="Cerrar">&times;</button>
            </div>
            <div class="modal-body" id="accountModalBody"></div>
          </div>
        </div>

        <div class="modal" id="safetyModal" role="dialog" aria-modal="true" hidden>
          <div class="modal-dialog modal-sm">
            <div class="modal-header">
              <h3>Consejos de seguridad</h3>
              <button type="button" class="icon-close-btn" data-close-modal aria-label="Cerrar">&times;</button>
            </div>
            <div class="modal-body">
              <p class="modal-helper">Al acordar una compra directamente con un vendedor en Trujillo, te recomendamos:</p>
              <ul class="safety-tips-list">
                <li><strong>Verifica el producto antes de pagar</strong> siempre que sea posible.</li>
                <li><strong>Coordina en lugares públicos y seguros</strong> o visita la dirección del comercio verificado.</li>
                <li><strong>Desconfía de ofertas irreales</strong> o pedidos de adelantos sin referencias claras.</li>
                <li><strong>Conserva la conversación de WhatsApp</strong> con el precio y condiciones acordadas.</li>
              </ul>
            </div>
          </div>
        </div>

        <div class="modal" id="contactModal" role="dialog" aria-modal="true" hidden>
          <div class="modal-dialog modal-sm">
            <div class="modal-header">
              <h3>Contacto iPlaza</h3>
              <button type="button" class="icon-close-btn" data-close-modal aria-label="Cerrar">&times;</button>
            </div>
            <div class="modal-body">
              <p class="modal-helper">¿Tienes un negocio en Trujillo y necesitas ayuda, o quieres reportar una publicación?</p>
              <div class="my-listing-row" style="margin-bottom:12px">
                <div>
                  <strong style="display:block;font-size:0.86rem">Soporte local Trujillo</strong>
                  <small style="color:var(--text-muted)">${escapeHtml(ADMIN_EMAIL)} · Lun a Sáb</small>
                </div>
              </div>
              <a class="btn-whatsapp btn-full" href="https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent("Hola equipo iPlaza Trujillo, necesito soporte con la plataforma.")}" target="_blank" rel="noopener">
                💬 Escribir a soporte iPlaza
              </a>
            </div>
          </div>
        </div>

        <div class="modal" id="demandModal" role="dialog" aria-modal="true" hidden>
          <div class="modal-dialog modal-sm">
            <div class="modal-header">
              <h3>¿Qué producto buscas?</h3>
              <button type="button" class="icon-close-btn" data-close-modal aria-label="Cerrar">&times;</button>
            </div>
            <div class="modal-body" id="demandModalBody"></div>
          </div>
        </div>

        <div class="toast-container" id="toastContainer" aria-live="polite"></div>
      `;
    }

    updateAccountHeader();
  }

  function updateAccountHeader() {
    const myStore = getMyStore();
    const avatar = $("#headerAccountAvatar");
    const btn = $("#openAccountBtn");
    if (!avatar) return;

    if (myStore) {
      avatar.textContent = myStore.initials;
      avatar.style.background = myStore.color;
      avatar.style.color = "#FFFFFF";
      avatar.style.borderColor = myStore.color;
      if (btn) btn.title = `${myStore.name} · Mi cuenta`;
    } else {
      avatar.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 12a4.5 4.5 0 100-9 4.5 4.5 0 000 9zm0 2.25c-4.14 0-7.5 2.35-7.5 5.25V21h15v-1.5c0-2.9-3.36-5.25-7.5-5.25z"/></svg>`;
      avatar.style.background = "";
      avatar.style.color = "";
      avatar.style.borderColor = "";
      if (btn) btn.title = "Mi cuenta";
    }
  }

  function closeAllModals() {
    const bd = $("#globalBackdrop");
    if (bd) bd.hidden = true;
    $$(".modal").forEach((m) => (m.hidden = true));
    document.body.style.overflow = "";
  }

  function openModal(id) {
    closeAllModals();
    const bd = $("#globalBackdrop");
    const modal = $(`#${id}`);
    if (bd) bd.hidden = false;
    if (modal) modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  // =========================================================================
  // TARJETA DE PRODUCTO MINIMALISTA (SIN GUARDADOS, ENLACE REAL A producto.html)
  // =========================================================================
  function renderProductCardHTML(prod) {
    const store = getStoreById(prod.storeId) || state.stores[0];
    const isMine = Boolean(state.myStoreId && prod.storeId === state.myStoreId);
    const compareCount = Array.isArray(prod.comparisons) ? prod.comparisons.length : 1;
    const discountPct =
      prod.oldPrice && prod.oldPrice > prod.price
        ? Math.round(((prod.oldPrice - prod.price) / prod.oldPrice) * 100)
        : 0;

    const productUrl = `producto.html?id=${encodeURIComponent(prod.id)}`;
    const waHref = buildWhatsAppUrl(store, buildDefaultProductMessage(prod, store, prod.price));

    const mediaHtml = prod.image
      ? `<img src="${escapeHtml(prod.image)}" alt="${escapeHtml(prod.name)}" class="product-img" loading="lazy" onerror="this.outerHTML='<span class=\\'product-emoji-fallback\\'>${escapeHtml(prod.emoji || "🛍️")}</span>'">`
      : `<span class="product-emoji-fallback" aria-hidden="true">${escapeHtml(prod.emoji || "🛍️")}</span>`;

    const badgeHtml = isMine
      ? `<span class="badge-mine">Tu publicación</span>`
      : prod.isOffer || discountPct > 0
      ? `<span class="badge-offer">${discountPct >= 15 ? `-${discountPct}%` : "Oferta"}</span>`
      : "";

    const actionHtml = isMine
      ? `<button type="button" class="btn-card-manage js-delete-own-product" data-product-id="${escapeHtml(prod.id)}">Eliminar</button>`
      : `<a
           class="btn-card-wa js-track-wa"
           href="${escapeHtml(waHref)}"
           target="_blank"
           rel="noopener"
           data-product-id="${escapeHtml(prod.id)}"
           data-store-id="${escapeHtml(store.id)}"
           data-price="${prod.price}"
         >
           ${WA_ICON_SVG}
           <span>WhatsApp</span>
         </a>`;

    return `
      <article class="product-card">
        <a href="${productUrl}" class="product-card-media">
          ${badgeHtml}
          ${mediaHtml}
        </a>

        <div class="product-card-body">
          <a href="${productUrl}" class="product-price-row">
            <span class="product-price">${formatPEN(prod.price)}</span>
            ${prod.oldPrice ? `<span class="product-old-price">${formatPEN(prod.oldPrice)}</span>` : ""}
          </a>

          <a href="${productUrl}" class="product-title">${escapeHtml(prod.name)}</a>

          <div class="product-meta-line">
            <span>🏪 ${escapeHtml(store.name)}</span>
          </div>

          ${
            compareCount > 1
              ? `<a href="${productUrl}" class="compare-link-pill">⚖️ En ${compareCount} tiendas</a>`
              : ""
          }

          ${actionHtml}
        </div>
      </article>
    `;
  }

  function deleteOwnProduct(productId) {
    const prod = getProductById(productId);
    if (!prod || prod.storeId !== state.myStoreId) {
      showToast("Solo puedes eliminar tus propias publicaciones");
      return;
    }
    state.products = state.products.filter((p) => p.id !== productId);
    saveState();
    showToast(`"${prod.name}" eliminado`);
    if (PAGE === "home") renderHomePage();
    else if (PAGE === "products") renderProductsCatalog();
    else if (PAGE === "store") renderStorePage();
    else if (PAGE === "publish") renderPublishMyListings();
    else if (PAGE === "product") window.location.href = "productos.html";
    if ($("#accountModal") && !$("#accountModal").hidden) openAccountModal();
  }

  // =========================================================================
  // PÁGINA 1: INICIO (index.html — Portada limpia: Productos + Vendedores)
  // =========================================================================
  function initHomePage() {
    renderCategoriesLinks();
    renderHomePage();
  }

  function renderCategoriesLinks() {
    const grid = $("#categoriesGrid");
    if (!grid) return;
    grid.innerHTML = BASE.categories
      .map(
        (cat) => `
      <a href="productos.html?cat=${encodeURIComponent(cat.id)}" class="category-btn">
        <span class="category-circle">${cat.icon}</span>
        <span class="category-label">${escapeHtml(cat.shortName)}</span>
      </a>
    `
      )
      .join("");
  }

  function renderSellerTypeBadge(store) {
    const type = store?.sellerType || "Tienda local";
    const cls = type === "Emprendedor" ? "is-emprendedor" : "is-tienda";
    return `<span class="seller-type-badge ${cls}">${escapeHtml(type)}</span>`;
  }

  function renderHomePage() {
    const featuredGrid = $("#homeFeaturedGrid");
    const storesStrip = $("#homeStoresStrip");

    if (featuredGrid) {
      featuredGrid.innerHTML = state.products.slice(0, 8).map(renderProductCardHTML).join("");
    }

    if (storesStrip) {
      storesStrip.innerHTML = state.stores
        .slice(0, 4)
        .map(
          (store) => `
        <a href="tienda.html?id=${encodeURIComponent(store.id)}" class="store-mini-card">
          <span class="store-avatar" style="background:${escapeHtml(store.color)}">${escapeHtml(store.initials)}</span>
          <span style="min-width:0">
            <span class="store-mini-name">${escapeHtml(store.name)} ${store.verified ? `<span style="color:#1D5FE0">✓</span>` : ""}</span>
            <span class="store-mini-meta">${escapeHtml(store.sellerType || "Tienda local")} · <span class="star-gold">★</span> ${store.rating.toFixed(1)}</span>
          </span>
        </a>
      `
        )
        .join("");
    }
  }

  // =========================================================================
  // PÁGINA 1B: PRODUCTOS (productos.html — Espacio del comprador)
  // =========================================================================
  function initProductsPage() {
    const qParam = getParam("q");
    const catParam = getParam("cat");

    const catSelect = $("#categoryFilterSelect");
    catSelect.innerHTML =
      `<option value="all">Todas las categorías</option>` +
      BASE.categories
        .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`)
        .join("");

    if (qParam) {
      state.searchQuery = qParam;
      const input = $("#searchInput");
      if (input) {
        input.value = qParam;
        $("#searchClear").hidden = false;
      }
    }

    if (catParam && getCategoryById(catParam)) {
      state.selectedCategory = catParam;
      catSelect.value = catParam;
    }

    renderProductsCatalog();

    catSelect.addEventListener("change", (e) => {
      state.selectedCategory = e.target.value;
      renderProductsCatalog();
    });

    $("#sortSelect").addEventListener("change", (e) => {
      state.sortBy = e.target.value;
      renderProductsCatalog();
    });

    const resetFilters = () => {
      state.selectedCategory = "all";
      state.selectedDistrictId = "all";
      state.searchQuery = "";
      state.quickFilter = "all";
      catSelect.value = "all";
      $("#sortSelect").value = "featured";
      const input = $("#searchInput");
      if (input) input.value = "";
      if ($("#searchClear")) $("#searchClear").hidden = true;
      if ($("#currentDistrictLabel")) $("#currentDistrictLabel").textContent = "Trujillo";
      $$("[data-quick-filter]").forEach((p) => p.classList.toggle("is-active", p.dataset.quickFilter === "all"));
      saveState();
      renderProductsCatalog();
      if (window.location.search) {
        window.history.replaceState({}, "", "productos.html");
      }
    };

    $("#clearFilterBtn").addEventListener("click", resetFilters);
    $("#resetProductsBtn").addEventListener("click", resetFilters);
    $("#openDemandFromEmptyBtn")?.addEventListener("click", () => openDemandModal(state.searchQuery));
    $("#openDemandStripBtn")?.addEventListener("click", () => openDemandModal(state.searchQuery));

    document.addEventListener("click", (e) => {
      const quickPill = e.target.closest("[data-quick-filter]");
      if (quickPill) {
        state.quickFilter = quickPill.dataset.quickFilter;
        $$("[data-quick-filter]").forEach((p) => p.classList.toggle("is-active", p === quickPill));
        renderProductsCatalog();
      }
    });
  }

  function renderProductsCatalog() {
    const grid = $("#productsPageGrid");
    if (!grid) return;

    let list = [...state.products];

    if (state.selectedCategory !== "all") {
      list = list.filter((p) => p.category === state.selectedCategory);
    }

    if (state.searchQuery.trim()) {
      const q = state.searchQuery.trim().toLowerCase();
      list = list.filter((p) => {
        const store = getStoreById(p.storeId);
        const cat = getCategoryById(p.category);
        return (
          p.name.toLowerCase().includes(q) ||
          (p.unit && p.unit.toLowerCase().includes(q)) ||
          (p.description && p.description.toLowerCase().includes(q)) ||
          (store && store.name.toLowerCase().includes(q)) ||
          (cat && cat.name.toLowerCase().includes(q))
        );
      });
    }

    if (state.quickFilter === "offers") {
      list = list.filter((p) => p.isOffer || (p.oldPrice && p.oldPrice > p.price));
    } else if (state.quickFilter === "compare") {
      list = list.filter((p) => Array.isArray(p.comparisons) && p.comparisons.length > 1);
    } else if (state.quickFilter === "under20") {
      list = list.filter((p) => p.price < 20);
    } else if (state.quickFilter === "under50") {
      list = list.filter((p) => p.price < 50);
    }

    if (state.sortBy === "price-asc") list.sort((a, b) => a.price - b.price);
    else if (state.sortBy === "price-desc") list.sort((a, b) => b.price - a.price);
    else if (state.sortBy === "compare") {
      list.sort((a, b) => (b.comparisons?.length || 1) - (a.comparisons?.length || 1));
    }

    const parts = [];
    if (state.selectedCategory !== "all") {
      const cat = getCategoryById(state.selectedCategory);
      parts.push(cat ? cat.name : state.selectedCategory);
    }
    if (state.searchQuery.trim()) parts.push(`"${state.searchQuery.trim()}"`);

    const filterBar = $("#activeFilterBar");
    if (parts.length > 0) {
      $("#activeFilterText").textContent = parts.join(" · ");
      filterBar.hidden = false;
    } else {
      filterBar.hidden = true;
    }

    $("#productsPageTitle").textContent = "Productos";
    $("#productsCountSubtitle").textContent =
      `${list.length} ${list.length === 1 ? "producto encontrado" : "productos encontrados"} · Compara precios y escribe directo al vendedor.`;

    const emptyEl = $("#productsEmptyState");
    const demandStrip = $("#demandStrip");
    if (list.length === 0) {
      grid.innerHTML = "";
      emptyEl.hidden = false;
      if (demandStrip) demandStrip.hidden = true;
    } else {
      emptyEl.hidden = true;
      if (demandStrip) demandStrip.hidden = false;
      grid.innerHTML = list.map(renderProductCardHTML).join("");
    }
  }

  function openDemandModal(initialQuery = "") {
    const body = $("#demandModalBody");
    if (!body) return;

    body.innerHTML = `
      <p class="modal-helper">
        Cuéntanos qué producto necesitas y avisaremos a nuestros vendedores locales.
      </p>
      <form id="demandRequestForm" class="stack-form">
        <label>¿Qué producto buscas? *
          <input type="text" name="query" required value="${escapeHtml(initialQuery)}" placeholder="Ej. Cargador iPhone original, Silla ergonómica..." />
        </label>
        <label>Tu WhatsApp (opcional, para avisarte)
          <input type="tel" name="phone" placeholder="944 123 456" />
        </label>
        <button type="submit" class="btn-primary btn-full">Enviar solicitud a iPlaza</button>
      </form>
    `;

    $("#demandRequestForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const query = String(fd.get("query") || "").trim();
      const phone = String(fd.get("phone") || "").trim();

      state.demandRequests.unshift({
        query,
        phone,
        date: new Date().toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short" })
      });
      state.demandRequests = state.demandRequests.slice(0, 20);
      saveState();

      const waMsg = [
        `Hola equipo *iPlaza* 👋, estoy buscando este producto que aún no encuentro en la web:`,
        `• Producto: *${query}*`,
        phone ? `• Mi WhatsApp: ${phone}` : "",
        "",
        "¿Me avisan si algún vendedor local lo tiene?"
      ]
        .filter(Boolean)
        .join("\n");

      body.innerHTML = `
        <div class="empty-state" style="border-style:solid;border-color:#BBF7D0;background:#F0FDF4;padding:24px 16px">
          <div class="empty-icon">✅</div>
          <h3 style="color:#14532D">¡Solicitud registrada!</h3>
          <p style="color:#166534">Avisaremos a nuestros vendedores que buscas <strong>"${escapeHtml(query)}"</strong>.</p>
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:12px">
            <a class="btn-whatsapp btn-full" href="https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(waMsg)}" target="_blank" rel="noopener">
              💬 También enviar por WhatsApp
            </a>
            <button type="button" class="btn-secondary btn-full" data-close-modal>Seguir explorando</button>
          </div>
        </div>
      `;
      showToast("Solicitud enviada a iPlaza", "success");
    });

    openModal("demandModal");
  }

  // =========================================================================
  // PÁGINA 2: VENDEDORES (vendedores.html)
  // =========================================================================
  function initStoresPage() {
    renderStoresList();
  }

  function renderStoresList() {
    $("#storesDirectoryGrid").innerHTML = state.stores
      .map((store) => {
        const count = state.products.filter((p) => p.storeId === store.id).length;
        const isMine = store.id === state.myStoreId;
        const storeUrl = `tienda.html?id=${encodeURIComponent(store.id)}`;
        const waUrl = buildWhatsAppUrl(store, `Hola ${store.name}, vi tu perfil en iPlaza y quiero consultar sobre tus productos.`);
        return `
        <article class="store-card">
          <div class="store-card-top">
            <span class="store-avatar" style="background:${escapeHtml(store.color)};width:46px;height:46px">
              ${escapeHtml(store.initials)}
            </span>
            <div>
              <h3 style="margin:0;font-size:0.98rem">
                <a href="${storeUrl}">${escapeHtml(store.name)}</a> ${store.verified ? `<span style="color:#1D5FE0">✓</span>` : ""}
              </h3>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:3px;font-size:0.78rem;color:var(--text-muted)">
                ${renderSellerTypeBadge(store)}
                ${isMine ? `<span style="font-size:0.69rem;background:#E0F2FE;color:#075985;padding:2px 7px;border-radius:99px;font-weight:700">Tu perfil</span>` : ""}
                <span><span class="star-gold">★</span> ${store.rating.toFixed(1)} · ${count} prod.</span>
              </div>
            </div>
          </div>
          <p style="margin:0;font-size:0.83rem;color:var(--text-secondary)">${escapeHtml(store.description)}</p>
          <div style="display:flex;gap:8px;margin-top:auto">
            <a href="${storeUrl}" class="btn-secondary" style="flex:1">Ver catálogo</a>
            ${
              !isMine
                ? `<a class="btn-whatsapp" style="padding:8px 13px;font-size:0.82rem" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener">WhatsApp</a>`
                : ""
            }
          </div>
        </article>
      `;
      })
      .join("");
  }

  // =========================================================================
  // PÁGINA 3: PERFIL DE TIENDA (tienda.html?id=...)
  // =========================================================================
  function renderStorePage() {
    const id = getParam("id");
    const store = getStoreById(id) || state.stores[0];
    if (!store) return;

    document.title = `${store.name} — iPlaza Trujillo`;
    const isMine = store.id === state.myStoreId;
    const storeProducts = state.products.filter((p) => p.storeId === store.id);
    const waUrl = buildWhatsAppUrl(store, `Hola ${store.name}, vi tu perfil en iPlaza y quiero hacer una consulta.`);

    const productsSectionHtml =
      storeProducts.length > 0
        ? `<div class="products-grid">${storeProducts.map(renderProductCardHTML).join("")}</div>`
        : `<div class="empty-state">
             <div class="empty-icon">📦</div>
             <h3>${isMine ? "Aún no tienes publicaciones" : "Sin publicaciones todavía"}</h3>
             <p>${
               isMine
                 ? "Publica tu primer producto para que los clientes te encuentren."
                 : "Este vendedor todavía no ha publicado productos."
             }</p>
             ${isMine ? `<a href="publicar.html" class="btn-primary">+ Publicar producto</a>` : ""}
           </div>`;

    $("#storeDetailContainer").innerHTML = `
      <div class="page-topbar">
        <a href="vendedores.html" class="btn-back-prominent">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 12H5M12 19l-7-7 7-7" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span>Volver a Vendedores</span>
        </a>
        <button type="button" class="btn-share-prominent" id="shareStoreBtn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98" stroke-linecap="round"/></svg>
          <span>Compartir perfil</span>
        </button>
      </div>

      <div class="store-detail-hero">
        <div class="store-detail-info">
          <span class="store-avatar" style="background:${escapeHtml(store.color)};width:58px;height:58px;font-size:1.2rem;border:2px solid rgba(255,255,255,0.4)">
            ${escapeHtml(store.initials)}
          </span>
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
              <h1 style="margin:0">${escapeHtml(store.name)} ${store.verified ? "✓" : ""}</h1>
              ${renderSellerTypeBadge(store)}
            </div>
            <p>${escapeHtml(store.address || "Entregas coordinadas")} · 🕒 ${escapeHtml(store.schedule)}</p>
            <p style="margin-top:3px"><span class="star-gold">★</span> ${store.rating.toFixed(1)} (${store.reviews} opiniones)</p>
          </div>
        </div>
        ${
          !isMine
            ? `<a class="btn-whatsapp" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener">💬 WhatsApp</a>`
            : `<a href="publicar.html?edit=1" class="btn-primary" style="background:#FFFFFF;color:var(--blue-900)">Editar mi perfil</a>`
        }
      </div>

      <div class="section-header">
        <h2 class="section-title">Publicaciones (${storeProducts.length})</h2>
      </div>
      ${productsSectionHtml}
    `;

    $("#shareStoreBtn").addEventListener("click", () => {
      copyShareLink(window.location.href, "Enlace de tienda copiado 🔗");
    });
  }

  // =========================================================================
  // PÁGINA 4: PRODUCTO DEDICADO (producto.html?id=...)
  // =========================================================================
  function renderProductPage() {
    const id = getParam("id");
    const prod = getProductById(id);
    const container = $("#productPageContainer");

    if (!prod) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🔍</div>
          <h3>Publicación no encontrada</h3>
          <p>Es posible que el vendedor haya eliminado este artículo.</p>
          <a href="index.html" class="btn-primary">Volver a Trujillo</a>
        </div>
      `;
      return;
    }

    const mainStore = getStoreById(prod.storeId) || state.stores[0];
    const isMine = Boolean(state.myStoreId && prod.storeId === state.myStoreId);
    const comps =
      Array.isArray(prod.comparisons) && prod.comparisons.length > 0
        ? [...prod.comparisons].sort((a, b) => a.price - b.price)
        : [{ storeId: prod.storeId, price: prod.price, note: "Disponible hoy" }];
    const bestPrice = comps[0].price;

    document.title = `${prod.name} (${formatPEN(prod.price)}) — iPlaza`;

    const mediaHtml = prod.image
      ? `<img src="${escapeHtml(prod.image)}" alt="${escapeHtml(prod.name)}" onerror="this.outerHTML='<span style=\\'font-size:4.5rem\\'>${escapeHtml(prod.emoji || "🛍️")}</span>'">`
      : `<span style="font-size:4.5rem">${escapeHtml(prod.emoji || "🛍️")}</span>`;

    const quickPrompts = [
      {
        label: "¿Sigue disponible?",
        text: `Hola ${mainStore.name}, vi "${prod.name}" (${formatPEN(prod.price)}) en iPlaza Trujillo. ¿Sigue disponible?`
      },
      {
        label: "¿Dónde entregas?",
        text: `Hola ${mainStore.name}, me interesa "${prod.name}" (${formatPEN(prod.price)}) de iPlaza. ¿En qué zona de Trujillo entregas o puedo recoger?`
      },
      {
        label: "¿Precio por mayor?",
        text: `Hola ${mainStore.name}, vi "${prod.name}" en iPlaza Trujillo. ¿Manejas descuento por varias unidades?`
      },
      {
        label: "Más información",
        text: `Hola ${mainStore.name}, quiero más información sobre "${prod.name}" (${formatPEN(prod.price)}) que publicaste en iPlaza.`
      }
    ];

    const contactBoxHtml = isMine
      ? `
        <div class="owner-identity-bar" style="margin-top:10px;margin-bottom:0">
          <div class="owner-identity-info">
            <div>
              <strong>Esta es tu publicación</strong>
              <small>Puedes compartir este enlace o eliminar el anuncio cuando quieras.</small>
            </div>
          </div>
          <button type="button" class="btn-remove-img js-delete-own-product" data-product-id="${escapeHtml(prod.id)}">Eliminar</button>
        </div>
      `
      : `
        <div class="quick-msg-box">
          <span class="quick-msg-label">💬 Mensaje rápido por WhatsApp</span>
          <div class="quick-chips-row" id="quickChipsRow">
            ${quickPrompts
              .map(
                (qp, i) => `
              <button type="button" class="quick-chip ${i === 0 ? "is-selected" : ""}" data-msg-text="${escapeHtml(qp.text)}">
                ${escapeHtml(qp.label)}
              </button>
            `
              )
              .join("")}
          </div>
          <form id="quickWaForm" class="quick-msg-input-row">
            <input type="text" id="quickWaInput" class="quick-msg-input" value="${escapeHtml(quickPrompts[0].text)}" aria-label="Mensaje para el vendedor" />
            <button type="submit" class="btn-whatsapp" style="white-space:nowrap">Enviar</button>
          </form>
        </div>
      `;

    container.innerHTML = `
      <div class="page-topbar">
        <a href="productos.html" class="btn-back-prominent">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 12H5M12 19l-7-7 7-7" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span>Volver a Productos</span>
        </a>
        <button type="button" class="btn-share-prominent" id="shareProductBtn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98" stroke-linecap="round"/></svg>
          <span>Compartir enlace</span>
        </button>
      </div>

      <div class="product-page-card">
        <div class="product-modal-grid">
          <div class="product-modal-media">${mediaHtml}</div>

          <div style="display:flex;flex-direction:column">
            <div class="product-price-row" style="margin-bottom:4px">
              <span class="product-price" style="font-size:1.6rem">${formatPEN(prod.price)}</span>
              ${prod.oldPrice ? `<span class="product-old-price" style="font-size:0.95rem">${formatPEN(prod.oldPrice)}</span>` : ""}
            </div>
            <h1 style="margin:0;font-size:1.35rem">${escapeHtml(prod.name)}</h1>
            <p style="margin:4px 0 8px;color:var(--text-muted);font-size:0.86rem">${escapeHtml(prod.unit)} · ${escapeHtml(mainStore.district)}</p>
            <p style="margin:0 0 10px;color:var(--text-secondary);font-size:0.88rem">${escapeHtml(prod.description || "Publicación local en Trujillo.")}</p>

            <div class="seller-inline-bar">
              <div style="display:flex;align-items:center;gap:10px;min-width:0">
                <span class="store-avatar" style="background:${escapeHtml(mainStore.color)};width:38px;height:38px;font-size:0.76rem">${escapeHtml(mainStore.initials)}</span>
                <div style="min-width:0">
                  <strong style="display:block;font-size:0.88rem">${escapeHtml(mainStore.name)} ${mainStore.verified ? `<span style="color:#1D5FE0">✓</span>` : ""}</strong>
                  <small style="color:var(--text-muted)">${escapeHtml(mainStore.sellerType || "Tienda local")} · ★ ${mainStore.rating.toFixed(1)}</small>
                </div>
              </div>
              <a href="tienda.html?id=${encodeURIComponent(mainStore.id)}" class="btn-secondary" style="padding:6px 11px;font-size:0.78rem">Ver perfil</a>
            </div>

            ${contactBoxHtml}
          </div>
        </div>

        ${
          comps.length > 1
            ? `
          <div class="compare-section">
            <h4>⚖️ Compara en ${comps.length} vendedores de Trujillo</h4>
            <div class="compare-list">
              ${comps
                .map((c) => {
                  const s = getStoreById(c.storeId) || mainStore;
                  const isBest = c.price === bestPrice;
                  const url = buildWhatsAppUrl(s, buildDefaultProductMessage(prod, s, c.price));
                  return `
                  <div class="compare-row ${isBest ? "is-best" : ""}">
                    <div>
                      <div style="font-weight:800;font-size:0.88rem">
                        <a href="tienda.html?id=${encodeURIComponent(s.id)}">${escapeHtml(s.name)}</a>
                        ${isBest ? `<span class="best-price-pill">Mejor precio</span>` : ""}
                      </div>
                      <div style="font-size:0.76rem;color:var(--text-muted)">
                        📍 ${escapeHtml(s.district)} · ★ ${s.rating.toFixed(1)} · ${escapeHtml(c.note || "Disponible")}
                      </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:10px">
                      <strong style="font-size:1rem">${formatPEN(c.price)}</strong>
                      <a class="btn-whatsapp js-track-wa" style="padding:7px 11px;font-size:0.79rem" href="${escapeHtml(url)}" target="_blank" rel="noopener" data-product-id="${escapeHtml(prod.id)}" data-store-id="${escapeHtml(s.id)}" data-price="${c.price}">
                        WhatsApp
                      </a>
                    </div>
                  </div>
                `;
                })
                .join("")}
            </div>
          </div>
        `
            : ""
        }
      </div>
    `;

    $("#shareProductBtn").addEventListener("click", () => {
      copyShareLink(window.location.href, "Enlace del producto copiado 🔗");
    });

    if (!isMine) {
      const input = $("#quickWaInput");
      $$("#quickChipsRow .quick-chip").forEach((chip) => {
        chip.addEventListener("click", () => {
          $$("#quickChipsRow .quick-chip").forEach((c) => c.classList.remove("is-selected"));
          chip.classList.add("is-selected");
          input.value = chip.dataset.msgText;
          input.focus();
        });
      });

      $("#quickWaForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const text = input.value.trim() || quickPrompts[0].text;
        logRecentChat(mainStore, prod, prod.price);
        window.open(buildWhatsAppUrl(mainStore, text), "_blank", "noopener");
        showToast(`Abriendo WhatsApp con ${mainStore.name}`, "success");
      });
    }
  }

  // =========================================================================
  // PÁGINA 5: PUBLICAR Y PERFIL PROPIO (publicar.html)
  // =========================================================================
  function compressImageFile(file, maxSize = 640, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Error leyendo imagen"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => resolve(String(reader.result || ""));
        img.onload = () => {
          let { width, height } = img;
          if (width > maxSize || height > maxSize) {
            if (width >= height) {
              height = Math.round((height * maxSize) / width);
              width = maxSize;
            } else {
              width = Math.round((width * maxSize) / height);
              height = maxSize;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.src = String(reader.result || "");
      };
      reader.readAsDataURL(file);
    });
  }

  function resetProductImageUpload() {
    state.pendingProductImage = "";
    const input = $("#productImageInput");
    if (input) input.value = "";
    if ($("#uploadPlaceholder")) $("#uploadPlaceholder").hidden = false;
    if ($("#uploadPreview")) $("#uploadPreview").hidden = true;
    if ($("#uploadPreviewImg")) $("#uploadPreviewImg").src = "";
  }

  async function handleProductImageFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      showToast("Elige una imagen válida (JPG, PNG o WebP)");
      return;
    }
    try {
      const dataUrl = await compressImageFile(file);
      state.pendingProductImage = dataUrl;
      $("#uploadPreviewImg").src = dataUrl;
      $("#uploadFileName").textContent = file.name;
      $("#uploadPlaceholder").hidden = true;
      $("#uploadPreview").hidden = false;
    } catch {
      showToast("No se pudo cargar la imagen");
    }
  }

  function renderPublishView(forceEdit = false) {
    const catOptions = BASE.categories
      .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`)
      .join("");
    $("#merchantCategorySelect").innerHTML = catOptions;
    $("#publishCategorySelect").innerHTML = catOptions;

    const myStore = getMyStore();

    if (!myStore || forceEdit) {
      const isEdit = Boolean(myStore && forceEdit);
      $("#publishPageTitle").textContent = isEdit
        ? "Editar mi perfil de vendedor"
        : "Paso 1 de 2 · Crea tu perfil de vendedor";
      $("#sellerProfileHelper").textContent = isEdit
        ? "Actualiza los datos de tu perfil de vendedor."
        : "Crea tu perfil una sola vez para publicar únicamente en tu propio espacio.";
      $("#saveSellerBtn").textContent = isEdit ? "Guardar cambios" : "Crear mi perfil y continuar";

      if (myStore) {
        $("#sellerNameInput").value = myStore.name;
        $("#merchantCategorySelect").value = myStore.category;
        $("#sellerWhatsappInput").value = myStore.whatsapp.replace(/^51/, "");
        $("#sellerAddressInput").value = myStore.address;
        $("#sellerDescInput").value = myStore.description;
        const savedType = myStore.sellerType || "Emprendedor";
        $$("#sellerTypeGrid input[name='sellerType']").forEach((r) => {
          r.checked = r.value === savedType;
          r.closest(".seller-type-option").classList.toggle("is-selected", r.checked);
        });
      }

      $("#sellerProfileStep").hidden = false;
      $("#publishProductStep").hidden = true;
    } else {
      $("#publishPageTitle").textContent = "Publicar producto";
      $("#ownerIdentityBar").innerHTML = `
        <div class="owner-identity-info">
          <span class="store-avatar" style="background:${escapeHtml(myStore.color)};width:36px;height:36px;font-size:0.74rem">${escapeHtml(myStore.initials)}</span>
          <div>
            <strong>Publicando como: ${escapeHtml(myStore.name)}</strong>
            <small>${escapeHtml(myStore.sellerType || "Emprendedor")} · WhatsApp +${escapeHtml(myStore.whatsapp)}</small>
          </div>
        </div>
        <button type="button" class="btn-link-inline" id="editProfileInlineBtn">Editar perfil</button>
      `;
      $("#editProfileInlineBtn").addEventListener("click", () => renderPublishView(true));
      $("#publishCategorySelect").value = myStore.category || "supermercados";
      $("#sellerProfileStep").hidden = true;
      $("#publishProductStep").hidden = false;
    }

    renderPublishMyListings();
  }

  function renderPublishMyListings() {
    const myStore = getMyStore();
    const box = $("#publishMyListingsBox");
    const listEl = $("#publishMyListingsList");
    if (!box || !listEl) return;

    if (!myStore) {
      box.hidden = true;
      return;
    }

    const myProducts = state.products.filter((p) => p.storeId === myStore.id);
    if (myProducts.length === 0) {
      box.hidden = true;
      return;
    }

    box.hidden = false;
    listEl.innerHTML = myProducts
      .map(
        (p) => `
      <div class="my-listing-row">
        <a href="producto.html?id=${encodeURIComponent(p.id)}" style="display:flex;align-items:center;gap:10px;min-width:0;flex:1">
          ${
            p.image
              ? `<img src="${escapeHtml(p.image)}" alt="" style="width:42px;height:42px;border-radius:8px;object-fit:cover;border:1px solid var(--border-color)">`
              : `<span style="font-size:1.5rem">${escapeHtml(p.emoji || "🛍️")}</span>`
          }
          <div style="min-width:0">
            <strong style="display:block;font-size:0.86rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(p.name)}</strong>
            <small style="color:var(--text-muted)">${formatPEN(p.price)} · ${escapeHtml(p.unit)}</small>
          </div>
        </a>
        <button type="button" class="btn-remove-img js-delete-own-product" data-product-id="${escapeHtml(p.id)}">Eliminar</button>
      </div>
    `
      )
      .join("");
  }

  function initPublishPage() {
    const forceEdit = getParam("edit") === "1";
    renderPublishView(forceEdit);

    const imageInput = $("#productImageInput");
    const uploadZone = $("#imageUploadZone");
    const removeImgBtn = $("#removeUploadImgBtn");

    imageInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleProductImageFile(file);
    });

    uploadZone.addEventListener("dragover", (e) => {
      e.preventDefault();
      uploadZone.classList.add("is-dragover");
    });

    uploadZone.addEventListener("dragleave", () => {
      uploadZone.classList.remove("is-dragover");
    });

    uploadZone.addEventListener("drop", (e) => {
      e.preventDefault();
      uploadZone.classList.remove("is-dragover");
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleProductImageFile(file);
    });

    removeImgBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      resetProductImageUpload();
    });

    $("#sellerTypeGrid")?.addEventListener("change", (e) => {
      if (e.target.name === "sellerType") {
        $$("#sellerTypeGrid .seller-type-option").forEach((lbl) => {
          lbl.classList.toggle("is-selected", lbl.querySelector("input").checked);
        });
      }
    });

    $("#registerStoreForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const name = String(fd.get("name") || "").trim();
      const sellerType = String(fd.get("sellerType") || "Emprendedor");
      const category = String(fd.get("category") || "supermercados");
      const rawWa = String(fd.get("whatsapp") || "").replace(/\D/g, "");
      const whatsapp = rawWa.startsWith("51") ? rawWa : `51${rawWa}`;
      const address = String(fd.get("address") || "").trim() || "Entregas coordinadas";
      const description =
        String(fd.get("description") || "").trim() ||
        (sellerType === "Emprendedor"
          ? "Emprendimiento local con atención directa por WhatsApp."
          : "Tienda local con atención directa por WhatsApp.");

      const initials = name
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || "")
        .join("");

      const existing = getMyStore();
      if (existing) {
        existing.name = name;
        existing.sellerType = sellerType;
        existing.initials = initials || "IP";
        existing.category = category;
        existing.whatsapp = whatsapp;
        existing.address = address;
        existing.description = description;
        saveState();
        updateAccountHeader();
        showToast("Perfil actualizado", "success");
        renderPublishView(false);
        return;
      }

      const palette = ["#1751C5", "#0F766E", "#7C3AED", "#D97706", "#0284C7", "#BE123C"];
      const newStore = {
        id: "my-store-" + Date.now(),
        name,
        sellerType,
        initials: initials || "IP",
        color: palette[state.stores.length % palette.length],
        category,
        district: "Trujillo",
        address,
        rating: 5.0,
        reviews: 1,
        whatsapp,
        schedule: "Previa coordinación",
        verified: false,
        featured: true,
        description
      };

      state.stores.unshift(newStore);
      state.myStoreId = newStore.id;
      saveState();
      updateAccountHeader();
      showToast(`Perfil "${newStore.name}" creado`, "success");
      renderPublishView(false);
    });

    $("#publishProductForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const myStore = getMyStore();
      if (!myStore) {
        renderPublishView(false);
        return;
      }

      const fd = new FormData(e.target);
      const name = String(fd.get("name") || "").trim();
      const unit = String(fd.get("unit") || "").trim();
      const price = Number(fd.get("price"));
      const category = String(fd.get("category") || myStore.category || "supermercados");
      const description = String(fd.get("description") || "").trim();

      const catEmoji = {
        supermercados: "🛒",
        moda: "👕",
        tecnologia: "📱",
        hogar: "🏠",
        belleza: "🧴",
        deportes: "⚽",
        juguetes: "🎁",
        restaurantes: "🍽️",
        mas: "✨"
      };

      const newProduct = {
        id: "prod-" + Date.now(),
        name,
        unit,
        price,
        oldPrice: null,
        isOffer: false,
        featured: true,
        category,
        storeId: myStore.id,
        image: state.pendingProductImage || "",
        emoji: catEmoji[category] || "🛍️",
        description: description || `Publicado por ${myStore.name} en Trujillo.`,
        comparisons: [{ storeId: myStore.id, price, note: "Publicado hoy" }]
      };

      state.products.unshift(newProduct);
      saveState();
      e.target.reset();
      resetProductImageUpload();
      window.location.href = `producto.html?id=${encodeURIComponent(newProduct.id)}`;
    });
  }

  // =========================================================================
  // MODALES COMUNES (UBICACIÓN, CUENTA) Y BUSCADOR GLOBAL
  // =========================================================================
  function renderLocationModal() {
    const allOption = `
      <button type="button" class="district-option-btn ${state.selectedDistrictId === "all" ? "is-active" : ""}" data-pick-district="all">
        <div>
          <strong style="display:block">Todo Trujillo</strong>
          <small style="color:var(--text-muted)">Ver todos los distritos</small>
        </div>
        <span style="font-weight:800;color:var(--blue-600)">${state.selectedDistrictId === "all" ? "✓" : "›"}</span>
      </button>
    `;

    $("#districtModalList").innerHTML =
      allOption +
      BASE.districts
        .map((d) => {
          const count = state.stores.filter((s) => s.district === d.name).length;
          return `
        <button type="button" class="district-option-btn ${d.id === state.selectedDistrictId ? "is-active" : ""}" data-pick-district="${escapeHtml(d.id)}">
          <div>
            <strong style="display:block">${escapeHtml(d.name)}</strong>
            <small style="color:var(--text-muted)">${count > 0 ? `${count} vendedor(es)` : "Sin publicaciones aún"}</small>
          </div>
          <span style="font-weight:800;color:var(--blue-600)">${d.id === state.selectedDistrictId ? "✓" : "›"}</span>
        </button>
      `;
        })
        .join("");
  }

  function openAccountModal() {
    const body = $("#accountModalBody");
    const myStore = getMyStore();
    const myProducts = myStore ? state.products.filter((p) => p.storeId === myStore.id) : [];

    const chatsHtml =
      state.recentChats.length === 0
        ? `<p style="color:var(--text-muted);font-size:0.83rem;margin:0">Aún no has iniciado chats por WhatsApp.</p>`
        : state.recentChats
            .slice(0, 4)
            .map(
              (c) => `
          <div class="my-listing-row" style="margin-bottom:6px">
            <div>
              <strong style="display:block;font-size:0.83rem">${escapeHtml(c.storeName)} · ${escapeHtml(c.productName)}</strong>
              <small style="color:var(--text-muted)">${escapeHtml(c.date)}${c.price ? ` · ${formatPEN(c.price)}` : ""}</small>
            </div>
          </div>
        `
            )
            .join("");

    if (myStore) {
      const myProductsHtml =
        myProducts.length === 0
          ? `<p style="color:var(--text-muted);font-size:0.83rem;margin:0 0 12px">Aún no tienes publicaciones.</p>`
          : myProducts
              .map(
                (p) => `
            <div class="my-listing-row">
              <a href="producto.html?id=${encodeURIComponent(p.id)}" style="display:flex;align-items:center;gap:10px;min-width:0;flex:1">
                ${
                  p.image
                    ? `<img src="${escapeHtml(p.image)}" alt="" style="width:40px;height:40px;border-radius:8px;object-fit:cover;border:1px solid var(--border-color)">`
                    : `<span style="font-size:1.4rem">${escapeHtml(p.emoji || "🛍️")}</span>`
                }
                <div style="min-width:0">
                  <strong style="display:block;font-size:0.84rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(p.name)}</strong>
                  <small style="color:var(--text-muted)">${formatPEN(p.price)}</small>
                </div>
              </a>
              <button type="button" class="btn-remove-img js-delete-own-product" data-product-id="${escapeHtml(p.id)}">Eliminar</button>
            </div>
          `
              )
              .join("");

      body.innerHTML = `
        <div class="owner-identity-bar">
          <div class="owner-identity-info">
            <span class="store-avatar" style="background:${escapeHtml(myStore.color)};width:40px;height:40px;font-size:0.8rem">${escapeHtml(myStore.initials)}</span>
            <div>
              <strong>${escapeHtml(myStore.name)}</strong>
              <small>📍 ${escapeHtml(myStore.district)}</small>
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <a href="tienda.html?id=${encodeURIComponent(myStore.id)}" class="btn-link-inline">Mi perfil</a>
            <a href="publicar.html?edit=1" class="btn-link-inline">Editar</a>
            <button type="button" class="btn-link-inline" id="accountLogoutBtn" style="color:#B91C1C">Salir</button>
          </div>
        </div>

        <h4 style="margin:0 0 8px;font-size:0.9rem">Mis publicaciones (${myProducts.length})</h4>
        <div style="margin-bottom:16px">${myProductsHtml}</div>

        <h4 style="margin:0 0 8px;font-size:0.9rem">💬 Últimos chats</h4>
        ${chatsHtml}
      `;

      $("#accountLogoutBtn").addEventListener("click", () => {
        state.myStoreId = null;
        saveState();
        updateAccountHeader();
        closeAllModals();
        showToast("Sesión cerrada");
        if (PAGE === "publish") renderPublishView(false);
        else if (PAGE === "home") renderHomePage();
        else if (PAGE === "products") renderProductsCatalog();
      });
    } else {
      body.innerHTML = `
        <p class="modal-helper">Crea tu perfil de vendedor para publicar y administrar tus productos.</p>
        <a href="publicar.html" class="btn-primary btn-full" style="margin-bottom:18px">Crear mi perfil de vendedor</a>
        <h4 style="margin:0 0 8px;font-size:0.9rem">💬 Últimos chats</h4>
        ${chatsHtml}
      `;
    }

    openModal("accountModal");
  }

  function renderSearchSuggestions(query) {
    const box = $("#searchSuggestions");
    if (!box) return;
    const q = query.trim().toLowerCase();
    if (!q) {
      box.hidden = true;
      return;
    }

    const matchedProducts = state.products
      .filter((p) => p.name.toLowerCase().includes(q) || (p.unit || "").toLowerCase().includes(q))
      .slice(0, 4);

    const matchedStores = state.stores
      .filter((s) => s.name.toLowerCase().includes(q) || s.district.toLowerCase().includes(q))
      .slice(0, 3);

    if (matchedProducts.length === 0 && matchedStores.length === 0) {
      box.innerHTML = `<div style="padding:12px 14px;font-size:0.84rem;color:var(--text-muted)">Pulsa Enter para buscar "${escapeHtml(query)}"</div>`;
      box.hidden = false;
      return;
    }

    let html = "";
    if (matchedProducts.length > 0) {
      html += `<div class="suggestion-group-title">Publicaciones</div>`;
      html += matchedProducts
        .map((p) => {
          const store = getStoreById(p.storeId) || state.stores[0];
          return `
          <a href="producto.html?id=${encodeURIComponent(p.id)}" class="suggestion-item">
            <span class="suggestion-main">
              ${
                p.image
                  ? `<img src="${escapeHtml(p.image)}" alt="" class="suggestion-thumb" onerror="this.style.display='none'">`
                  : `<span style="font-size:1.15rem">${escapeHtml(p.emoji || "🛍️")}</span>`
              }
              <span>
                <span class="suggestion-name">${escapeHtml(p.name)}</span>
                <span class="suggestion-meta">${escapeHtml(store.name)} · ${escapeHtml(store.district)}</span>
              </span>
            </span>
            <span class="suggestion-price">${formatPEN(p.price)}</span>
          </a>
        `;
        })
        .join("");
    }

    if (matchedStores.length > 0) {
      html += `<div class="suggestion-group-title">Vendedores</div>`;
      html += matchedStores
        .map(
          (s) => `
        <a href="tienda.html?id=${encodeURIComponent(s.id)}" class="suggestion-item">
          <span class="suggestion-main">
            <span class="store-avatar" style="background:${escapeHtml(s.color)};width:28px;height:28px;font-size:0.68rem">${escapeHtml(s.initials)}</span>
            <span>
              <span class="suggestion-name">${escapeHtml(s.name)}</span>
              <span class="suggestion-meta">📍 ${escapeHtml(s.district)}</span>
            </span>
          </span>
          <span class="suggestion-price">Ver ›</span>
        </a>
      `
        )
        .join("");
    }

    box.innerHTML = html;
    box.hidden = false;
  }

  function bindGlobalEvents() {
    document.addEventListener("click", (e) => {
      const waTrack = e.target.closest(".js-track-wa");
      if (waTrack) {
        const prod = getProductById(waTrack.dataset.productId);
        const store = getStoreById(waTrack.dataset.storeId);
        if (store) logRecentChat(store, prod, Number(waTrack.dataset.price));
        return;
      }

      const delOwn = e.target.closest(".js-delete-own-product");
      if (delOwn) {
        deleteOwnProduct(delOwn.dataset.productId);
        return;
      }

      if (e.target.closest("[data-close-modal]")) {
        closeAllModals();
        return;
      }

      const pickDistrict = e.target.closest("[data-pick-district]");
      if (pickDistrict) {
        state.selectedDistrictId = pickDistrict.dataset.pickDistrict;
        const d = getDistrictById(state.selectedDistrictId);
        $("#currentDistrictLabel").textContent = d.shortName;
        saveState();
        closeAllModals();
        if (PAGE === "home") {
          renderHomePage();
          showToast(`Mostrando: ${d.name}`, "success");
        } else if (PAGE === "products") {
          renderProductsCatalog();
          showToast(`Mostrando: ${d.name}`, "success");
        } else {
          window.location.href = "productos.html";
        }
        return;
      }

      if (!e.target.closest("#searchWrapper")) {
        const box = $("#searchSuggestions");
        if (box) box.hidden = true;
      }
    });

    $("#openLocationBtn")?.addEventListener("click", () => {
      renderLocationModal();
      openModal("locationModal");
    });

    $("#openAccountBtn")?.addEventListener("click", openAccountModal);
    $("#openSafetyModalBtn")?.addEventListener("click", () => openModal("safetyModal"));
    $("#openContactModalBtn")?.addEventListener("click", () => openModal("contactModal"));
    $("#globalBackdrop")?.addEventListener("click", closeAllModals);

    const searchInput = $("#searchInput");
    const searchClear = $("#searchClear");

    searchInput?.addEventListener("input", () => {
      const val = searchInput.value;
      searchClear.hidden = val.length === 0;
      renderSearchSuggestions(val);
      if (PAGE === "products" && val.trim() === "" && state.searchQuery !== "") {
        state.searchQuery = "";
        renderProductsCatalog();
      }
    });

    searchClear?.addEventListener("click", () => {
      searchInput.value = "";
      searchClear.hidden = true;
      $("#searchSuggestions").hidden = true;
      if (PAGE === "products") {
        state.searchQuery = "";
        renderProductsCatalog();
      }
    });

    $("#searchForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = searchInput.value.trim();
      $("#searchSuggestions").hidden = true;
      if (PAGE === "products") {
        state.searchQuery = q;
        renderProductsCatalog();
      } else {
        window.location.href = q ? `productos.html?q=${encodeURIComponent(q)}` : "productos.html";
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllModals();
    });

    window.addEventListener(
      "scroll",
      () => {
        const header = $("#siteHeader");
        if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
      },
      { passive: true }
    );
  }

  // =========================================================================
  // ARRANQUE POR PÁGINA
  // =========================================================================
  function init() {
    loadState();
    mountSharedChrome();
    bindGlobalEvents();

    if (PAGE === "home") initHomePage();
    else if (PAGE === "products") initProductsPage();
    else if (PAGE === "stores") initStoresPage();
    else if (PAGE === "store") renderStorePage();
    else if (PAGE === "product") renderProductPage();
    else if (PAGE === "publish") initPublishPage();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
