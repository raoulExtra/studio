
'use client';

import React from 'react';
import { AppHeader } from '@/components/layout/app-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function HomePage() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <div className="flex flex-col sm:gap-4 sm:py-4">
        <main className="grid flex-1 items-start gap-4 p-4 sm:px-6 sm:py-0 md:gap-8">
          <div className="grid auto-rows-max items-start gap-4 md:gap-8">
            <AppHeader />
            <Card>
              <CardHeader>
                <CardTitle>Application Stable</CardTitle>
                <CardDescription>The UI is in a stable, minimal state. We can now re-introduce components step-by-step.</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">The application has been simplified to resolve the startup error.</p>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
