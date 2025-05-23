"use client";

import type { Snippet } from "@/lib/types";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { improveSnippet as improveSnippetFlow } from "@/ai/flows/improve-snippet";
import { Loader2 } from "lucide-react";

interface ImproveSnippetDialogProps {
  snippet: Snippet;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSnippetImproved: (snippetId: string, newCode: string) => void;
}

export function ImproveSnippetDialog({
  snippet,
  isOpen,
  onOpenChange,
  onSnippetImproved,
}: ImproveSnippetDialogProps) {
  const [improvementInstruction, setImprovementInstruction] = useState("");
  const [isImproving, setIsImproving] = useState(false);
  const { toast } = useToast();

  const handleImproveSnippet = async () => {
    if (!improvementInstruction.trim()) {
      toast({
        title: "Instruction Missing",
        description: "Please provide instructions for improvement.",
        variant: "destructive",
      });
      return;
    }

    setIsImproving(true);
    try {
      const result = await improveSnippetFlow({
        snippet: snippet.code,
        description: improvementInstruction,
      });
      onSnippetImproved(snippet.id, result.improvedSnippet);
      toast({
        title: "Snippet Improved",
        description: "The snippet has been successfully improved by AI.",
      });
      setImprovementInstruction(""); // Clear instruction for next time
      onOpenChange(false); // Close dialog
    } catch (error) {
      console.error("Failed to improve snippet:", error);
      toast({
        title: "Improvement Failed",
        description: "Could not improve the snippet. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsImproving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Improve Snippet</DialogTitle>
          <DialogDescription>
            Provide instructions on how to improve the selected code snippet.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="snippet-code">Original Snippet (read-only)</Label>
            <Textarea id="snippet-code" value={snippet.code} readOnly rows={6} className="bg-muted/50" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="improvement-instruction">Improvement Instructions</Label>
            <Textarea
              id="improvement-instruction"
              placeholder="e.g., 'Make this function asynchronous', 'Add error handling'"
              value={improvementInstruction}
              onChange={(e) => setImprovementInstruction(e.target.value)}
              rows={4}
            />
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={isImproving}>Cancel</Button>
          </DialogClose>
          <Button onClick={handleImproveSnippet} disabled={isImproving}>
            {isImproving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            Improve with AI
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
