
"use client";

import { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Target, CheckCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

import type { Goal, JourneyCategory } from "@/lib/types";
import { getGoalsByCategory, updateGoal } from "@/app/actions/journey-actions";
import { categoryIcons } from "@/app/page";

const goalFormSchema = z.object({
  description: z.string().min(10, "Goal must be at least 10 characters.").max(280),
});

type GoalFormValues = z.infer<typeof goalFormSchema>;

const ALL_CATEGORIES: JourneyCategory[] = ['Work', 'Health', 'Learning', 'Personal', 'Relationships', 'Finance'];


export function GoalManager() {
  const [goals, setGoals] = useState<Record<JourneyCategory, Goal> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState<JourneyCategory | null>(null);
  const { toast } = useToast();

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<GoalFormValues>({
    resolver: zodResolver(goalFormSchema),
  });

  const fetchGoals = useCallback(async () => {
    setIsLoading(true);
    try {
      const fetchedGoals = await getGoalsByCategory();
      setGoals(fetchedGoals);
    } catch (error) {
      console.error("Failed to fetch goals:", error);
      toast({
        title: "Error",
        description: "Could not load your goals.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  const onSubmit = async (category: JourneyCategory, data: GoalFormValues) => {
    setIsSubmitting(category);
    try {
      await updateGoal(category, data.description);
      toast({
        title: "Goal Updated!",
        description: `Your goal for ${category} has been saved.`,
        action: <CheckCircle className="h-5 w-5 text-green-500" />,
      });
      fetchGoals(); // Refetch to show updated data
    } catch (error) {
      console.error("Failed to update goal:", error);
      toast({
        title: "Update Failed",
        description: "Could not save your goal. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(null);
    }
  };

  const handleAccordionTriggerClick = (description: string) => {
      setValue("description", description);
  };
  
  if (isLoading) {
    return (
        <Card className="shadow-md">
            <CardHeader>
                <CardTitle className="text-2xl font-semibold text-primary flex items-center">
                    <Target className="mr-3 h-6 w-6" /> My Goals
                </CardTitle>
                <CardDescription>Set and track your personal growth goals.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
            </CardContent>
        </Card>
    )
  }
  
  if (!goals) {
      return null;
  }

  return (
    <Card className="shadow-md">
       <AccordionTrigger className="p-6 hover:no-underline w-full">
            <CardTitle className="text-2xl font-semibold text-primary flex items-center">
              <Target className="mr-3 h-6 w-6" /> Goal Setting
            </CardTitle>
      </AccordionTrigger>
      <AccordionContent className="px-6">
        <CardDescription className="mb-6 -mt-4">Set and track your personal growth goals here.</CardDescription>
        <Accordion type="single" collapsible className="w-full">
          {ALL_CATEGORIES.map((category) => {
            const goal = goals[category];
            const description = goal ? goal.description : "No goal set yet.";
            return (
                <AccordionItem value={category} key={category}>
                <AccordionTrigger onClick={() => handleAccordionTriggerClick(goal ? goal.description : "")}>
                    <div className="flex items-center gap-2">
                        {categoryIcons[category]}
                        {category}
                    </div>
                </AccordionTrigger>
                <AccordionContent>
                    <p className="text-muted-foreground text-sm mb-4">
                        Current Goal: {description}
                    </p>
                    <form onSubmit={handleSubmit((data) => onSubmit(category, data))} className="space-y-4">
                    <Textarea
                        {...register("description")}
                        placeholder="Set your new goal..."
                        rows={3}
                    />
                    {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
                    <Button type="submit" size="sm" disabled={isSubmitting === category}>
                        {isSubmitting === category ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Save Goal
                    </Button>
                    </form>
                </AccordionContent>
                </AccordionItem>
            );
          })}
        </Accordion>
      </AccordionContent>
    </Card>
  );
}

