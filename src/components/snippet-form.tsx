"use client";

import { useState } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { generateSnippet as generateSnippetFlow } from "@/ai/flows/generate-snippet";
import type { Snippet } from "@/lib/types";
import { Loader2, PlusCircle } from "lucide-react";

const snippetFormSchema = z.object({
  title: z.string().min(1, "Title is required").max(100, "Title is too long"),
  prompt: z.string().min(10, "Prompt must be at least 10 characters").max(500, "Prompt is too long"),
  language: z.string().optional(),
});

type SnippetFormValues = z.infer<typeof snippetFormSchema>;

interface SnippetFormProps {
  onSnippetGenerated: (newSnippet: Snippet) => void;
}

export function SnippetForm({ onSnippetGenerated }: SnippetFormProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SnippetFormValues>({
    resolver: zodResolver(snippetFormSchema),
    defaultValues: {
      title: "",
      prompt: "",
      language: "javascript",
    }
  });

  const onSubmit: SubmitHandler<SnippetFormValues> = async (data) => {
    setIsGenerating(true);
    try {
      const result = await generateSnippetFlow({ prompt: data.prompt });
      const newSnippetData: Omit<Snippet, "id" | "createdAt" | "updatedAt"> = {
        title: data.title,
        prompt: data.prompt,
        code: result.code,
        language: data.language || "plaintext", // Default language if not provided
      };
      // The actual Snippet object with id, createdAt, updatedAt will be created by useSnippets hook
      // For now, we pass the data that onSnippetGenerated expects
      onSnippetGenerated(newSnippetData as Snippet); 
      toast({
        title: "Snippet Generated!",
        description: `"${data.title}" has been created by AI.`,
      });
      reset(); // Reset form fields
    } catch (error) {
      console.error("Failed to generate snippet:", error);
      toast({
        title: "Generation Failed",
        description: "Could not generate snippet. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Card className="w-full shadow-md">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold text-primary flex items-center">
          <PlusCircle className="mr-2 h-6 w-6" /> Create New Snippet
        </CardTitle>
        <CardDescription>Let AI craft a code snippet for you based on your prompt.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <Label htmlFor="title" className="block text-sm font-medium text-foreground">Snippet Title</Label>
            <Input
              id="title"
              {...register("title")}
              placeholder="e.g., 'Async Data Fetcher'"
              className="mt-1"
              aria-invalid={errors.title ? "true" : "false"}
            />
            {errors.title && <p className="mt-1 text-sm text-destructive">{errors.title.message}</p>}
          </div>

          <div>
            <Label htmlFor="prompt" className="block text-sm font-medium text-foreground">Prompt</Label>
            <Textarea
              id="prompt"
              {...register("prompt")}
              rows={4}
              placeholder="Describe the code snippet you want to generate... e.g., 'A javascript function that fetches data from an API and handles errors.'"
              className="mt-1"
              aria-invalid={errors.prompt ? "true" : "false"}
            />
            {errors.prompt && <p className="mt-1 text-sm text-destructive">{errors.prompt.message}</p>}
          </div>
          
          <div>
            <Label htmlFor="language" className="block text-sm font-medium text-foreground">Language (Optional)</Label>
            <Input
              id="language"
              {...register("language")}
              placeholder="e.g., 'javascript', 'python'"
              className="mt-1"
            />
          </div>

          <Button type="submit" className="w-full" disabled={isGenerating}>
            {isGenerating ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            Generate Snippet
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
