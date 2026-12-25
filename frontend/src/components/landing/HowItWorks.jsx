import Container from "../layout/Container";

const steps = [
  {
    title: "Create a staff account",
    text: "Register with your name, email, and shift in under a minute.",
  },
  {
    title: "Log in securely",
    text: "Your session is protected by a signed HTTP-only cookie.",
  },
  {
    title: "Manage orders & pickups",
    text: "Monitor active batches, due dates, and revenue from your dashboard.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-16 border-y border-slate-200/80 bg-white py-16 sm:py-20">
      <Container>
        <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          How it works
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((step, index) => (
            <div
              key={step.title}
              className="rounded-2xl border border-slate-200/90 bg-[#f6f8fc] p-6 text-center"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-lg font-bold text-white shadow-xs">
                {index + 1}
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {step.text}
              </p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
