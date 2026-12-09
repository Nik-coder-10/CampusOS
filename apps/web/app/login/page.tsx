import { AuthPanel } from "@/components/forms/auth-panel";

export default function LoginPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <AuthPanel mode="login" />
    </div>
  );
}
