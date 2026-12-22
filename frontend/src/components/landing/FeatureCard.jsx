import Card from "../ui/Card";

export default function FeatureCard({ number, title, description }) {
  return (
    <Card className="border-slate-200/90 transition-colors hover:border-brand-200">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-sm font-bold text-brand-600 ring-1 ring-brand-100">
        {number}
      </div>
      <h3 className="mt-4 text-lg font-semibold text-slate-900">{title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{description}</p>
    </Card>
  );
}
