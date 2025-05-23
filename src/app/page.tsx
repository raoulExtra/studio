
"use client";

import { AppHeader } from "@/components/layout/app-header";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useState } from "react";

export default function HomePage() {
  const [inputText, setInputText] = useState("");
  const [outputText, setOutputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleProcessInput = () => {
    setIsLoading(true);
    // For now, just copy input to output.
    // We can replace this with an AI call later.
    setTimeout(() => {
      setOutputText(inputText);
      setIsLoading(false);
    }, 500); // Simulate a short delay
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <header className="p-4 border-b">
        <AppHeader />
      </header>
      <main className="flex-1 flex flex-col items-center p-4 md:p-8 space-y-6">
        <div className="w-full max-w-2xl space-y-4">
          <div>
            <Label htmlFor="input-text" className="text-lg font-semibold mb-2 block">Input</Label>
            <Textarea
              id="input-text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Enter your text here..."
              className="min-h-[150px] text-base"
              disabled={isLoading}
            />
          </div>

          <Button onClick={handleProcessInput} disabled={isLoading || !inputText.trim()} className="w-full md:w-auto">
            {isLoading ? "Processing..." : "Process Input"}
          </Button>

          <div>
            <Label htmlFor="output-text" className="text-lg font-semibold mb-2 block">Output</Label>
            <Textarea
              id="output-text"
              value={outputText}
              readOnly
              placeholder="Output will appear here..."
              className="min-h-[150px] bg-muted/50 text-base"
            />
          </div>
        </div>
        <p className="mt-8 text-center text-muted-foreground">
          This is a simple input/output setup. We can enhance this with AI!
        </p>
      </main>
      <footer className="p-4 border-t text-center text-sm text-muted-foreground">
        SnippetFlow - AI Powered Code Snippets
      </footer>
    </div>
  );
}
