export default function Search({ search, setSearch }) {
  return (
    <input
      type="text"
      placeholder="Search ingredients..."
      className="h-[50px] w-full rounded-lg border border-slate-300 bg-slate-100 px-4 text-[16px] text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300/60 max-[640px]:h-[44px] max-[640px]:px-3 max-[640px]:text-[14px]"
      value={search}
      onChange={(e) => setSearch(e.target.value)}
    />
  );
}
