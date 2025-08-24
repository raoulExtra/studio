
"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Link, Plus, Trash2, CheckCircle, FileCode, Sparkles, IterationCcw } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

import type { LinkEn } from "@/lib/types";
import { linkFormSchema, type LinkFormValues } from "@/lib/types";
import { addLink, getLinks, deleteLink, seedLinksWithAI, normalizeAllLinks } from "@/app/actions/link-actions";
import { generateAndOpenHtml } from "@/app/actions/file-system-actions";

export function LinkManager() {
  const [links, setLinks] = useState<LinkEn[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isNormalizing, setIsNormalizing] = useState(false);
  const [seedTerm, setSeedTerm] = useState("");
  const { toast } = useToast();

  const { register, handleSubmit, reset, formState: { errors } } = useForm<LinkFormValues>({
    resolver: zodResolver(linkFormSchema),
    defaultValues: {
      src: "",
      target: "",
      degree_direction: 0,
      distance: 0,
    },
  });

  const fetchLinks = useCallback(async () => {
    setIsLoading(true);
    try {
      const fetchedLinks = await getLinks();
      setLinks(fetchedLinks);
    } catch (error) {
      console.error("Failed to fetch links:", error);
      toast({
        title: "Error",
        description: "Could not load links.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchLinks();
  }, [fetchLinks]);

  const onSubmit: SubmitHandler<LinkFormValues> = async (data) => {
    setIsSubmitting(true);
    try {
      await addLink(data.src, data.target, data.degree_direction, data.distance);
      toast({ title: "Link Added!", action: <CheckCircle className="h-5 w-5 text-green-500" /> });
      reset();
      fetchLinks();
    } catch (error) {
      console.error("Failed to add link:", error);
      toast({ title: "Error", description: "Could not add link.", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteLink(id);
      toast({ title: "Link Deleted", variant: "destructive" });
      fetchLinks();
    } catch (error) {
      console.error("Failed to delete link:", error);
      toast({ title: "Error", description: "Could not delete link.", variant: "destructive" });
    }
  };
  
  const handleGenerateHtml = async () => {
    setIsGenerating(true);
    try {
      const result = await generateAndOpenHtml();
      toast({
        title: "HTML Generated",
        description: "Opening the main HTML file in a new tab.",
      });
      window.open(result.path, "_blank");
    } catch (error) {
      console.error("Failed to generate HTML:", error);
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
      toast({ title: "Generation Failed", description: errorMessage, variant: "destructive" });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAiSeed = async () => {
    if (!seedTerm.trim()) {
      toast({ title: "Input Required", description: "Please enter a seed term.", variant: "destructive" });
      return;
    }
    setIsSeeding(true);
    try {
        const result = await seedLinksWithAI(seedTerm);
        toast({
            title: "AI Seeding Complete",
            description: `Added ${result.added} new link(s) for '${seedTerm}'.`,
            action: <CheckCircle className="h-5 w-5 text-green-500" />
        });
        fetchLinks();
        setSeedTerm("");
    } catch(error) {
        console.error("Failed to seed with AI:", error);
        const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
        toast({ title: "AI Seeding Failed", description: errorMessage, variant: "destructive" });
    } finally {
        setIsSeeding(false);
    }
  };

  const handleNormalize = async () => {
    setIsNormalizing(true);
    try {
      const result = await normalizeAllLinks();
      toast({
        title: "Normalization Complete",
        description: `${result.updated} entries were updated.`,
      });
      fetchLinks(); // Refresh the data to show changes
    } catch (error) {
      console.error("Failed to normalize data:", error);
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
      toast({ title: "Normalization Failed", description: errorMessage, variant: "destructive" });
    } finally {
      setIsNormalizing(false);
    }
  };


  return (
    <Card className="shadow-md">
      <AccordionTrigger className="p-6 hover:no-underline w-full">
        <CardTitle className="text-2xl font-semibold text-primary flex items-center">
          <Link className="mr-3 h-6 w-6" /> Link Management
        </CardTitle>
      </AccordionTrigger>
      <AccordionContent className="px-6">
        <CardDescription className="mb-6 -mt-4">Add and manage directional links, or use AI to seed new connections.</CardDescription>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="src">Source</Label>
              <Input id="src" {...register("src")} placeholder="e.g., 'NodeA'" className="mt-1" />
              {errors.src && <p className="mt-1 text-sm text-destructive">{errors.src.message}</p>}
            </div>
            <div>
              <Label htmlFor="target">Target</Label>
              <Input id="target" {...register("target")} placeholder="e.g., 'NodeB'" className="mt-1" />
              {errors.target && <p className="mt-1 text-sm text-destructive">{errors.target.message}</p>}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="degree_direction">Degree Direction</Label>
              <Input id="degree_direction" type="number" {...register("degree_direction", { valueAsNumber: true })} placeholder="e.g., 90" className="mt-1" />
              {errors.degree_direction && <p className="mt-1 text-sm text-destructive">{errors.degree_direction.message}</p>}
            </div>
            <div>
              <Label htmlFor="distance">Distance</Label>
              <Input id="distance" type="number" step="0.1" {...register("distance", { valueAsNumber: true })} placeholder="e.g., 100.5" className="mt-1" />
              {errors.distance && <p className="mt-1 text-sm text-destructive">{errors.distance.message}</p>}
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-2">
            <Button type="submit" className="w-full sm:w-auto" disabled={isSubmitting || isGenerating || isSeeding}>
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
              Add Link
            </Button>
            <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={handleGenerateHtml} disabled={isSubmitting || isGenerating || isSeeding}>
              {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileCode className="mr-2 h-4 w-4" />}
              Open HTML
            </Button>
          </div>
        </form>

        <div className="space-y-4 pt-4 border-t">
            <Label htmlFor="ai-seed">AI Seeding & Data Utilities</Label>
            <div className="flex flex-col sm:flex-row items-center gap-2">
                <Input 
                    id="ai-seed" 
                    placeholder="Enter a seed term (e.g. 'SQL')" 
                    value={seedTerm}
                    onChange={(e) => setSeedTerm(e.target.value)}
                    disabled={isSeeding || isNormalizing}
                />
                 <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={handleAiSeed} disabled={isSubmitting || isGenerating || isSeeding || isNormalizing}>
                    {isSeeding ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4 text-primary" />}
                    AI Seed
                </Button>
                <Button type="button" variant="secondary" className="w-full sm:w-auto" onClick={handleNormalize} disabled={isSubmitting || isGenerating || isSeeding || isNormalizing}>
                    {isNormalizing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <IterationCcw className="mr-2 h-4 w-4" />}
                    Normalize Data
                </Button>
            </div>
        </div>

        <h3 className="text-lg font-semibold mb-4 mt-8">Existing Links</h3>
        <div className="border rounded-lg max-h-96 overflow-y-auto">
          {isLoading ? (
            <div className="p-4 space-y-2">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Source</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead className="text-right">Degree</TableHead>
                  <TableHead className="text-right">Distance</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {links.length > 0 ? (
                  links.map((link) => (
                    <TableRow key={link.id}>
                      <TableCell className="font-medium">{link.src}</TableCell>
                      <TableCell>{link.target}</TableCell>
                      <TableCell className="text-right">{link.degree_direction}°</TableCell>
                      <TableCell className="text-right">{link.distance}</TableCell>
                      <TableCell>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                             <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                                <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Delete Link?</AlertDialogTitle>
                                <AlertDialogDescription>
                                This will permanently delete the link from {link.src} to {link.target}.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDelete(link.id)}>Delete</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center h-24">
                      No links created yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </div>
      </AccordionContent>
    </Card>
  );
}

    