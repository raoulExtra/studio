"use client";

import type { Snippet } from "@/lib/types";
import { useState, useEffect, useCallback } from "react";

const SNIPPETS_STORAGE_KEY = "snippetFlow_snippets";

export function useSnippets() {
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const storedSnippets = localStorage.getItem(SNIPPETS_STORAGE_KEY);
      if (storedSnippets) {
        setSnippets(JSON.parse(storedSnippets));
      }
    } catch (error) {
      console.error("Failed to load snippets from localStorage:", error);
      // Optionally, set to empty array or handle error state
      setSnippets([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const saveSnippetsToLocalStorage = useCallback((updatedSnippets: Snippet[]) => {
    try {
      localStorage.setItem(SNIPPETS_STORAGE_KEY, JSON.stringify(updatedSnippets));
    } catch (error) {
      console.error("Failed to save snippets to localStorage:", error);
    }
  }, []);

  const addSnippet = useCallback(
    (newSnippetData: Omit<Snippet, "id" | "createdAt" | "updatedAt">) => {
      const newSnippet: Snippet = {
        ...newSnippetData,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setSnippets((prevSnippets) => {
        const updatedSnippets = [newSnippet, ...prevSnippets];
        saveSnippetsToLocalStorage(updatedSnippets);
        return updatedSnippets;
      });
      return newSnippet;
    },
    [saveSnippetsToLocalStorage]
  );

  const updateSnippet = useCallback(
    (id: string, updates: Partial<Omit<Snippet, "id" | "createdAt">>) => {
      setSnippets((prevSnippets) => {
        const updatedSnippets = prevSnippets.map((snippet) =>
          snippet.id === id
            ? { ...snippet, ...updates, updatedAt: new Date().toISOString() }
            : snippet
        );
        saveSnippetsToLocalStorage(updatedSnippets);
        return updatedSnippets;
      });
    },
    [saveSnippetsToLocalStorage]
  );

  const deleteSnippet = useCallback(
    (id: string) => {
      setSnippets((prevSnippets) => {
        const updatedSnippets = prevSnippets.filter((snippet) => snippet.id !== id);
        saveSnippetsToLocalStorage(updatedSnippets);
        return updatedSnippets;
      });
    },
    [saveSnippetsToLocalStorage]
  );

  return {
    snippets,
    isLoading,
    addSnippet,
    updateSnippet,
    deleteSnippet,
  };
}
