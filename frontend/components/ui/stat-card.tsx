type StatCardProps = {
  label: string;
  value: string;
  detail: string;
  icon?: string;
};

export function StatCard({ label, value, detail }: StatCardProps) {
  return (
    <article className="card p-5 bg-[#101728] border-slate-800">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-2 text-2xl font-bold tabular-nums text-white">
        {value}
      </p>
      <p className="mt-1.5 text-xs text-indigo-400 font-medium">{detail}</p>
    </article>
  );
}
