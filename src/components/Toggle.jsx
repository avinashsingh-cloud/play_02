export default function ToggleSlider({ requestMode, setRequestMode, setCart }) {
  return (
    <div className="flex flex-col items-center">
      
      <div
        onClick={() => {
          setRequestMode((prev) => !prev);
          setCart([]);
        }}
        className={`w-16 h-8 flex items-center rounded-full p-1 cursor-pointer transition-colors duration-300 ${
          requestMode ? "bg-slate-200" : "bg-red-800"
        }`}
      >
      
        <div
          className={`bg-white w-6 h-6 rounded-full shadow-md transform transition-transform duration-300 ${
            requestMode ? "translate-x-0" : "translate-x-8"
          }`}
        ></div>
      </div>

    
      <span className="mt-2 text-sm font-semibold text-gray-700">
        {requestMode ? "Take" : "Request"}
      </span>

   
      <span className="text-xs text-gray-500">Mode</span>
    </div>
  );
}
