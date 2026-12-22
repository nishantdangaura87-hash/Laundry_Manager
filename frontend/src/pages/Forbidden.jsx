import { Link } from "react-router-dom";
import Container from "../components/layout/Container";
import Button from "../components/ui/Button";

export default function Forbidden() {
  return (
    <Container className="py-24 text-center">
      <p className="text-6xl font-extrabold text-brand-600">403</p>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">Access denied</h1>
      <p className="mt-2 text-slate-600">
        Your account does not have permission to open this page.
      </p>
      <div className="mt-8 flex justify-center">
        <Button as={Link} to="/dashboard">
          Back to dashboard
        </Button>
      </div>
    </Container>
  );
}
