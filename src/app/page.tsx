
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AppHeader } from "@/components/layout/app-header";
import { Brain } from "lucide-react";


export default function HomePage() {
  
  return (
     <div className="flex flex-col min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm p-4 border-b">
        <div className="container mx-auto">
          <AppHeader />
        </div>
      </header>
      <main className="flex-1 container mx-auto p-4 md:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 space-y-8">
             <Card className="shadow-md">
                <CardHeader>
                    <CardTitle>Controls</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">
                        UI Controls will be re-introduced here.
                    </p>
                </CardContent>
             </Card>
          </div>
          <div className="lg:col-span-2">
             <Card className="shadow-md">
                <CardHeader>
                     <CardTitle className="text-3xl font-bold text-foreground">My Journal</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-16 px-6 border-2 border-dashed rounded-lg">
                        <Brain className="mx-auto h-12 w-12 text-muted-foreground" />
                        <h3 className="mt-4 text-lg font-semibold text-foreground">Journal is Empty</h3>
                        <p className="mt-2 text-sm text-muted-foreground">
                            The journal entries will be displayed here once re-introduced.
                        </p>
                    </div>
                </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <footer className="p-4 border-t text-center text-sm text-muted-foreground">
        My Growth Journey
      </footer>
    </div>
  );
}
