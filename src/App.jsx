"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Search from "./components/search";
import Card from "./components/item";
import CartBox from "./components/cartbox";
import { convertQty, normalizeUnit } from "./utils/units";
import ToggleButton from "./components/Toggle";

const API_BASE = "http://192.168.0.159:8080";
const API_ROOT = `${API_BASE}/operi`;
const COOK_REQUEST_STREAM_URL =
  "http://192.168.0.160:8080/OperiBackend/cook-request-stream";

function buildImageUrl(photoPath) {
  const value = String(photoPath ?? "").trim();
  if (!value) return "";
  const normalizedPath = value.replace(/^\/+/, "");
  return `${API_ROOT}/operi_assets/${normalizedPath}`;
}

function normalizeCartEntries(cartEntries, products) {
  return cartEntries.map((entry) => {
    const product = products.find((p) => p.item_id === entry.item_id);
    const baseUnit = normalizeUnit(product?.unit || entry.unit || "kg");
    const qtyInBaseUnit = convertQty(
      Number(entry.qty),
      normalizeUnit(entry.unit || baseUnit),
      baseUnit
    );
    return { ...entry, qty: qtyInBaseUnit, unit: baseUnit };
  });
}

function updateAvailableQty(products, submittedCart) {
  return products.map((product) => {
    const entry = submittedCart.find((item) => item.item_id === product.item_id);
    if (!entry) return product;
    const nextQty = Math.max(0, (product.available_qty ?? 0) - entry.qty);
    return { ...product, available_qty: nextQty };
  });
}

export default function App() {
  const [search, setSearch] = useState("");
  const [allProducts, setAllProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [activeTab, setActiveTab] = useState("All Items");
  const [requestMode, setRequestMode] = useState(true);

  const fetchProducts = useCallback(async () => {
    try {
      const response = await fetch(`${API_ROOT}/Data`);
      const data = await response.json();
      setAllProducts(data.items ?? []);
    } catch {
      setAllProducts([]);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    const eventSource = new EventSource(COOK_REQUEST_STREAM_URL);

    eventSource.onopen = () => {
      console.log("[SSE] Connection opened");
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.event === "newCookRequest") {
          console.log("[SSE] New cook request received");
          fetchProducts();
        }
      } catch (error) {
        console.error("[SSE] Parse error:", error);
      }
    };

    eventSource.onerror = (error) => {
      console.error("[SSE] Connection error:", error);
    };

    return () => {
      eventSource.close();
    };
  }, [fetchProducts]);

  const categories = useMemo(() => {
    const uniqueCategories = [];

    for (const product of allProducts) {
      const category = String(product.category || "").trim();
      if (!category) continue;
      const exists = uniqueCategories.some(
        (existing) => existing.toLowerCase() === category.toLowerCase()
      );
      if (!exists) uniqueCategories.push(category);
    }

    return ["All Items", ...uniqueCategories];
  }, [allProducts]);

  useEffect(() => {
    if (activeTab !== "All Items" && !categories.includes(activeTab)) {
      setActiveTab("All Items");
    }
  }, [activeTab, categories]);

  const submitCart = useCallback(
    async (endpoint, currentCart, customRequest = "") => {
      const normalizedCart = normalizeCartEntries(currentCart, allProducts);
      const requestUrl = new URL(`${API_ROOT}/${endpoint}`);
      const trimmedCustomRequest = String(customRequest || "").trim();

      if (trimmedCustomRequest) {
        requestUrl.searchParams.set("custom_request", trimmedCustomRequest);
      }

      try {
        await fetch(requestUrl.toString(), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(normalizedCart),
        });
        setAllProducts((prev) => updateAvailableQty(prev, normalizedCart));
      } catch {}
    },
    [allProducts]
  );

  const sendData = useCallback(
    (currentCart) => {
      submitCart("Submit", currentCart);
    },
    [submitCart]
  );

  const sendRequest = useCallback(
    (currentCart, customRequest = "") => {
      submitCart("RequestAcceptor", currentCart, customRequest);
    },
    [submitCart]
  );

  const filteredProducts = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return allProducts.filter((product) => {
      const productCategory = String(product.category || "").trim().toLowerCase();
      const selectedCategory = String(activeTab || "").trim().toLowerCase();
      const categoryMatch =
        activeTab === "All Items" || productCategory === selectedCategory;
      const searchMatch =
        !searchValue || product.item_name?.toLowerCase().includes(searchValue);

      return categoryMatch && searchMatch;
    });
  }, [allProducts, activeTab, search]);

  const updateCartQty = useCallback((item, change, sourceUnit) => {
    setCart((prevCart) => {
      const existing = prevCart.find((entry) => entry.item_id === item.item_id);
      const selectedUnit = normalizeUnit(sourceUnit || item.unit || "kg");

      if (existing) {
        const existingUnit = normalizeUnit(existing.unit || item.unit || "kg");
        const qtyInSelectedUnit = convertQty(
          Number(existing.qty),
          existingUnit,
          selectedUnit
        );
        const nextQty = qtyInSelectedUnit + Number(change);

        return prevCart
          .map((entry) =>
            entry.item_id === item.item_id
              ? { ...entry, qty: nextQty, unit: selectedUnit }
              : entry
          )
          .filter((entry) => entry.qty > 0);
      }

      if (change > 0) {
        return [
          ...prevCart,
          {
            ...item,
            unit: selectedUnit,
            qty: change,
            cart_image: buildImageUrl(item.image_path),
          },
        ];
      }

      return prevCart;
    });
  }, []);

  const setCartQty = useCallback((item, nextQty, sourceUnit) => {
    const selectedUnit = normalizeUnit(sourceUnit || item.unit || "kg");
    const qtyValue = Number(nextQty);
    if (!Number.isFinite(qtyValue)) return;

    setCart((prevCart) => {
      const existing = prevCart.find((entry) => entry.item_id === item.item_id);

      if (qtyValue <= 0) {
        return prevCart.filter((entry) => entry.item_id !== item.item_id);
      }

      if (existing) {
        return prevCart.map((entry) =>
          entry.item_id === item.item_id
            ? { ...entry, qty: qtyValue, unit: selectedUnit }
            : entry
        );
      }

      return [
        ...prevCart,
        {
          ...item,
          unit: selectedUnit,
          qty: qtyValue,
          cart_image: buildImageUrl(item.image_path),
        },
      ];
    });
  }, []);

  const removeFromCartById = useCallback(
    (itemId, sourceUnit) => {
      const product = allProducts.find((entry) => entry.item_id === itemId);
      if (!product) return;
      updateCartQty(product, -1, sourceUnit);
    },
    [allProducts, updateCartQty]
  );

  const cardItems = useMemo(
    () =>
      cart.map((entry) => ({
        id: entry.item_id,
        quantity: entry.qty,
        unit: entry.unit,
      })),
    [cart]
  );

  const handleAddToCart = useCallback(
    (cardItem, selectedUnit) => {
      if (cardItem?.raw) {
        updateCartQty(cardItem.raw, 1, selectedUnit);
      }
    },
    [updateCartQty]
  );

  const handleSetCartQty = useCallback(
    (cardItem, nextQty, selectedUnit) => {
      if (cardItem?.raw) {
        setCartQty(cardItem.raw, nextQty, selectedUnit);
      }
    },
    [setCartQty]
  );

  const totalSelected = cart.length;
  return (
    <div
      className={`min-h-screen px-4 pb-32 pt-6 max-[1024px]:pb-28 max-[640px]:px-2 max-[640px]:pb-36 max-[640px]:pt-3 ${
        requestMode ? "bg-slate-200 text-slate-900" : "bg-red-900 text-white"
      } transition-colors duration-300`}
    >
      <div className="mx-auto w-full max-w-[1500px] rounded-[18px] border border-slate-300 bg-slate-100 p-4 shadow-[0_12px_32px_rgba(43,52,69,0.08)] max-[1024px]:p-3 max-[640px]:rounded-[12px] max-[640px]:p-2.5">
        <div className="mx-auto flex w-full max-w-[560px] justify-between gap-4 max-[980px]:max-w-none">
          <Search search={search} setSearch={setSearch} />
          <ToggleButton
            setRequestMode={setRequestMode}
            requestMode={requestMode}
            setCart={setCart}
          />
        </div>

        <section
          className={`mt-3 min-h-[620px] rounded-md border ${
            requestMode ? "bg-slate-50" : "bg-red-300"
          } bg-slate-50 p-2.5 max-[1024px]:min-h-[520px] max-[640px]:min-h-[360px] max-[640px]:p-2`}
        >
          <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setActiveTab(category)}
                className={`shrink-0 cursor-pointer rounded-lg border px-3 py-1.5 text-[13px] font-semibold max-[640px]:px-2.5 max-[640px]:py-1 max-[640px]:text-[12px] ${
                  activeTab === category
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-300 bg-slate-100 text-slate-600"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="flex min-h-[360px] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-100 p-6 text-center max-[640px]:min-h-[280px] max-[640px]:p-4">
              <div>
                <p className="m-0 text-[22px] font-bold text-slate-700 max-[640px]:text-[18px]">
                  Nothing Found
                </p>
                <p className="m-0 mt-2 text-[14px] text-slate-500 max-[640px]:text-[13px]">
                  Try a different search or category.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 min-[520px]:grid-cols-2 min-[860px]:grid-cols-3 min-[1180px]:grid-cols-4 min-[1450px]:grid-cols-5">
              {filteredProducts.map((product) => (
                <Card
                  requestMode={requestMode}
                  key={product.item_id}
                  item={{
                    id: product.item_id,
                    src: buildImageUrl(product.image_path),
                    alt: product.item_name,
                    title: product.item_name,
                    category: product.category,
                    unit: product.unit || "kg",
                    availableQty: product.available_qty,
                    grayscale: Number(product.available_qty) <= 0,
                    raw: product,
                  }}
                  cartItems={cardItems}
                  onAddToCart={handleAddToCart}
                  onRemoveFromCart={removeFromCartById}
                  onSetCartQty={handleSetCartQty}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <CartBox
        cart={cart}
        setCart={setCart}
        sendData={sendData}
        totalItems={totalSelected}
        requestMode={requestMode}
        sendRequest={sendRequest}
      />
    </div>
  );
}
