import Container from "../components/layout/Container";
import Card from "../components/ui/Card";
import { useAuth } from "../hooks/useAuth";

export default function Dashboard() {
  const { user } = useAuth();

  const createdAtFormatted = user?.created_at
    ? new Date(user.created_at).toLocaleString()
    : "Unavailable";

  return (
    <Container className="py-10 sm:py-14">
      <div className="mb-8">
        <p className="inline-block rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand-700">
          Staff Portal
        </p>
        <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
          Welcome, {user.name}
        </h1>
        <p className="mt-1 text-slate-600">
          Your authenticated Laundry Manager account overview.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            User Name
          </p>
          <p className="mt-2 text-xl font-bold text-slate-900">{user.name}</p>
          {user.email && (
            <p className="mt-1 text-sm text-slate-500">{user.email}</p>
          )}
        </Card>

        <Card>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Role
          </p>
          <p className="mt-2 text-xl font-bold capitalize text-brand-700">
            {user.role}
          </p>
          {user.shift && (
            <p className="mt-1 text-sm text-slate-500">Shift: {user.shift}</p>
          )}
        </Card>

        <Card className="sm:col-span-2 lg:col-span-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Account Created
          </p>
          <p className="mt-2 text-lg font-semibold text-slate-900">
            {createdAtFormatted}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Date and time of registration
          </p>
        </Card>
      </div>
    </Container>
  );
}
