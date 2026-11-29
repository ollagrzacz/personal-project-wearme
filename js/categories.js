/**
 * WEARMÉ — Clothing Categories
 * ------------------------------
 * This file stores all the clothing types and their water footprint.
 * We keep it in a separate file so we can reuse it later when we
 * build the "Add clothing" form (Phase 2).
 *
 * waterLiters = estimated litres of water used to produce one item.
 * For Shoes and Accessories you chose categories where exact data
 * is harder to find — we use reasonable estimates you can adjust.
 */

const CATEGORIES = [
  { id: "t-shirt",     label: "T-shirt",     waterLiters: 2700 },
  { id: "longsleeve",  label: "Longsleeve",  waterLiters: 3000 },
  { id: "shorts",      label: "Shorts",       waterLiters: 2500 },
  { id: "sweatpants",  label: "Sweatpants",   waterLiters: 3000 },
  { id: "jeans",       label: "Jeans",        waterLiters: 7250 },
  { id: "hoodie",      label: "Hoodie",       waterLiters: 3350 },
  { id: "dress",       label: "Dress",        waterLiters: 3500 },
  { id: "sweaters",    label: "Sweaters",     waterLiters: 3350 },
  { id: "outerwear",   label: "Outerwear",    waterLiters: 7000 },
  { id: "shoes",       label: "Shoes",        waterLiters: 5000, note: "Varies by material — estimate" },
  { id: "accessories", label: "Accessories",  waterLiters: 800,  note: "Varies widely — estimate" },
];
