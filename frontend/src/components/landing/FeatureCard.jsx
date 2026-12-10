import Card from "../ui/Card";

export default function FeatureCard({ number, title, description }) {
  return (
    <Card>
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-100 text-sm font-bold text-brand-700">
        {number}
      </div>
      <h3 className="mt-4 text-lg font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-slate-600">{description}</p>
    </Card>
  );
}
