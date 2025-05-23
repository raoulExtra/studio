"use client";

import type { Snippet } from "@/lib/types";
import { useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SnippetDisplay } from "@/components/snippet-display";
import { ImproveSnippetDialog } from "@/components/improve-snippet-dialog";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from 'date-fns';
import { Wand2, Trash2, Copy as CopyIcon, Check } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

interface SnippetCardProps {
  snippet: Snippet;
  onDelete: (id: string) => void;
  onImprove: (id: string, newCode: string) => void;
}

export function SnippetCard({ snippet, onDelete, onImprove }: SnippetCardProps) {
  const [isImproveDialogOpen, setIsImproveDialogOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleCopyToClipboard = () => {
    navigator.clipboard.writeText(snippet.code).then(() => {
      setCopied(true);
      toast({ title: "Copied!", description: "Snippet copied to clipboard." });
      setTimeout(() => setCopied(false), 2000);
    }).catch(err => {
      toast({ title: "Copy Failed", description: "Could not copy to clipboard.", variant: "destructive" });
      console.error('Failed to copy: ', err);
    });
  };
  
  const timeAgo = (dateString: string) => {
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true });
    } catch (error) {
      return "Invalid date";
    }
  }

  return (
    <>
      <Card className="shadow-lg hover:shadow-xl transition-shadow duration-300">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-xl font-semibold text-primary">{snippet.title}</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Last updated: {timeAgo(snippet.updatedAt)}
                {snippet.prompt && <span className="block mt-1 italic">Origin: "{snippet.prompt.substring(0,50)}..."</span>}
              </CardDescription>
            </div>
            <Button variant="ghost" size="icon" onClick={handleCopyToClipboard} aria-label="Copy code">
              {copied ? <Check className="h-4 w-4 text-green-500" /> : <CopyIcon className="h-4 w-4" />}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <SnippetDisplay code={snippet.code} language={snippet.language} />
        </CardContent>
        <CardFooter className="flex justify-end space-x-2">
          <Button variant="outline" size="sm" onClick={() => setIsImproveDialogOpen(true)}>
            <Wand2 className="mr-2 h-4 w-4" /> Improve
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="sm">
                <Trash2 className="mr-2 h-4 w-4" /> Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete the snippet titled "{snippet.title}".
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => onDelete(snippet.id)}>
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

        </CardFooter>
      </Card>
      <ImproveSnippetDialog
        snippet={snippet}
        isOpen={isImproveDialogOpen}
        onOpenChange={setIsImproveDialogOpen}
        onSnippetImproved={onImprove}
      />
    </>
  );
}
