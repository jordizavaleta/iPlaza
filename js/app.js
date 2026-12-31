/* ==========================================================================
   iPlaza — Encuentra lo que buscas.
   Sitio Web Multipágina Minimalista · Conectado a Supabase (Auth, DB y Storage)
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "iplaza_trujillo_prefs_v6";
  const ADMIN_WHATSAPP = "51926292514"; // WhatsApp de administración y reportes iPlaza
  const ADMIN_EMAIL = "contacto@iplaza.pe";
  const STORAGE_BUCKET = "product-images";
  const LEGAL_VERSION = "v1.0";
  const MAX_PRODUCTS_PER_SELLER = 10;
  const SHOW_DEMO_DATA = false; // Solo datos reales de Supabase (sin datos de prueba)
  const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
  const MAX_RAW_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB antes de comprimir
  const MAX_UPLOAD_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB máximo al subir a Supabase Storage
  const DEMAND_COOLDOWN_MS = 30 * 1000; // 30s entre solicitudes desde el mismo navegador
  const BASE = window.IPLAZA_DATA;
  const PAGE = document.body.dataset.page || "home";
  const DB = window.db || null;

  const WA_ICON_SVG = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 00-8.66 15l-1.2 4.38 4.5-1.18A10 10 0 1012 2zm5.16 14.12c-.22.62-1.28 1.18-1.78 1.24-.46.06-1.05.08-1.7-.12-.39-.12-.9-.29-1.55-.57-2.73-1.18-4.51-3.95-4.65-4.13-.14-.18-1.11-1.48-1.11-2.82s.7-2 .95-2.27c.25-.27.55-.34.73-.34h.52c.17 0 .4-.06.62.47.22.54.76 1.86.83 2 .07.14.11.3.02.48-.09.18-.14.3-.27.46-.14.16-.29.35-.41.47-.14.14-.28.29-.12.56.16.27.71 1.17 1.52 1.9 1.05.93 1.93 1.22 2.2 1.36.27.14.43.11.59-.07.16-.18.68-.79.86-1.06.18-.27.36-.23.61-.14.25.09 1.59.75 1.86.89.27.14.45.2.52.32.07.11.07.66-.15 1.28z"/></svg>`;
  const AVATAR_PALETTE = ["#1751C5", "#0F766E", "#7C3AED", "#D97706", "#0284C7", "#BE123C", "#2563EB", "#DB2777"];
  const CAT_EMOJI = {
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

  const state = {
    selectedCategory: "all",
    quickFilter: "all",
    sortBy: "featured",
    searchQuery: "",
    stores: SHOW_DEMO_DATA ? [...BASE.stores] : [],
    products: SHOW_DEMO_DATA ? [...BASE.products] : [],
    myAllProducts: [],
    pendingAdminProducts: [],
    isAdmin: false,
    adminViewMode: "admin", // "admin" | "publish"
    authUser: null,
    myStoreId: null,
    recentChats: [],
    pendingProductImage: "",
    pendingProductBlob: null,
    editingProductId: null,
    editingExistingImageUrl: "",
    pendingDeleteId: null,
    supabaseReady: false,
    authBanner: null, // { type: 'error'|'success'|'info', text: '' }
    passwordRecoveryMode: false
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

  function getInitials(name) {
    return (
      String(name || "IP")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => (w[0] ? w[0].toUpperCase() : ""))
        .join("") || "IP"
    );
  }

  function pickColor(seed) {
    let hash = 0;
    const str = String(seed || "iplaza");
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
    }
    return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
  }

  function getStoreById(id) {
    return state.stores.find((s) => String(s.id) === String(id)) || null;
  }

  function getMyStore() {
    if (!state.myStoreId) return null;
    return state.stores.find((s) => String(s.id) === String(state.myStoreId)) || null;
  }

  function getProductById(id) {
    const sid = String(id);
    return (
      state.products.find((p) => String(p.id) === sid) ||
      state.myAllProducts.find((p) => String(p.id) === sid) ||
      state.pendingAdminProducts.find((p) => String(p.id) === sid) ||
      null
    );
  }

  function formatRelativeDate(isoStr) {
    if (!isoStr) return "";
    const date = new Date(isoStr);
    if (Number.isNaN(date.getTime())) return "";
    const diffMs = Date.now() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return "Publicado hace un momento";
    if (diffMin < 60) return `Publicado hace ${diffMin} min`;
    const diffHrs = Math.floor(diffMin / 60);
    if (diffHrs < 24) return diffHrs === 1 ? "Publicado hace 1 hora" : `Publicado hace ${diffHrs} horas`;
    const diffDays = Math.floor(diffHrs / 24);
    if (diffDays === 1) return "Publicado ayer";
    if (diffDays < 30) return `Publicado hace ${diffDays} días`;
    return "Publicado el " + date.toLocaleDateString("es-PE", { day: "numeric", month: "short" });
  }

  function renderStatusBadge(status) {
    const s = status || "approved";
    if (s === "pending") return `<span class="status-pill is-pending">🟡 En revisión</span>`;
    if (s === "rejected") return `<span class="status-pill is-rejected">🔴 Rechazado</span>`;
    return `<span class="status-pill is-approved">🟢 Publicado</span>`;
  }

  function getCategoryById(id) {
    return BASE.categories.find((c) => c.id === id) || null;
  }

  function loadLocalPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      state.recentChats = Array.isArray(saved.recentChats) ? saved.recentChats : [];
    } catch (err) {
      console.warn("No se pudieron cargar preferencias locales:", err);
    }
  }

  function saveLocalPrefs() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          recentChats: state.recentChats
        })
      );
    } catch (err) {
      console.warn("No se pudieron guardar preferencias locales:", err);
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
    }, 3000);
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
  // MAPEO Y SINCRONIZACIÓN CON SUPABASE
  // =========================================================================
  function mapRemoteSeller(row) {
    const name = row.name || "Vendedor local";
    return {
      id: String(row.id),
      userId: row.user_id || null,
      name,
      sellerType: row.seller_type || "Emprendedor",
      initials: getInitials(name),
      color: pickColor(row.id || name),
      category: row.category || "mas",
      district: "Trujillo",
      address: row.address || "Entregas coordinadas",
      rating: Number(row.rating || 5.0),
      reviews: Number(row.reviews || 1),
      whatsapp: String(row.whatsapp || "").replace(/\D/g, ""),
      schedule: row.schedule || "Previa coordinación",
      verified: Boolean(row.verified),
      featured: true,
      description: row.description || "Vendedor local en iPlaza.",
      isRemote: true
    };
  }

  function mapRemoteProduct(row) {
    const price = Number(row.price || 0);
    const oldPrice = row.old_price ? Number(row.old_price) : null;
    const category = row.category || "mas";
    const storeId = String(row.seller_id || row.store_id || "");
    return {
      id: String(row.id),
      name: row.name || "Producto",
      unit: row.unit || "",
      price,
      oldPrice: oldPrice && oldPrice > price ? oldPrice : null,
      isOffer: Boolean(oldPrice && oldPrice > price),
      featured: true,
      category,
      storeId,
      image: row.image_url || "",
      emoji: CAT_EMOJI[category] || "🛍️",
      description: row.description || "Publicación local en iPlaza.",
      status: row.status || "approved",
      createdAt: row.created_at || null,
      comparisons: [{ storeId, price, note: "Publicado en iPlaza" }],
      isRemote: true
    };
  }

  function enrichPriceComparisons(products) {
    const byName = new Map();
    products.forEach((p) => {
      const norm = String(p.name || "").trim().toLowerCase();
      if (!norm) return;
      if (!byName.has(norm)) byName.set(norm, []);
      byName.get(norm).push(p);
    });

    products.forEach((p) => {
      const norm = String(p.name || "").trim().toLowerCase();
      const matches = byName.get(norm) || [];
      if (matches.length > 1) {
        const seen = new Set();
        const combined = [];
        matches.forEach((m) => {
          if (!seen.has(m.storeId)) {
            seen.add(m.storeId);
            combined.push({ storeId: m.storeId, price: m.price, note: "Disponible hoy" });
          }
        });
        if (combined.length > 1) {
          p.comparisons = combined;
        }
      }
    });
  }

  async function syncFromSupabase() {
    if (!DB) {
      state.stores = SHOW_DEMO_DATA ? [...BASE.stores] : [];
      state.products = SHOW_DEMO_DATA ? [...BASE.products] : [];
      state.myAllProducts = [];
      state.pendingAdminProducts = [];
      state.isAdmin = false;
      return;
    }

    try {
      // 1) Sesión actual del usuario
      const { data: authData } = await DB.auth.getUser();
      state.authUser = authData?.user || null;

      // 2) Leer vendedores, productos y rol admin en paralelo
      const queries = [
        DB.from("sellers").select("*").order("created_at", { ascending: false }),
        DB.from("products").select("*").order("created_at", { ascending: false })
      ];
      if (state.authUser) {
        queries.push(
          DB.from("admin_users").select("user_id").eq("user_id", state.authUser.id).maybeSingle()
        );
      }

      const [sellersRes, productsRes, adminRes] = await Promise.all(queries);

      let remoteSellers = [];
      let remoteProducts = [];

      if (sellersRes.error) {
        console.warn("Supabase sellers:", sellersRes.error.message);
      } else if (Array.isArray(sellersRes.data)) {
        remoteSellers = sellersRes.data.map(mapRemoteSeller);
        state.supabaseReady = true;
      }

      if (productsRes.error) {
        console.warn("Supabase products:", productsRes.error.message);
      } else if (Array.isArray(productsRes.data)) {
        remoteProducts = productsRes.data.map(mapRemoteProduct);
        state.supabaseReady = true;
      }

      state.isAdmin = Boolean(state.authUser && adminRes && !adminRes.error && adminRes.data);

      // Identificar el perfil propio del usuario autenticado
      if (state.authUser) {
        const mine = remoteSellers.find((s) => s.userId === state.authUser.id);
        state.myStoreId = mine ? mine.id : null;
      } else {
        state.myStoreId = null;
      }

      // Solo productos aprobados aparecen en el catálogo público
      const approvedRemoteProducts = remoteProducts.filter((p) => p.status === "approved");
      state.myAllProducts = state.myStoreId
        ? remoteProducts.filter((p) => String(p.storeId) === String(state.myStoreId))
        : [];
      state.pendingAdminProducts = state.isAdmin
        ? remoteProducts.filter((p) => p.status === "pending")
        : [];

      // Combinar registros reales de Supabase primero + catálogo base de muestra (si SHOW_DEMO_DATA está activo)
      state.stores = SHOW_DEMO_DATA ? [...remoteSellers, ...BASE.stores] : [...remoteSellers];
      state.products = SHOW_DEMO_DATA
        ? [...approvedRemoteProducts, ...BASE.products]
        : [...approvedRemoteProducts];
      enrichPriceComparisons(state.products);
    } catch (err) {
      console.warn("Error conectando con Supabase, usando catálogo base:", err);
      state.stores = SHOW_DEMO_DATA ? [...BASE.stores] : [];
      state.products = SHOW_DEMO_DATA ? [...BASE.products] : [];
      state.myAllProducts = [];
      state.pendingAdminProducts = [];
      state.isAdmin = false;
    }
  }

  // =========================================================================
  // WHATSAPP Y MÉTRICAS REALES DE CLICS
  // =========================================================================
  function buildWhatsAppUrl(store, text) {
    return `https://wa.me/${store.whatsapp}?text=${encodeURIComponent(text)}`;
  }

  function buildDefaultProductMessage(prod, store, price) {
    return `Hola ${store.name}, vi "${prod.name}" (${formatPEN(price)}) en iPlaza. ¿Sigue disponible?`;
  }

  function trackWhatsAppClickInSupabase(store, prod, price) {
    if (!DB || !store) return;
    const sellerIdNum = /^\d+$/.test(String(store.id)) ? Number(store.id) : null;
    const productIdNum = prod && /^\d+$/.test(String(prod.id)) ? Number(prod.id) : null;
    if (!sellerIdNum && !productIdNum) return; // Ignorar datos de muestra no numéricos
    DB.from("whatsapp_clicks")
      .insert({
        seller_id: sellerIdNum,
        product_id: productIdNum,
        price: Number.isFinite(Number(price)) ? Number(price) : null
      })
      .then(({ error }) => {
        if (error) console.debug("whatsapp_clicks:", error.message);
      })
      .catch(() => {});
  }

  async function recordLegalConsent({
    userId = null,
    email = null,
    source = "registro_cuenta",
    termsAccepted = false,
    privacyAccepted = false,
    marketingAccepted = false
  }) {
    if (!DB) return;
    try {
      const { error } = await DB.from("legal_consents").insert({
        user_id: userId,
        email: email ? String(email).trim().toLowerCase().slice(0, 255) : null,
        source,
        terms_accepted: Boolean(termsAccepted),
        terms_version: LEGAL_VERSION,
        privacy_accepted: Boolean(privacyAccepted),
        privacy_version: LEGAL_VERSION,
        marketing_accepted: Boolean(marketingAccepted),
        user_agent: String(navigator.userAgent || "").slice(0, 250)
      });
      if (error) console.debug("legal_consents:", error.message);
    } catch (err) {
      console.debug("legal_consents:", err);
    }
  }

  function logRecentChat(store, prod, price) {
    state.recentChats.unshift({
      date: new Date().toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short" }),
      storeName: store.name,
      productName: prod ? prod.name : "Consulta general",
      price: price ?? null
    });
    state.recentChats = state.recentChats.slice(0, 10);
    saveLocalPrefs();
    trackWhatsAppClickInSupabase(store, prod, price);
  }

  // =========================================================================
  // LAYOUT COMPARTIDO (HEADER, FOOTER, MÓVIL Y MODALES COMUNES)
  // =========================================================================
  function mountSharedChrome() {
    const headerMount = $("#siteHeaderMount");
    const footerMount = $("#siteFooterMount");

    if (headerMount) {
      headerMount.outerHTML = `
        <header class="site-header" id="siteHeader">
          <div class="container header-inner">
            <button type="button" class="auth-header-back-btn" id="authOnlyBackBtn" aria-label="Volver atrás" title="Volver atrás">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <path d="M19 12H5M12 19l-7-7 7-7" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>

            <a href="index.html" class="brand" aria-label="iPlaza Inicio">
              <div class="brand-icon" aria-hidden="true">
                <svg viewBox="0 0 48 48" fill="none">
                  <defs>
                    <clipPath id="iplazaBagPeruClip">
                      <path d="M11.5 18H36.5L38.8 38.2C39 40.3 37.35 42 35.25 42H12.75C10.65 42 9 40.3 9.2 38.2L11.5 18Z"/>
                    </clipPath>
                  </defs>
                  <rect width="48" height="48" rx="12" fill="#FFFFFF"/>
                  <path d="M16.5 18V14.5C16.5 10.36 19.86 7 24 7C28.14 7 31.5 10.36 31.5 14.5V18" stroke="#1877F2" stroke-width="3.2" stroke-linecap="round"/>
                  <g clip-path="url(#iplazaBagPeruClip)">
                    <rect x="8.5" y="17.5" width="10.7" height="25" fill="#D91023"/>
                    <rect x="19.2" y="17.5" width="9.6" height="25" fill="#FFFFFF"/>
                    <rect x="28.8" y="17.5" width="10.7" height="25" fill="#D91023"/>
                  </g>
                  <path d="M11.5 18H36.5L38.8 38.2C39 40.3 37.35 42 35.25 42H12.75C10.65 42 9 40.3 9.2 38.2L11.5 18Z" fill="none" stroke="#1877F2" stroke-width="2.5" stroke-linejoin="round"/>
                  <path d="M18.5 27.5C20.4 30.5 27.6 30.5 29.5 27.5" stroke="#1877F2" stroke-width="2.7" stroke-linecap="round"/>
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
              <a href="terminos.html" class="footer-util-btn">Términos y condiciones</a>
              <a href="privacidad.html" class="footer-util-btn">Política de privacidad</a>
              <a href="cookies.html" class="footer-util-btn">Cookies</a>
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

        <div class="modal" id="confirmDeleteModal" role="dialog" aria-modal="true" hidden>
          <div class="modal-dialog modal-sm">
            <div class="modal-header">
              <h3>Eliminar publicación</h3>
              <button type="button" class="icon-close-btn" data-close-modal aria-label="Cerrar">&times;</button>
            </div>
            <div class="modal-body">
              <p class="modal-helper" id="confirmDeleteMessage">¿Seguro que deseas eliminar esta publicación?</p>
              <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:14px">
                <button type="button" class="btn-secondary" data-close-modal>Cancelar</button>
                <button type="button" class="btn-danger" id="confirmDeleteActionBtn">Sí, eliminar</button>
              </div>
            </div>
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
    } else if (state.authUser) {
      const initials = getInitials(state.authUser.email || "U");
      avatar.textContent = initials;
      avatar.style.background = "#1751C5";
      avatar.style.color = "#FFFFFF";
      avatar.style.borderColor = "#1751C5";
      if (btn) btn.title = `${state.authUser.email} · Mi cuenta`;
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

  function getAuthRedirectUrl() {
    try {
      return new URL("publicar.html", window.location.href).href;
    } catch {
      return window.location.origin + "/publicar.html";
    }
  }

  function inspectAuthUrlHash() {
    const rawHash = window.location.hash || "";
    if (!rawHash || rawHash.length < 2) return;
    const params = new URLSearchParams(rawHash.slice(1));
    const errorCode = params.get("error_code");
    const errorDesc = params.get("error_description");
    const type = params.get("type");
    const hasAccessToken = Boolean(params.get("access_token"));

    if (errorCode || errorDesc) {
      if (errorCode === "otp_expired") {
        state.authBanner = {
          type: "error",
          text: "El enlace de confirmación venció o ya fue usado. Ingresa tu correo abajo para reenviar uno nuevo o inicia sesión si ya confirmaste."
        };
      } else {
        state.authBanner = {
          type: "error",
          text: "El enlace de verificación no es válido. Solicita uno nuevo o inicia sesión."
        };
      }
      window.history.replaceState({}, document.title, window.location.pathname + window.location.search);
    } else if (type === "recovery") {
      state.passwordRecoveryMode = true;
      state.authBanner = {
        type: "info",
        text: "Elige una nueva contraseña para tu cuenta de iPlaza."
      };
    } else if (hasAccessToken && (type === "signup" || type === "email")) {
      state.authBanner = {
        type: "success",
        text: "¡Correo confirmado con éxito! Ya puedes continuar en iPlaza."
      };
    }
  }

  // =========================================================================
  // COMPONENTES REUTILIZABLES (AUTH FORM Y TARJETAS)
  // =========================================================================
  const EYE_OPEN_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>`;
  const EYE_CLOSED_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.94 10.94 0 0112 19c-7 0-11-7-11-7a21.8 21.8 0 015.06-5.94M9.9 4.24A10.9 10.9 0 0112 5c7 0 11 7 11 7a21.8 21.8 0 01-2.67 3.88M1 1l22 22" stroke-linecap="round"/><path d="M14.12 14.12a3 3 0 01-4.24-4.24"/></svg>`;

  function wirePasswordToggles(root) {
    $$(".btn-toggle-pass", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        const input = btn.parentElement.querySelector("input");
        if (!input) return;
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.innerHTML = show ? EYE_CLOSED_SVG : EYE_OPEN_SVG;
        btn.setAttribute("aria-label", show ? "Ocultar contraseña" : "Ver contraseña");
      });
    });
  }

  function renderPasswordInputHTML(name, labelText, placeholder, autocomplete, extraLabelRight = "") {
    return `
      <label>
        <span class="auth-row-between">
          <span>${labelText}</span>
          ${extraLabelRight}
        </span>
        <span class="password-field-wrap">
          <input type="password" name="${escapeHtml(name)}" required minlength="6" placeholder="${escapeHtml(placeholder)}" autocomplete="${escapeHtml(autocomplete)}" />
          <button type="button" class="btn-toggle-pass" aria-label="Ver contraseña" title="Mostrar u ocultar contraseña">
            ${EYE_OPEN_SVG}
          </button>
        </span>
      </label>
    `;
  }

  function renderAuthWidget(containerEl, onSuccess) {
    let mode = state.passwordRecoveryMode ? "update-password" : "login"; // login | signup | forgot | update-password
    let lastSignupEmail = "";

    function draw() {
      const bannerHtml = state.authBanner
        ? `<div class="auth-feedback is-${escapeHtml(state.authBanner.type)}" style="margin-bottom:12px">${escapeHtml(state.authBanner.text)}</div>`
        : "";

      if (mode === "update-password") {
        containerEl.innerHTML = `
          ${bannerHtml}
          <p class="modal-helper">Ingresa y confirma tu nueva contraseña (mínimo 6 caracteres).</p>
          <form class="stack-form" id="updatePasswordForm">
            ${renderPasswordInputHTML("password", "Nueva contraseña *", "Mínimo 6 caracteres", "new-password")}
            ${renderPasswordInputHTML("confirmPassword", "Confirmar nueva contraseña *", "Repite tu nueva contraseña", "new-password")}
            <div id="authFormFeedback" class="auth-feedback is-error" hidden></div>
            <button type="submit" class="btn-primary btn-full" id="authSubmitBtn">Guardar nueva contraseña</button>
          </form>
        `;
        wirePasswordToggles(containerEl);
        const form = $("#updatePasswordForm", containerEl);
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          const password = String(fd.get("password") || "");
          const confirm = String(fd.get("confirmPassword") || "");
          const fb = $("#authFormFeedback", containerEl);
          const btn = $("#authSubmitBtn", containerEl);
          fb.hidden = true;

          if (password !== confirm) {
            fb.className = "auth-feedback is-error";
            fb.textContent = "Las contraseñas no coinciden.";
            fb.hidden = false;
            return;
          }

          btn.disabled = true;
          btn.textContent = "Guardando...";
          const { error } = await DB.auth.updateUser({ password });
          if (error) {
            fb.className = "auth-feedback is-error";
            fb.textContent = translateAuthError(error.message);
            fb.hidden = false;
            btn.disabled = false;
            btn.textContent = "Guardar nueva contraseña";
            return;
          }

          state.passwordRecoveryMode = false;
          state.authBanner = null;
          window.history.replaceState({}, document.title, window.location.pathname + window.location.search);
          await syncFromSupabase();
          updateAccountHeader();
          showToast("¡Contraseña actualizada!", "success");
          if (typeof onSuccess === "function") onSuccess();
        });
        return;
      }

      if (mode === "forgot") {
        containerEl.innerHTML = `
          ${bannerHtml}
          <p class="modal-helper">Escribe tu correo registrado y te enviaremos un enlace para crear una nueva contraseña.</p>
          <form class="stack-form" id="forgotPasswordForm">
            <label>Correo electrónico *
              <input type="email" name="email" required placeholder="tu@correo.com" autocomplete="email" />
            </label>
            <div id="authFormFeedback" class="auth-feedback is-error" hidden></div>
            <button type="submit" class="btn-primary btn-full" id="authSubmitBtn">Enviar enlace de recuperación</button>
            <button type="button" class="btn-secondary btn-full" id="backToLoginBtn">← Volver a iniciar sesión</button>
          </form>
        `;

        $("#backToLoginBtn", containerEl).addEventListener("click", () => {
          mode = "login";
          draw();
        });

        const form = $("#forgotPasswordForm", containerEl);
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          const email = String(new FormData(form).get("email") || "").trim();
          const fb = $("#authFormFeedback", containerEl);
          const btn = $("#authSubmitBtn", containerEl);
          fb.hidden = true;
          btn.disabled = true;
          btn.textContent = "Enviando enlace...";

          const { error } = await DB.auth.resetPasswordForEmail(email, {
            redirectTo: getAuthRedirectUrl()
          });

          if (error) {
            fb.className = "auth-feedback is-error";
            fb.textContent = translateAuthError(error.message);
            fb.hidden = false;
            btn.disabled = false;
            btn.textContent = "Enviar enlace de recuperación";
            return;
          }

          fb.className = "auth-feedback is-success";
          fb.textContent = "Te enviamos un enlace a tu correo. Ábrelo desde este navegador para restablecer tu contraseña.";
          fb.hidden = false;
          btn.disabled = false;
          btn.textContent = "Enviar enlace de recuperación";
        });
        return;
      }

      if (mode === "verify-otp") {
        containerEl.innerHTML = `
          <div class="otp-verify-head">
            <span class="otp-badge">✉️ Verifica tu correo</span>
            <p class="modal-helper" style="margin:8px 0 0">
              Ingresa el código de <strong>8 dígitos</strong> que enviamos a<br>
              <strong>${escapeHtml(lastSignupEmail)}</strong>
              <span style="display:block;font-size:0.78rem;color:var(--text-muted);margin-top:3px">(Si no lo ves, revisa tu carpeta de Spam o Promociones)</span>
            </p>
          </div>
          <form class="stack-form" id="verifyOtpForm" style="margin-top:14px">
            <label style="text-align:center">Código de verificación *
              <input
                type="text"
                name="otpCode"
                id="otpCodeInput"
                class="otp-code-input"
                inputmode="numeric"
                autocomplete="one-time-code"
                maxlength="8"
                required
                placeholder="00000000"
              />
            </label>
            <div id="authFormFeedback" class="auth-feedback is-error" hidden></div>
            <button type="submit" class="btn-primary btn-full" id="verifyOtpBtn">Confirmar código</button>
            <div class="otp-secondary-actions">
              <button type="button" class="btn-secondary btn-full" id="resendOtpBtn">Reenviar código</button>
              <button type="button" class="auth-link-btn" id="backFromOtpBtn">← Cambiar correo o volver</button>
            </div>
          </form>
        `;

        const otpInput = $("#otpCodeInput", containerEl);
        const fb = $("#authFormFeedback", containerEl);
        const verifyBtn = $("#verifyOtpBtn", containerEl);
        const resendBtn = $("#resendOtpBtn", containerEl);
        let resendTimer = null;

        otpInput?.focus();
        otpInput?.addEventListener("input", () => {
          otpInput.value = otpInput.value.replace(/\D/g, "").slice(0, 8);
        });

        const startResendCooldown = (seconds = 60) => {
          if (!resendBtn) return;
          let left = seconds;
          resendBtn.disabled = true;
          resendBtn.textContent = `Reenviar código (${left}s)`;
          if (resendTimer) clearInterval(resendTimer);
          resendTimer = setInterval(() => {
            left -= 1;
            if (left <= 0) {
              clearInterval(resendTimer);
              resendTimer = null;
              resendBtn.disabled = false;
              resendBtn.textContent = "Reenviar código";
            } else {
              resendBtn.textContent = `Reenviar código (${left}s)`;
            }
          }, 1000);
        };

        $("#backFromOtpBtn", containerEl)?.addEventListener("click", () => {
          if (resendTimer) clearInterval(resendTimer);
          mode = "signup";
          state.authBanner = null;
          draw();
        });

        resendBtn?.addEventListener("click", async () => {
          if (!lastSignupEmail) return;
          fb.hidden = true;
          resendBtn.disabled = true;
          resendBtn.textContent = "Reenviando...";
          const { error } = await DB.auth.resend({
            type: "signup",
            email: lastSignupEmail
          });
          if (error) {
            fb.className = "auth-feedback is-error";
            fb.textContent = translateAuthError(error.message);
            fb.hidden = false;
            resendBtn.disabled = false;
            resendBtn.textContent = "Reenviar código";
          } else {
            fb.className = "auth-feedback is-success";
            fb.textContent = "Nuevo código enviado. Revisa tu correo (o Spam).";
            fb.hidden = false;
            startResendCooldown(60);
          }
        });

        $("#verifyOtpForm", containerEl)?.addEventListener("submit", async (e) => {
          e.preventDefault();
          const code = String(otpInput?.value || "").replace(/\D/g, "");
          fb.hidden = true;

          if (code.length < 8) {
            fb.className = "auth-feedback is-error";
            fb.textContent = "Ingresa el código completo de 8 dígitos.";
            fb.hidden = false;
            otpInput?.focus();
            return;
          }

          verifyBtn.disabled = true;
          verifyBtn.textContent = "Verificando código...";

          try {
            const { data, error } = await DB.auth.verifyOtp({
              email: lastSignupEmail,
              token: code,
              type: "signup"
            });

            if (error) {
              fb.className = "auth-feedback is-error";
              fb.textContent = translateAuthError(error.message);
              fb.hidden = false;
              verifyBtn.disabled = false;
              verifyBtn.textContent = "Confirmar código";
              return;
            }

            if (resendTimer) clearInterval(resendTimer);
            state.authBanner = null;
            await syncFromSupabase();
            updateAccountHeader();
            showToast("¡Cuenta verificada con éxito!", "success");
            if (typeof onSuccess === "function") onSuccess();
          } catch {
            fb.className = "auth-feedback is-error";
            fb.textContent = "Error de conexión al verificar el código. Intenta de nuevo.";
            fb.hidden = false;
            verifyBtn.disabled = false;
            verifyBtn.textContent = "Confirmar código";
          }
        });
        return;
      }

      const forgotLinkHtml =
        mode === "login"
          ? `<button type="button" class="auth-link-btn" id="openForgotBtn">¿Olvidaste tu contraseña?</button>`
          : "";

      containerEl.innerHTML = `
        <div class="quick-filter-pills" style="margin-bottom:14px">
          <button type="button" class="filter-pill ${mode === "login" ? "is-active" : ""}" data-auth-mode="login">Iniciar sesión</button>
          <button type="button" class="filter-pill ${mode === "signup" ? "is-active" : ""}" data-auth-mode="signup">Crear cuenta</button>
        </div>
        ${bannerHtml}
        <p class="modal-helper">
          ${
            mode === "login"
              ? "Ingresa con tu correo y contraseña para administrar tus publicaciones."
              : "Crea tu cuenta gratuita en iPlaza. Te enviaremos un código de 8 dígitos a tu correo para confirmarla aquí mismo."
          }
        </p>
        <form class="stack-form" id="supabaseAuthForm">
          <label>Correo electrónico *
            <input type="email" name="email" required value="${escapeHtml(lastSignupEmail)}" placeholder="tu@correo.com" autocomplete="email" />
          </label>
          ${renderPasswordInputHTML(
            "password",
            "Contraseña *",
            mode === "signup" ? "Mínimo 6 caracteres" : "Tu contraseña",
            mode === "login" ? "current-password" : "new-password",
            forgotLinkHtml
          )}
          ${
            mode === "signup"
              ? renderPasswordInputHTML("confirmPassword", "Confirmar contraseña *", "Repite tu contraseña", "new-password")
              : ""
          }
          ${
            mode === "signup"
              ? `
            <div class="auth-consents-group">
              <label class="auth-terms-check">
                <input type="checkbox" name="acceptTerms" required />
                <span>Acepto los <a href="terminos.html" target="_blank" rel="noopener" class="auth-link-btn">Términos y condiciones</a> de iPlaza. *</span>
              </label>
              <label class="auth-terms-check">
                <input type="checkbox" name="acceptPrivacy" required />
                <span>Acepto la <a href="privacidad.html" target="_blank" rel="noopener" class="auth-link-btn">Política de privacidad</a> y el tratamiento de mis datos. *</span>
              </label>
              <label class="auth-terms-check is-optional">
                <input type="checkbox" name="acceptMarketing" />
                <span>Acepto recibir avisos o novedades de iPlaza <small style="color:var(--text-muted)">(opcional)</small>.</span>
              </label>
            </div>
          `
              : ""
          }
          <div id="authFormFeedback" class="auth-feedback is-error" hidden></div>
          <div id="resendConfirmWrap" ${state.authBanner?.type === "error" ? "" : "hidden"}>
            <button type="button" class="btn-secondary btn-full" id="goToOtpFromLoginBtn">Ingresar código de verificación</button>
          </div>
          <button type="submit" class="btn-primary btn-full" id="authSubmitBtn">
            ${mode === "login" ? "Entrar a mi cuenta" : "Crear cuenta y recibir código"}
          </button>
        </form>
      `;

      wirePasswordToggles(containerEl);

      $$("[data-auth-mode]", containerEl).forEach((btn) => {
        btn.addEventListener("click", () => {
          mode = btn.dataset.authMode;
          state.authBanner = null;
          draw();
        });
      });

      $("#openForgotBtn", containerEl)?.addEventListener("click", () => {
        mode = "forgot";
        state.authBanner = null;
        draw();
      });

      $("#openTermsFromSignup", containerEl)?.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        openModal("safetyModal");
      });

      const form = $("#supabaseAuthForm", containerEl);

      $("#goToOtpFromLoginBtn", containerEl)?.addEventListener("click", () => {
        const emailInput = form.querySelector('input[name="email"]');
        const typedEmail = String(emailInput?.value || lastSignupEmail || "").trim();
        if (!typedEmail) {
          showToast("Escribe tu correo electrónico primero");
          return;
        }
        lastSignupEmail = typedEmail;
        mode = "verify-otp";
        state.authBanner = null;
        draw();
      });

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!DB) {
          showToast("Supabase no está configurado en esta página");
          return;
        }
        const fd = new FormData(form);
        const email = String(fd.get("email") || "").trim();
        const password = String(fd.get("password") || "");
        const confirmPassword = String(fd.get("confirmPassword") || "");
        const acceptTerms = fd.get("acceptTerms") === "on";
        const acceptPrivacy = fd.get("acceptPrivacy") === "on";
        const acceptMarketing = fd.get("acceptMarketing") === "on";
        const fb = $("#authFormFeedback", containerEl);
        const resendWrap = $("#resendConfirmWrap", containerEl);
        const submitBtn = $("#authSubmitBtn", containerEl);

        fb.hidden = true;
        resendWrap.hidden = true;
        lastSignupEmail = email;

        if (mode === "signup") {
          if (password !== confirmPassword) {
            fb.className = "auth-feedback is-error";
            fb.textContent = "Las contraseñas no coinciden. Revísalas usando el ícono de ojo.";
            fb.hidden = false;
            return;
          }
          if (!acceptTerms) {
            fb.className = "auth-feedback is-error";
            fb.textContent = "Debes aceptar los Términos y condiciones para crear tu cuenta.";
            fb.hidden = false;
            return;
          }
          if (!acceptPrivacy) {
            fb.className = "auth-feedback is-error";
            fb.textContent = "Debes aceptar la Política de privacidad para crear tu cuenta.";
            fb.hidden = false;
            return;
          }
        }

        submitBtn.disabled = true;
        submitBtn.textContent = mode === "login" ? "Ingresando..." : "Enviando código...";

        try {
          const acceptedAtIso = new Date().toISOString();
          const res =
            mode === "login"
              ? await DB.auth.signInWithPassword({ email, password })
              : await DB.auth.signUp({
                  email,
                  password,
                  options: {
                    data: {
                      terms_accepted: true,
                      terms_version: LEGAL_VERSION,
                      privacy_accepted: true,
                      privacy_version: LEGAL_VERSION,
                      marketing_accepted: acceptMarketing,
                      legal_accepted_at: acceptedAtIso
                    }
                  }
                });

          if (res.error) {
            fb.className = "auth-feedback is-error";
            fb.textContent = translateAuthError(res.error.message);
            fb.hidden = false;
            if (String(res.error.message || "").toLowerCase().includes("email not confirmed")) {
              resendWrap.hidden = false;
            }
            submitBtn.disabled = false;
            submitBtn.textContent = mode === "login" ? "Entrar a mi cuenta" : "Crear cuenta y recibir código";
            return;
          }

          if (mode === "signup") {
            await recordLegalConsent({
              userId: res.data?.user?.id || null,
              email,
              source: "registro_cuenta",
              termsAccepted: true,
              privacyAccepted: true,
              marketingAccepted: acceptMarketing
            });
          }

          if (mode === "signup" && !res.data.session) {
            mode = "verify-otp";
            state.authBanner = null;
            showToast("Código de 8 dígitos enviado a tu correo", "success");
            draw();
            return;
          }

          state.authBanner = null;
          await syncFromSupabase();
          updateAccountHeader();
          showToast(mode === "login" ? "Sesión iniciada" : "¡Cuenta creada!", "success");
          if (typeof onSuccess === "function") onSuccess();
        } catch (err) {
          fb.className = "auth-feedback is-error";
          fb.textContent = "Ocurrió un error al conectar con Supabase. Intenta nuevamente.";
          fb.hidden = false;
          submitBtn.disabled = false;
          submitBtn.textContent = mode === "login" ? "Entrar a mi cuenta" : "Crear cuenta y recibir código";
        }
      });
    }

    draw();
  }

  function translateAuthError(msg) {
    const m = String(msg || "").toLowerCase();
    if (m.includes("invalid login")) return "Correo o contraseña incorrectos.";
    if (m.includes("already registered")) return "Este correo ya está registrado. Prueba iniciar sesión.";
    if (m.includes("email not confirmed")) return "Tu correo aún no ha sido confirmado. Ingresa tu código de verificación.";
    if (m.includes("token has expired") || m.includes("otp") || m.includes("invalid") && m.includes("token")) {
      return "El código es incorrecto o ya venció. Revísalo o solicita uno nuevo.";
    }
    if (m.includes("rate limit") || m.includes("too many")) {
      return "Se alcanzó el límite temporal de correos. Espera unos minutos e intenta de nuevo.";
    }
    if (m.includes("password")) return "La contraseña debe tener al menos 6 caracteres.";
    return msg || "No se pudo completar la autenticación.";
  }

  function renderSellerTypeBadge(store) {
    const type = store?.sellerType || "Tienda local";
    const cls = type === "Emprendedor" ? "is-emprendedor" : "is-tienda";
    return `<span class="seller-type-badge ${cls}">${escapeHtml(type)}</span>`;
  }

  function renderProductCardHTML(prod) {
    const store = getStoreById(prod.storeId) || state.stores[0];
    const isMine = Boolean(state.myStoreId && String(prod.storeId) === String(state.myStoreId));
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
            <span class="seller-dot" style="background:${escapeHtml(store.color)}" aria-hidden="true"></span>
            <span class="product-seller-name">${escapeHtml(store.name)}</span>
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

  function requestDeleteOwnProduct(productId) {
    const prod = getProductById(productId);
    if (!prod || String(prod.storeId) !== String(state.myStoreId)) {
      showToast("Solo puedes eliminar tus propias publicaciones");
      return;
    }
    state.pendingDeleteId = prod.id;
    const msgEl = $("#confirmDeleteMessage");
    if (msgEl) {
      msgEl.innerHTML = `¿Seguro que deseas eliminar <strong>"${escapeHtml(prod.name)}"</strong>? Esta acción no se puede deshacer.`;
    }
    openModal("confirmDeleteModal");
  }

  async function executeDeleteOwnProduct() {
    const productId = state.pendingDeleteId;
    if (!productId) return;
    const prod = getProductById(productId);
    if (!prod || String(prod.storeId) !== String(state.myStoreId)) {
      closeAllModals();
      return;
    }

    const btn = $("#confirmDeleteActionBtn");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Eliminando...";
    }

    if (DB && prod.isRemote) {
      const { error } = await DB.from("products").delete().eq("id", prod.id);
      if (error) {
        console.warn("Error eliminando producto:", error);
        showToast("No se pudo eliminar el producto: " + error.message);
        if (btn) {
          btn.disabled = false;
          btn.textContent = "Sí, eliminar";
        }
        return;
      }
    }

    state.pendingDeleteId = null;
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Sí, eliminar";
    }
    closeAllModals();

    state.products = state.products.filter((p) => String(p.id) !== String(productId));
    state.myAllProducts = state.myAllProducts.filter((p) => String(p.id) !== String(productId));
    state.pendingAdminProducts = state.pendingAdminProducts.filter((p) => String(p.id) !== String(productId));
    showToast(`"${prod.name}" eliminado`);

    if (PAGE === "home") renderHomePage();
    else if (PAGE === "products") renderProductsCatalog();
    else if (PAGE === "store") renderStorePage();
    else if (PAGE === "publish") {
      renderPublishMyListings();
      renderAdminApprovalPanel();
    } else if (PAGE === "product") {
      window.location.href = "productos.html";
    }
  }

  // =========================================================================
  // PÁGINA 1: INICIO (index.html)
  // =========================================================================
  function initHomePage() {
    renderCategoriesLinks();
    renderHomePage();
  }

  function renderCategoriesLinks() {
    const grid = $("#categoriesGrid");
    if (!grid) return;
    if (PAGE === "products") {
      grid.innerHTML = BASE.categories
        .map(
          (cat) => `
        <button type="button" class="category-btn ${state.selectedCategory === cat.id ? "is-active" : ""}" data-cat="${escapeHtml(cat.id)}">
          <span class="category-circle">${cat.icon}</span>
          <span class="category-label">${escapeHtml(cat.shortName)}</span>
        </button>
      `
        )
        .join("");
      return;
    }

    grid.innerHTML = BASE.categories
      .map(
        (cat) => `
      <a href="productos.html?cat=${encodeURIComponent(cat.id)}" class="category-btn" data-cat="${escapeHtml(cat.id)}">
        <span class="category-circle">${cat.icon}</span>
        <span class="category-label">${escapeHtml(cat.shortName)}</span>
      </a>
    `
      )
      .join("");
  }

  function syncCategoryCardsActive() {
    if (PAGE !== "products") return;
    $$("#categoriesGrid .category-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.cat === state.selectedCategory);
    });
  }

  function renderHomePage() {
    const featuredGrid = $("#homeFeaturedGrid");
    const storesStrip = $("#homeStoresStrip");

    if (featuredGrid) {
      featuredGrid.innerHTML =
        state.products.length > 0
          ? state.products.slice(0, 8).map(renderProductCardHTML).join("")
          : `<div class="empty-state" style="grid-column:1/-1">
               <div class="empty-icon">🛍️</div>
               <h3>Aún no hay productos publicados</h3>
               <p>Sé el primero en publicar tus productos en iPlaza.</p>
               <a href="publicar.html" class="btn-primary">+ Publicar ahora</a>
             </div>`;
    }

    if (storesStrip) {
      storesStrip.innerHTML =
        state.stores.length > 0
          ? state.stores
              .slice(0, 4)
              .map(
                (store) => `
        <a href="tienda.html?id=${encodeURIComponent(store.id)}" class="store-mini-card" style="--store-accent:${escapeHtml(store.color)}">
          <span class="store-avatar" style="background:${escapeHtml(store.color)}">${escapeHtml(store.initials)}</span>
          <span style="min-width:0;flex:1">
            <span class="store-mini-name">${escapeHtml(store.name)} ${store.verified ? `<span class="verified-check" title="Verificado">✓</span>` : ""}</span>
            <span class="store-mini-meta">${escapeHtml(store.sellerType || "Tienda local")} · <span class="star-gold">★</span> ${store.rating.toFixed(1)}</span>
          </span>
          <span class="store-mini-arrow" aria-hidden="true">→</span>
        </a>
      `
              )
              .join("")
          : `<div class="empty-state" style="grid-column:1/-1">
               <div class="empty-icon">🏪</div>
               <h3>Aún no hay vendedores registrados</h3>
               <p>Crea tu perfil de emprendedor o tienda local gratis en minutos.</p>
               <a href="publicar.html" class="btn-primary">Crear mi perfil</a>
             </div>`;
    }
  }

  // =========================================================================
  // PÁGINA 1B: PRODUCTOS (productos.html)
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

    renderCategoriesLinks();
    renderProductsCatalog();

    catSelect.addEventListener("change", (e) => {
      state.selectedCategory = e.target.value;
      syncCategoryCardsActive();
      renderProductsCatalog();
    });

    $("#categoriesGrid")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".category-btn[data-cat]");
      if (!btn) return;
      const chosen = btn.dataset.cat;
      state.selectedCategory = state.selectedCategory === chosen ? "all" : chosen;
      catSelect.value = state.selectedCategory;
      syncCategoryCardsActive();
      renderProductsCatalog();
    });

    $("#sortSelect").addEventListener("change", (e) => {
      state.sortBy = e.target.value;
      renderProductsCatalog();
    });

    const resetFilters = () => {
      state.selectedCategory = "all";
      state.searchQuery = "";
      state.quickFilter = "all";
      catSelect.value = "all";
      $("#sortSelect").value = "featured";
      const input = $("#searchInput");
      if (input) input.value = "";
      if ($("#searchClear")) $("#searchClear").hidden = true;
      $$("[data-quick-filter]").forEach((p) => p.classList.toggle("is-active", p.dataset.quickFilter === "all"));
      syncCategoryCardsActive();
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
          <input type="text" name="query" required minlength="3" maxlength="250" value="${escapeHtml(initialQuery)}" placeholder="Ej. Cargador iPhone original, Silla ergonómica..." />
        </label>
        <label>Tu WhatsApp (opcional, para avisarte)
          <input type="tel" name="phone" maxlength="15" pattern="[0-9\s+]{0,15}" placeholder="944 123 456" />
        </label>
        <label class="auth-terms-check">
          <input type="checkbox" name="acceptPrivacy" required />
          <span>Acepto la <a href="privacidad.html" target="_blank" rel="noopener" class="auth-link-btn">Política de privacidad</a> para atender mi solicitud. *</span>
        </label>
        <button type="submit" class="btn-primary btn-full" id="demandSubmitBtn">Enviar solicitud a iPlaza</button>
      </form>
    `;

    $("#demandRequestForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const query = String(fd.get("query") || "").trim();
      const rawPhone = String(fd.get("phone") || "").replace(/\D/g, "");
      const acceptPrivacy = fd.get("acceptPrivacy") === "on";
      const submitBtn = $("#demandSubmitBtn");

      if (!acceptPrivacy) {
        showToast("Debes aceptar la Política de privacidad para enviar tu solicitud");
        return;
      }

      if (query.length < 3 || query.length > 250) {
        showToast("Describe el producto con entre 3 y 250 caracteres");
        return;
      }
      if (rawPhone && (rawPhone.length < 9 || rawPhone.length > 15)) {
        showToast("Ingresa un número de WhatsApp válido (9 a 15 dígitos) o déjalo vacío");
        return;
      }

      const lastSent = Number(sessionStorage.getItem("iplaza_last_demand_ts") || 0);
      const remaining = Math.ceil((DEMAND_COOLDOWN_MS - (Date.now() - lastSent)) / 1000);
      if (remaining > 0) {
        showToast(`Espera ${remaining} segundos antes de enviar otra solicitud`);
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "Enviando...";

      if (DB) {
        const { error } = await DB.from("demand_requests").insert({
          query,
          phone: rawPhone || null
        });
        if (error) {
          console.warn("Supabase demand_requests:", error.message);
          const msg = String(error.message || "").toLowerCase();
          showToast(
            msg.includes("rate_limit")
              ? "Demasiadas solicitudes seguidas. Intenta nuevamente en un minuto."
              : "No se pudo registrar tu solicitud. Revisa los datos e intenta de nuevo."
          );
          submitBtn.disabled = false;
          submitBtn.textContent = "Enviar solicitud a iPlaza";
          return;
        }
        await recordLegalConsent({
          userId: state.authUser?.id || null,
          email: state.authUser?.email || (rawPhone ? `wa:${rawPhone}` : null),
          source: "solicitud_producto",
          termsAccepted: false,
          privacyAccepted: true,
          marketingAccepted: false
        });
      }

      sessionStorage.setItem("iplaza_last_demand_ts", String(Date.now()));
      const phone = rawPhone;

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
    const grid = $("#storesDirectoryGrid");
    if (!grid) return;
    if (state.stores.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <div class="empty-icon">🏪</div>
          <h3>Aún no hay vendedores registrados</h3>
          <p>Registra tu emprendimiento o tienda local gratis y empieza a vender directo por WhatsApp.</p>
          <a href="publicar.html" class="btn-primary">+ Registrar mi perfil</a>
        </div>
      `;
      return;
    }
    grid.innerHTML = state.stores
      .map((store) => {
        const count = state.products.filter((p) => String(p.storeId) === String(store.id)).length;
        const isMine = Boolean(state.myStoreId && String(store.id) === String(state.myStoreId));
        const storeUrl = `tienda.html?id=${encodeURIComponent(store.id)}`;
        const waUrl = buildWhatsAppUrl(store, `Hola ${store.name}, vi tu perfil en iPlaza y quiero consultar sobre tus productos.`);
        return `
        <article class="store-card" style="--store-accent:${escapeHtml(store.color)}">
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
    if (!store) {
      $("#storeDetailContainer").innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🏪</div>
          <h3>Vendedor no encontrado</h3>
          <p>Este perfil aún no existe o fue retirado.</p>
          <a href="vendedores.html" class="btn-primary">Ver vendedores</a>
        </div>
      `;
      return;
    }

    document.title = `${store.name} — iPlaza`;
    const isMine = Boolean(state.myStoreId && String(store.id) === String(state.myStoreId));
    const storeProducts = state.products.filter((p) => String(p.storeId) === String(store.id));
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
        ${
          !isMine
            ? `<a class="report-subtle-link" href="https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
                `Hola equipo iPlaza, deseo reportar el perfil "${store.name}" (ID: ${store.id}) · ${window.location.href}`
              )}" target="_blank" rel="noopener">🚩 Reportar perfil</a>`
            : ""
        }
      </div>
      ${productsSectionHtml}
    `;

    $("#shareStoreBtn").addEventListener("click", () => {
      copyShareLink(window.location.href, "Enlace de perfil copiado 🔗");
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
          <a href="productos.html" class="btn-primary">Ver productos</a>
        </div>
      `;
      return;
    }

    const mainStore = getStoreById(prod.storeId) || state.stores[0];
    const isMine = Boolean(state.myStoreId && String(prod.storeId) === String(state.myStoreId));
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
        text: `Hola ${mainStore.name}, vi "${prod.name}" (${formatPEN(prod.price)}) en iPlaza. ¿Sigue disponible?`
      },
      {
        label: "¿Dónde entregas?",
        text: `Hola ${mainStore.name}, me interesa "${prod.name}" (${formatPEN(prod.price)}) de iPlaza. ¿Cómo coordinamos la entrega o recojo?`
      },
      {
        label: "¿Precio por mayor?",
        text: `Hola ${mainStore.name}, vi "${prod.name}" en iPlaza. ¿Manejas descuento por varias unidades?`
      },
      {
        label: "Más información",
        text: `Hola ${mainStore.name}, quiero más información sobre "${prod.name}" (${formatPEN(prod.price)}) que publicaste en iPlaza.`
      }
    ];

    const relativeDateStr = formatRelativeDate(prod.createdAt);
    const reportProductHref = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(
      `Hola equipo iPlaza, deseo reportar la publicación "${prod.name}" de ${mainStore.name} (ID: ${prod.id}) · ${window.location.href}`
    )}`;

    const ownerStatusBanner =
      isMine && prod.status && prod.status !== "approved"
        ? `<div class="auth-feedback ${prod.status === "rejected" ? "is-error" : "is-info"}" style="margin-bottom:14px">
             ${
               prod.status === "pending"
                 ? "🟡 Esta publicación está <strong>en revisión por administración</strong>. Solo tú puedes verla hasta que sea aprobada."
                 : "🔴 Esta publicación fue <strong>rechazada por administración</strong>. Puedes editarla y reenviarla o eliminarla."
             }
           </div>`
        : "";

    const contactBoxHtml = isMine
      ? `
        <div class="owner-identity-bar" style="margin-top:10px;margin-bottom:0">
          <div class="owner-identity-info">
            <div>
              <strong>Esta es tu publicación</strong>
              <small>Puedes editar el precio, compartir el enlace o eliminarla.</small>
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <a href="publicar.html?editProduct=${encodeURIComponent(prod.id)}" class="btn-secondary" style="padding:6px 11px;font-size:0.78rem">Editar</a>
            <button type="button" class="btn-remove-img js-delete-own-product" data-product-id="${escapeHtml(prod.id)}">Eliminar</button>
          </div>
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
        <div style="margin-top:10px;text-align:right">
          <a href="${escapeHtml(reportProductHref)}" target="_blank" rel="noopener" class="report-subtle-link">🚩 Reportar esta publicación</a>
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

      ${ownerStatusBanner}

      <div class="product-page-card">
        <div class="product-modal-grid">
          <div class="product-modal-media">${mediaHtml}</div>

          <div style="display:flex;flex-direction:column">
            <div class="product-price-row" style="margin-bottom:4px">
              <span class="product-price" style="font-size:1.6rem">${formatPEN(prod.price)}</span>
              ${prod.oldPrice ? `<span class="product-old-price" style="font-size:0.95rem">${formatPEN(prod.oldPrice)}</span>` : ""}
            </div>
            <h1 style="margin:0;font-size:1.35rem">${escapeHtml(prod.name)}</h1>
            <p style="margin:4px 0 8px;color:var(--text-muted);font-size:0.84rem">
              ${escapeHtml(prod.unit)}${relativeDateStr ? ` · 🕒 ${escapeHtml(relativeDateStr)}` : ""}
            </p>
            <p style="margin:0 0 10px;color:var(--text-secondary);font-size:0.88rem">${escapeHtml(prod.description || "Publicación local en iPlaza.")}</p>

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
            <h4>⚖️ Compara en ${comps.length} vendedores</h4>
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
                        ${escapeHtml(s.sellerType || "Tienda local")} · ★ ${s.rating.toFixed(1)} · ${escapeHtml(c.note || "Disponible")}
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
  // PÁGINA 5: PUBLICAR Y PERFIL PROPIO (publicar.html + SUPABASE STORAGE)
  // =========================================================================
  function compressImageToJpeg(file, maxSize = 800, quality = 0.84) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Error leyendo imagen"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Formato de imagen no soportado"));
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
          const dataUrl = canvas.toDataURL("image/jpeg", quality);
          canvas.toBlob(
            (blob) => resolve({ dataUrl, blob }),
            "image/jpeg",
            quality
          );
        };
        img.src = String(reader.result || "");
      };
      reader.readAsDataURL(file);
    });
  }

  function resetProductImageUpload() {
    state.pendingProductImage = "";
    state.pendingProductBlob = null;
    const input = $("#productImageInput");
    if (input) input.value = "";
    if ($("#uploadPlaceholder")) $("#uploadPlaceholder").hidden = false;
    if ($("#uploadPreview")) $("#uploadPreview").hidden = true;
    if ($("#uploadPreviewImg")) $("#uploadPreviewImg").src = "";
  }

  async function handleProductImageFile(file) {
    if (!file || !ALLOWED_IMAGE_TYPES.includes(file.type)) {
      showToast("Solo se permiten fotos JPG, PNG o WebP");
      resetProductImageUpload();
      return;
    }
    if (file.size > MAX_RAW_IMAGE_BYTES) {
      showToast("La foto supera los 5 MB permitidos. Elige una imagen más liviana.");
      resetProductImageUpload();
      return;
    }
    try {
      const { dataUrl, blob } = await compressImageToJpeg(file);
      if (!blob || blob.size > MAX_UPLOAD_IMAGE_BYTES) {
        showToast("La foto procesada excede el límite de 2 MB.");
        resetProductImageUpload();
        return;
      }
      state.pendingProductImage = dataUrl;
      state.pendingProductBlob = blob;
      $("#uploadPreviewImg").src = dataUrl;
      $("#uploadFileName").textContent = file.name;
      $("#uploadPlaceholder").hidden = true;
      $("#uploadPreview").hidden = false;
    } catch {
      showToast("No se pudo cargar la imagen");
      resetProductImageUpload();
    }
  }

  function ensureAuthStepContainer() {
    let el = $("#publishAuthStep");
    if (!el) {
      el = document.createElement("div");
      el.id = "publishAuthStep";
      const profileStep = $("#sellerProfileStep");
      if (profileStep && profileStep.parentElement) {
        profileStep.parentElement.insertBefore(el, profileStep);
      }
    }
    return el;
  }

  function renderPublishView(forceEdit = false) {
    const catOptions = BASE.categories
      .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`)
      .join("");
    $("#merchantCategorySelect").innerHTML = catOptions;
    $("#publishCategorySelect").innerHTML = catOptions;

    const authStep = ensureAuthStepContainer();
    const myStore = getMyStore();
    const adminTabs = $("#adminModeTabs");
    const publishMainCard = $("#publishMainCard");

    // Si viene en modo recuperación de contraseña o sin sesión -> mostrar SOLO formulario auth + barra mínima
    if (DB && (!state.authUser || state.passwordRecoveryMode)) {
      document.body.classList.add("is-auth-only");
      if (adminTabs) adminTabs.hidden = true;
      if (publishMainCard) publishMainCard.hidden = false;
      $("#publishPageTitle").textContent = state.passwordRecoveryMode
        ? "Restablecer contraseña"
        : "Inicia sesión o crea tu cuenta";
      authStep.hidden = false;
      $("#sellerProfileStep").hidden = true;
      $("#publishProductStep").hidden = true;
      renderAuthWidget(authStep, () => {
        state.adminViewMode = "admin";
        renderPublishView(false);
      });
      renderAdminApprovalPanel();
      renderPublishMyListings();
      return;
    }

    document.body.classList.remove("is-auth-only");
    authStep.hidden = true;

    // Si es administrador: primera impresión = Panel Admin; pestaña "+ Publicar producto" siempre disponible
    if (state.isAdmin) {
      if (forceEdit || state.editingProductId) {
        state.adminViewMode = "publish";
      }
      if (adminTabs) {
        adminTabs.hidden = false;
        $$("[data-admin-tab]", adminTabs).forEach((btn) => {
          btn.classList.toggle("is-active", btn.dataset.adminTab === state.adminViewMode);
        });
      }
      if (state.adminViewMode === "admin") {
        if (publishMainCard) publishMainCard.hidden = true;
        renderAdminApprovalPanel();
        if ($("#publishMyListingsBox")) $("#publishMyListingsBox").hidden = true;
        return;
      }
      if (publishMainCard) publishMainCard.hidden = false;
    } else {
      if (adminTabs) adminTabs.hidden = true;
      if (publishMainCard) publishMainCard.hidden = false;
    }

    if (!myStore || forceEdit) {
      const isEdit = Boolean(myStore && forceEdit);
      $("#publishPageTitle").textContent = isEdit
        ? "Editar mi perfil de vendedor"
        : "Crea tu perfil de vendedor";
      $("#sellerProfileHelper").textContent = isEdit
        ? "Actualiza los datos de tu perfil de vendedor."
        : "No necesitas RUC ni local físico. Crea tu perfil una sola vez con tu nombre o marca y tu WhatsApp.";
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
      $("#publishPageTitle").textContent = state.editingProductId ? "Editar producto" : "Publicar producto";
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
      if (!state.editingProductId) {
        $("#publishCategorySelect").value = myStore.category || "supermercados";
      }
      $("#sellerProfileStep").hidden = true;
      $("#publishProductStep").hidden = false;
    }

    renderAdminApprovalPanel();
    renderPublishMyListings();
  }

  function startEditProduct(productId) {
    const prod = state.myAllProducts.find((p) => String(p.id) === String(productId));
    if (!prod) return;
    state.editingProductId = prod.id;
    state.editingExistingImageUrl = prod.image || "";
    state.pendingProductBlob = null;
    state.pendingProductImage = prod.image || "";

    const pendingSent = $("#pendingSentBox");
    if (pendingSent) pendingSent.hidden = true;
    const form = $("#publishProductForm");
    if (form) form.hidden = false;

    $("#publishPageTitle").textContent = "Editar producto";
    $("#editProductIdInput").value = prod.id;
    $("#prodNameInput").value = prod.name || "";
    $("#publishCategorySelect").value = prod.category || "supermercados";
    $("#prodPriceInput").value = prod.price != null ? prod.price : "";
    $("#prodOldPriceInput").value = prod.oldPrice != null ? prod.oldPrice : "";
    $("#prodUnitInput").value = prod.unit || "";
    $("#prodDescInput").value = prod.description || "";
    $("#publishSubmitBtn").textContent = "Guardar cambios y enviar a revisión";

    const editBanner = $("#editModeBanner");
    if (editBanner) {
      $("#editModeProductName").textContent = prod.name;
      editBanner.hidden = false;
    }

    if (prod.image) {
      $("#uploadPreviewImg").src = prod.image;
      $("#uploadFileName").textContent = "Foto actual (sube otra si deseas cambiarla)";
      $("#uploadPlaceholder").hidden = true;
      $("#uploadPreview").hidden = false;
    } else {
      resetProductImageUpload();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEditProduct() {
    state.editingProductId = null;
    state.editingExistingImageUrl = "";
    const form = $("#publishProductForm");
    if (form) {
      form.reset();
      form.hidden = false;
    }
    const idInput = $("#editProductIdInput");
    if (idInput) idInput.value = "";
    const editBanner = $("#editModeBanner");
    if (editBanner) editBanner.hidden = true;
    const submitBtn = $("#publishSubmitBtn");
    if (submitBtn) submitBtn.textContent = "Enviar publicación a revisión";
    const titleEl = $("#publishPageTitle");
    if (titleEl) titleEl.textContent = "Publicar producto";
    resetProductImageUpload();
    if (window.location.search.includes("editProduct=")) {
      window.history.replaceState({}, document.title, "publicar.html");
    }
  }

  async function moderateProduct(productId, newStatus) {
    if (!DB || !state.isAdmin) return;
    const label = newStatus === "approved" ? "aprobado" : "rechazado";
    const { error } = await DB.from("products")
      .update({ status: newStatus })
      .eq("id", productId);

    if (error) {
      console.error("Admin moderate error:", error);
      showToast("No se pudo actualizar estado: " + error.message);
      return;
    }

    await syncFromSupabase();
    showToast(`Producto ${label} correctamente`, "success");
    renderAdminApprovalPanel();
    renderPublishMyListings();
  }

  function renderAdminApprovalPanel() {
    const box = $("#adminApprovalBox");
    const listEl = $("#adminPendingList");
    const countEl = $("#adminPendingCount");
    const tabCountEl = $("#adminTabCount");
    if (!box || !listEl) return;

    const pending = state.pendingAdminProducts || [];
    if (tabCountEl) {
      tabCountEl.textContent = String(pending.length);
    }

    if (!state.isAdmin || state.adminViewMode !== "admin") {
      box.hidden = true;
      return;
    }

    box.hidden = false;
    if (countEl) {
      countEl.textContent = `${pending.length} ${pending.length === 1 ? "pendiente" : "pendientes"}`;
    }

    if (pending.length === 0) {
      listEl.innerHTML = `<p style="margin:0;font-size:0.86rem;color:var(--text-muted)">✅ No hay publicaciones pendientes por revisar.</p>`;
      return;
    }

    listEl.innerHTML = pending
      .map((p) => {
        const seller = getStoreById(p.storeId);
        const sellerLabel = seller ? `${seller.name} (+${seller.whatsapp})` : `Vendedor #${p.storeId}`;
        return `
        <div class="admin-pending-row">
          <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1">
            ${
              p.image
                ? `<img src="${escapeHtml(p.image)}" alt="" class="admin-pending-thumb">`
                : `<span style="font-size:1.8rem">${escapeHtml(p.emoji || "🛍️")}</span>`
            }
            <div style="min-width:0">
              <strong style="display:block;font-size:0.92rem">${escapeHtml(p.name)} — ${formatPEN(p.price)}</strong>
              <small style="display:block;color:var(--text-muted)">${escapeHtml(p.unit)} · ${escapeHtml(sellerLabel)}</small>
              ${p.description ? `<small style="display:block;color:var(--text-secondary);margin-top:2px">${escapeHtml(p.description)}</small>` : ""}
            </div>
          </div>
          <div class="admin-pending-actions">
            <button type="button" class="btn-admin-approve js-admin-approve" data-product-id="${escapeHtml(p.id)}">✓ Aprobar</button>
            <button type="button" class="btn-admin-reject js-admin-reject" data-product-id="${escapeHtml(p.id)}">✕ Rechazar</button>
          </div>
        </div>
      `;
      })
      .join("");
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

    const myProducts = state.myAllProducts.length > 0
      ? state.myAllProducts
      : state.products.filter((p) => String(p.storeId) === String(myStore.id));

    if (myProducts.length === 0) {
      box.hidden = true;
      return;
    }

    box.hidden = false;
    const titleEl = box.querySelector("h2");
    if (titleEl) {
      titleEl.textContent = `Tus publicaciones (${myProducts.length} / ${MAX_PRODUCTS_PER_SELLER})`;
    }
    listEl.innerHTML = myProducts
      .map(
        (p) => `
      <div class="my-listing-row">
        <a href="producto.html?id=${encodeURIComponent(p.id)}" style="display:flex;align-items:center;gap:10px;min-width:0;flex:1">
          ${
            p.image
              ? `<img src="${escapeHtml(p.image)}" alt="" style="width:44px;height:44px;border-radius:10px;object-fit:cover;border:1px solid var(--border-color)">`
              : `<span style="font-size:1.5rem">${escapeHtml(p.emoji || "🛍️")}</span>`
          }
          <div style="min-width:0">
            <strong style="display:block;font-size:0.86rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(p.name)}</strong>
            <small style="color:var(--text-muted);display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:2px">
              <span>${formatPEN(p.price)}${p.oldPrice ? ` <s style="opacity:.7">${formatPEN(p.oldPrice)}</s>` : ""} · ${escapeHtml(p.unit)}</span>
              ${renderStatusBadge(p.status)}
            </small>
          </div>
        </a>
        <div style="display:flex;gap:6px;flex-shrink:0">
          ${p.isRemote ? `<button type="button" class="btn-edit-sm js-edit-own-product" data-product-id="${escapeHtml(p.id)}">Editar</button>` : ""}
          <button type="button" class="btn-remove-img js-delete-own-product" data-product-id="${escapeHtml(p.id)}">Eliminar</button>
        </div>
      </div>
    `
      )
      .join("");
  }

  function initPublishPage() {
    $("#authOnlyBackBtn")?.addEventListener("click", () => {
      if (document.referrer && document.referrer.startsWith(window.location.origin) && !document.referrer.includes("publicar.html")) {
        window.history.back();
      } else {
        window.location.href = "index.html";
      }
    });

    const forceEdit = getParam("edit") === "1";
    const editProdParam = getParam("editProduct");
    state.adminViewMode = forceEdit || editProdParam ? "publish" : "admin";

    $("#adminModeTabs")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-admin-tab]");
      if (!btn) return;
      state.adminViewMode = btn.dataset.adminTab;
      renderPublishView(false);
    });

    renderPublishView(forceEdit);
    if (editProdParam && getMyStore()) {
      startEditProduct(editProdParam);
    }

    const imageInput = $("#productImageInput");
    const uploadZone = $("#imageUploadZone");
    const removeImgBtn = $("#removeUploadImgBtn");

    $("#cancelEditProductBtn")?.addEventListener("click", cancelEditProduct);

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
      state.editingExistingImageUrl = "";
      resetProductImageUpload();
    });

    $("#sellerTypeGrid")?.addEventListener("change", (e) => {
      if (e.target.name === "sellerType") {
        $$("#sellerTypeGrid .seller-type-option").forEach((lbl) => {
          lbl.classList.toggle("is-selected", lbl.querySelector("input").checked);
        });
      }
    });

    // Crear / actualizar perfil propio en Supabase
    $("#registerStoreForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!DB || !state.authUser) {
        showToast("Debes iniciar sesión primero");
        renderPublishView(false);
        return;
      }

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

      if (name.length < 2 || name.length > 120) {
        showToast("El nombre debe tener entre 2 y 120 caracteres");
        return;
      }
      if (whatsapp.length < 9 || whatsapp.length > 15) {
        showToast("Ingresa un número de WhatsApp válido (ej. 944 123 456)");
        return;
      }

      const submitBtn = $("#saveSellerBtn");
      const prevText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = "Guardando...";

      try {
        const existing = getMyStore();
        const payload = {
          name,
          seller_type: sellerType,
          category,
          whatsapp,
          address,
          description
        };

        let result;
        if (existing && existing.isRemote) {
          result = await DB.from("sellers")
            .update(payload)
            .eq("id", existing.id)
            .eq("user_id", state.authUser.id)
            .select()
            .single();
        } else {
          result = await DB.from("sellers")
            .insert({ ...payload, user_id: state.authUser.id })
            .select()
            .single();
        }

        if (result.error) {
          console.error("Supabase seller save error:", result.error);
          showToast("Error guardando perfil: " + result.error.message);
          submitBtn.disabled = false;
          submitBtn.textContent = prevText;
          return;
        }

        await syncFromSupabase();
        updateAccountHeader();
        showToast(existing ? "Perfil actualizado" : `Perfil "${name}" creado`, "success");
        submitBtn.disabled = false;
        renderPublishView(false);
      } catch (err) {
        console.error(err);
        showToast("Error de conexión al guardar tu perfil");
        submitBtn.disabled = false;
        submitBtn.textContent = prevText;
      }
    });

    // Publicar o editar producto con subida de foto y envío a revisión
    $("#publishProductForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const myStore = getMyStore();
      if (!DB || !state.authUser || !myStore) {
        renderPublishView(false);
        return;
      }

      const form = e.target;
      const fd = new FormData(form);
      const editId = String(fd.get("editProductId") || state.editingProductId || "").trim();
      const name = String(fd.get("name") || "").trim();
      const unit = String(fd.get("unit") || "").trim();
      const price = Number(fd.get("price"));
      const rawOldPrice = String(fd.get("oldPrice") || "").trim();
      const oldPrice = rawOldPrice ? Number(rawOldPrice) : null;
      const category = String(fd.get("category") || myStore.category || "supermercados");
      const description =
        String(fd.get("description") || "").trim() || `Publicado por ${myStore.name} en iPlaza.`;

      if (name.length < 2 || name.length > 120) {
        showToast("El nombre del producto debe tener entre 2 y 120 caracteres");
        return;
      }
      if (unit.length < 1 || unit.length > 50) {
        showToast("El detalle/presentación debe tener entre 1 y 50 caracteres");
        return;
      }
      if (!Number.isFinite(price) || price < 0.5 || price > 100000) {
        showToast("Ingresa un precio válido entre S/ 0.50 y S/ 100,000");
        return;
      }
      if (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice <= price || oldPrice > 100000)) {
        showToast("El precio anterior debe ser mayor al precio actual (o déjalo vacío)");
        return;
      }
      if (!editId && state.myAllProducts.length >= MAX_PRODUCTS_PER_SELLER) {
        showToast(`Alcanzaste el límite de ${MAX_PRODUCTS_PER_SELLER} publicaciones por perfil. Edita o elimina una existente para subir otra.`);
        return;
      }

      const submitBtn = $("#publishSubmitBtn") || form.querySelector('button[type="submit"]');
      const prevBtnText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = editId ? "Guardando cambios..." : "Enviando a revisión...";

      try {
        let imageUrl = editId ? state.editingExistingImageUrl || "" : "";

        // 1) Subir nueva foto al bucket público "product-images" si se seleccionó una
        if (state.pendingProductBlob) {
          const filePath = `${myStore.id}/${Date.now()}.jpg`;
          const uploadRes = await DB.storage
            .from(STORAGE_BUCKET)
            .upload(filePath, state.pendingProductBlob, {
              contentType: "image/jpeg",
              upsert: false
            });

          if (uploadRes.error) {
            console.warn("Supabase storage upload error:", uploadRes.error);
            showToast("Aviso: no se pudo subir la foto (" + uploadRes.error.message + ")");
          } else {
            const { data: pub } = DB.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
            imageUrl = pub?.publicUrl || "";
          }
        }

        // 2) Insertar o actualizar en la tabla "products"
        const payload = {
          name,
          unit,
          price,
          old_price: oldPrice,
          category,
          image_url: imageUrl || null,
          description
        };

        const saveRes = editId
          ? await DB.from("products")
              .update(payload)
              .eq("id", editId)
              .eq("seller_id", myStore.id)
              .select()
              .single()
          : await DB.from("products")
              .insert({ ...payload, seller_id: myStore.id })
              .select()
              .single();

        if (saveRes.error) {
          console.error("Supabase product save error:", saveRes.error);
          const errMsg = String(saveRes.error.message || "").toLowerCase();
          showToast(
            errMsg.includes("10 publicaciones")
              ? `Alcanzaste el límite máximo de ${MAX_PRODUCTS_PER_SELLER} publicaciones por perfil.`
              : errMsg.includes("rate_limit")
              ? "Estás publicando muy rápido. Espera unos segundos y vuelve a intentar."
              : "No se pudo guardar: " + saveRes.error.message
          );
          submitBtn.disabled = false;
          submitBtn.textContent = prevBtnText;
          return;
        }

        const savedProd = saveRes.data;
        cancelEditProduct();
        await syncFromSupabase();
        renderAdminApprovalPanel();
        renderPublishMyListings();
        submitBtn.disabled = false;

        if (savedProd && savedProd.status === "pending") {
          showToast("¡Enviado a revisión de administración!", "success");
          const sentBox = $("#pendingSentBox");
          if (sentBox) {
            const adminPingMsg = `Hola administración iPlaza 👋, acabo de enviar el producto "${name}" (${formatPEN(price)}) desde mi perfil "${myStore.name}" para aprobación.`;
            sentBox.innerHTML = `
              <div class="empty-state" style="border-style:solid;border-color:#FDE68A;background:#FFFBEB;padding:22px 18px;margin-top:16px">
                <div class="empty-icon">🕒</div>
                <h3 style="color:#92400E">¡Publicación enviada a revisión!</h3>
                <p style="color:#78350F;margin-bottom:14px">
                  <strong>"${escapeHtml(name)}"</strong> fue recibido correctamente. Aparecerá en el catálogo público apenas administración lo apruebe.
                </p>
                <div class="empty-actions-row">
                  <a class="btn-whatsapp" href="https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(adminPingMsg)}" target="_blank" rel="noopener">
                    💬 Avisar a administración
                  </a>
                  <button type="button" class="btn-secondary" id="publishAnotherBtn">Publicar otro producto</button>
                </div>
              </div>
            `;
            sentBox.hidden = false;
            form.hidden = true;
            $("#publishAnotherBtn")?.addEventListener("click", () => {
              sentBox.hidden = true;
              form.hidden = false;
            });
          }
        } else {
          showToast(editId ? "¡Cambios guardados!" : "¡Producto publicado!", "success");
          window.location.href = `producto.html?id=${encodeURIComponent(savedProd.id)}`;
        }
      } catch (err) {
        console.error(err);
        showToast("Error de conexión al guardar la publicación");
        submitBtn.disabled = false;
        submitBtn.textContent = prevBtnText;
      }
    });
  }

  // =========================================================================
  // MODAL DE CUENTA (SUPABASE AUTH + MIS PUBLICACIONES + CHATS)
  // =========================================================================
  function openAccountModal() {
    const body = $("#accountModalBody");
    const myStore = getMyStore();
    const myProducts =
      myStore && state.myAllProducts.length > 0
        ? state.myAllProducts
        : myStore
        ? state.products.filter((p) => String(p.storeId) === String(myStore.id))
        : [];

    const adminShortcutHtml = state.isAdmin
      ? `<a href="publicar.html#adminApprovalBox" class="btn-primary btn-full" style="margin-bottom:14px;background:var(--blue-900)">
           🛡️ Panel de Administración (${state.pendingAdminProducts.length} pendientes)
         </a>`
      : "";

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

    if (state.authUser && myStore) {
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
                  <small style="color:var(--text-muted);display:flex;align-items:center;gap:6px;flex-wrap:wrap">${formatPEN(p.price)} ${renderStatusBadge(p.status)}</small>
                </div>
              </a>
              <div style="display:flex;gap:6px;flex-shrink:0">
                ${p.isRemote ? `<a href="publicar.html?editProduct=${encodeURIComponent(p.id)}" class="btn-edit-sm">Editar</a>` : ""}
                <button type="button" class="btn-remove-img js-delete-own-product" data-product-id="${escapeHtml(p.id)}">Eliminar</button>
              </div>
            </div>
          `
              )
              .join("");

      body.innerHTML = `
        ${adminShortcutHtml}
        <div class="owner-identity-bar">
          <div class="owner-identity-info">
            <span class="store-avatar" style="background:${escapeHtml(myStore.color)};width:40px;height:40px;font-size:0.8rem">${escapeHtml(myStore.initials)}</span>
            <div>
              <strong>${escapeHtml(myStore.name)}</strong>
              <small>${escapeHtml(myStore.sellerType || "Emprendedor")} · ${escapeHtml(state.authUser.email || "")}</small>
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center">
            <a href="tienda.html?id=${encodeURIComponent(myStore.id)}" class="btn-link-inline">Mi perfil</a>
            <a href="publicar.html?edit=1" class="btn-link-inline">Editar</a>
            <button type="button" class="btn-link-inline" id="accountLogoutBtn" style="color:#B91C1C">Salir</button>
          </div>
        </div>

        <h4 style="margin:0 0 8px;font-size:0.9rem">Mis publicaciones (${myProducts.length} / ${MAX_PRODUCTS_PER_SELLER})</h4>
        <div style="margin-bottom:16px">${myProductsHtml}</div>

        <h4 style="margin:0 0 8px;font-size:0.9rem">💬 Últimos chats</h4>
        ${chatsHtml}
      `;

      $("#accountLogoutBtn").addEventListener("click", handleLogout);
    } else if (state.authUser) {
      body.innerHTML = `
        ${adminShortcutHtml}
        <div class="owner-identity-bar">
          <div class="owner-identity-info">
            <div>
              <strong>${escapeHtml(state.authUser.email || "Cuenta activa")}</strong>
              <small>Aún no has creado tu perfil de vendedor</small>
            </div>
          </div>
          <button type="button" class="btn-link-inline" id="accountLogoutBtn" style="color:#B91C1C">Salir</button>
        </div>
        <a href="publicar.html" class="btn-primary btn-full" style="margin-bottom:18px">Crear mi perfil de vendedor</a>
        <h4 style="margin:0 0 8px;font-size:0.9rem">💬 Últimos chats</h4>
        ${chatsHtml}
      `;
      $("#accountLogoutBtn").addEventListener("click", handleLogout);
    } else {
      body.innerHTML = `
        <div id="accountAuthContainer"></div>
        <div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--border-soft)">
          <h4 style="margin:0 0 8px;font-size:0.9rem">💬 Últimos chats</h4>
          ${chatsHtml}
        </div>
      `;
      renderAuthWidget($("#accountAuthContainer"), () => {
        closeAllModals();
        if (PAGE === "publish") renderPublishView(false);
        else if (PAGE === "home") renderHomePage();
        else if (PAGE === "products") renderProductsCatalog();
        else if (PAGE === "stores") renderStoresList();
        else if (PAGE === "store") renderStorePage();
      });
    }

    openModal("accountModal");
  }

  async function handleLogout() {
    if (DB) {
      await DB.auth.signOut();
    }
    state.authUser = null;
    state.myStoreId = null;
    state.isAdmin = false;
    state.myAllProducts = [];
    state.pendingAdminProducts = [];
    updateAccountHeader();
    closeAllModals();
    showToast("Sesión cerrada");
    if (PAGE === "publish") renderPublishView(false);
    else if (PAGE === "home") renderHomePage();
    else if (PAGE === "products") renderProductsCatalog();
    else if (PAGE === "stores") renderStoresList();
    else if (PAGE === "store") renderStorePage();
  }

  // =========================================================================
  // BUSCADOR Y EVENTOS GLOBALES
  // =========================================================================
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
      .filter((s) => s.name.toLowerCase().includes(q))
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
                <span class="suggestion-meta">${escapeHtml(store.name)}</span>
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
              <span class="suggestion-meta">${escapeHtml(s.sellerType || "Tienda local")}</span>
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
        requestDeleteOwnProduct(delOwn.dataset.productId);
        return;
      }

      const editOwn = e.target.closest(".js-edit-own-product");
      if (editOwn) {
        if (PAGE === "publish") {
          startEditProduct(editOwn.dataset.productId);
        } else {
          window.location.href = `publicar.html?editProduct=${encodeURIComponent(editOwn.dataset.productId)}`;
        }
        return;
      }

      const approveBtn = e.target.closest(".js-admin-approve");
      if (approveBtn) {
        approveBtn.disabled = true;
        moderateProduct(approveBtn.dataset.productId, "approved");
        return;
      }

      const rejectBtn = e.target.closest(".js-admin-reject");
      if (rejectBtn) {
        rejectBtn.disabled = true;
        moderateProduct(rejectBtn.dataset.productId, "rejected");
        return;
      }

      if (e.target.closest("[data-close-modal]")) {
        closeAllModals();
        return;
      }

      if (!e.target.closest("#searchWrapper")) {
        const box = $("#searchSuggestions");
        if (box) box.hidden = true;
      }
    });

    $("#confirmDeleteActionBtn")?.addEventListener("click", executeDeleteOwnProduct);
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

  function renderSkeletonsBeforeSync() {
    const productSkeletons = (n) =>
      Array.from({ length: n })
        .map(
          () => `
        <div class="skeleton-card" aria-hidden="true">
          <div class="skeleton-media shimmer"></div>
          <div class="skeleton-body">
            <div class="skeleton-line is-short shimmer"></div>
            <div class="skeleton-line shimmer"></div>
            <div class="skeleton-line is-mid shimmer"></div>
            <div class="skeleton-btn shimmer"></div>
          </div>
        </div>`
        )
        .join("");

    if (PAGE === "home") {
      renderCategoriesLinks();
      const fg = $("#homeFeaturedGrid");
      if (fg) fg.innerHTML = productSkeletons(4);
    } else if (PAGE === "products") {
      renderCategoriesLinks();
      const pg = $("#productsPageGrid");
      if (pg) pg.innerHTML = productSkeletons(8);
    } else if (PAGE === "stores") {
      const sg = $("#storesDirectoryGrid");
      if (sg) {
        sg.innerHTML = Array.from({ length: 6 })
          .map(() => `<div class="skeleton-store shimmer" aria-hidden="true"></div>`)
          .join("");
      }
    }
  }

  // =========================================================================
  // ARRANQUE POR PÁGINA
  // =========================================================================
  async function init() {
    loadLocalPrefs();
    inspectAuthUrlHash();
    mountSharedChrome();
    bindGlobalEvents();
    renderSkeletonsBeforeSync();

    if (DB) {
      DB.auth.onAuthStateChange((event) => {
        if (event === "PASSWORD_RECOVERY") {
          state.passwordRecoveryMode = true;
          state.authBanner = {
            type: "info",
            text: "Elige una nueva contraseña para tu cuenta de iPlaza."
          };
          if (PAGE === "publish") renderPublishView(false);
          else openAccountModal();
        }
      });
    }

    await syncFromSupabase();
    updateAccountHeader();

    if (PAGE === "home") initHomePage();
    else if (PAGE === "products") initProductsPage();
    else if (PAGE === "stores") initStoresPage();
    else if (PAGE === "store") renderStorePage();
    else if (PAGE === "product") renderProductPage();
    else if (PAGE === "publish") initPublishPage();

    if (state.authBanner && PAGE !== "publish") {
      showToast(state.authBanner.text, state.authBanner.type === "success" ? "success" : "info");
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
