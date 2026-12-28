const CACHE_KEY = "kesari-config-cache-v2";

const DEFAULT_SPICE = [
  "Normal",
  "Not spicy",
  "Mild",
  "Medium",
  "Hot",
  "Extra hot",
];
const DEFAULT_SWEET = ["Normal", "Extra Sweet"];

function makeRow(category, name, description, price, veg, type = "spice") {
  return [
    category,
    name,
    description,
    price,
    veg,
    "",
    {
      allergy: "",
      offer: "",
      discount: 0,
      original: price,
      type,
      choices: type === "sweet" ? DEFAULT_SWEET : DEFAULT_SPICE,
      photo: "",
    },
  ];
}

export const DEFAULT_HOME_CONFIG = {
  name: "Kesari",
  tables: 12,
  revision: 0,
  area: "Indiranagar, Bengaluru",
  address: "24, 12th Main Road, Indiranagar, Bengaluru",
  phone: "+91 80000 12345",
  hours: "Every day · 12 noon – 11 pm",
  menu: [
    makeRow(
      "Small plates",
      "Paneer tikka",
      "Hung curd, Kashmiri chilli, mint chutney",
      295,
      true,
    ),
    makeRow(
      "Small plates",
      "Chicken malai kebab",
      "Cardamom, cream, charred lemon",
      345,
      false,
    ),
    makeRow(
      "Mains",
      "Butter chicken",
      "Tandoori chicken, tomato, kasuri methi",
      425,
      false,
    ),
    makeRow(
      "Mains",
      "Dal makhani",
      "Black lentils simmered overnight with butter",
      315,
      true,
    ),
    makeRow(
      "Mains",
      "Paneer lababdar",
      "Fresh paneer, cashew, spiced tomato gravy",
      365,
      true,
    ),
    makeRow(
      "Sides",
      "Garlic naan",
      "Tandoor baked, brushed with garlic butter",
      85,
      true,
    ),
    makeRow(
      "Sides",
      "Saffron pulao",
      "Basmati, caramelised onion, saffron",
      195,
      true,
    ),
    makeRow(
      "Sweet & cool",
      "Mango lassi",
      "Alphonso mango, yoghurt, cardamom",
      145,
      true,
      "sweet",
    ),
    makeRow(
      "Sweet & cool",
      "Gulab jamun",
      "Two warm dumplings in rose syrup",
      155,
      true,
      "sweet",
    ),
  ],
};

export function readCachedConfig() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof parsed.name === "string" &&
      Array.isArray(parsed.menu) &&
      Number.isInteger(parsed.tables)
    ) {
      return parsed;
    }
  } catch {
    // Ignore malformed or blocked storage.
  }
  return null;
}

export function writeCachedConfig(config) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota or private-mode failures.
  }
}

export function clearCachedConfig() {
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    // Ignore blocked storage.
  }
}
