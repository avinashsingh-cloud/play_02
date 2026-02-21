import { useEffect, useState } from "react";
import { convertQty, formatQty, getUnitOptions, normalizeUnit } from "../utils/units";
import Image from "next/image";

const FALLBACK_IMAGE =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='640' height='360'><rect width='100%25' height='100%25' fill='%23eef2f7'/><text x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-family='Arial' font-size='28'>No Image</text></svg>";

function getCartEntry(cartItems, itemId) {
  if (!Array.isArray(cartItems)) return null;
  return cartItems.find((cartItem) => cartItem.id === itemId) || null;
}

export default function ProductCard({
  item,
  onAddToCart,
  onRemoveFromCart,
  onSetCartQty,
  cartItems,
  requestMode,
}) {
  const [src, setSrc] = useState(item.src || FALLBACK_IMAGE);
  const baseUnit = normalizeUnit(item.unit || "kg");
  const cartEntry = getCartEntry(cartItems, item.id);
  const [unit, setUnit] = useState(
    normalizeUnit(cartEntry?.unit || baseUnit)
  );
  const selectedUnit = normalizeUnit(unit) || baseUnit;
  const qtyInCart = cartEntry
    ? convertQty(
        Number(cartEntry.quantity),
        normalizeUnit(cartEntry.unit || baseUnit),
        selectedUnit
      )
    : 0;
  const availableQty = Number.isFinite(Number(item.availableQty)) ? Number(item.availableQty) : Infinity;
  const availableQtyInSelectedUnit = convertQty(availableQty, baseUnit, selectedUnit);
  const isAtLimit = qtyInCart >= availableQtyInSelectedUnit;
  const isDisabled = item.grayscale;
  const unitOptions = getUnitOptions(baseUnit);
  const [editableQty, setEditableQty] = useState(qtyInCart);

  const displayQty = () => {
    const qty = Number(item.availableQty);
    const converted = convertQty(qty, baseUnit, selectedUnit);
    const remaining = Number.isFinite(converted)
      ? Math.max(0, converted - Number(qtyInCart))
      : converted;
    const safeUnit = selectedUnit || baseUnit || "";
    return `${formatQty(remaining)} ${safeUnit}`.trim();
  };
  const qtyBadge = requestMode ? displayQty() : "requesting";
  const modeLabel = requestMode ? "taking" : "request";

  useEffect(() => {
    setEditableQty(qtyInCart);
  }, [qtyInCart]);

  useEffect(() => {
    setSrc(item.src || FALLBACK_IMAGE);
  }, [item.src]);

  useEffect(() => {
    if (!cartEntry?.unit) return;
    const cartUnit = normalizeUnit(cartEntry.unit);
    if (cartUnit) setUnit(cartUnit);
  }, [cartEntry?.unit]);

  const handleAdd = () => {
    if (!onAddToCart) return;
    if (!requestMode || (!isDisabled && !isAtLimit)) {
      onAddToCart(item, selectedUnit);
    }
  };

  const handleRemove = () => {
    if (qtyInCart > 0 && onRemoveFromCart) onRemoveFromCart(item.id, selectedUnit);
  };

  const handleManualChange = (value) => {
    if (value < 0) return;
    if (requestMode) {
      const maxQty = convertQty(Number(item.availableQty), baseUnit, selectedUnit);
      if (Number.isFinite(maxQty) && value > maxQty) value = maxQty;
    }
    setEditableQty(value);
  };

  const handleBlur = () => {
    if (editableQty !== qtyInCart && onSetCartQty) {
      onSetCartQty(item, editableQty, selectedUnit);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") e.target.blur();
  };

  const handleUnitSelect = (nextUnit) => {
    const currentUnit = normalizeUnit(unit);
    const normalizedNext = normalizeUnit(nextUnit);
    const convertedQty = convertQty(Number(editableQty), currentUnit, normalizedNext);
    setUnit(normalizedNext);
    if (Number.isFinite(convertedQty)) {
      setEditableQty(convertedQty);
      if (qtyInCart > 0 && onSetCartQty) {
        onSetCartQty(item, convertedQty, normalizedNext);
      }
    }
  };

  return (
    <article
      className={`overflow-hidden rounded-[10px] border border-[#d7dde7] ${
        requestMode ? "bg-white" : "bg-red-100"
      }`}
    >
      <figure className="relative m-0 h-[140px] bg-slate-200 max-[520px]:h-[126px]">
        <Image
          src={src}
          alt={item.alt || ""}
          fill
          className={`block h-full w-full object-cover ${item.grayscale ? "grayscale" : ""}`}
          onError={() => setSrc(FALLBACK_IMAGE)}
        />
      </figure>

      <div className="p-3 max-[520px]:p-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="m-0 truncate text-[17px] font-semibold leading-[1.2] text-[#0f1c33] max-[520px]:text-[16px]">
              {item.title}
            </h3>
            <p className="m-0 mt-0.5 text-[12px] text-[#8d99ae]">{item.category || "Uncategorized"}</p>
          </div>
          <span
            className={`shrink-0 whitespace-nowrap rounded border px-2 py-1 text-[11px] max-[520px]:px-1.5 max-[520px]:text-[10px] ${
              item.grayscale
                ? "border-[#efcbc4] bg-[#fceae8] text-[#b2493f]"
                : "border-[#e6d7ae] bg-[#f8efcf] text-[#8a6a1f]"
            }`}
          >
            {qtyBadge}
          </span>

        </div>

        <div className="mt-2.5 flex flex-col gap-2 min-[420px]:flex-row min-[420px]:items-center min-[420px]:justify-between">
          <span className="px-1 text-[13px] text-[#7f8ca1] max-[520px]:text-[12px]">
            {modeLabel}
            <span className="ml-1.5 inline-flex overflow-hidden rounded border border-gray-300">
              {unitOptions.map((unitValue) => (
                <button
                  key={unitValue}
                  type="button"
                  onClick={() => handleUnitSelect(unitValue)}
                  className={`h-7 min-w-[30px] px-2 text-[12px] font-semibold leading-none uppercase max-[520px]:h-6 max-[520px]:px-1.5 max-[520px]:text-[11px] ${
                    normalizeUnit(unit) === unitValue
                      ? "bg-[#dfe8fa] text-[#1d3664]"
                      : "bg-white text-slate-500"
                  }`}
                >
                  {unitValue}
                </button>
              ))}
            </span>
          </span>
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              className="h-[26px] w-[26px] rounded border border-[#d5dce8] bg-[#f8f9fc] text-[15px] font-bold leading-none text-[#334661] disabled:cursor-not-allowed disabled:opacity-45 max-[520px]:h-[24px] max-[520px]:w-[24px]"
              onClick={handleRemove}
              disabled={qtyInCart <= 0}
            >
              -
            </button>

            <input
              type="text"
              value={editableQty}
              onChange={(e) => {
                const onlyNumbers = e.target.value.replace(/\D/g, "");
                handleManualChange(onlyNumbers === "" ? 0 : Number(onlyNumbers));
              }}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              className="w-[46px] text-center text-[14px] font-semibold text-[#13213d] bg-transparent outline-none max-[520px]:w-[42px] max-[520px]:text-[13px]"
            />

            <button
              type="button"
              className="h-[26px] w-[26px] rounded border border-[#d5dce8] bg-[#f8f9fc] text-[15px] font-bold leading-none text-[#334661] disabled:cursor-not-allowed disabled:opacity-45 max-[520px]:h-[24px] max-[520px]:w-[24px]"
              onClick={handleAdd}
              disabled={requestMode && (isDisabled || isAtLimit)}
            >
              +
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
