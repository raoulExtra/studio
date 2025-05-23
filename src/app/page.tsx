
"use client";

import { AppHeader } from "@/components/layout/app-header";

export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background text-foreground p-4">
      <AppHeader />
      <main className="flex flex-col items-center justify-center flex-1">
        <h1 className="text-5xl font-bold text-primary mb-4">
          Hello World!
        </h1>
        <p className="text-xl text-muted-foreground">
          This is your Next.js application.
        </p>
        <p className="mt-8 text-center">
          You can now ask me to build out this page or add new features!
        </p>
      </main>
    </div>
  );
}
