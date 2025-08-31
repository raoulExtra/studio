
'use client';

import { Frown } from 'lucide-react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background text-center">
      <div className="flex items-center space-x-4 text-2xl font-medium text-muted-foreground">
        <h1 className="font-bold text-foreground">404</h1>
        <div className="h-8 border-l border-border" />
        <p>This page could not be found.</p>
      </div>
      <Link href="/" className="mt-8 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
        Return Home
      </Link>
    </div>
  );
}
