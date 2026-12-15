"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function RootRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/somme");
  }, [router]);

  return (
    <main className="min-h-screen flex items-center justify-center bg-sable text-ink p-4">
      <p className="text-body">Redirection vers l&apos;agenda de la Somme...</p>
    </main>
  );
}