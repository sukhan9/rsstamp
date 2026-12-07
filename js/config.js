/**
 * ============================================================================
 * R.S ENTERPRISES — CENTRAL BUSINESS, PRODUCT & STUDIO CONFIGURATION
 * ============================================================================
 * Preserves 100% of verified business details, exact 15 stamp sizes, M.R.P.,
 * refilling rates, ready-made stamps, ink colours, reviews, and templates.
 * ============================================================================
 */

window.RS_CONFIG = {
  site: {
    domain: "https://rsstamp.com",
    defaultLanguage: "en"
  },

  homepage: {
    promoEnabled: false,
    promoBadge: "BADDI SPECIAL",
    promoText: "Fast custom Sun Stamper & Rubber Stamps — Urgent orders ready same day!",
    promoLinkText: "Design Your Stamp",
    promoLinkHref: "creator.html",
    heroEyebrow: "CUSTOM STAMPS & INDUSTRIAL MARKING • BADDI",
    heroTitle: "Your Stamp.\nYour Identity.",
    heroLead: "Design personalised stamps online and explore precision marking, coding and printing solutions for your business.",
    heroCtaPrimary: "Design Your Stamp",
    heroCtaSecondary: "Explore Products"
  },

  business: {
    name: "R.S Enterprises",
    tagline: "Solutions of Marking, Coding & Printing",
    owner: "Sukhvinder Singh",
    category: "Rubber stamp store",
    addressPrimary:
      "Village Katha, Opp. S P Office, Baddi-Brotiwala Road, Baddi, Himachal Pradesh 174103",
    addressMapsAlt: "Baddi - Jhar Majri Rd, Baddi, Himachal Pradesh 174103",
    plusCode: "WRJC+8Q Baddi, Himachal Pradesh",
    coordinates: {
      lat: 30.9308517,
      lng: 76.8219752
    },
    phonePrimary: "+917814432355",
    phonePrimaryRaw: "+917814432355",
    whatsappNumberIntl: "917814432355",
    phoneSecondary: "+919501868925",
    phoneSecondaryRaw: "+919501868925",
    email: "bbrs355@gmail.com",
    hours: {
      monSat: "Monday to Saturday: 9:00 AM to 9:00 PM",
      sunday: "Sunday: 9:00 AM to 12:00 PM",
      short: "Mon–Sat 9 AM – 9 PM | Sun 9 AM – 12 PM"
    },
    rating: {
      stars: 4.7,
      reviewCount: 23,
      summary: "Good quality and good service"
    },
    googleMapsUrl:
      "https://www.google.com/maps/place/Rs+Enterprises/@30.9308517,76.8219752,17z/data=!3m1!4b1!4m6!3m5!1s0x390ff5028ac7cc87:0x47d185799eb837f8!8m2!3d30.9308517!4d76.8219752!16s%2Fg%2F11j37kfz4m"
  },

  currency: "₹",
  currencyCode: "INR",
  priceLabel: "M.R.P.",

  inkColors: [
    { id: "blue", name: "Blue", hex: "#155EEF", darkHex: "#0F3FA8", rgb: [21, 94, 239] },
    { id: "red", name: "Red", hex: "#DC2626", darkHex: "#991B1B", rgb: [220, 38, 38] },
    { id: "green", name: "Green", hex: "#15803D", darkHex: "#14532D", rgb: [21, 128, 61] },
    { id: "purple", name: "Purple", hex: "#6B21A8", darkHex: "#4C1D95", rgb: [107, 33, 168] },
    { id: "black", name: "Black", hex: "#111827", darkHex: "#030712", rgb: [17, 24, 39] }
  ],

  stampKinds: [
    {
      id: "pre-ink",
      name: "Pre-Ink Sun Stamper",
      shortName: "Pre-Ink (Sun Stamper)",
      subtitle: "Taiyo Sun Stamper Japan (Addprint) — Sharp computerised flash impression, no ink pad needed"
    },
    {
      id: "rubber",
      name: "Rubber Stamp",
      shortName: "Rubber Stamp",
      subtitle: "Custom rubber stamp / traditional handle or self-inking mount"
    }
  ],

  /**
   * Exact 15 Stamp Sizes, Dimensions, M.R.P. & Refilling Rates
   */
  stampSizes: [
    {
      id: "Type-A",
      sizeName: "Size A",
      typeName: "Type-A",
      dimensions: "23x63mm",
      widthMm: 63,
      heightMm: 23,
      shape: "rectangle",
      mrp: 430,
      refillPrice: 75,
      bestSeller: true,
      maxLines: 5,
      notes: "Popular 3–5 line company address, proprietor, director, or doctor stamp"
    },
    {
      id: "Type-B",
      sizeName: "Size B",
      typeName: "Type-B",
      dimensions: "17x59mm",
      widthMm: 59,
      heightMm: 17,
      shape: "rectangle",
      mrp: 385,
      refillPrice: 75,
      bestSeller: true,
      maxLines: 4,
      notes: "Slim 2–4 line name, designation & proprietor stamp"
    },
    {
      id: "Type-C",
      sizeName: "Size C",
      typeName: "Type-C",
      dimensions: "16x32mm",
      widthMm: 32,
      heightMm: 16,
      shape: "rectangle",
      mrp: 290,
      refillPrice: 50,
      bestSeller: false,
      maxLines: 2,
      notes: "Compact rectangular stamp for initials, short codes & small seals"
    },
    {
      id: "Type-D",
      sizeName: "Size D",
      typeName: "Type-D",
      dimensions: "43x14mm",
      widthMm: 43,
      heightMm: 14,
      shape: "rectangle",
      mrp: 325,
      refillPrice: 50,
      bestSeller: false,
      maxLines: 2,
      notes: "Neat single or two-line stamp for dates, names & office marks"
    },
    {
      id: "Type-E",
      sizeName: "Size E",
      typeName: "Type-E",
      dimensions: "12x45mm",
      widthMm: 45,
      heightMm: 12,
      shape: "rectangle",
      mrp: 290,
      refillPrice: 50,
      bestSeller: false,
      maxLines: 2,
      notes: "Slim single-line designation, A/c Payee, or signature stamp"
    },
    {
      id: "Pocket",
      sizeName: "Size Pocket",
      typeName: "Pocket Stamp",
      dimensions: "21x63mm",
      widthMm: 63,
      heightMm: 21,
      shape: "rectangle",
      mrp: 430,
      refillPrice: 50,
      bestSeller: true,
      maxLines: 4,
      notes: "Portable pocket-carry pre-ink stamp for field, doctors & sales staff"
    },
    {
      id: "Type-Q",
      sizeName: "Size Q",
      typeName: "Type-Q",
      dimensions: "40x40mm",
      widthMm: 40,
      heightMm: 40,
      shape: "round",
      mrp: 450,
      refillPrice: 75,
      bestSeller: true,
      maxLines: 4,
      notes: "Standard round company seal, school & official circular stamp"
    },
    {
      id: "Type-R",
      sizeName: "Size R",
      typeName: "Type-R",
      dimensions: "31x31mm",
      widthMm: 31,
      heightMm: 31,
      shape: "round",
      mrp: 385,
      refillPrice: 50,
      bestSeller: false,
      maxLines: 3,
      notes: "Medium round seal for verified / QC / department stamps"
    },
    {
      id: "Type-S",
      sizeName: "Size S",
      typeName: "Type-S",
      dimensions: "50x50mm",
      widthMm: 50,
      heightMm: 50,
      shape: "round",
      mrp: 615,
      refillPrice: 100,
      bestSeller: false,
      maxLines: 5,
      notes: "Large round seal with detailed circular text and central logo"
    },
    {
      id: "Type-T",
      sizeName: "Size T",
      typeName: "Type-T",
      dimensions: "60x90mm",
      widthMm: 90,
      heightMm: 60,
      shape: "rectangle",
      isDistributionTable: true,
      mrp: 950,
      refillPrice: 100,
      bestSeller: false,
      maxLines: 8,
      notes: "Extra-large distribution table stamp (60x90mm)"
    },
    {
      id: "Type-X",
      sizeName: "Size X",
      typeName: "Type-X",
      dimensions: "32x67mm",
      widthMm: 67,
      heightMm: 32,
      shape: "rectangle",
      mrp: 540,
      refillPrice: 75,
      bestSeller: false,
      maxLines: 6,
      notes: "Large rectangular block for full address, GSTIN & company logo"
    },
    {
      id: "Type-Y",
      sizeName: "Size Y",
      typeName: "Type-Y",
      dimensions: "33x52mm",
      widthMm: 52,
      heightMm: 33,
      shape: "oval",
      mrp: 500,
      refillPrice: 75,
      bestSeller: false,
      maxLines: 4,
      notes: "Classic oval seal for institutions, approvals & curved logos"
    },
    {
      id: "Type-J",
      sizeName: "Size J",
      typeName: "Type-J",
      dimensions: "20x20mm",
      widthMm: 20,
      heightMm: 20,
      shape: "round",
      mrp: 275,
      refillPrice: 50,
      bestSeller: false,
      maxLines: 2,
      notes: "Small round inspection, OK, or QC check stamp"
    },
    {
      id: "Type-K",
      sizeName: "Size K",
      typeName: "Type-K",
      dimensions: "15x15mm",
      widthMm: 15,
      heightMm: 15,
      shape: "round",
      mrp: 240,
      refillPrice: 50,
      bestSeller: false,
      maxLines: 2,
      notes: "Mini round initial / batch check stamp"
    },
    {
      id: "Type-P",
      sizeName: "Size P",
      typeName: "Type-P",
      dimensions: "24x24mm",
      widthMm: 24,
      heightMm: 24,
      shape: "square",
      mrp: null,
      refillPrice: null,
      bestSeller: false,
      maxLines: 3,
      notes: "Compact 24x24mm square stamp — Ask for price"
    }
  ],

  /**
   * Ready-Made Stamps from the catalogue.
   * Only OFFICE COPY has fixed M.R.P. ₹190; others show "Ask for price".
   */
  readyMadeStamps: [
    { id: "office-copy", name: "OFFICE COPY", mrp: 190, suggestedSizeId: "Type-D", templateId: "office-copy" },
    { id: "cash-received", name: "CASH RECEIVED", mrp: null, suggestedSizeId: "Type-B", templateId: "cash-received" },
    { id: "cash-paid", name: "CASH PAID", mrp: null, suggestedSizeId: "Type-B", templateId: "cash-paid" },
    { id: "duplicate", name: "DUPLICATE", mrp: null, suggestedSizeId: "Type-D", templateId: "duplicate" },
    { id: "please-note", name: "PLEASE NOTE", mrp: null, suggestedSizeId: "Type-D", templateId: "please-note" },
    { id: "by-courier", name: "BY COURIER", mrp: null, suggestedSizeId: "Type-D", templateId: "by-courier" },
    { id: "speed-post", name: "SPEED-POST", mrp: null, suggestedSizeId: "Type-D", templateId: "speed-post" },
    { id: "ac-payee-only", name: "A/c Payee only", mrp: null, suggestedSizeId: "Type-E", templateId: "ac-payee" },
    { id: "posted", name: "POSTED", mrp: null, suggestedSizeId: "Type-C", templateId: "posted" }
  ],

  /**
   * Complete Shop Product Catalogue (all images WebP optimized)
   */
  products: [
    {
      id: "sun-stamper",
      name: "Sun Stamper / Taiyo Sun Stamper Japan — Computerised Pre-Ink Stamps (Addprint)",
      shortName: "Sun Stamper Pre-Ink Stamps",
      category: "Custom Pre-Ink Stamps",
      categoryGroup: "Stamps",
      badge: "Best Seller",
      image: "images/sun-stamper-rs.webp",
      gallery: ["images/sun-stamper-rs.webp", "images/sun-stamper-hero.webp", "images/sun-stamper-collection.webp", "images/size-chart.webp"],
      description:
        "Genuine Taiyo Sun Stamper Japan (Addprint) computerised pre-ink stamps delivering razor-sharp, smudge-free impressions without a separate ink pad.",
      priceType: "mrp",
      minPrice: 240,
      maxPrice: 950,
      priceNote: "M.R.P. ₹240 – ₹950 (15 sizes)",
      customizable: true,
      defaultSizeId: "Type-A",
      stockQty: 45,
      lowStockThreshold: 10,
      enabled: true,
      specs: {
        "Technology": "Computerised Flash Pre-Ink (Taiyo Sun Stamper / Addprint)",
        "Available Shapes": "Rectangle, Round, Oval, Square, Pocket",
        "Ink Colours": "Blue, Red, Green, Purple, Black",
        "Refilling": "Supported in-shop (₹50 – ₹100 by size)"
      },
      applications: ["Company Address & GST Seals", "Proprietor / Director / Authorised Signatory", "Doctor & Clinic Stamps", "Round Official & College Seals"]
    },
    {
      id: "rubber-stereo-batch",
      name: "Rubber Stereo Batch",
      shortName: "Rubber Stereo Batch",
      category: "Pharmaceutical Products",
      categoryGroup: "Pharma & Coding",
      badge: "Batch Coding",
      image: "images/rubber-stereo-batch.webp",
      gallery: ["images/rubber-stereo-batch.webp", "images/brass-dies-dark.webp"],
      description:
        "Precision-moulded rubber stereos for batch number, manufacturing date, expiry date, and M.R.P. coding on cartons, pouches, and packaging lines.",
      priceType: "quote",
      minPrice: null,
      maxPrice: null,
      priceNote: "Ask for price (Custom Quote)",
      customizable: false,
      b2b: true,
      stockQty: 60,
      lowStockThreshold: 15,
      enabled: true,
      specs: {
        "Material": "High-durometer industrial coding rubber",
        "Coding Data": "Batch No., MFD, EXP, M.R.P., Incl. of all taxes",
        "Mounting": "Compatible with Double Side Foam Tape / Cotton Tape"
      },
      applications: ["Pharmaceutical Cartons", "FMCG & Packaging Pouches", "Batch & Expiry Overprinting"]
    },
    {
      id: "rubber-stamps",
      name: "All kinds of Rubber Stamps",
      shortName: "All Kinds of Rubber Stamps",
      category: "Rubber Stamps",
      categoryGroup: "Stamps",
      badge: "Custom Made",
      image: "images/shop-counter.webp",
      gallery: ["images/shop-counter.webp", "images/sun-stamper-collection.webp", "images/size-chart.webp"],
      description:
        "Custom rubber stamps for offices, doctors, lawyers, chartered accountants, schools, shops, and industrial dispatch in rectangular, round, oval, pocket, and table formats.",
      priceType: "mrp",
      minPrice: 190,
      maxPrice: 950,
      priceNote: "Ready-made from ₹190 · Custom sizes available",
      customizable: true,
      defaultSizeId: "Type-B",
      stockQty: 50,
      lowStockThreshold: 10,
      enabled: true,
      specs: {
        "Types": "Pre-ink, Self-inking, Traditional Handle & Ready-Made",
        "Languages": "English, Hindi (Devanagari), Punjabi (Gurmukhi)",
        "Ink Colours": "Blue, Red, Green, Purple, Black"
      },
      applications: ["Office & Accounting Dispatch", "Shops & Retail Billing", "Advocates, CAs & Institutions"]
    },
    {
      id: "pocket-stamps",
      name: "Pocket Stamps (Sun Stamper Portable 21x63mm)",
      shortName: "Pocket Stamps",
      category: "Pocket Stamps",
      categoryGroup: "Stamps",
      badge: "Portable",
      image: "images/sun-stamper-collection.webp",
      gallery: ["images/sun-stamper-collection.webp", "images/sun-stamper-rs.webp"],
      description:
        "Compact pocket-carry pre-ink stamp (21x63mm) built for doctors, field executives, site engineers, and visiting signatories.",
      priceType: "mrp",
      minPrice: 430,
      maxPrice: 430,
      priceNote: "M.R.P. ₹430 (Refill ₹50)",
      customizable: true,
      defaultSizeId: "Pocket",
      stockQty: 24,
      lowStockThreshold: 6,
      enabled: true,
      specs: {
        "Dimensions": "21x63mm",
        "M.R.P.": "₹430",
        "Refilling Price": "₹50",
        "Ink Colours": "Blue, Red, Green, Purple, Black"
      },
      applications: ["Doctors on Rounds", "Field Sales & Delivery Verification", "Site Managers & Proprietors"]
    },
    {
      id: "brass-pharma-dies",
      name: "Brass Pharma Letters / Dies",
      shortName: "Brass Pharma Letters / Dies",
      category: "Pharmaceutical Products",
      categoryGroup: "Pharma & Coding",
      badge: "Pharma Grade",
      image: "images/brass-dies-dark.webp",
      gallery: ["images/brass-dies-dark.webp", "images/pharma-brass-dies.webp"],
      description:
        "Precision-machined brass letters, numerals, and dies for batch coding, expiry, M.R.P., and manufacturing date marking on pharma packaging lines in Baddi.",
      priceType: "quote",
      minPrice: null,
      maxPrice: null,
      priceNote: "Quote based on font size & set",
      customizable: false,
      b2b: true,
      stockQty: 40,
      lowStockThreshold: 8,
      enabled: true,
      specs: {
        "Material": "Precision CNC-machined solid brass",
        "Characters": "Letters A–Z, Numerals 0–9, LOT, EXP, MFG, Batch Blocks",
        "Supply Mode": "Individual pieces, full sets & repeat orders"
      },
      applications: ["Blister & Carton Coding Machines", "Hot-Foil & Embossing Coders", "Pharmaceutical Production Lines"]
    },
    {
      id: "embossing-block",
      name: "Embossing Block",
      shortName: "Embossing Block",
      category: "Pharmaceutical Products",
      categoryGroup: "Pharma & Coding",
      badge: "Industrial",
      image: "images/pharma-brass-dies.webp",
      gallery: ["images/pharma-brass-dies.webp", "images/brass-dies-dark.webp"],
      description:
        "Custom-engraved embossing blocks for cartons, labels, blister packs, and official seals engineered for crisp raised impressions.",
      priceType: "quote",
      minPrice: null,
      maxPrice: null,
      priceNote: "Custom quote on artwork & size",
      customizable: false,
      b2b: true,
      stockQty: 18,
      lowStockThreshold: 5,
      enabled: true,
      specs: {
        "Material": "Engraved brass / steel block",
        "Customisation": "Made to artwork, logo, or technical drawing"
      },
      applications: ["Pharmaceutical Packaging Cartons", "Security & Brand Embossing", "Official Raised Seals"]
    },
    {
      id: "blister-mats",
      name: "Blister Mats",
      shortName: "Blister Mats",
      category: "Pharmaceutical Products",
      categoryGroup: "Pharma & Coding",
      badge: "Pharma Packaging",
      image: "images/pharma-brass-dies.webp",
      gallery: ["images/pharma-brass-dies.webp"],
      description:
        "Durable blister mats engineered for pharmaceutical blister packing machines and coding stations.",
      priceType: "quote",
      minPrice: null,
      maxPrice: null,
      priceNote: "Ask for size & quantity quote",
      customizable: false,
      b2b: true,
      stockQty: 22,
      lowStockThreshold: 5,
      enabled: true,
      specs: {
        "Application": "Pharmaceutical blister packing & coding lines",
        "Supply": "Standard & custom machine sizes"
      },
      applications: ["Tablet & Capsule Blister Lines", "Coding & Sealing Support"]
    },
    {
      id: "inks",
      name: "Inks (Stamp & Industrial Coding Inks)",
      shortName: "Stamp & Coding Inks",
      category: "Industrial Consumables",
      categoryGroup: "Consumables",
      badge: "5 Colours",
      image: "images/ink-bottles-5colors.webp",
      gallery: ["images/ink-bottles-5colors.webp", "images/inks-and-tapes.webp"],
      description:
        "High-clarity pre-ink stamper inks and industrial marking/coding inks in Blue, Red, Green, Purple, and Black for sharp impressions.",
      priceType: "quote",
      minPrice: null,
      maxPrice: null,
      priceNote: "Available in shop & bulk",
      customizable: false,
      b2b: true,
      stockQty: 85,
      lowStockThreshold: 15,
      enabled: true,
      specs: {
        "Available Colours": "Blue, Red, Green, Purple, Black",
        "Compatibility": "Pre-ink Sun Stamper & Industrial Coding Units"
      },
      applications: ["Pre-Ink Stamp Refilling", "Carton & Batch Coding", "Office & Warehouse Marking"]
    },
    {
      id: "ink-reducer",
      name: "Ink Reducer",
      shortName: "Ink Reducer",
      category: "Industrial Consumables",
      categoryGroup: "Consumables",
      badge: "Coding Supply",
      image: "images/inks-and-tapes.webp",
      gallery: ["images/inks-and-tapes.webp"],
      description:
        "Compatible ink reducer / thinner to maintain ideal ink viscosity on industrial batch coding and printing units.",
      priceType: "quote",
      minPrice: null,
      maxPrice: null,
      priceNote: "Ask for price",
      customizable: false,
      b2b: true,
      stockQty: 30,
      lowStockThreshold: 8,
      enabled: true,
      specs: {
        "Function": "Viscosity adjustment for coding & marking inks",
        "Supply": "Shop & factory bulk packs"
      },
      applications: ["Batch Coding Printers", "Production Line Ink Maintenance"]
    },
    {
      id: "roller-cleaner",
      name: "Roller Cleaner",
      shortName: "Roller Cleaner",
      category: "Industrial Consumables",
      categoryGroup: "Consumables",
      badge: "Maintenance",
      image: "images/inks-and-tapes.webp",
      gallery: ["images/inks-and-tapes.webp"],
      description:
        "Effective roller cleaner solution to remove dried ink build-up and keep coding rollers, stereos, and print heads performing cleanly.",
      priceType: "quote",
      minPrice: null,
      maxPrice: null,
      priceNote: "Ask for price",
      customizable: false,
      b2b: true,
      stockQty: 26,
      lowStockThreshold: 8,
      enabled: true,
      specs: {
        "Use": "Cleans coding rollers, rubber stereos & brass dies",
        "Benefits": "Prevents smudging and extends stereo life"
      },
      applications: ["Coding Machine Maintenance", "Stereo & Brass Die Cleaning"]
    },
    {
      id: "foam-cotton-tape",
      name: "Double Side Foam Tape / Cotton Tape",
      shortName: "Double Side Foam / Cotton Tape",
      category: "Industrial Consumables",
      categoryGroup: "Consumables",
      badge: "Mounting",
      image: "images/inks-and-tapes.webp",
      gallery: ["images/inks-and-tapes.webp"],
      description:
        "Industrial-grade double side foam tape and cotton tape for mounting rubber stereos, printing plates, and coding blocks securely.",
      priceType: "quote",
      minPrice: null,
      maxPrice: null,
      priceNote: "Ask for price",
      customizable: false,
      b2b: true,
      stockQty: 35,
      lowStockThreshold: 10,
      enabled: true,
      specs: {
        "Variants": "Double Side Foam Tape, Cotton Mounting Tape",
        "Grip": "High-tack industrial adhesive for production cylinders"
      },
      applications: ["Mounting Rubber Stereos", "Flexo & Carton Printing Plates"]
    },
    {
      id: "stamp-refilling",
      name: "Stamp Refilling Service",
      shortName: "Stamp Refilling Service",
      category: "Stamp Refilling",
      categoryGroup: "Services",
      badge: "From ₹50",
      image: "images/stamp-refilling.webp",
      gallery: ["images/stamp-refilling.webp", "images/ink-bottles-5colors.webp"],
      description:
        "In-shop computerised pre-ink stamp refilling using genuine Sun Stamper / matching ink in Blue, Red, Green, Purple, and Black.",
      priceType: "mrp",
      minPrice: 50,
      maxPrice: 100,
      priceNote: "₹50 – ₹100 by stamp size",
      customizable: false,
      link: "refilling.html",
      stockQty: 99,
      lowStockThreshold: 10,
      enabled: true,
      specs: {
        "Rates": "₹50 / ₹75 / ₹100 depending on stamp size (Type-P: Ask for price)",
        "Ink Colours": "Blue, Red, Green, Purple, Black",
        "Service Location": "Village Katha, Opp. S P Office, Baddi"
      },
      applications: ["Pre-Ink Sun Stamper Refill", "Restoring Faded Office & Seal Impressions"]
    }
  ],

  /**
   * 8 Visual Categories + 8 Profession Presets
   */
  categories: [
    { id: "Custom Pre-Ink Stamps", title: "Custom Pre-Ink Stamps", subtitle: "Sun Stamper Japan (₹240–₹950)", image: "images/sun-stamper-rs.webp", href: "products.html?cat=Custom+Pre-Ink+Stamps" },
    { id: "Rubber Stamps", title: "Rubber Stamps", subtitle: "Custom offices & institutions", image: "images/shop-counter.webp", href: "products.html?cat=Rubber+Stamps" },
    { id: "Round Seals", title: "Round & Oval Seals", subtitle: "Type-Q, R, S, J, K & Y", image: "images/size-chart.webp", href: "products.html?shape=round" },
    { id: "Pocket Stamps", title: "Pocket Stamps", subtitle: "Portable 21x63mm (₹430)", image: "images/sun-stamper-collection.webp", href: "creator.html?size=Pocket" },
    { id: "Ready-Made Stamps", title: "Ready-Made Stamps", subtitle: "Office Copy (₹190), Cash Paid & more", image: "images/sun-stamper-hero.webp", href: "products.html#ready-made" },
    { id: "Stamp Refilling", title: "Stamp Refilling", subtitle: "5 ink colours from ₹50", image: "images/stamp-refilling.webp", href: "refilling.html" },
    { id: "Pharmaceutical Products", title: "Pharmaceutical Products", subtitle: "Brass Dies, Stereos, Embossing", image: "images/brass-dies-dark.webp", href: "pharma-b2b.html" },
    { id: "Industrial Consumables", title: "Industrial Consumables", subtitle: "Inks, Reducer, Cleaner & Tapes", image: "images/inks-and-tapes.webp", href: "pharma-b2b.html#consumables" }
  ],

  professions: [
    {
      id: "doctors",
      label: "Doctors",
      summary: "Pocket stamps (₹430), compact Name/Designation stamps (Type-B ₹385) and clinic seals.",
      recommendedSizes: ["Type-B", "Pocket", "Type-A"],
      templateIds: ["doctor", "rs-enterprises-default"]
    },
    {
      id: "lawyers",
      label: "Lawyers",
      summary: "Advocate seals, notarised/attested stamps, and round court seals (Type-Q ₹450).",
      recommendedSizes: ["Type-B", "Type-Q", "Type-A"],
      templateIds: ["advocate", "company-seal"]
    },
    {
      id: "ca",
      label: "Chartered Accountants",
      summary: "Partner signatory stamps, UDIN/firm seals, Verified & Certified True Copy stamps.",
      recommendedSizes: ["Type-A", "Type-Q", "Type-X"],
      templateIds: ["chartered-accountant", "authorised-signatory", "company-seal"]
    },
    {
      id: "schools",
      label: "Schools and Colleges",
      summary: "Principal stamps, circular institute seals (Type-Q/S), Office Copy & Fee Received stamps.",
      recommendedSizes: ["Type-Q", "Type-S", "Type-A"],
      templateIds: ["principal-college", "school", "college", "office-copy"]
    },
    {
      id: "shops",
      label: "Shops",
      summary: "Proprietor stamps, Cash Received, Cash Paid, Duplicate, and shop address stamps.",
      recommendedSizes: ["Type-A", "Type-B", "Type-D"],
      templateIds: ["proprietor", "cash-received", "cash-paid", "duplicate"]
    },
    {
      id: "corporate",
      label: "Corporate Offices",
      summary: "Director & Authorised Signatory stamps, A/c Payee, Distribution Table (Type-T ₹950).",
      recommendedSizes: ["Type-A", "Type-T", "Type-E"],
      templateIds: ["director", "authorised-signatory", "distribution-table", "ac-payee"]
    },
    {
      id: "pharma",
      label: "Pharmaceutical Companies",
      summary: "Brass Pharma Letters/Dies, Rubber Stereo Batch, Blister Mats, Embossing Blocks & QC seals.",
      recommendedSizes: ["Type-R", "Type-J", "Type-T"],
      templateIds: ["company-address", "distribution-table", "posted"]
    },
    {
      id: "manufacturers",
      label: "Manufacturers",
      summary: "Coding Inks, Ink Reducer, Roller Cleaner, Double Side Foam/Cotton Tape & Dispatch stamps.",
      recommendedSizes: ["Type-X", "Type-T", "Type-D"],
      templateIds: ["company-address", "duplicate", "posted"]
    }
  ],

  /**
   * 22 Professional Templates (preserving all existing + requested library)
   */
  creatorTemplates: [
    {
      id: "rs-enterprises-default",
      label: "R.S Enterprises — Proprietor / Director",
      category: "Office",
      sizeId: "Type-A",
      inkColor: "blue",
      align: "center",
      border: "single",
      bold: true,
      fontSize: 15,
      lines: ["R.S ENTERPRISES", "Proprietor", "Director", "Auth. Signatory"]
    },
    {
      id: "proprietor",
      label: "Proprietor",
      category: "Business",
      sizeId: "Type-B",
      inkColor: "blue",
      align: "center",
      border: "single",
      bold: true,
      fontSize: 15,
      lines: ["For [ENTERPRISE NAME]", "", "Proprietor"]
    },
    {
      id: "director",
      label: "Director",
      category: "Corporate",
      sizeId: "Type-B",
      inkColor: "blue",
      align: "center",
      border: "none",
      bold: true,
      fontSize: 15,
      lines: ["For [COMPANY PVT. LTD.]", "", "Director"]
    },
    {
      id: "authorised-signatory",
      label: "Authorised Signatory",
      category: "Corporate",
      sizeId: "Type-A",
      inkColor: "blue",
      align: "center",
      border: "single",
      bold: true,
      fontSize: 15,
      lines: ["For [COMPANY NAME]", "", "Authorised Signatory"]
    },
    {
      id: "company-address",
      label: "Company Address",
      category: "Business",
      sizeId: "Type-A",
      inkColor: "blue",
      align: "center",
      border: "single",
      bold: true,
      fontSize: 14,
      lines: ["[COMPANY NAME]", "[Plot / Street Address]", "[City, State — PIN Code]", "GSTIN: [Placeholder]"]
    },
    {
      id: "doctor",
      label: "Doctor",
      category: "Medical",
      sizeId: "Type-B",
      inkColor: "blue",
      align: "center",
      border: "none",
      bold: true,
      fontSize: 15,
      lines: ["Dr. [Full Name]", "M.B.B.S., M.D.", "General Practitioner"]
    },
    {
      id: "advocate",
      label: "Advocate",
      category: "Legal",
      sizeId: "Type-B",
      inkColor: "black",
      align: "center",
      border: "single",
      bold: true,
      fontSize: 15,
      lines: ["[ADVOCATE NAME]", "ADVOCATE", "Enrol. No. [Placeholder]"]
    },
    {
      id: "chartered-accountant",
      label: "Chartered Accountant",
      category: "Finance",
      sizeId: "Type-A",
      inkColor: "blue",
      align: "center",
      border: "single",
      bold: true,
      fontSize: 14,
      lines: ["For [FIRM NAME] & CO.", "Chartered Accountants", "Partner / M. No. [XXXX]"]
    },
    {
      id: "principal-college",
      label: "Principal / College",
      category: "Education",
      sizeId: "Type-Q",
      inkColor: "purple",
      align: "center",
      border: "round",
      bold: true,
      fontSize: 14,
      lines: ["PRINCIPAL", "[INSTITUTE NAME]", "[CITY / STATE]"]
    },
    {
      id: "school",
      label: "School",
      category: "Education",
      sizeId: "Type-Q",
      inkColor: "blue",
      align: "center",
      border: "round",
      bold: true,
      fontSize: 14,
      lines: ["[PUBLIC SCHOOL NAME]", "PRINCIPAL", "[CITY / PIN]"]
    },
    {
      id: "college",
      label: "College",
      category: "Education",
      sizeId: "Type-S",
      inkColor: "purple",
      align: "center",
      border: "round",
      bold: true,
      fontSize: 14,
      lines: ["[COLLEGE OF EDUCATION]", "OFFICE SEAL", "[DISTRICT / STATE]"]
    },
    {
      id: "company-seal",
      label: "Company Seal",
      category: "Round Seals",
      sizeId: "Type-Q",
      inkColor: "blue",
      align: "center",
      border: "round",
      bold: true,
      fontSize: 14,
      lines: ["[COMPANY PVT. LTD.]", "COMMON SEAL", "[CITY / STATE]"]
    },
    {
      id: "society",
      label: "Society",
      category: "Round Seals",
      sizeId: "Type-Q",
      inkColor: "green",
      align: "center",
      border: "round",
      bold: true,
      fontSize: 14,
      lines: ["[WELFARE SOCIETY]", "REGD. SEAL", "PRESIDENT"]
    },
    {
      id: "for-president",
      label: "For [Company] — President",
      category: "Corporate",
      sizeId: "Type-A",
      inkColor: "blue",
      align: "center",
      border: "none",
      bold: true,
      fontSize: 16,
      lines: ["For [Company Name]", "", "President"]
    },
    {
      id: "cash-received",
      label: "Cash Received",
      category: "Accounting",
      sizeId: "Type-A",
      inkColor: "green",
      align: "center",
      border: "double",
      bold: true,
      fontSize: 15,
      lines: ["CASH RECEIVED", "With Thanks", "Date: ____/____/20____", "For [Company Name]"]
    },
    {
      id: "cash-paid",
      label: "Cash Paid",
      category: "Accounting",
      sizeId: "Type-B",
      inkColor: "red",
      align: "center",
      border: "double",
      bold: true,
      fontSize: 15,
      lines: ["CASH PAID", "Date: ____/____/20____", "Auth. Signatory"]
    },
    {
      id: "office-copy",
      label: "Office Copy",
      category: "Ready-Made",
      sizeId: "Type-D",
      inkColor: "red",
      align: "center",
      border: "single",
      bold: true,
      fontSize: 17,
      lines: ["OFFICE COPY"]
    },
    {
      id: "duplicate",
      label: "Duplicate",
      category: "Ready-Made",
      sizeId: "Type-D",
      inkColor: "red",
      align: "center",
      border: "single",
      bold: true,
      fontSize: 17,
      lines: ["DUPLICATE"]
    },
    {
      id: "please-note",
      label: "Please Note",
      category: "Ready-Made",
      sizeId: "Type-D",
      inkColor: "red",
      align: "center",
      border: "single",
      bold: true,
      fontSize: 16,
      lines: ["PLEASE NOTE"]
    },
    {
      id: "by-courier",
      label: "By Courier",
      category: "Ready-Made",
      sizeId: "Type-D",
      inkColor: "blue",
      align: "center",
      border: "single",
      bold: true,
      fontSize: 16,
      lines: ["BY COURIER"]
    },
    {
      id: "speed-post",
      label: "Speed Post",
      category: "Ready-Made",
      sizeId: "Type-D",
      inkColor: "blue",
      align: "center",
      border: "single",
      bold: true,
      fontSize: 16,
      lines: ["SPEED-POST"]
    },
    {
      id: "posted",
      label: "Posted",
      category: "Ready-Made",
      sizeId: "Type-C",
      inkColor: "blue",
      align: "center",
      border: "single",
      bold: true,
      fontSize: 16,
      lines: ["POSTED", "Date: ________"]
    },
    {
      id: "ac-payee",
      label: "Account Payee",
      category: "Ready-Made",
      sizeId: "Type-E",
      inkColor: "black",
      align: "center",
      border: "double",
      bold: true,
      fontSize: 15,
      lines: ["A/C PAYEE ONLY"]
    },
    {
      id: "distribution-table",
      label: "Distribution Table (Type-T)",
      category: "Industrial",
      sizeId: "Type-T",
      inkColor: "blue",
      align: "left",
      border: "single",
      bold: true,
      fontSize: 12,
      isDistributionTable: true,
      tableHeaders: ["Distribution", "Action", "Date", "Initials", "Remarks"],
      tableRows: [
        "General Manager",
        "Personal Manager",
        "Site Manager",
        "Procurement Manager",
        "Production Manager",
        "Accountant",
        "Storekeeper"
      ],
      lines: ["DISTRIBUTION TABLE", "General Manager to Storekeeper", "Action | Date | Initials | Remarks"]
    },
    {
      id: "custom-blank",
      label: "Custom Blank Stamp",
      category: "Blank",
      sizeId: "Type-A",
      inkColor: "blue",
      align: "center",
      border: "single",
      bold: true,
      fontSize: 16,
      lines: ["YOUR TEXT HERE"]
    }
  ],

  /**
   * Verified Customer Review Quotes (Google Maps)
   */
  reviews: [
    {
      quote: "Great Experience. They arranged stamp for me on very urgent basis",
      source: "Google Review",
      rating: 5
    },
    {
      quote: "Nice staff, on road location opposite sp office",
      source: "Google Review",
      rating: 5
    },
    {
      quote:
        "Very good product at a reasonable price. The seller is polite and soft-spoken, and ensures 100% customer satisfaction.",
      source: "Google Review",
      rating: 5
    }
  ],

  /**
   * Frequently Asked Questions
   */
  faqs: [
    {
      q: "How long does a stamp take?",
      a: "Standard custom pre-ink and rubber stamps are prepared quickly after you confirm your text and size. Message us on WhatsApp (+917814432355) with your design reference to confirm exact ready time for the day."
    },
    {
      q: "Can I get an urgent stamp?",
      a: "Yes. Customers in Baddi regularly visit or WhatsApp us for urgent stamps, and we prioritise urgent requirements whenever possible. Call or WhatsApp +917814432355 early to confirm availability."
    },
    {
      q: "Do you refill stamps?",
      a: "Yes! We refill computerised pre-ink stamps (Sun Stamper / Addprint) in Blue, Red, Green, Purple, and Black ink. Refilling rates start from ₹50 to ₹100 depending on stamp size (Type-P: Ask for price)."
    },
    {
      q: "Do you deliver to factories in Baddi?",
      a: "Yes, we support Baddi industrial area and pharma factories for both custom stamps and bulk coding supplies (Rubber Stereo Batch, Brass Pharma Letters/Dies, Embossing Blocks, Blister Mats, Inks, Ink Reducer, Roller Cleaner, Double Side Foam/Cotton Tape). You can collect from our shop opposite S P Office or coordinate factory delivery on WhatsApp."
    },
    {
      q: "Can I send my logo or design in Hindi / Punjabi?",
      a: "Yes. You can upload PNG, JPG, or SVG logos directly inside our Stamp Creator, convert them to ink colour, and type text in English, Hindi (Devanagari), or Punjabi (Gurmukhi)."
    }
  ]
};

/**
 * Preserve original config for resets & apply saved browser overrides cleanly.
 */
(function () {
  window.RS_DEFAULT_CONFIG = JSON.parse(JSON.stringify(window.RS_CONFIG));
  try {
    var raw = window.localStorage && window.localStorage.getItem("rs_enterprises_config_override");
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        Object.keys(parsed).forEach(function (key) {
          if (key === "business" && parsed.business && typeof parsed.business === "object") {
            window.RS_CONFIG.business = Object.assign({}, window.RS_CONFIG.business, parsed.business);
          } else if (key === "homepage" && parsed.homepage && typeof parsed.homepage === "object") {
            window.RS_CONFIG.homepage = Object.assign({}, window.RS_CONFIG.homepage, parsed.homepage);
          } else {
            window.RS_CONFIG[key] = parsed[key];
          }
        });
      }
    }
  } catch (e) {}
})();
