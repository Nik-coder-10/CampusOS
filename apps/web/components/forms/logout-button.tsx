"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@campusos/ui";
import { apiFetch } from "@/lib/client/api";

export function LogoutButton({ all = false }: { all?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      await apiFetch(`/api/auth/${all ? "logout-all" : "logout"}`, { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="outline" onClick={logout} disabled={busy}>
      <LogOut className="h-4 w-4" aria-hidden="true" />
      {all ? "Sign out everywhere" : "Sign out"}
    </Button>
  );
}
