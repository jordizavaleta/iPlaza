/* ==========================================================================
   iPlaza — Catálogo base de categorías (sin datos de prueba)
   Todos los vendedores y productos provienen 100% en vivo de Supabase
   ========================================================================== */

window.IPLAZA_DATA = {
  districts: [
    {
      id: "trujillo-centro",
      name: "Trujillo Centro",
      shortName: "Trujillo",
      coverageNote: "Plaza de Armas, Centro Histórico, San Andrés, Primavera y Quintanas."
    },
    {
      id: "victor-larco",
      name: "Víctor Larco Herrera",
      shortName: "Víctor Larco",
      coverageNote: "Av. Larco, California, Vista Alegre, Buenos Aires y Fátima."
    },
    {
      id: "el-golf",
      name: "Urb. El Golf",
      shortName: "El Golf",
      coverageNote: "El Golf, Las Palmas, Real Plaza y alrededores."
    },
    {
      id: "la-esperanza",
      name: "La Esperanza",
      shortName: "La Esperanza",
      coverageNote: "Parte baja, Av. José Gabriel Condorcanqui y Parque Industrial."
    },
    {
      id: "huanchaco",
      name: "Huanchaco",
      shortName: "Huanchaco",
      coverageNote: "Balneario, El Boquerón, Av. La Rivera y Huanchaquito."
    },
    {
      id: "florencia-de-mora",
      name: "Florencia de Mora",
      shortName: "Florencia",
      coverageNote: "Av. 26 de Marzo, Mercado La Hermelinda y zonas urbanas."
    },
    {
      id: "el-porvenir",
      name: "El Porvenir",
      shortName: "El Porvenir",
      coverageNote: "Av. Pumacahua, Río Seco y zona comercial de calzado."
    },
    {
      id: "moche",
      name: "Moche",
      shortName: "Moche",
      coverageNote: "Moche Pueblo, Las Delicias y Miramar."
    },
    {
      id: "laredo",
      name: "Laredo",
      shortName: "Laredo",
      coverageNote: "Centro de Laredo y urbanizaciones cercanas."
    }
  ],

  categories: [
    {
      id: "supermercados",
      name: "Supermercados y abarrotes",
      shortName: "Abarrotes",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 4h2l2.4 10.5a2 2 0 002 1.5h8.8a2 2 0 001.95-1.55L21.5 8H6.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="20" r="1.5" fill="currentColor" stroke="none"/><circle cx="18" cy="20" r="1.5" fill="currentColor" stroke="none"/></svg>`
    },
    {
      id: "moda",
      name: "Moda y accesorios",
      shortName: "Moda",
      icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.2 3.5l4.3 2.5-2.1 4.2-2.4-1.2V20H8V9l-2.4 1.2L3.5 6l4.3-2.5L9.6 5a3 3 0 004.8 0l1.8-1.5z"/></svg>`
    },
    {
      id: "tecnologia",
      name: "Tecnología",
      shortName: "Tecnología",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><circle cx="12" cy="18" r="1" fill="currentColor" stroke="none"/><path d="M10 5.5h4" stroke-linecap="round"/></svg>`
    },
    {
      id: "hogar",
      name: "Hogar y decoración",
      shortName: "Hogar",
      icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3l9-8z"/></svg>`
    },
    {
      id: "belleza",
      name: "Belleza y cuidado personal",
      shortName: "Belleza",
      icon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v2l1.5 2v10a2 2 0 01-2 2h-3a2 2 0 01-2-2V9L7 7V5zm8 3h4v3h-1v8a2 2 0 01-2 2h-1a2 2 0 01-2-2v-8h-1V8h3V6h2v2z"/></svg>`
    },
    {
      id: "deportes",
      name: "Deportes",
      shortName: "Deportes",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><polygon points="12,7.2 15.8,10 14.3,14.5 9.7,14.5 8.2,10" fill="currentColor"/><path d="M12 3v4.2M20.5 9.3l-4.7.7M17.3 19.3l-3-4.8M6.7 19.3l3-4.8M3.5 9.3l4.7.7"/></svg>`
    },
    {
      id: "juguetes",
      name: "Juguetes y regalos",
      shortName: "Regalos",
      icon: `<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="7.5" r="2.5"/><path d="M12 7.5a5 5 0 00-4.9 6.1A4.8 4.8 0 006 17c0 2.2 2 4 6 4s6-1.8 6-4a4.8 4.8 0 00-1.1-3.4A5 5 0 0012 7.5zm-1.5 5a1 1 0 110-2 1 1 0 010 2zm3 0a1 1 0 110-2 1 1 0 010 2z"/></svg>`
    },
    {
      id: "restaurantes",
      name: "Restaurantes y comida",
      shortName: "Comida",
      icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3v7a2.5 2.5 0 005 0V3M8.5 3v18M17 3v18M17 3c2.5 1.5 2.5 6 0 7.5"/></svg>`
    },
    {
      id: "mas",
      name: "Otras Categorías",
      shortName: "Otras Categorías",
      icon: `<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="18" cy="12" r="2.2"/></svg>`
    }
  ],

  stores: [],
  products: []
};
