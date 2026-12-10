import Container from "../layout/Container";
import Button from "../ui/Button";
import { Link } from "react-router-dom";

export default function CallToAction() {
  return (
    <section className="py-16 sm:py-20">
      <Container>
        <div className="rounded-3xl bg-brand-600 px-6 py-12 text-center sm:px-12">
          <h2 className="text-3xl font-bold text-white sm:text-4xl">
            Ready to get started?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-brand-100">
            Create your account and streamline your laundry shop operations today.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button as={Link} to="/register" variant="light" className="sm:min-w-44">
              Create an account
            </Button>
            <Button
              as={Link}
              to="/login"
              className="border border-white/40 bg-transparent text-white hover:bg-white/10 sm:min-w-36"
            >
              Log in
            </Button>
          </div>
          <p className="mt-5 text-xs text-brand-100">
            By creating an account, you agree to our{" "}
            <Link
              to="/terms"
              className="font-semibold text-white underline underline-offset-2 hover:text-brand-50"
            >
              Terms and Conditions
            </Link>
            .
          </p>
        </div>
      </Container>
    </section>
  );
}
