import { Link } from "react-router-dom";
import Container from "./Container";
import BrandLogo from "../../assets/BrandLogo";

const year = new Date().getFullYear();

export default function Footer() {
  return (
    <footer id="contact" className="border-t border-slate-200 bg-slate-50 py-12">
      <Container>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-lg font-bold text-slate-900"
            >
              <BrandLogo className="h-7 w-7" />
              <span>Laundry Manager</span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600">
              A modern laundry order and collection management portal for
              tracking customer batches, pricing, rack locations, and timely pickups.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Platform</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/#features" className="transition-colors hover:text-brand-700">
                  Features
                </Link>
              </li>
              <li>
                <Link to="/#how" className="transition-colors hover:text-brand-700">
                  How it works
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition-colors hover:text-brand-700">
                  Log in
                </Link>
              </li>
              <li>
                <Link to="/register" className="transition-colors hover:text-brand-700">
                  Create an account
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Legal &amp; Support</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/terms" className="transition-colors hover:text-brand-700">
                  Terms and Conditions
                </Link>
              </li>
              <li>
                <Link to="/terms#privacy" className="transition-colors hover:text-brand-700">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms#security" className="transition-colors hover:text-brand-700">
                  Security Practices
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-200 pt-6 text-center text-sm text-slate-500 sm:flex-row sm:text-left">
          <p>Laundry Manager — Order &amp; Collection Management System</p>
          <p>&copy; {year} Laundry Manager. All rights reserved.</p>
        </div>
      </Container>
    </footer>
  );
}
