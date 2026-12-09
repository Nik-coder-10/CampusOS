import { AuthPanel } from "@/components/forms/auth-panel";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <AuthPanel mode={token ? "reset-confirm" : "reset-request"} token={token} />
    </div>
  );
}
