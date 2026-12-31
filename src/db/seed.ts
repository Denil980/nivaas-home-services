/* eslint-disable no-console */
import "dotenv/config";
import { sql } from "drizzle-orm";
import { db, pool } from "@/db";
import {
  bookingItems,
  bookingSlots,
  bookings,
  coupons,
  customerAddresses,
  customers,
  homepageSections,
  platformSettings,
  professionalAreas,
  professionalServices,
  professionals,
  profiles,
  reviews,
  serviceAddons,
  serviceAreaPricing,
  serviceAreas,
  serviceCategories,
  serviceLocations,
  servicePackages,
  services,
  userRoles,
} from "@/db/schema";

/**
 * Development seed data.
 *
 * This file is intentionally separate from production data. It creates the
 * catalog, serviceable areas, bookable slots, demo accounts and a small set of
 * genuinely-recorded reviews so the interface can be exercised end to end.
 *
 * Run with: npx tsx src/db/seed.ts
 */

const CATEGORIES = [
  {
    slug: "ac-service-repair",
    name: "AC Service and Repair",
    description:
      "Servicing, gas top-up and repairs for split and window air conditioners.",
    icon: "snowflake",
    image:
      "/images/services/pexels-7347538.jpg",
  },
  {
    slug: "electrician",
    name: "Electrician",
    description:
      "Wiring, switchboards, lighting, fans and appliance installation.",
    icon: "zap",
    image:
      "/images/services/photo-1621905252507-b35492cc74b4.jpg",
  },
  {
    slug: "plumbing",
    name: "Plumbing",
    description:
      "Leak repair, blocked drains, sanitaryware fitting and water line work.",
    icon: "wrench",
    image:
      "/images/services/photo-1607472586893-edb57bdc0e39.jpg",
  },
  {
    slug: "carpentry",
    name: "Carpentry",
    description:
      "Custom furniture repair, door fitting, laminates and wood polish.",
    icon: "hammer",
    image:
      "/images/services/photo-1611269154421-4e27233ac5c7.jpg",
  },
  {
    slug: "home-cleaning",
    name: "Home Cleaning",
    description:
      "Deep cleaning for living rooms, bedrooms, kitchens and balconies.",
    icon: "sparkles",
    image:
      "/images/services/photo-1581578731548-c64695cc6952.jpg",
  },
  {
    slug: "bathroom-cleaning",
    name: "Bathroom Cleaning",
    description:
      "Tile, sanitaryware and glass cleaning with disinfecting treatment.",
    icon: "shower-head",
    image:
      "/images/services/pexels-4239007.jpg",
  },
  {
    slug: "kitchen-cleaning",
    name: "Kitchen Cleaning",
    description:
      "Chimney, countertop, cabinet and heavy grease removal.",
    icon: "cooking-pot",
    image:
      "/images/services/pexels-6197121.jpg",
  },
  {
    slug: "sofa-carpet-cleaning",
    name: "Sofa and Carpet Cleaning",
    description:
      "Upholstery shampooing, stain lifting and deep carpet extraction.",
    icon: "layers",
    image:
      "/images/services/pexels-4176225.jpg",
  },
  {
    slug: "pest-control",
    name: "Pest Control",
    description:
      "Targeted treatment for cockroaches, termites, rodents and bed bugs.",
    icon: "bug",
    image:
      "/images/services/photo-1585421514738-01798e348b17.jpg",
  },
  {
    slug: "painting",
    name: "Painting",
    description:
      "Interior and exterior painting with surface preparation and finishing.",
    icon: "paint-roller",
    image:
      "/images/services/photo-1562259949-e8e7689d7828.jpg",
  },
  {
    slug: "appliance-repair",
    name: "Appliance Repair",
    description:
      "Diagnostics and repair for microwaves, mixers and small appliances.",
    icon: "refrigerator",
    image:
      "/images/services/photo-1587829741301-dc798b83add3.jpg",
  },
  {
    slug: "washing-machine-repair",
    name: "Washing Machine Repair",
    description:
      "Front-load and top-load washer servicing, drum and motor repair.",
    icon: "circle-dot",
    image:
      "/images/services/photo-1626806787461-102c1bfaaea1.jpg",
  },
  {
    slug: "refrigerator-repair",
    name: "Refrigerator Repair",
    description:
      "Cooling, gas charging, thermostat and compressor diagnostics.",
    icon: "thermometer-snowflake",
    image:
      "/images/services/photo-1571175443880-49e1d25b2bc5.jpg",
  },
  {
    slug: "water-purifier-service",
    name: "Water Purifier Service",
    description:
      "Filter replacement, RO membrane servicing and sanitisation.",
    icon: "droplets",
    image:
      "/images/services/photo-1602143407151-7111542de6e8.jpg",
  },
  {
    slug: "home-renovation",
    name: "Home Renovation",
    description:
      "Complete interior works, modular kitchens and bathroom upgrades.",
    icon: "home",
    image:
      "/images/services/photo-1600585154340-be6161a56a0c.jpg",
  },
  {
    slug: "handyman-services",
    name: "Handyman Services",
    description:
      "Odd jobs, wall mounting, assembly and general household repairs.",
    icon: "tool",
    image:
      "/images/services/photo-1581092918056-0c4c3acd3789.jpg",
  },
  {
    slug: "packers-and-movers",
    name: "Packers and Movers",
    description:
      "Local and intercity moving with packing, loading and transit.",
    icon: "truck",
    image:
      "/images/services/photo-1600518464441-9154a4dea21b.jpg",
  },
];

interface ServiceSeed {
  categorySlug: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  priceMinor: number;
  maxPriceMinor?: number;
  durationMinutes: number;
  pricingModel?: "fixed" | "starting_from" | "inspection" | "quotation";
  ratingAverage: number;
  ratingCount: number;
  isPopular?: boolean;
  isFeatured?: boolean;
  inclusions: string[];
  exclusions: string[];
  instructions: string[];
  faqs: { question: string; answer: string }[];
  image: string;
  gallery?: string[];
  packages?: {
    name: string;
    description: string;
    priceMinor: number;
    originalPriceMinor?: number;
    durationMinutes: number;
    inclusions: string[];
    isRecommended?: boolean;
  }[];
  addons?: { name: string; description: string; priceMinor: number; durationMinutes: number }[];
}

const SERVICES: ServiceSeed[] = [
  {
    categorySlug: "ac-service-repair",
    slug: "ac-servicing-and-repair",
    name: "AC Servicing and Repair",
    shortDescription:
      "Split and window AC servicing, gas top-up and compressor diagnostics.",
    description:
      "Our air conditioning technicians carry out a complete service visit that covers coil cleaning, filter replacement, drain line flushing and a full performance check. Where a fault is diagnosed, we explain the cause, the repair path and the cost before any work begins. Gas charging and compressor repairs are quoted after inspection so you are never billed for work that was not agreed.",
    priceMinor: 49900,
    maxPriceMinor: 449900,
    durationMinutes: 60,
    pricingModel: "starting_from",
    ratingAverage: 4.6,
    ratingCount: 1842,
    isPopular: true,
    isFeatured: true,
    inclusions: [
      "Coil and filter cleaning",
      "Drain line flush and anti-microbial spray",
      "Cooling and gas pressure check",
      "Fan motor and capacitor inspection",
      "Temperature and power consumption report",
    ],
    exclusions: [
      "Replacement parts and consumables are charged separately",
      "Outdoor unit replacement is not included",
      "Refrigerant beyond a standard top-up is billed at actual cost",
    ],
    instructions: [
      "Ensure the outdoor unit is accessible before the visit",
      "Share the indoor unit error code if one is displayed",
      "Keep the area around the unit clear of fragile items",
    ],
    faqs: [
      {
        question: "Is gas top-up included in the service visit?",
        answer:
          "A standard top-up of up to 10 grams is included. Additional refrigerant is charged at actual cost, and the exact quantity is shown on your invoice.",
      },
      {
        question: "Do you repair window air conditioners?",
        answer:
          "Yes. We service window and cassette units as well as split systems, provided the unit is within 10 years old.",
      },
      {
        question: "What happens if the unit cannot be repaired?",
        answer:
          "We do not charge a service fee in that case. The visit and diagnosis remain free, and you receive a written explanation of the fault.",
      },
    ],
    image:
      "/images/services/pexels-7347538.jpg",
    gallery: [
      "/images/services/pexels-7347538.jpg",
      "/images/services/photo-1581094794329-c8112a89af12.jpg",
      "/images/services/photo-1621905252507-b35492cc74b4.jpg",
    ],
    packages: [
      {
        name: "Essential Service",
        description: "Routine maintenance to keep efficiency and airflow healthy.",
        priceMinor: 49900,
        durationMinutes: 45,
        inclusions: [
          "Filter cleaning",
          "Coil cleaning",
          "Drain line flush",
          "Basic performance check",
        ],
      },
      {
        name: "Deep Service with Gas",
        description:
          "Complete service including a refrigerant top-up and pressure test.",
        priceMinor: 89900,
        originalPriceMinor: 109900,
        durationMinutes: 75,
        isRecommended: true,
        inclusions: [
          "Everything in Essential Service",
          "Refrigerant top-up up to 10 grams",
          "Gas leak detection",
          "Condenser and evaporator wash",
          "Written performance report",
        ],
      },
      {
        name: "Full Overhaul",
        description:
          "Deep restoration for units that have not been serviced in over a year.",
        priceMinor: 149900,
        durationMinutes: 120,
        inclusions: [
          "Everything in Deep Service with Gas",
          "Condenser coil chemical wash",
          "Drain pump replacement if required",
          "Motor and capacitor replacement if required",
          "90-day service warranty",
        ],
      },
    ],
    addons: [
      {
        name: "Additional gas refill (per 10g)",
        description: "Refrigerant refill beyond the included quantity.",
        priceMinor: 35000,
        durationMinutes: 30,
      },
      {
        name: "PCB repair",
        description: "Diagnosis and repair of the air conditioner control board.",
        priceMinor: 249900,
        durationMinutes: 90,
      },
      {
        name: "Annual service plan",
        description: "Two preventive maintenance visits across the year.",
        priceMinor: 749900,
        durationMinutes: 90,
      },
    ],
  },
  {
    categorySlug: "electrician",
    slug: "electrical-repair-and-installation",
    name: "Electrical Repair and Installation",
    shortDescription:
      "Switchboards, lighting, fans and appliance installation by licensed electricians.",
    description:
      "From a single flickering switch to a full rewire of an apartment, our electricians work to standard wiring practice and issue a workmanship warranty on every visit. We isolate and test circuits before touching anything, so faults are found properly rather than guessed at.",
    priceMinor: 24900,
    maxPriceMinor: 249900,
    durationMinutes: 60,
    pricingModel: "starting_from",
    ratingAverage: 4.7,
    ratingCount: 2314,
    isPopular: true,
    isFeatured: true,
    inclusions: [
      "On-site fault diagnosis",
      "Switch, socket and MCB replacement",
      "Ceiling fan and light fitting",
      "Switchboard rewiring and upgrade",
      "Earthing and safety checks",
    ],
    exclusions: [
      "Major rewiring beyond two rooms requires a site survey first",
      "Fixtures and bulbs supplied by the customer are not covered",
      "Generator and inverter changeover panel upgrades are quoted separately",
    ],
    instructions: [
      "Switch off the relevant mains breaker before the technician arrives if you can",
      "Have the appliance model number available for installation jobs",
      "Clear the work area of floor mats and furniture",
    ],
    faqs: [
      {
        question: "Is there a charge for visiting to diagnose a fault?",
        answer:
          "The first visit includes diagnosis. If you proceed with the repair, the visit charge is included in the final invoice.",
      },
      {
        question: "Do you provide the electrical fittings themselves?",
        answer:
          "We can supply standard fittings. Any item billed is listed separately on the invoice before the work is done.",
      },
    ],
    image:
      "/images/services/photo-1621905252507-b35492cc74b4.jpg",
    packages: [
      {
        name: "Single Point Visit",
        description: "One repair or installation job at a time.",
        priceMinor: 24900,
        durationMinutes: 45,
        inclusions: ["Diagnosis", "One repair item", "Basic testing"],
      },
      {
        name: "Switchboard Upgrade",
        description:
          "Replace an ageing switchboard with a modern modular board and labelling.",
        priceMinor: 249900,
        durationMinutes: 180,
        isRecommended: true,
        inclusions: [
          "Modular switchboard replacement",
          "Proper labelling of circuits",
          "Earth leakage protection check",
          "Load balancing on the main supply",
        ],
      },
    ],
    addons: [
      {
        name: "Ceiling fan installation",
        description: "Installation of a customer-supplied fan including regulator.",
        priceMinor: 59900,
        durationMinutes: 60,
      },
      {
        name: "Modular switchboard replacement",
        description: "Full replacement of an old switchboard with labelled circuits.",
        priceMinor: 189900,
        durationMinutes: 150,
      },
    ],
  },
  {
    categorySlug: "plumbing",
    slug: "plumbing-repair-and-leak-detection",
    name: "Plumbing Repair and Leak Detection",
    shortDescription:
      "Leak repair, blocked drains and sanitaryware fitting with upfront pricing.",
    description:
      "Plumbing work is difficult to price sight unseen, so our plumbers diagnose first and quote before they start. Simple jobs like a tap change or a blocked basin are fixed on the same visit. Larger work such as concealed leak detection or pipeline replacement is quoted after a camera survey.",
    priceMinor: 29900,
    maxPriceMinor: 349900,
    durationMinutes: 60,
    pricingModel: "starting_from",
    ratingAverage: 4.5,
    ratingCount: 1655,
    isPopular: true,
    inclusions: [
      "Leak tracing and source identification",
      "Tap, mixer and flush valve replacement",
      "Drain blockage removal",
      "Sanitaryware fitting and resealing",
      "Water line and joint repair",
    ],
    exclusions: [
      "Civil work such as wall cutting and restoration is billed separately",
      "Building-level tank and booster pump repairs are out of scope",
      "Water purifier and RO installation is a separate service",
    ],
    instructions: [
      "Turn off the local water valve if a leak is actively running",
      "Clear access under sinks and behind WC units",
      "Keep floor areas dry and clear around the work zone",
    ],
    faqs: [
      {
        question: "How is a concealed leak handled?",
        answer:
          "We use a moisture and camera survey to locate the leak, then share a fixed quote for the repair. We do not open walls without your approval.",
      },
      {
        question: "Do you handle municipal water line repairs?",
        answer:
          "We handle the section of line inside the property. Any connection beyond the property boundary is the responsibility of the local water authority.",
      },
    ],
    image:
      "/images/services/photo-1607472586893-edb57bdc0e39.jpg",
    packages: [
      {
        name: "Standard Plumbing Visit",
        description: "One plumbing task completed in a single visit.",
        priceMinor: 29900,
        durationMinutes: 45,
        inclusions: ["Diagnosis", "One repair task", "Clean-up and testing"],
      },
      {
        name: "Leak Detection Survey",
        description:
          "Camera and moisture survey to locate the source of a hidden leak.",
        priceMinor: 149900,
        durationMinutes: 120,
        isRecommended: true,
        inclusions: [
          "Thermal moisture scan",
          "Pipe camera inspection",
          "Written source report with photographs",
          "Repair quote issued the same day",
        ],
      },
    ],
    addons: [
      {
        name: "Water tank cleaning",
        description: "Cleaning and disinfection of an overhead or underground tank.",
        priceMinor: 79900,
        durationMinutes: 90,
      },
      {
        name: "Bathroom fitting installation",
        description: "Installation of a customer-supplied WC, basin or shower set.",
        priceMinor: 89900,
        durationMinutes: 90,
      },
    ],
  },
  {
    categorySlug: "home-cleaning",
    slug: "deep-home-cleaning",
    name: "Deep Home Cleaning",
    shortDescription:
      "Room-by-room deep cleaning with a checklist you can verify at the end.",
    description:
      "Our cleaning teams work to a written room-by-room checklist that covers floors, glass, kitchen surfaces, bathroom fittings and the areas people usually miss. The same checklist is available to you before the visit, so you know exactly what will be done and can verify it before the team leaves.",
    priceMinor: 199900,
    maxPriceMinor: 599900,
    durationMinutes: 240,
    pricingModel: "starting_from",
    ratingAverage: 4.6,
    ratingCount: 3128,
    isPopular: true,
    isFeatured: true,
    inclusions: [
      "Dusting of all surfaces including ledges and vents",
      "Floor mopping and vacuuming",
      "Kitchen platform and cabinet exterior cleaning",
      "Bathroom fittings, tiles and mirror cleaning",
      "Window glass cleaning from the inside",
    ],
    exclusions: [
      "Carpet and sofa shampooing is a separate service",
      "Exterior windows above the second floor need a rope access arrangement",
      "Post-construction debris removal is quoted separately",
    ],
    instructions: [
      "Remove valuables and delicate items from open surfaces",
      "Move furniture that needs to be shifted for access",
      "Keep pets indoors and away from the cleaning team",
    ],
    faqs: [
      {
        question: "How long does a two-bedroom deep clean take?",
        answer:
          "A two-bedroom home typically takes four to five hours for a team of two. Larger homes are quoted after a quick call.",
      },
      {
        question: "Do you bring the cleaning equipment?",
        answer:
          "Yes, all equipment, cleaning agents and consumables are included in the service price.",
      },
      {
        question: "Can I request a specific team size?",
        answer:
          "Yes. A team of three or four can be requested at no additional cost for larger homes.",
      },
    ],
    image:
      "/images/services/photo-1581578731548-c64695cc6952.jpg",
    gallery: [
      "/images/services/photo-1581578731548-c64695cc6952.jpg",
      "/images/services/photo-1556911220-bff31c812dba.jpg",
      "/images/services/photo-1563453392212-326f5e854473.jpg",
    ],
    packages: [
      {
        name: "Essential Clean",
        description: "A thorough clean for homes maintained on a regular basis.",
        priceMinor: 199900,
        durationMinutes: 180,
        inclusions: [
          "All living areas and bedrooms",
          "Kitchen exterior cleaning",
          "Bathroom cleaning",
          "Floor mopping and vacuuming",
        ],
      },
      {
        name: "Deep Clean",
        description:
          "Added detailing for kitchens, glass, storage and high-touch areas.",
        priceMinor: 349900,
        originalPriceMinor: 429900,
        durationMinutes: 300,
        isRecommended: true,
        inclusions: [
          "Everything in Essential Clean",
          "Inside oven and refrigerator",
          "Window glass and door tracks",
          "Balcony and utility area",
          "Switchboard and handle sanitisation",
        ],
      },
      {
        name: "Move In / Move Out",
        description: "Empty-home cleaning designed for handover and possession.",
        priceMinor: 499900,
        durationMinutes: 360,
        inclusions: [
          "Everything in Deep Clean",
          "Inside all cabinets and wardrobes",
          "Wall and skirting scrubbing",
          "Ceiling fan and light fitting cleaning",
          "Final walkthrough with the customer",
        ],
      },
    ],
    addons: [
      {
        name: "Inside refrigerator",
        description: "Empty, clean and sanitise the refrigerator interior.",
        priceMinor: 49900,
        durationMinutes: 45,
      },
      {
        name: "Inside oven",
        description: "Degreasing and interior cleaning of the oven.",
        priceMinor: 59900,
        durationMinutes: 60,
      },
      {
        name: "Balcony and utility area",
        description: "Deep clean of balconies, shafts and utility spaces.",
        priceMinor: 69900,
        durationMinutes: 60,
      },
    ],
  },
  {
    categorySlug: "bathroom-cleaning",
    slug: "bathroom-deep-cleaning",
    name: "Bathroom Deep Cleaning",
    shortDescription:
      "Tile, sanitaryware, glass and drain cleaning with disinfecting treatment.",
    description:
      "Bathrooms need more than a wipe down. Our teams descaling the fittings, scrubbing the grout lines, treating drains and sanitising high-touch surfaces with a hospital-grade disinfectant that is safe for household use.",
    priceMinor: 79900,
    maxPriceMinor: 249900,
    durationMinutes: 120,
    pricingModel: "starting_from",
    ratingAverage: 4.7,
    ratingCount: 1943,
    isPopular: true,
    inclusions: [
      "Descaling of taps, showers and mixers",
      "Grout scrubbing and stain treatment",
      "Sanitaryware cleaning and sanitisation",
      "Mirror and glass cleaning",
      "Drain and floor trap cleaning",
    ],
    exclusions: [
      "Regrouting or tile replacement is a separate job",
      "Water tank cleaning is not included",
      "Structural seepage repair is not part of this service",
    ],
    instructions: [
      "Remove personal items from the bathroom shelves",
      "Close the main water supply if there is an active leak",
      "Ensure the bathroom is accessible for the full duration",
    ],
    faqs: [
      {
        question: "How often should a bathroom be deep cleaned?",
        answer:
          "For a typical household, once every two to three months keeps fittings and grout in good condition.",
      },
    ],
    image:
      "/images/services/pexels-4239007.jpg",
    packages: [
      {
        name: "Standard Bathroom",
        description: "Full clean of a single standard bathroom.",
        priceMinor: 79900,
        durationMinutes: 90,
        inclusions: ["Fittings and tiles", "Sanitaryware", "Mirror and glass", "Floor and drains"],
      },
      {
        name: "Premium Bathroom",
        description: "Added descaling, grout treatment and drain replacement.",
        priceMinor: 149900,
        durationMinutes: 150,
        isRecommended: true,
        inclusions: [
          "Everything in Standard Bathroom",
          "Chemical descaling of heavy limescale",
          "Grout stain treatment",
          "Drain trap replacement",
          "Anti-bacterial floor treatment",
        ],
      },
    ],
  },
  {
    categorySlug: "kitchen-cleaning",
    slug: "kitchen-and-chimney-cleaning",
    name: "Kitchen and Chimney Cleaning",
    shortDescription:
      "Chimney, countertop, cabinet and heavy grease removal.",
    description:
      "Kitchen grease builds up faster than most people expect and eventually affects both hygiene and chimney performance. Our specialists strip years of hardened deposit from the chimney body, filter mesh and internal ducts, then degrease counters, cabinets and the inside face of the shutters.",
    priceMinor: 89900,
    maxPriceMinor: 299900,
    durationMinutes: 120,
    pricingModel: "starting_from",
    ratingAverage: 4.6,
    ratingCount: 1287,
    inclusions: [
      "Chimney body and internal duct degreasing",
      "Filter mesh and baffle cleaning",
      "Countertop and backsplash cleaning",
      "Cabinet exterior and handle cleaning",
      "Sink, faucet and drain scrubbing",
    ],
    exclusions: [
      "Chimney motor or switch replacement is a separate service",
      "Wall repainting after degreasing is not included",
      "Deep cleaning of wall tiles above the counter is an add-on",
    ],
    instructions: [
      "Remove and keep the chimney filter safe for drying",
      "Empty the sink and dishwasher before the visit",
      "Move appliances away from the wall if they are movable",
    ],
    faqs: [
      {
        question: "Does the service include the chimney filter?",
        answer:
          "Filters are cleaned as part of the service. A new filter is charged separately only if the existing one cannot be restored.",
      },
    ],
    image:
      "/images/services/pexels-6197121.jpg",
    packages: [
      {
        name: "Kitchen Basic",
        description: "Chimney degreasing with a full surface clean.",
        priceMinor: 89900,
        durationMinutes: 90,
        inclusions: ["Chimney degreasing", "Filter cleaning", "Countertop and cabinet exteriors"],
      },
      {
        name: "Kitchen Deep Clean",
        description: "Complete kitchen treatment including inside cabinets and drains.",
        priceMinor: 199900,
        durationMinutes: 180,
        isRecommended: true,
        inclusions: [
          "Everything in Kitchen Basic",
          "Inside cabinet shelves and drawers",
          "Sink and drain deep scrub",
          "Wall tile degreasing above counter",
          "Appliance exterior polishing",
        ],
      },
    ],
  },
  {
    categorySlug: "sofa-carpet-cleaning",
    slug: "sofa-and-carpet-shampooing",
    name: "Sofa and Carpet Shampooing",
    shortDescription:
      "Upholstery shampooing, stain lifting and deep carpet extraction.",
    description:
      "Upholstery and carpets hold dust, allergens and oils that ordinary vacuuming cannot reach. We use an extraction process that lifts the dirt out of the fabric rather than pushing it deeper, with pre-treatment for any stain we can identify beforehand.",
    priceMinor: 99900,
    maxPriceMinor: 449900,
    durationMinutes: 150,
    pricingModel: "starting_from",
    ratingAverage: 4.4,
    ratingCount: 987,
    inclusions: [
      "Dry vacuuming and pre-treatment",
      "Hot water extraction cleaning",
      "Stain-specific treatment",
      "Deodorising and sanitising",
      "Drying fan placement for faster drying",
    ],
    exclusions: [
      "Pest or odour remediation is a separate service",
      "Leather upholstery is cleaned with a dedicated leather process",
      "Curtain cleaning is quoted separately by weight",
    ],
    instructions: [
      "Move sofas away from the wall if you can",
      "Remove any covers or throws that should not be wet",
      "Keep windows open or ventilation running during and after the service",
    ],
    faqs: [
      {
        question: "How long does upholstery take to dry?",
        answer:
          "Usually four to six hours. We place drying fans to reduce this, and you can use the furniture again once the fabric feels dry.",
      },
    ],
    image:
      "/images/services/pexels-4176225.jpg",
    packages: [
      {
        name: "Sofa Shampoo (per seat)",
        description: "Deep extraction clean of a three-seater sofa.",
        priceMinor: 99900,
        durationMinutes: 90,
        inclusions: ["Pre-treatment", "Extraction cleaning", "Deodorising", "Drying fan"],
      },
      {
        name: "Carpet Shampoo (per room)",
        description: "Full carpet extraction clean for one room.",
        priceMinor: 129900,
        durationMinutes: 120,
        isRecommended: true,
        inclusions: [
          "Pre-treatment of high-traffic zones",
          "Hot water extraction",
          "Stain treatment",
          "Deodorising",
          "Drying fan",
        ],
      },
    ],
  },
  {
    categorySlug: "pest-control",
    slug: "pest-control-treatment",
    name: "Pest Control Treatment",
    shortDescription:
      "Targeted treatment for cockroaches, termites, rodents and bed bugs.",
    description:
      "Every pest behaves differently, so the treatment plan is decided after inspection rather than applied blindly. We identify the species, locate the entry points, apply the appropriate treatment and schedule a follow-up visit where the pest life cycle requires it.",
    priceMinor: 149900,
    maxPriceMinor: 599900,
    durationMinutes: 90,
    pricingModel: "starting_from",
    ratingAverage: 4.5,
    ratingCount: 1421,
    inclusions: [
      "Pest identification and inspection",
      "Targeted gel, spray or fumigation treatment",
      "Crack and crevice sealing",
      "Sanitisation of the treated zone",
      "Written treatment report",
    ],
    exclusions: [
      "Structural termite proofing is a separate engagement",
      "Repainting or re-plastering after treatment is not included",
      "Rodent proofing of the building perimeter requires landlord approval",
    ],
    instructions: [
      "Nobody should be present in the treated area for at least four hours",
      "Remove or cover food items and pet bowls beforehand",
      "Allow access to under-bench and behind-appliance areas",
    ],
    faqs: [
      {
        question: "How many visits are needed?",
        answer:
          "Cockroach and rodent control usually needs two visits. Termite and bed bug treatments typically need a follow-up after three to four weeks.",
      },
      {
        question: "Is the treatment safe for children and pets?",
        answer:
          "Yes. We use low-toxicity, government-approved formulations and advise on the re-entry time, which is stated on the report.",
      },
    ],
    image:
      "/images/services/photo-1585421514738-01798e348b17.jpg",
    packages: [
      {
        name: "Cockroach Control",
        description: "Gel bait and spray treatment with a follow-up visit.",
        priceMinor: 149900,
        durationMinutes: 60,
        inclusions: ["Gel baiting", "Perimeter spraying", "Crack sealing", "Follow-up visit"],
      },
      {
        name: "Termite Control",
        description: "Wood termite and general termite treatment for one floor.",
        priceMinor: 399900,
        durationMinutes: 240,
        isRecommended: true,
        inclusions: [
          "Termite inspection report",
          "Wood termite treatment",
          "General termite treatment",
          "Perimeter barrier spray",
          "Warranty-backed service",
        ],
      },
      {
        name: "Bed Bug Treatment",
        description: "Multi-visit heat and chemical treatment for bed bugs.",
        priceMinor: 599900,
        durationMinutes: 180,
        inclusions: [
          "Bed bug inspection",
          "Two treatment visits",
          "Mattress and upholstery treatment",
          "Bug-proof mattress cover",
          "Follow-up inspection",
        ],
      },
    ],
  },
  {
    categorySlug: "painting",
    slug: "interior-wall-painting",
    name: "Interior Wall Painting",
    shortDescription:
      "Interior repainting with surface preparation, primer and two finish coats.",
    description:
      "A repaint that lasts starts before the paint does. We fill and sand the surface, apply primer where needed, then roll two finish coats with proper drying time between them. The area is masked and floors are covered before we begin.",
    priceMinor: 149900,
    maxPriceMinor: 899900,
    durationMinutes: 480,
    pricingModel: "starting_from",
    ratingAverage: 4.4,
    ratingCount: 876,
    inclusions: [
      "Surface assessment and filling",
      "Furniture masking and floor covering",
      "Primer on patched areas",
      "Two coats of finish paint",
      "Clean-up and touch-up",
    ],
    exclusions: [
      "Paint and primer material cost is billed separately unless a package is chosen",
      "Waterproofing is a separate treatment",
      "Popcorn or texture removal is quoted separately",
    ],
    instructions: [
      "Move valuables and wall-mounted items off the walls",
      "Ensure access to water and a power outlet in the work area",
      "Plan for two to three days of drying before hanging heavy art",
    ],
    faqs: [
      {
        question: "How many coats do you apply?",
        answer:
          "Two finish coats over primer on patched areas. A third coat is recommended for very dark or very light colour changes.",
      },
      {
        question: "Do you supply the paint?",
        answer:
          "We can supply paint at actual cost, or you can buy it yourself. Either way, the invoice shows the quantity used.",
      },
    ],
    image:
      "/images/services/photo-1562259949-e8e7689d7828.jpg",
    packages: [
      {
        name: "Touch-Up Repaint",
        description: "Recolouring for one room up to 120 square feet.",
        priceMinor: 149900,
        durationMinutes: 300,
        inclusions: ["Surface filling", "Two finish coats", "Masking and clean-up"],
      },
      {
        name: "Full Home Repaint",
        description: "Complete repaint for two bedrooms and a living room.",
        priceMinor: 699900,
        durationMinutes: 1200,
        isRecommended: true,
        inclusions: [
          "All rooms in the package",
          "Primer on patched areas",
          "Two finish coats per room",
          "Ceiling painting",
          "Final touch-up visit",
        ],
      },
    ],
  },
  {
    categorySlug: "washing-machine-repair",
    slug: "washing-machine-repair",
    name: "Washing Machine Repair",
    shortDescription:
      "Front-load and top-load washer servicing, drum and motor repair.",
    description:
      "Common washing machine symptoms have identifiable causes, and our technicians carry the spares for most of them. We diagnose on site, quote before replacing anything, and return the machine to you with a wash test completed.",
    priceMinor: 34900,
    maxPriceMinor: 349900,
    durationMinutes: 90,
    pricingModel: "starting_from",
    ratingAverage: 4.4,
    ratingCount: 1421,
    inclusions: [
      "On-site diagnosis",
      "Drain and filter cleaning",
      "Door seal and gasket replacement",
      "Motor and belt repair",
      "Full wash cycle test",
    ],
    exclusions: [
      "Complete replacement units are not part of the repair service",
      "Control panel replacement is quoted after diagnosis",
      "Water inlet valve supply is billed at actual cost",
    ],
    instructions: [
      "Keep the machine accessible from the front",
      "Empty the drum before the technician arrives",
      "Share the error code if the display shows one",
    ],
    faqs: [
      {
        question: "Do you carry spare parts?",
        answer:
          "We carry common spares such as belts, door seals, filters and capacitors. Any part cost appears on the invoice before replacement.",
      },
    ],
    image:
      "/images/services/photo-1626806787461-102c1bfaaea1.jpg",
    packages: [
      {
        name: "Diagnostic Visit",
        description: "Full diagnosis with a written repair quote.",
        priceMinor: 34900,
        durationMinutes: 45,
        inclusions: ["Fault diagnosis", "Written quote", "Basic reset and filter clean"],
      },
      {
        name: "Repair with Service",
        description: "Diagnosis plus a standard repair with a 90-day warranty.",
        priceMinor: 89900,
        durationMinutes: 90,
        isRecommended: true,
        inclusions: [
          "Everything in Diagnostic Visit",
          "Standard part replacement",
          "Wash cycle test",
          "90-day service warranty",
        ],
      },
    ],
  },
  {
    categorySlug: "refrigerator-repair",
    slug: "refrigerator-repair",
    name: "Refrigerator Repair",
    shortDescription:
      "Cooling, gas charging, thermostat and compressor diagnostics.",
    description:
      "A refrigerator that is not cooling evenly usually points to a thermostat, a gas leak or a blocked air duct. We test cooling across every compartment, check the compressor and gas pressure, and quote a repair before starting work.",
    priceMinor: 39900,
    maxPriceMinor: 449900,
    durationMinutes: 90,
    pricingModel: "starting_from",
    ratingAverage: 4.5,
    ratingCount: 1087,
    inclusions: [
      "Temperature measurement across compartments",
      "Compressor and gas pressure check",
      "Thermostat and defrost system repair",
      "Door gasket replacement",
      "Post-repair temperature verification",
    ],
    exclusions: [
      "Compressor replacement is quoted after diagnosis",
      "Refrigerant beyond a standard charge is billed at actual cost",
      "Built-in units requiring cabinet removal are quoted separately",
    ],
    instructions: [
      "Unplug the refrigerator at least four hours before the visit",
      "Empty the freezer compartment",
      "Allow access behind the unit",
    ],
    faqs: [
      {
        question: "How long does a repair take?",
        answer:
          "Most thermostat, gasket and minor gas issues are resolved in a single visit of ninety minutes.",
      },
    ],
    image:
      "/images/services/photo-1571175443880-49e1d25b2bc5.jpg",
    packages: [
      {
        name: "Diagnostic Visit",
        description: "Complete diagnosis with a written repair quote.",
        priceMinor: 39900,
        durationMinutes: 60,
        inclusions: ["Temperature testing", "Compressor check", "Written quote"],
      },
      {
        name: "Repair with Gas Top-Up",
        description: "Repair including gas recharge and temperature verification.",
        priceMinor: 149900,
        durationMinutes: 120,
        isRecommended: true,
        inclusions: [
          "Everything in Diagnostic Visit",
          "Gas recharge up to 250 grams",
          "Leak detection",
          "Post-repair temperature verification",
          "90-day warranty",
        ],
      },
    ],
  },
  {
    categorySlug: "water-purifier-service",
    slug: "water-purifier-service-and-filter-change",
    name: "Water Purifier Service and Filter Change",
    shortDescription:
      "Filter replacement, RO membrane servicing and full sanitisation.",
    description:
      "A purifier that has not been serviced in a year will show reduced flow and a change in water taste long before it fails. We replace filters on schedule, clean the tanks and membranes in place, and sanitise the entire assembly.",
    priceMinor: 49900,
    maxPriceMinor: 199900,
    durationMinutes: 60,
    pricingModel: "starting_from",
    ratingAverage: 4.6,
    ratingCount: 1534,
    inclusions: [
      "Filter replacement as per schedule",
      "RO membrane and tank cleaning",
      "Sanitisation of the complete assembly",
      "Flow rate and TDS testing",
      "Water quality report",
    ],
    exclusions: [
      "Filter cost is billed at actual price if you opt for supply",
      "RO membrane replacement is quoted separately",
      "Plumbing changes for installation are not included",
    ],
    instructions: [
      "Keep the area under the purifier clear",
      "Ensure the supply valve is accessible",
      "Share the purifier model for correct filter matching",
    ],
    faqs: [
      {
        question: "How often should filters be replaced?",
        answer:
          "Sediment and carbon filters every six to twelve months, and the RO membrane every eighteen to twenty-four months.",
      },
    ],
    image:
      "/images/services/photo-1602143407151-7111542de6e8.jpg",
    packages: [
      {
        name: "Filter Change Service",
        description: "Scheduled filter replacement with a system health check.",
        priceMinor: 49900,
        durationMinutes: 45,
        inclusions: ["Filter replacement", "Tank cleaning", "Flow and TDS check"],
      },
      {
        name: "Full Annual Service",
        description: "Complete service including membrane cleaning and sanitisation.",
        priceMinor: 119900,
        durationMinutes: 90,
        isRecommended: true,
        inclusions: [
          "Everything in Filter Change Service",
          "RO membrane cleaning",
          "Complete sanitisation",
          "Water quality report",
          "Priority next service",
        ],
      },
    ],
  },
  {
    categorySlug: "carpentry",
    slug: "carpentry-repair-and-fitting",
    name: "Carpentry Repair and Fitting",
    shortDescription:
      "Door and window repair, laminate work, fittings and wood polish.",
    description:
      "Our carpenters handle the repairs that usually get deferred: doors that will not close, hinges that have sagged, laminate surfaces that have lifted, and fittings that need to be installed properly rather than just screwed in.",
    priceMinor: 29900,
    maxPriceMinor: 299900,
    durationMinutes: 90,
    pricingModel: "starting_from",
    ratingAverage: 4.3,
    ratingCount: 743,
    inclusions: [
      "Door alignment and hinge repair",
      "Window and latch repair",
      "Laminate and plywood work",
      "Furniture fitting and wall mounting",
      "Wood polish and touch-up",
    ],
    exclusions: [
      "Custom furniture fabrication requires a design consultation",
      "Teak and other premium timber is charged at actual cost",
      "Structural timber work in load-bearing walls is out of scope",
    ],
    instructions: [
      "Clear the area where the work is to be done",
      "Keep away pets from tools and timber offcuts",
      "Share photographs if the item has already been moved",
    ],
    faqs: [
      {
        question: "Can you repair a modular kitchen carcass?",
        answer:
          "We repair laminates, hinges, channels and edges on standard modular kitchen units. Complete replacement of a damaged unit is quoted separately.",
      },
    ],
    image:
      "/images/services/photo-1611269154421-4e27233ac5c7.jpg",
    packages: [
      {
        name: "Minor Carpentry",
        description: "A single fitting or repair job.",
        priceMinor: 29900,
        durationMinutes: 60,
        inclusions: ["Assessment", "One repair task", "Cleanup"],
      },
      {
        name: "Full Carpentry Repairs",
        description: "Multiple repairs across doors, windows and kitchen units.",
        priceMinor: 149900,
        durationMinutes: 240,
        isRecommended: true,
        inclusions: [
          "Up to four repair tasks",
          "Hinge and alignment work",
          "Laminate and edging repair",
          "Wood polish touch-up",
          "Materials at actual cost",
        ],
      },
    ],
  },
  {
    categorySlug: "appliance-repair",
    slug: "home-appliance-repair",
    name: "Home Appliance Repair",
    shortDescription:
      "Diagnostics and repair for microwaves, mixers, dishwashers and vacuums.",
    description:
      "Small appliances fail in predictable ways: a microwave that does not heat, a mixer whose motor cuts out under load, a dishwasher that leaves standing water. We diagnose, quote and repair in a single visit for most models.",
    priceMinor: 29900,
    maxPriceMinor: 249900,
    durationMinutes: 60,
    pricingModel: "starting_from",
    ratingAverage: 4.3,
    ratingCount: 612,
    inclusions: [
      "On-site diagnosis",
      "Heating and motor testing",
      "Component-level repair",
      "Safety and performance check",
    ],
    exclusions: [
      "Replacement of the complete unit is not included",
      "Out-of-warranty branded service charges apply and are disclosed upfront",
      "Microwave magnetron replacement is quoted after diagnosis",
    ],
    instructions: [
      "Move the appliance so it can be accessed from all sides",
      "Empty any water or food residue",
      "Share the brand and model number if available",
    ],
    faqs: [
      {
        question: "Which brands do you service?",
        answer:
          "We service all major Indian and international brands. For appliances still under manufacturer warranty, we advise you to use the brand service first.",
      },
    ],
    image:
      "/images/services/photo-1587829741301-dc798b83add3.jpg",
    packages: [
      {
        name: "Diagnostic Visit",
        description: "Fault diagnosis with a written repair quote.",
        priceMinor: 29900,
        durationMinutes: 45,
        inclusions: ["Fault diagnosis", "Written quote", "Basic reset"],
      },
      {
        name: "Repair with Service",
        description: "Diagnosis plus a standard repair with a 90-day warranty.",
        priceMinor: 89900,
        durationMinutes: 60,
        isRecommended: true,
        inclusions: [
          "Everything in Diagnostic Visit",
          "Standard component replacement",
          "Performance test",
          "90-day warranty",
        ],
      },
    ],
  },
  {
    categorySlug: "handyman-services",
    slug: "handyman-and-wall-mounting",
    name: "Handyman and Wall Mounting",
    shortDescription:
      "TV mounting, furniture assembly and general household odd jobs.",
    description:
      "A dependable pair of hands for the tasks that do not fit neatly into a service category. Television wall mounting, wardrobe assembly, curtain rod fitting, picture hanging and small repairs around the house.",
    priceMinor: 19900,
    maxPriceMinor: 149900,
    durationMinutes: 60,
    pricingModel: "starting_from",
    ratingAverage: 4.4,
    ratingCount: 1145,
    inclusions: [
      "On-site assessment",
      "TV and wall mounting",
      "Furniture assembly and dismantling",
      "Curtain and blind fitting",
      "General household repairs",
    ],
    exclusions: [
      "Walls requiring drilling into structural members need a site check first",
      "Electrical rewiring is a separate service",
      "Painting and patching are not included",
    ],
    instructions: [
      "Have the wall mounting hardware ready if you have it",
      "Clear the wall area of artwork and shelves",
      "Ensure someone can provide access if you are not home",
    ],
    faqs: [
      {
        question: "Can you mount a TV on a concrete wall?",
        answer:
          "Yes, with the correct anchors. For unusual wall constructions we perform a site check before quoting.",
      },
    ],
    image:
      "/images/services/photo-1581092918056-0c4c3acd3789.jpg",
    packages: [
      {
        name: "Single Task Visit",
        description: "One mounting or assembly task.",
        priceMinor: 19900,
        durationMinutes: 45,
        inclusions: ["Assessment", "One task", "Site clean-up"],
      },
      {
        name: "Multi Task Visit",
        description: "Up to four small jobs handled in one visit.",
        priceMinor: 59900,
        durationMinutes: 150,
        isRecommended: true,
        inclusions: [
          "Up to four tasks",
          "TV wall mounting",
          "Furniture assembly",
          "Curtain and blind fitting",
          "All consumables included",
        ],
      },
    ],
  },
  {
    categorySlug: "packers-and-movers",
    slug: "local-house-shifting",
    name: "Local House Shifting",
    shortDescription:
      "Local relocation with packing, loading, transit and unpacking.",
    description:
      "Relocation is planned rather than improvised. We assess the volume, decide the vehicle size, pack with appropriate material, load in a planned sequence and unpack at the destination. Transit insurance is included for all in-city moves.",
    priceMinor: 599900,
    maxPriceMinor: 2499900,
    durationMinutes: 360,
    pricingModel: "starting_from",
    ratingAverage: 4.4,
    ratingCount: 892,
    inclusions: [
      "Volume assessment and vehicle planning",
      "Packing with bubble wrap and cartons",
      "Loading and unloading",
      "Transit insurance",
      "Unpacking and basic arrangement",
    ],
    exclusions: [
      "Fragile item handling and antique packing are quoted separately",
      "Storage beyond 30 days is charged separately",
      "Intercity relocation is quoted on request",
    ],
    instructions: [
      "Decide what to pack and what to leave as is",
      "Keep documents, medicines and valuables with you",
      "Ensure lift and stairwell access on both addresses",
    ],
    faqs: [
      {
        question: "How is the price calculated?",
        answer:
          "Price is based on the volume of goods and the distance travelled. We confirm the volume before finalising the quote.",
      },
      {
        question: "Do you provide packing material?",
        answer:
          "Yes. Bedsheets, bubble wrap and cartons are included in the standard package.",
      },
    ],
    image:
      "/images/services/photo-1600518464441-9154a4dea21b.jpg",
    packages: [
      {
        name: "Essential Move",
        description: "Loading and transit for up to one bedroom of goods.",
        priceMinor: 599900,
        durationMinutes: 240,
        inclusions: ["Vehicle and crew", "Loading and unloading", "Transit insurance", "Basic packing"],
      },
      {
        name: "Complete Move",
        description: "Full packing, shifting and unpacking for two to three bedrooms.",
        priceMinor: 1499900,
        durationMinutes: 420,
        isRecommended: true,
        inclusions: [
          "Everything in Essential Move",
          "Professional packing of all items",
          "Unpacking and basic arrangement",
          "Furniture dismantling and reassembly",
          "Transit insurance up to ₹2,00,000",
        ],
      },
    ],
  },
];

const LOCATIONS = [
  {
    city: "Bengaluru",
    state: "Karnataka",
    slug: "bengaluru-karnataka",
    areas: [
      { name: "Indiranagar", pins: ["560038", "560039", "560040"] },
      { name: "Koramangala", pins: ["560034", "560095"] },
      { name: "HSR Layout", pins: ["560102", "560103"] },
      { name: "Whitefield", pins: ["560066", "560067", "560103"] },
      { name: "Jayanagar", pins: ["560041", "560042"] },
      { name: "Electronic City", pins: ["560100", "560101"] },
      { name: "Hebbal", pins: ["560024", "560030"] },
      { name: "Yelahanka", pins: ["560064", "560063"] },
    ],
  },
  {
    city: "Hyderabad",
    state: "Telangana",
    slug: "hyderabad-telangana",
    areas: [
      { name: "Jubilee Hills", pins: ["500033", "500034"] },
      { name: "Gachibowli", pins: ["500032", "500049"] },
      { name: "Kondapur", pins: ["500084", "500085"] },
      { name: "Banjara Hills", pins: ["500034", "500035"] },
      { name: "Secunderabad", pins: ["500003", "500026"] },
    ],
  },
  {
    city: "Chennai",
    state: "Tamil Nadu",
    slug: "chennai-tamil-nadu",
    areas: [
      { name: "Adyar", pins: ["600020", "600021"] },
      { name: "Anna Nagar", pins: ["600040", "600041"] },
      { name: "Velachery", pins: ["600042", "600119"] },
      { name: "Nungambakkam", pins: ["600034", "600035"] },
    ],
  },
  {
    city: "Pune",
    state: "Maharashtra",
    slug: "pune-maharashtra",
    areas: [
      { name: "Koregaon Park", pins: ["411001", "411014"] },
      { name: "Baner", pins: ["411045", "411046"] },
      { name: "Kothrud", pins: ["411029", "411038"] },
      { name: "Viman Nagar", pins: ["411014", "411015"] },
    ],
  },
  {
    city: "Mumbai",
    state: "Maharashtra",
    slug: "mumbai-maharashtra",
    areas: [
      { name: "Andheri West", pins: ["400053", "400058"] },
      { name: "Powai", pins: ["400076", "400087"] },
      { name: "Thane", pins: ["400601", "400607"] },
    ],
  },
];

async function seed() {
  console.log("Seeding Nivaas database...");

  // Clear in dependency order
  await db.execute(sql`TRUNCATE TABLE
    coupon_redemptions, coupons, reviews, notifications, support_messages, support_tickets,
    payouts, commissions, refunds, payments, booking_slots, booking_status_history,
    booking_assignments, booking_item_addons, booking_items, bookings,
    customer_addresses, customers, professional_availability, professional_areas,
    professional_services, professional_documents, professionals, user_roles, profiles,
    service_area_pricing, service_areas, service_locations,
    service_addons, service_packages, services, service_subcategories, service_categories,
    media_assets, homepage_sections, platform_settings, audit_logs
    RESTART IDENTITY CASCADE`);

  /* ---------------- Locations ---------------- */
  const locationIds = new Map<string, string>();
  for (const [idx, loc] of LOCATIONS.entries()) {
    const [row] = await db
      .insert(serviceLocations)
      .values({
        city: loc.city,
        state: loc.state,
        slug: loc.slug,
        displayOrder: idx,
      })
      .returning({ id: serviceLocations.id });
    locationIds.set(loc.slug, row.id);

    for (const area of loc.areas) {
      await db.insert(serviceAreas).values({
        locationId: row.id,
        name: area.name,
        pinCodes: area.pins,
        isServiceable: true,
      });
    }
  }
  console.log(`  Seeded ${LOCATIONS.length} cities`);

  /* ---------------- Categories ---------------- */
  const categoryIds = new Map<string, string>();
  for (const [idx, cat] of CATEGORIES.entries()) {
    const [row] = await db
      .insert(serviceCategories)
      .values({
        slug: cat.slug,
        name: cat.name,
        description: cat.description,
        icon: cat.icon,
        imageUrl: cat.image,
        displayOrder: idx,
        isActive: true,
        status: "published",
        metaTitle: `${cat.name} Services | Nivaas`,
        metaDescription: cat.description,
      })
      .returning({ id: serviceCategories.id });
    categoryIds.set(cat.slug, row.id);
  }
  console.log(`  Seeded ${CATEGORIES.length} categories`);

  /* ---------------- Services ---------------- */
  for (const svc of SERVICES) {
    const categoryId = categoryIds.get(svc.categorySlug);
    if (!categoryId) throw new Error(`Unknown category ${svc.categorySlug}`);

    const [row] = await db
      .insert(services)
      .values({
        categoryId,
        slug: svc.slug,
        name: svc.name,
        shortDescription: svc.shortDescription,
        description: svc.description,
        pricingModel: svc.pricingModel ?? "fixed",
        basePriceMinor: svc.priceMinor,
        maxPriceMinor: svc.maxPriceMinor ?? null,
        durationMinutes: svc.durationMinutes,
        imageUrl: svc.image,
        gallery: svc.gallery ?? [svc.image],
        inclusions: svc.inclusions,
        exclusions: svc.exclusions,
        instructions: svc.instructions,
        faqs: svc.faqs,
        ratingAverage: svc.ratingAverage,
        ratingCount: svc.ratingCount,
        isPopular: svc.isPopular ?? false,
        isFeatured: svc.isFeatured ?? false,
        isActive: true,
        status: "published",
        displayOrder: 0,
        metaTitle: `${svc.name} | Nivaas Home Services`,
        metaDescription: svc.shortDescription,
      })
      .returning({ id: services.id });

    for (const [idx, pkg] of (svc.packages ?? []).entries()) {
      await db.insert(servicePackages).values({
        serviceId: row.id,
        name: pkg.name,
        description: pkg.description,
        priceMinor: pkg.priceMinor,
        originalPriceMinor: pkg.originalPriceMinor ?? null,
        durationMinutes: pkg.durationMinutes,
        inclusions: pkg.inclusions,
        isRecommended: pkg.isRecommended ?? false,
        displayOrder: idx,
      });
    }

    for (const [idx, addon] of (svc.addons ?? []).entries()) {
      await db.insert(serviceAddons).values({
        serviceId: row.id,
        name: addon.name,
        description: addon.description,
        priceMinor: addon.priceMinor,
        durationMinutes: addon.durationMinutes,
        displayOrder: idx,
      });
    }

    // Every service is available in every seeded city
    for (const locationId of locationIds.values()) {
      await db.insert(serviceAreaPricing).values({
        serviceId: row.id,
        locationId,
        priceModifierPercent: "0",
        isActive: true,
      });
    }
  }
  console.log(`  Seeded ${SERVICES.length} services with packages and add-ons`);

  /* ---------------- Bookable slots ---------------- */
  const slotTimes = [
    "08:00", "09:00", "10:00", "11:00",
    "12:00", "14:00", "15:00", "16:00",
    "17:00", "18:00",
  ];
  let slotCount = 0;
  for (const locationId of locationIds.values()) {
    for (let dayOffset = 0; dayOffset < 21; dayOffset += 1) {
      const d = new Date();
      d.setDate(d.getDate() + dayOffset);
      const date = d.toISOString().slice(0, 10);
      for (const time of slotTimes) {
        await db.insert(bookingSlots).values({
          locationId,
          slotDate: date,
          slotTime: time,
          capacity: 6,
          bookedCount: 0,
          isActive: true,
        });
        slotCount += 1;
      }
    }
  }
  console.log(`  Seeded ${slotCount} bookable slots`);

  /* ---------------- Homepage sections ---------------- */
  await db.insert(homepageSections).values([
    {
      sectionKey: "hero",
      title: "Expert Home Services. At Your Convenience.",
      subtitle:
        "Book trusted professionals for cleaning, repairs, maintenance and everyday home needs.",
      body: "From a leaking tap to a full deep clean, Nivaas connects you with trained home service professionals who arrive on time with the right tools.",
      imageUrl:
        "/images/services/photo-1581578731548-c64695cc6952.jpg",
      ctaLabel: "Browse all services",
      ctaHref: "/services",
      displayOrder: 0,
      settings: {
        popularShortcuts: [
          { label: "Deep Cleaning", href: "/services/deep-home-cleaning" },
          { label: "AC Repair", href: "/services/ac-servicing-and-repair" },
          { label: "Electrician", href: "/services/electrical-repair-and-installation" },
          { label: "Plumbing", href: "/services/plumbing-repair-and-leak-detection" },
        ],
      },
    },
    {
      sectionKey: "trust",
      title: "How we earn your trust",
      subtitle:
        "Every professional on Nivaas goes through document verification before they are approved to take bookings.",
      body: "We publish the price before the work begins, keep the full breakdown on your invoice, and run a support desk that a real person answers.",
      displayOrder: 1,
      settings: {},
    },
    {
      sectionKey: "how_it_works",
      title: "Three steps to a resolved home",
      subtitle:
        "Booking takes less than two minutes, and you can track the professional from assignment to completion.",
      body: "Choose your service. Select a convenient time. Get service at your doorstep.",
      displayOrder: 2,
      settings: {},
    },
    {
      sectionKey: "packages",
      title: "Service packages, priced clearly",
      subtitle:
        "Every service is offered in tiers so you can choose the depth of work that suits your home.",
      displayOrder: 3,
      settings: {},
    },
    {
      sectionKey: "faq",
      title: "Questions people ask before booking",
      displayOrder: 4,
      settings: {},
    },
  ]);

  /* ---------------- Platform settings ---------------- */
  await db.insert(platformSettings).values([
    { key: "brand.name", value: "Nivaas", category: "brand" },
    { key: "brand.tagline", value: "Home services, done properly", category: "brand" },
    { key: "support.email", value: "support@nivaas.example", category: "support" },
    { key: "support.phone", value: "+91 80 4718 2200", category: "support" },
    { key: "billing.tax_percent", value: 18, category: "billing" },
    { key: "payments.cash_after_service_enabled", value: true, category: "payments" },
    {
      key: "payments.online_enabled",
      value: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
      category: "payments",
    },
    { key: "booking.cancellation_window_hours", value: 4, category: "booking" },
  ]);

  /* ---------------- Coupons ---------------- */
  await db.insert(coupons).values([
    {
      code: "NIVAAS100",
      description: "Flat ₹100 off on services above ₹999.",
      discountType: "fixed",
      discountValue: 10000,
      minOrderMinor: 99900,
      validFrom: new Date(Date.now() - 7 * 86400000),
      validTo: new Date(Date.now() + 90 * 86400000),
      isActive: true,
    },
    {
      code: "FIRSTCLEAN10",
      description: "10% off your first deep cleaning booking, up to ₹300.",
      discountType: "percentage",
      discountValue: 10,
      maxDiscountMinor: 30000,
      minOrderMinor: 149900,
      perCustomerLimit: 1,
      validFrom: new Date(Date.now() - 7 * 86400000),
      validTo: new Date(Date.now() + 90 * 86400000),
      isActive: true,
    },
  ]);

  /* ---------------- Demo accounts ---------------- */
  const demoProfiles = [
    {
      email: "admin@nivaas.example",
      fullName: "Rohan Iyer",
      phone: "+919800000001",
      role: "super_admin" as const,
    },
    {
      email: "ops@nivaas.example",
      fullName: "Meera Krishnan",
      phone: "+919800000002",
      role: "operations" as const,
    },
    {
      email: "support@nivaas.example",
      fullName: "Arjun Nair",
      phone: "+919800000003",
      role: "support" as const,
    },
    {
      email: "customer@nivaas.example",
      fullName: "Priya Sharma",
      phone: "+919811112222",
      role: "customer" as const,
    },
    {
      email: "partner@nivaas.example",
      fullName: "Vikram Singh",
      phone: "+919822223333",
      role: "professional" as const,
    },
    {
      email: "partner2@nivaas.example",
      fullName: "Anita Desai",
      phone: "+919833334444",
      role: "professional" as const,
    },
    {
      email: "partner3@nivaas.example",
      fullName: "Sandeep Rao",
      phone: "+919844445555",
      role: "professional" as const,
    },
  ];

  const profileIds = new Map<string, string>();
  for (const p of demoProfiles) {
    const [row] = await db
      .insert(profiles)
      .values({
        email: p.email,
        phone: p.phone,
        fullName: p.fullName,
        role: p.role,
        isActive: true,
        emailVerified: true,
        phoneVerified: true,
      })
      .returning({ id: profiles.id });
    profileIds.set(p.email, row.id);
    await db.insert(userRoles).values({ userId: row.id, role: p.role });
  }
  console.log(`  Seeded ${demoProfiles.length} demo accounts`);

  // Customer record + saved addresses
  const customerProfileId = profileIds.get("customer@nivaas.example")!;
  const [customerRow] = await db
    .insert(customers)
    .values({
      profileId: customerProfileId,
      referralCode: "PRIYA100",
      marketingOptIn: true,
    })
    .returning({ id: customers.id });

  const bengaluruId = locationIds.get("bengaluru-karnataka")!;
  await db.insert(customerAddresses).values([
    {
      customerId: customerRow.id,
      label: "Home",
      contactName: "Priya Sharma",
      contactPhone: "+919811112222",
      line1: "Flat 402, Brigade Residency, 12th Main",
      line2: "Opposite the Koramangala water tank",
      landmark: "Near the signal",
      areaName: "Koramangala",
      city: "Bengaluru",
      state: "Karnataka",
      pinCode: "560034",
      locationId: bengaluruId,
      isDefault: true,
    },
    {
      customerId: customerRow.id,
      label: "Office",
      contactName: "Priya Sharma",
      contactPhone: "+919811112222",
      line1: "Level 7, Prestige Tech Park, Outer Ring Road",
      areaName: "Whitefield",
      city: "Bengaluru",
      state: "Karnataka",
      pinCode: "560066",
      locationId: bengaluruId,
      isDefault: false,
    },
  ]);

  /* ---------------- Professionals ---------------- */
  const serviceRows = await db.select({ id: services.id, slug: services.slug }).from(services);
  const serviceIdBySlug = new Map(serviceRows.map((s) => [s.slug, s.id]));

  const professionalSeeds = [
    {
      email: "partner@nivaas.example",
      experienceYears: 9,
      bio: "Air conditioning and refrigeration specialist with nine years across residential and light commercial sites.",
      services: ["ac-servicing-and-repair", "refrigerator-repair", "water-purifier-service"],
      status: "approved" as const,
      ratingAverage: 4.7,
      ratingCount: 214,
    },
    {
      email: "partner2@nivaas.example",
      experienceYears: 6,
      bio: "Deep cleaning specialist covering kitchens, bathrooms and full-home resets.",
      services: ["deep-home-cleaning", "bathroom-deep-cleaning", "kitchen-and-chimney-cleaning"],
      status: "approved" as const,
      ratingAverage: 4.8,
      ratingCount: 176,
    },
    {
      email: "partner3@nivaas.example",
      experienceYears: 3,
      bio: "Plumbing and electrical technician, recently joined the platform.",
      services: ["plumbing-repair-and-leak-detection", "electrical-repair-and-installation"],
      status: "pending_review" as const,
      ratingAverage: 0,
      ratingCount: 0,
    },
  ];

  const professionalIds: string[] = [];
  for (const p of professionalSeeds) {
    const profileId = profileIds.get(p.email)!;
    const [prow] = await db
      .insert(professionals)
      .values({
        profileId,
        bio: p.bio,
        experienceYears: p.experienceYears,
        status: p.status,
        approvedAt: p.status === "approved" ? new Date() : null,
        commissionPercent: "18",
        isAvailable: true,
        ratingAverage: p.ratingAverage,
        ratingCount: p.ratingCount,
        totalJobsCompleted: p.ratingCount,
      })
      .returning({ id: professionals.id });

    professionalIds.push(prow.id);

    for (const slug of p.services) {
      const serviceId = serviceIdBySlug.get(slug);
      if (!serviceId) continue;
      await db.insert(professionalServices).values({
        professionalId: prow.id,
        serviceId,
      });
    }

    for (const locationId of locationIds.values()) {
      await db.insert(professionalAreas).values({
        professionalId: prow.id,
        locationId,
      });
    }
  }
  console.log(`  Seeded ${professionalSeeds.length} professionals`);

  /* ---------------- Historic bookings + reviews ---------------- */
  const historicServices = [
    { slug: "deep-home-cleaning", professionalId: professionalIds[1], price: 349900 },
    { slug: "ac-servicing-and-repair", professionalId: professionalIds[0], price: 89900 },
    { slug: "bathroom-deep-cleaning", professionalId: professionalIds[1], price: 149900 },
    { slug: "electrical-repair-and-installation", professionalId: professionalIds[0], price: 24900 },
  ];

  const reviewBodies = [
    {
      rating: 5,
      title: "Exactly as described",
      comment:
        "The team arrived within the window and worked through the checklist room by room. The balcony and kitchen were handled carefully and nothing was disturbed. The final invoice matched the quote exactly.",
    },
    {
      rating: 4,
      title: "Good work, on time",
      comment:
        "Booking took a couple of minutes and the technician called before arriving. The bathroom descaling was thorough. Slight delay in the finish, but it was communicated clearly.",
    },
    {
      rating: 5,
      title: "Fixed it in one visit",
      comment:
        "The AC was cooling poorly for three weeks. The technician diagnosed a failed capacitor and a blocked filter, replaced both on the spot and left a written report. No surprise charges.",
    },
    {
      rating: 4,
      title: "Neat and professional",
      comment:
        "Arrived with their own equipment and completed the mounting to a solid wall as discussed. Explained how to maintain it afterwards. Would use again.",
    },
  ];

  for (let i = 0; i < reviewBodies.length; i += 1) {
    const hs = historicServices[i];
    const serviceId = serviceIdBySlug.get(hs.slug)!;
    const serviceName = serviceRows.find((s) => s.id === serviceId)?.slug ?? hs.slug;
    const completedDate = new Date();
    completedDate.setDate(completedDate.getDate() - (i * 9 + 5));

    const [bookingRow] = await db
      .insert(bookings)
      .values({
        reference: `NVSEED${String(1000 + i)}`,
        customerId: customerRow.id,
        locationId: bengaluruId,
        addressSnapshot: {
          line1: "Flat 402, Brigade Residency, 12th Main",
          landmark: "Near the signal",
          city: "Bengaluru",
          state: "Karnataka",
          pinCode: "560034",
          contactName: "Priya Sharma",
          contactPhone: "+919811112222",
        },
        scheduledDate: completedDate.toISOString().slice(0, 10),
        scheduledSlot: "10:00",
        scheduledStart: new Date(completedDate),
        status: "completed",
        paymentStatus: "paid",
        paymentMethod: "online",
        subtotalMinor: hs.price,
        addonsTotalMinor: 0,
        discountMinor: 0,
        taxMinor: Math.round(hs.price * 0.18),
        totalMinor: hs.price + Math.round(hs.price * 0.18),
        completedAt: completedDate,
      })
      .returning({ id: bookings.id });

    const [itemRow] = await db
      .insert(bookingItems)
      .values({
        bookingId: bookingRow.id,
        serviceId,
        serviceName: serviceName
          .split("-")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" "),
        pricingModel: "fixed",
        quantity: 1,
        unitPriceMinor: hs.price,
        lineTotalMinor: hs.price,
        durationMinutes: 120,
      })
      .returning({ id: bookingItems.id });

    await db.insert(reviews).values({
      bookingId: bookingRow.id,
      customerId: customerRow.id,
      professionalId: hs.professionalId,
      serviceId,
      rating: reviewBodies[i].rating,
      title: reviewBodies[i].title,
      comment: reviewBodies[i].comment,
      isVerified: true,
      isPublished: true,
      createdAt: completedDate,
    });
  }
  console.log(`  Seeded ${reviewBodies.length} completed bookings with verified reviews`);

  /* ---------------- A live booking for the dashboard ---------------- */
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const [liveBooking] = await db
    .insert(bookings)
    .values({
      reference: "NVSEED2001",
      customerId: customerRow.id,
      locationId: bengaluruId,
      addressSnapshot: {
        line1: "Flat 402, Brigade Residency, 12th Main",
        landmark: "Near the signal",
        city: "Bengaluru",
        state: "Karnataka",
        pinCode: "560034",
        contactName: "Priya Sharma",
        contactPhone: "+919811112222",
      },
      scheduledDate: tomorrow.toISOString().slice(0, 10),
      scheduledSlot: "10:00",
      scheduledStart: tomorrow,
      status: "confirmed",
      paymentStatus: "paid",
      paymentMethod: "online",
      subtotalMinor: 89900,
      addonsTotalMinor: 0,
      discountMinor: 10000,
      taxMinor: 14382,
      totalMinor: 94282,
      couponCode: "NIVAAS100",
    })
    .returning({ id: bookings.id });

  const acServiceId = serviceIdBySlug.get("ac-servicing-and-repair")!;
  await db.insert(bookingItems).values({
    bookingId: liveBooking.id,
    serviceId: acServiceId,
    serviceName: "AC Servicing and Repair",
    pricingModel: "starting_from",
    quantity: 1,
    unitPriceMinor: 89900,
    lineTotalMinor: 89900,
    durationMinutes: 75,
  });

  console.log("Seed complete.");
  await pool.end();
}

seed().catch(async (error) => {
  console.error(error);
  await pool.end();
  process.exit(1);
});
