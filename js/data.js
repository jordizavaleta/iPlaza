/* ==========================================================================
   iPlaza — Datos iniciales realistas de Trujillo, Perú
   Enfoque: Descubrimiento, comparación de precios y contacto directo WhatsApp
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

  stores: [
    {
      id: "mitienda",
      name: "MiTienda",
      sellerType: "Tienda local",
      initials: "MT",
      color: "#1751C5",
      category: "supermercados",
      district: "Trujillo Centro",
      address: "Jr. Pizarro 642, Trujillo Centro",
      rating: 4.8,
      reviews: 120,
      whatsapp: "51944112233",
      schedule: "8:00 am – 8:00 pm",
      verified: true,
      featured: true,
      description: "Tu minimarket de confianza en el centro de Trujillo con abarrotes, frutas frescas y ofertas semanales."
    },
    {
      id: "bodega-don-pepe",
      name: "Bodega Don Pepe",
      sellerType: "Tienda local",
      initials: "DP",
      color: "#0F766E",
      category: "supermercados",
      district: "Víctor Larco Herrera",
      address: "Av. Larco 1120, Víctor Larco",
      rating: 4.7,
      reviews: 86,
      whatsapp: "51944223344",
      schedule: "7:30 am – 9:00 pm",
      verified: true,
      featured: true,
      description: "Abarrotes al por menor y mayor, bebidas, lácteos y frutas selectas del valle de Virú y Chao."
    },
    {
      id: "tech-trujillo",
      name: "TechTrujillo Store",
      sellerType: "Tienda local",
      initials: "TT",
      color: "#2563EB",
      category: "tecnologia",
      district: "Urb. El Golf",
      address: "Av. Prolongación Vallejo 410, Trujillo",
      rating: 4.9,
      reviews: 94,
      whatsapp: "51944334455",
      schedule: "9:30 am – 7:30 pm",
      verified: true,
      featured: true,
      description: "Accesorios tech, audio inalámbrico, periféricos y gadgets con garantía local en Trujillo."
    },
    {
      id: "sabor-norteno",
      name: "Sabor Norteño",
      sellerType: "Tienda local",
      initials: "SN",
      color: "#D97706",
      category: "restaurantes",
      district: "Huanchaco",
      address: "Av. La Rivera 315, Huanchaco",
      rating: 4.9,
      reviews: 158,
      whatsapp: "51944445566",
      schedule: "11:00 am – 5:30 pm",
      verified: true,
      featured: true,
      description: "Cevichería y comida criolla trujillana preparada al instante con pesca fresca del día."
    },
    {
      id: "calzado-porvenir",
      name: "Paso Firme Trujillo",
      sellerType: "Emprendedor",
      initials: "PF",
      color: "#1E40AF",
      category: "moda",
      district: "El Porvenir",
      address: "Av. Pumacahua 890, El Porvenir",
      rating: 4.8,
      reviews: 73,
      whatsapp: "51944556677",
      schedule: "9:00 am – 7:00 pm",
      verified: true,
      featured: false,
      description: "Calzado y zapatillas urbanas hechas en Trujillo. Calidad de exportación directo del taller."
    },
    {
      id: "hogar-primavera",
      name: "Hogar Primavera",
      sellerType: "Tienda local",
      initials: "HP",
      color: "#7C3AED",
      category: "hogar",
      district: "Trujillo Centro",
      address: "Av. España 1480, Trujillo",
      rating: 4.6,
      reviews: 51,
      whatsapp: "51944667788",
      schedule: "9:00 am – 7:00 pm",
      verified: true,
      featured: false,
      description: "Electrodomésticos pequeños, menaje y decoración práctica para tu hogar."
    },
    {
      id: "sport-larco",
      name: "SportLarco",
      sellerType: "Emprendedor",
      initials: "SL",
      color: "#0284C7",
      category: "deportes",
      district: "Víctor Larco Herrera",
      address: "Av. Fátima 290, Víctor Larco",
      rating: 4.7,
      reviews: 44,
      whatsapp: "51944778899",
      schedule: "9:00 am – 7:30 pm",
      verified: true,
      featured: false,
      description: "Artículos deportivos, balones, ropa fitness y accesorios para entrenamiento."
    },
    {
      id: "aura-belleza",
      name: "Aura Dermocosmética",
      sellerType: "Emprendedor",
      initials: "AD",
      color: "#DB2777",
      category: "belleza",
      district: "Urb. El Golf",
      address: "C. Los Pinos 185, El Golf",
      rating: 4.9,
      reviews: 67,
      whatsapp: "51944889900",
      schedule: "10:00 am – 7:00 pm",
      verified: true,
      featured: false,
      description: "Skincare, protectores solares y cuidado facial con asesoría personalizada."
    }
  ],

  products: [
    // 4 Ofertas Destacadas principales
    {
      id: "prod-paneton",
      name: "Panetón Bell's",
      unit: "900 g",
      price: 16.90,
      oldPrice: 19.90,
      isOffer: true,
      featured: true,
      category: "supermercados",
      storeId: "mitienda",
      image: "assets/images/prod-paneton.jpg",
      emoji: "🍞",
      description: "Panetón tradicional suave con pasas y frutas confitadas en bolsa de 900 g. Consulta disponibilidad directo con el comercio.",
      comparisons: [
        { storeId: "mitienda", price: 16.90, note: "En oferta hoy · Trujillo Centro" },
        { storeId: "bodega-don-pepe", price: 17.50, note: "Stock disponible · Víctor Larco" },
        { storeId: "hogar-primavera", price: 18.20, note: "Atención por WhatsApp" }
      ]
    },
    {
      id: "prod-chocolate",
      name: "Chocolate Cuzco",
      unit: "Tableta 90 g",
      price: 5.00,
      oldPrice: 6.20,
      isOffer: true,
      featured: true,
      category: "supermercados",
      storeId: "mitienda",
      image: "assets/images/prod-chocolate.jpg",
      emoji: "🍫",
      description: "Chocolate tradicional para taza elaborado con cacao peruano seleccionado. Tableta rendidora de 90 g.",
      comparisons: [
        { storeId: "mitienda", price: 5.00, note: "En oferta hoy" },
        { storeId: "bodega-don-pepe", price: 5.40, note: "Stock disponible" }
      ]
    },
    {
      id: "prod-leche",
      name: "Leche Gloria",
      unit: "Entera 1 L",
      price: 3.50,
      oldPrice: null,
      isOffer: false,
      featured: true,
      category: "supermercados",
      storeId: "bodega-don-pepe",
      image: "assets/images/prod-leche.jpg",
      emoji: "🥛",
      description: "Leche entera UHT en caja de 1 litro, enriquecida con vitaminas A y D. Consulta por unidad o por paquete.",
      comparisons: [
        { storeId: "bodega-don-pepe", price: 3.50, note: "Mejor precio local" },
        { storeId: "mitienda", price: 3.70, note: "Trujillo Centro" }
      ]
    },
    {
      id: "prod-palta",
      name: "Palta Hass",
      unit: "(kg) · Valle de Virú",
      price: 6.50,
      oldPrice: 7.90,
      isOffer: false,
      featured: true,
      category: "supermercados",
      storeId: "mitienda",
      image: "assets/images/prod-palta.jpg",
      emoji: "🥑",
      description: "Palta Hass fresca seleccionada directo de productores de La Libertad. Cremosa y en punto ideal.",
      comparisons: [
        { storeId: "mitienda", price: 6.50, note: "Cosecha fresca" },
        { storeId: "bodega-don-pepe", price: 6.20, note: "Ahorra S/ 0.30" }
      ]
    },

    // Catálogo extendido por categorías
    {
      id: "prod-audifonos",
      name: "Audífonos Bluetooth Pro ANC",
      unit: "Batería 35h · Inalámbricos",
      price: 119.00,
      oldPrice: 149.00,
      isOffer: true,
      featured: false,
      category: "tecnologia",
      storeId: "tech-trujillo",
      image: "assets/images/prod-audifonos.jpg",
      emoji: "🎧",
      description: "Audífonos inalámbricos over-ear con cancelación activa de ruido, micrófono integrado y carga rápida USB-C.",
      comparisons: [
        { storeId: "tech-trujillo", price: 119.00, note: "Garantía local 6 meses" },
        { storeId: "hogar-primavera", price: 129.00, note: "Trujillo Centro" }
      ]
    },
    {
      id: "prod-zapatillas",
      name: "Zapatillas Urbanas Trujillo Run",
      unit: "Tallas 37 a 43 · Cuero & Malla",
      price: 135.00,
      oldPrice: 165.00,
      isOffer: true,
      featured: false,
      category: "moda",
      storeId: "calzado-porvenir",
      image: "assets/images/prod-zapatillas.jpg",
      emoji: "👟",
      description: "Zapatillas ligeras y cómodas confeccionadas por artesanos trujillanos con planta anatómica antideslizante.",
      comparisons: [
        { storeId: "calzado-porvenir", price: 135.00, note: "Directo de taller" },
        { storeId: "sport-larco", price: 145.00, note: "Stock en Víctor Larco" }
      ]
    },
    {
      id: "prod-ceviche",
      name: "Ceviche Norteño Clásico",
      unit: "Porción generosa + chicha",
      price: 32.00,
      oldPrice: 38.00,
      isOffer: true,
      featured: false,
      category: "restaurantes",
      storeId: "sabor-norteno",
      image: "assets/images/prod-ceviche.jpg",
      emoji: "🍋",
      description: "Pescado fresco del día marinado al momento con limón norteño, camote glaseado, choclo desgranado, yuyo y cancha crocante.",
      comparisons: [
        { storeId: "sabor-norteno", price: 32.00, note: "Preparado al instante · Huanchaco" }
      ]
    },
    {
      id: "prod-cafetera",
      name: "Cafetera Eléctrica Inox 12 Tazas",
      unit: "Filtro permanente · 900W",
      price: 94.90,
      oldPrice: 119.00,
      isOffer: true,
      featured: false,
      category: "hogar",
      storeId: "hogar-primavera",
      image: "assets/images/prod-cafetera.jpg",
      emoji: "☕",
      description: "Cafetera programable con jarra de vidrio templado, sistema antigoteo y placa calefactora automática.",
      comparisons: [
        { storeId: "hogar-primavera", price: 94.90, note: "Disponible hoy" },
        { storeId: "tech-trujillo", price: 99.00, note: "Stock en El Golf" }
      ]
    },
    {
      id: "prod-balon",
      name: "Balón de Fútbol Match Pro N°5",
      unit: "Cosido térmico · Profesional",
      price: 59.00,
      oldPrice: 72.00,
      isOffer: true,
      featured: false,
      category: "deportes",
      storeId: "sport-larco",
      image: "assets/images/prod-balon.jpg",
      emoji: "⚽",
      description: "Balón oficial N°5 resistente a césped sintético y natural. Excelente bote y durabilidad.",
      comparisons: [
        { storeId: "sport-larco", price: 59.00, note: "Consulta colores por WhatsApp" }
      ]
    },
    {
      id: "prod-skincare",
      name: "Dúo Hidratante Facial + Sérum",
      unit: "Crema 50 ml + Sérum 30 ml",
      price: 68.00,
      oldPrice: 82.00,
      isOffer: true,
      featured: false,
      category: "belleza",
      storeId: "aura-belleza",
      image: "assets/images/prod-skincare.jpg",
      emoji: "🧴",
      description: "Rutina hidratante con ácido hialurónico y niacinamida. Ideal para piel mixta y sensible.",
      comparisons: [
        { storeId: "aura-belleza", price: 68.00, note: "Asesoría directa por WhatsApp" }
      ]
    },
    {
      id: "prod-regalo-box",
      name: "Box Regalo Trujillano Dulce",
      unit: "King Kong + Chocotejas + Taza",
      price: 44.00,
      oldPrice: null,
      isOffer: false,
      featured: false,
      category: "juguetes",
      storeId: "mitienda",
      image: "",
      emoji: "🎁",
      description: "Caja de regalo personalizada con dulces norteños artesanales y tarjeta dedicatoria.",
      comparisons: [
        { storeId: "mitienda", price: 44.00, note: "Personalizable por WhatsApp" }
      ]
    },
    {
      id: "prod-pack-desayuno",
      name: "Pack Desayuno Familiar",
      unit: "Café + Leche + Panetón + Mantequilla",
      price: 34.50,
      oldPrice: 41.00,
      isOffer: true,
      featured: false,
      category: "mas",
      storeId: "bodega-don-pepe",
      image: "",
      emoji: "🧺",
      description: "Combo ahorro pensado para familias en Trujillo. Consulta disponibilidad directo con la bodega.",
      comparisons: [
        { storeId: "bodega-don-pepe", price: 34.50, note: "Mejor precio del pack" },
        { storeId: "mitienda", price: 35.90, note: "Trujillo Centro" }
      ]
    }
  ]
};
