
"use client";

import { useState, useEffect, useCallback, useRef, FormEvent } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Target, CheckCircle, Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

import type { Goal, JourneyCategory } from "@/lib/types";
import { getGoalsByCategory, addGoal, updateGoal, deleteGoal, updateGoalOrder } from "@/app/actions/journey-actions";
import { categoryIcons } from "@/app/page";

const addGoalSchema = z.object({
  description: z.string().min(3, "Goal must be at least 3 characters.").max(280),
});

type AddGoalValues = z.infer<typeof addGoalSchema>;

const ALL_CATEGORIES: JourneyCategory[] = ['Work', 'Health', 'Learning', 'Personal', 'Relationships', 'Finance'];


function CategoryGoalList({ 
    category,
    initialGoals,
    onGoalsChange
}: { 
    category: JourneyCategory,
    initialGoals: Goal[],
    onGoalsChange: () => void
}) {
    const [goals, setGoals] = useState(initialGoals);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [editingGoalId, setEditingGoalId] = useState<number | null>(null);
    const [editingValue, setEditingValue] = useState('');
    const { toast } = useToast();
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        setGoals(initialGoals);
    }, [initialGoals]);

    useEffect(() => {
        if (editingGoalId !== null && inputRef.current) {
            inputRef.current.focus();
        }
    }, [editingGoalId]);

    const { register, handleSubmit, reset, formState: { errors } } = useForm<AddGoalValues>({
        resolver: zodResolver(addGoalSchema),
    });

    const handleAddGoal = async (data: AddGoalValues) => {
        setIsSubmitting(true);
        try {
            await addGoal(category, data.description);
            toast({ title: "Goal Added!", description: `New goal for ${category} saved.`, action: <CheckCircle className="h-5 w-5 text-green-500" />});
            reset();
            onGoalsChange();
        } catch (error) {
            console.error("Failed to add goal:", error);
            toast({ title: "Error", description: "Could not add goal.", variant: "destructive" });
        } finally {
            setIsSubmitting(false);
        }
    };
    
    const handleDeleteGoal = async (id: number) => {
        try {
            await deleteGoal(id);
            toast({ title: "Goal Deleted", variant: "destructive" });
            onGoalsChange();
        } catch (error) {
             console.error("Failed to delete goal:", error);
             toast({ title: "Error", description: "Could not delete goal.", variant: "destructive" });
        }
    }

    const handleStartEditing = (goal: Goal) => {
        setEditingGoalId(goal.id);
        setEditingValue(goal.description);
    };

    const handleCancelEditing = () => {
        setEditingGoalId(null);
        setEditingValue('');
    };

    const handleSaveEditing = async (e: FormEvent) => {
        e.preventDefault();
        if (editingGoalId === null || !editingValue.trim()) return;

        try {
            await updateGoal(editingGoalId, editingValue);
            toast({ title: "Goal Updated!", action: <CheckCircle className="h-5 w-5 text-green-500" /> });
            onGoalsChange();
        } catch (error) {
            console.error("Failed to update goal:", error);
            toast({ title: "Error", description: "Could not update goal.", variant: "destructive" });
        } finally {
            handleCancelEditing();
        }
    };
    
    const handleMoveGoal = async (index: number, direction: 'up' | 'down') => {
        const newGoals = [...goals];
        const [movedGoal] = newGoals.splice(index, 1);
        const newIndex = direction === 'up' ? index - 1 : index + 1;
        newGoals.splice(newIndex, 0, movedGoal);

        setGoals(newGoals); // Optimistic update

        const orderedIds = newGoals.map(g => g.id);
        try {
            await updateGoalOrder(category, orderedIds);
        } catch (error) {
            console.error('Failed to reorder goals:', error);
            toast({ title: "Error", description: "Could not save new goal order.", variant: "destructive" });
            setGoals(initialGoals); // Revert on failure
        }
    };

    return (
        <div className="space-y-4">
            {goals.length > 0 ? (
                <ul className="space-y-2">
                    {goals.map((goal, index) => (
                        <li key={goal.id} className="group flex items-center gap-2 p-2 rounded-md hover:bg-accent/50">
                            {editingGoalId === goal.id ? (
                                <form onSubmit={handleSaveEditing} className="flex-grow flex gap-2">
                                    <Input
                                        ref={inputRef}
                                        value={editingValue}
                                        onChange={(e) => setEditingValue(e.target.value)}
                                        onBlur={handleSaveEditing}
                                        className="h-8"
                                    />
                                    <Button type="submit" size="sm">Save</Button>
                                    <Button type="button" size="sm" variant="ghost" onClick={handleCancelEditing}>Cancel</Button>
                                </form>
                            ) : (
                                <>
                                    <span className="flex-grow cursor-pointer" onClick={() => handleStartEditing(goal)}>
                                        {goal.description}
                                    </span>
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleMoveGoal(index, 'up')} disabled={index === 0}>
                                            <ArrowUp className="h-4 w-4" />
                                        </Button>
                                         <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleMoveGoal(index, 'down')} disabled={index === goals.length - 1}>
                                            <ArrowDown className="h-4 w-4" />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDeleteGoal(goal.id)}>
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </>
                            )}
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-muted-foreground text-sm text-center py-2">No goals set for {category} yet.</p>
            )}
            <form onSubmit={handleSubmit(handleAddGoal)} className="flex items-start gap-2 pt-4 border-t">
                <div className="flex-grow">
                     <Textarea 
                        {...register("description")} 
                        placeholder="Add a new goal..."
                        rows={2}
                    />
                    {errors.description && <p className="text-sm text-destructive mt-1">{errors.description.message}</p>}
                </div>
                <Button type="submit" size="sm" disabled={isSubmitting}>
                    {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    Add
                </Button>
            </form>
        </div>
    );
}


export function GoalManager() {
  const [goals, setGoals] = useState<Record<JourneyCategory, Goal[]> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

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
                {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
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
        <CardDescription className="mb-6 -mt-4">Set, edit, and prioritize your goals for each area of your journey.</CardDescription>
        <Accordion type="single" collapsible className="w-full">
          {ALL_CATEGORIES.map((category) => (
            <AccordionItem value={category} key={category}>
                <AccordionTrigger>
                    <div className="flex items-center gap-2">
                        {categoryIcons[category]}
                        {category}
                    </div>
                </AccordionTrigger>
                <AccordionContent>
                   <CategoryGoalList 
                     category={category} 
                     initialGoals={goals[category]} 
                     onGoalsChange={fetchGoals}
                   />
                </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </AccordionContent>
    </Card>
  );
}
