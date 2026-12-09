import { AuthPanel } from "@/components/forms/auth-panel";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <AuthPanel mode="verify" token={token} />
    </div>
  );
}
