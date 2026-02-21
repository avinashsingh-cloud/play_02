import { useState } from "react";
import { convertQty, formatQty, getUnitOptions, normalizeUnit } from "../utils/units";

const FALLBACK_IMAGE =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='320' height='200'><rect width='100%25' height='100%25' fill='%23e2e8f0'/><text x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2364758b' font-family='Arial' font-size='22'>No Image</text></svg>";

export default function CartBox({ cart, setCart, sendData, totalItems,requestMode ,sendRequest}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [customRequest, setCustomRequest] = useState("");

  const handleConfirmOrder = () => {
    if (cart.length === 0) return;
    sendData(cart);
    setCart([]);
    setIsSidebarOpen(false);
  };

   const handleRequest = () => {
    const trimmedCustomRequest = customRequest.trim();
    if (cart.length === 0 && !trimmedCustomRequest) return;
    sendRequest(cart, trimmedCustomRequest);
    setCart([]);
    setCustomRequest("");
    setIsSidebarOpen(false);
  };

  const handleUnitChange = (itemId, nextUnit) => {
    setCart((prevCart) =>
      prevCart.map((entry) => {
        if (entry.item_id !== itemId) return entry;
        const currentUnit = normalizeUnit(entry.unit || "kg");
        const normalizedNext = normalizeUnit(nextUnit);
        const convertedQty = convertQty(Number(entry.qty), currentUnit, normalizedNext);
        return {
          ...entry,
          unit: normalizedNext,
          qty: Number.isFinite(convertedQty) ? convertedQty : entry.qty,
        };
      })
    );
  };

  return (
    <>
      <div className="fixed bottom-3 left-1/2 z-20 flex w-[min(560px,calc(100%-24px))] -translate-x-1/2 items-center justify-between gap-2.5 rounded-[10px] border border-[#22395d] bg-[#071a3b] p-2.5 text-white max-[640px]:bottom-2 max-[640px]:w-[calc(100%-12px)] max-[640px]:flex-col max-[640px]:items-stretch max-[640px]:gap-2
      ">
        <div>
          <p className="m-0 text-lg font-bold max-[640px]:text-base">{totalItems} Items Selected</p>
        </div>
        <button
          type="button"
          className="whitespace-nowrap rounded-lg bg-white px-4 py-3 text-[15px] font-bold text-[#0f1f3b] disabled:cursor-not-allowed disabled:opacity-50 max-[640px]:w-full max-[640px]:py-2.5 max-[640px]:text-[14px]"
          onClick={() => setIsSidebarOpen(true)}
          disabled={requestMode ? cart.length === 0 : false}
        >
          {!requestMode?"Request Cart":"Go to Cart"}
        </button>
      </div>

      {isSidebarOpen && (
        <>
          <div
            className="fixed inset-0 z-30 bg-black/45"
            onClick={() => setIsSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className={`fixed right-0 top-0 z-40 flex h-full w-[min(430px,100%)] flex-col border-l border-slate-300 ${!requestMode?"bg-red-100":"bg-white"} shadow-[-10px_0_24px_rgba(15,23,42,0.16)] max-[640px]:inset-x-0 max-[640px]:bottom-0 max-[640px]:top-auto max-[640px]:h-[78vh] max-[640px]:w-full max-[640px]:rounded-t-2xl max-[640px]:border-l-0 max-[640px]:border-t`}>
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 max-[640px]:px-3 max-[640px]:py-2.5">
              <h3 className="m-0 text-lg font-bold text-slate-900 max-[640px]:text-base">Your Cart</h3>
              <button
                type="button"
                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 max-[640px]:px-2.5 max-[640px]:py-1.5 max-[640px]:text-[13px]"
                onClick={() => setIsSidebarOpen(false)}
              >
                Close
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3 max-[640px]:px-3 max-[640px]:py-2.5">
	              {cart.length === 0 ? (
	                <p className="text-sm text-slate-500">
                    {requestMode
                      ? "No items selected."
                      : "No listed items selected. You can still send a custom request below."}
                  </p>
	              ) : (
                <ul className="m-0 list-none space-y-3 p-0">
                  {cart.map((entry) => (
                    <li
                      key={entry.item_id}
                      className="rounded-xl border border-slate-200 bg-linear-to-br from-white to-slate-50 px-4 py-3.5 shadow-[0_6px_18px_rgba(15,23,42,0.08)] max-[640px]:px-3 max-[640px]:py-3"
                    >
                      <div className="flex items-start gap-3 max-[640px]:gap-2.5">
                        <figure className="m-0 h-[86px] w-[86px] shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 max-[640px]:h-[72px] max-[640px]:w-[72px]">
                          <img
                            src={entry.cart_image || FALLBACK_IMAGE}
                            alt={entry.item_name || ""}
                            className="block h-full w-full object-cover"
                            onError={(event) => {
                              event.currentTarget.onerror = null;
                              event.currentTarget.src = FALLBACK_IMAGE;
                            }}
                          />
                        </figure>
                        <div className="min-w-0 flex-1">
                          <p className="m-0 truncate text-[18px] font-extrabold capitalize leading-tight text-slate-800 max-[640px]:text-[16px]">
                            {entry.item_name}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[#e8eefc] px-2.5 py-1 text-[12px] font-semibold text-[#1d3664]">
                              Qty: {formatQty(Number(entry.qty))}
                            </span>
                            <span className="inline-flex overflow-hidden rounded-full border border-[#d4e7d9]">
                              {getUnitOptions(entry.unit || "kg").map((unitValue) => (
                                <button
                                  key={unitValue}
                                  type="button"
                                  onClick={() => handleUnitChange(entry.item_id, unitValue)}
                                  className={`px-2.5 py-1 text-[12px] font-semibold uppercase ${
                                    normalizeUnit(entry.unit || "kg") === unitValue
                                      ? "bg-[#dff2e3] text-[#2c6a3d]"
                                      : "bg-white text-slate-500"
                                  }`}
                                >
                                  {unitValue}
                                </button>
                              ))}
                            </span>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
	            </div>

              {!requestMode && (
                <div className="border-t border-slate-200 px-4 py-3 max-[640px]:px-3 max-[640px]:py-2.5">
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700" htmlFor="custom-request-input">
                    Custom Request
                  </label>
                  <textarea
                    id="custom-request-input"
                    value={customRequest}
                    onChange={(event) => setCustomRequest(event.target.value)}
                    placeholder="Type any custom item or note..."
                    className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-slate-500"
                    rows={3}
                    maxLength={240}
                  />
                </div>
              )}
	
	            <div className="border-t border-slate-200 px-4 py-3 max-[640px]:px-3 max-[640px]:py-2.5">
	              <p className="m-0 text-sm text-slate-700">Items: {totalItems}</p>
	              <button
	                type="button"
	                className="mt-3 w-full rounded-lg bg-[#0f1f3b] px-4 py-3 text-[15px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
	                onClick={requestMode?handleConfirmOrder:handleRequest}
	                disabled={requestMode ? cart.length === 0 : cart.length === 0 && customRequest.trim() === ""}
	              >
	                {!requestMode?"Confirm Request":"Confirm"}
	              </button>
	            </div>
          </aside>
        </>
      )}
    </>
  );
}
