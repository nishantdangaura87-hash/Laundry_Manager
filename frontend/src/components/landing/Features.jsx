import Container from "../layout/Container";
import FeatureCard from "./FeatureCard";

const features = [
  {
    title: "Order tracking",
    description:
      "Follow every batch from Received and Washing through Ready and Collected.",
  },
  {
    title: "Customer directory",
    description:
      "Keep customer contact details, addresses, and order history in one place.",
  },
  {
    title: "Collection queue",
    description:
      "Spot orders due today or overdue at a glance with rack locations ready.",
  },
  {
    title: "Role-based access",
    description:
      "Owners manage clothing prices while staff handle daily orders and pickups.",
  },
];

export default function Features() {
  return (
    <section id="features" className="scroll-mt-16 bg-[#f6f8fc] py-16 sm:py-20">
      <Container>
        <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Everything your laundry shop needs
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-slate-600">
          One operational portal for intake, pricing, washing status, and
          counter collection.
        </p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, index) => (
            <FeatureCard
              key={feature.title}
              number={index + 1}
              title={feature.title}
              description={feature.description}
            />
          ))}
        </div>
      </Container>
    </section>
  );
}
