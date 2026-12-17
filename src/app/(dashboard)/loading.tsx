export default function DashboardLoading() {
  return (
    <div className="space-y-6 pb-20 lg:pb-8 animate-pulse">
      <div className="space-y-2">
        <div className="h-4 w-36 rounded-full bg-[#D8F4E8]" />
        <div className="h-9 w-64 rounded-2xl bg-[#E5EEE9]" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="h-32 rounded-3xl bg-[#063B2D]/20" />
        <div className="h-32 rounded-3xl border border-[#E5EEE9] bg-white" />
        <div className="h-32 rounded-3xl border border-[#E5EEE9] bg-white" />
        <div className="h-32 rounded-3xl border border-[#E5EEE9] bg-white" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.45fr_0.95fr]">
        <div className="h-80 rounded-3xl border border-[#E5EEE9] bg-white" />
        <div className="h-80 rounded-3xl border border-[#E5EEE9] bg-white" />
      </div>
    </div>
  );
}
