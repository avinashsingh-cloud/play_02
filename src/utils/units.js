export function normalizeUnit(value) {
  const unit = String(value || "").toLowerCase().trim();
  if (unit === "liter" || unit === "litre" || unit === "ltr") return "l";
  if (unit === "pc" || unit === "piece" || unit === "pieces" || unit === "pcs") return "pcs";
  return unit;
}

export function getUnitOptions(baseUnit) {
  const unit = normalizeUnit(baseUnit);
  if (unit === "kg" || unit === "g") return ["kg", "g"];
  if (unit === "l" || unit === "ml") return ["l", "ml"];
  if (unit === "pcs") return ["pcs"];
  return [unit || "kg"];
}

export function convertQty(qty, fromUnit, toUnit) {
  const value = Number(qty);
  const from = normalizeUnit(fromUnit);
  const to = normalizeUnit(toUnit);
  if (!Number.isFinite(value) || from === to) return value;

  if (from === "kg" && to === "g") return value * 1000;
  if (from === "g" && to === "kg") return value / 1000;
  if (from === "l" && to === "ml") return value * 1000;
  if (from === "ml" && to === "l") return value / 1000;

  return value;
}

export function formatQty(value) {
  const qty = Number(value);
  if (!Number.isFinite(qty)) return String(value ?? "");
  if (Number.isInteger(qty)) return String(qty);
  return qty.toFixed(2).replace(/\.?0+$/, "");
}
