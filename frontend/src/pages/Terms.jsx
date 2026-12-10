import { Link } from "react-router-dom";
import Container from "../components/layout/Container";
import Button from "../components/ui/Button";

const sections = [
  {
    id: "registration",
    title: "1. Account Registration",
    body: [
      "To access protected features of Laundry Manager, you must register for an account using accurate and up-to-date information, including your full name and a valid email address.",
      "You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. Accounts are intended for individual staff or owner use and must not be shared.",
    ],
  },
  {
    id: "responsibilities",
    title: "2. User Responsibilities",
    body: [
      "Staff and shop owners must record accurate customer details, garment counts, rack locations, and collection dates. You agree to notify your shop owner or administrator immediately if you suspect unauthorized access to your account.",
      "Each role (staff or owner) grants specific permissions. You agree to operate strictly within the boundaries of your assigned role.",
    ],
  },
  {
    id: "acceptable-use",
    title: "3. Acceptable Use",
    body: [
      "You agree to use Laundry Manager solely for legitimate laundry shop order, pricing, and collection management. You must not attempt to probe, scan, or test platform vulnerabilities, bypass authentication controls, or disrupt service availability.",
      "Automated scraping, unauthorized bulk data extraction, or uploading malicious payloads is strictly prohibited and may result in immediate account suspension.",
    ],
  },
  {
    id: "privacy",
    title: "4. Privacy",
    body: [
      "Laundry Manager collects only the information necessary to authenticate users and manage laundry orders, including staff names, email addresses, and customer order records.",
      "We do not sell or rent user or customer data to third parties. Access to customer and order records is restricted to authenticated personnel.",
    ],
  },
  {
    id: "security",
    title: "5. Security",
    body: [
      "Passwords are never stored in plain text; they are cryptographically hashed before persistence. Authenticated sessions are managed using signed tokens delivered via HTTP-only cookies.",
      "While we implement industry-standard safeguards, no online system can guarantee absolute security. Users are encouraged to choose strong passwords and log out on shared counter devices.",
    ],
  },
  {
    id: "limitations",
    title: "6. Limitations of Liability",
    body: [
      "Laundry Manager is provided on an \"as is\" and \"as available\" basis. To the fullest extent permitted by applicable law, the platform maintainers disclaim all warranties, express or implied, regarding uninterrupted availability or fitness for a particular purpose.",
      "In no event shall Laundry Manager or its contributors be liable for indirect, incidental, or consequential damages arising from your use of or inability to use the service.",
    ],
  },
  {
    id: "changes",
    title: "7. Changes to Terms",
    body: [
      "We may revise these Terms and Conditions periodically to reflect platform updates, legal requirements, or operational changes. When updates occur, the effective date at the top of this page will be updated accordingly.",
      "Continued use of Laundry Manager after changes take effect constitutes your acceptance of the revised terms.",
    ],
  },
];

export default function Terms() {
  return (
    <section className="bg-slate-50 py-12 sm:py-16">
      <Container className="max-w-3xl">
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-10">
          <div className="border-b border-slate-200 pb-6">
            <p className="inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand-700">
              Legal
            </p>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Terms and Conditions
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Effective Date: December 9, 2026
            </p>
            <p className="mt-4 leading-relaxed text-slate-600">
              Welcome to Laundry Manager. By creating an account or accessing
              our order and collection management platform, you agree to be bound
              by the following Terms and Conditions. Please read them carefully.
            </p>
          </div>

          <nav
            aria-label="Terms sections"
            className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Contents
            </p>
            <ul className="mt-2 grid gap-1.5 text-sm sm:grid-cols-2">
              {sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="font-medium text-brand-700 hover:underline"
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mt-8 space-y-8">
            {sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-24 space-y-3"
              >
                <h2 className="text-xl font-bold text-slate-900">
                  {section.title}
                </h2>
                {section.body.map((paragraph, idx) => (
                  <p key={idx} className="leading-relaxed text-slate-600">
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <Button as={Link} to="/" variant="outline">
              Back to landing page
            </Button>
            <Button as={Link} to="/register">
              Continue to registration
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
