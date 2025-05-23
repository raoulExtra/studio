"use client";

import { useState, useMemo, useEffect } from "react";
import { AppHeader } from "@/components/layout/app-header";
import { SnippetForm } from "@/components/snippet-form";
import { SnippetCard } from "@/components/snippet-card";
import { useSnippets } from "@/hooks/use-snippets";
import type { Snippet } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Toaster } from "@/components/ui/toaster";
import { Skeleton } from "@/components/ui/skeleton";
import { Search } from "lucide-react";

export default function HomePage() {
  const { snippets, isLoading, addSnippet, updateSnippet, deleteSnippet } = useSnippets();
  const [searchTerm, setSearchTerm] = useState("");
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleSnippetGenerated = (newSnippetData: Omit<Snippet, "id" | "createdAt" | "updatedAt">) => {
    addSnippet(newSnippetData);
  };

  const handleSnippetImproved = (snippetId: string, newCode: string) => {
    updateSnippet(snippetId, { code: newCode });
  };

  const filteredSnippets = useMemo(() => {
    if (!searchTerm) return snippets;
    return snippets.filter(
      (snippet) =>
        snippet.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        snippet.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (snippet.prompt && snippet.prompt.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (snippet.language && snippet.language.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [snippets, searchTerm]);

  const renderSnippetList = () => {
    if (!isClient || isLoading) {
      return Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="space-y-2 mb-4 p-4 border rounded-lg bg-card">
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-20 w-full" />
          <div className="flex justify-end space-x-2 pt-2">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-8 w-24" />
          </div>
        </div>
      ));
    }

    if (filteredSnippets.length === 0) {
      return (
        <div className="text-center py-10">
          <p className="text-muted-foreground text-lg">
            {searchTerm ? "No snippets match your search." : "No snippets yet. Create one!"}
          </p>
        </div>
      );
    }

    return filteredSnippets.map((snippet) => (
      <SnippetCard
        key={snippet.id}
        snippet={snippet}
        onDelete={deleteSnippet}
        onImprove={handleSnippetImproved}
      />
    ));
  };


  return (
    <div className="flex flex-col md:flex-row h-screen bg-background text-foreground overflow-hidden">
      {/* Left Panel: Controls */}
      <aside className="w-full md:w-2/5 lg:w-1/3 p-4 md:p-6 border-b md:border-b-0 md:border-r border-border overflow-y-auto">
        <ScrollArea className="h-full pr-2">
          <AppHeader />
          <div className="space-y-6">
            <SnippetForm onSnippetGenerated={handleSnippetGenerated} />
            
            <div className="mt-8">
              <h2 className="text-xl font-semibold mb-3 text-foreground flex items-center">
                <Search className="mr-2 h-5 w-5 text-primary" /> Search Snippets
              </h2>
              <Input
                type="search"
                placeholder="Search by title, code, prompt, or language..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
              />
            </div>
          </div>
        </ScrollArea>
      </aside>

      {/* Right Panel: Snippet List */}
      <main className="flex-1 p-4 md:p-6 overflow-y-auto">
        <ScrollArea className="h-full">
           <h2 className="text-2xl font-semibold mb-6 text-foreground">Your Snippets</h2>
          <div className="space-y-6">
            {renderSnippetList()}
          </div>
        </ScrollArea>
      </main>
      <Toaster />
    </div>
  );
}
