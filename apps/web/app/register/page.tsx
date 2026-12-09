import { AuthPanel } from "@/components/forms/auth-panel";

export default function RegisterPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <AuthPanel mode="register" />
    </div>
  );
}
