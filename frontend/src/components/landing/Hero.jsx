import Container from "../layout/Container";
import Button from "../ui/Button";
import { Link } from "react-router-dom";
import heroImage from "../../assets/Laundry.jpg";

export default function Hero() {
  return (
    <section id="top" className="border-b border-slate-200/80 bg-white">
      <Container className="py-14 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="text-center lg:col-span-6 lg:text-left">
            <p className="inline-block rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-wide text-brand-700">
              Laundry Order &amp; Collection System
            </p>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl xl:text-6xl">
              Run your laundry shop from one place
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-slate-600 lg:mx-0">
              Track customer drop-offs, wash stages, rack locations, and overdue
              collections with a clean, organized portal built for shop owners and staff.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <Button as={Link} to="/register" className="sm:min-w-44">
                Get started
              </Button>
              <Button as="a" href="#features" variant="outline">
                See features
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <img
              src={heroImage}
              alt="Neatly folded crisp garments on a laundry counter"
              width="1200"
              height="675"
              fetchPriority="high"
              className="aspect-video w-full rounded-2xl object-cover shadow-sm ring-1 ring-slate-200/90"
            />
          </div>
        </div>
      </Container>
    </section>
  );
}
