
"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useForm, Controller, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { useToast } from "@/hooks/use-toast";
import { Loader2, PlusCircle, Trash2, BookOpen, Smile, Meh, Frown, Sparkles, Brain, Heart, Target, Landmark, CalendarIcon, Pencil, XCircle } from "lucide-react";
import { format } from 'date-fns';
import { enGB } from 'date-fns/locale';


import type { JourneyEntry, JourneyCategory, JourneyMood } from "@/lib/types";
import { addJourneyEntry, getJourneyEntries, deleteJourneyEntry, updateJourneyEntry } from "@/app/actions/journey-actions";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { AppHeader } from "@/components/layout/app-header";
import { GoalManager } from "@/components/goals/goal-manager";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";

const journeyFormSchema = z.object({
  id: z.number().optional(),
  title: z.string().min(3, "Title must be at least 3 characters.").max(100),
  content: z.string().min(10, "Content must be at least 10 characters.").max(5000),
  category: z.enum(['Work', 'Health', 'Learning', 'Personal', 'Relationships', 'Finance']),
  mood: z.enum(['Happy', 'Content', 'Neutral', 'Challenged', 'Sad']),
  entryDate: z.date({
    required_error: "A date for the entry is required.",
  }),
});

type JourneyFormValues = z.infer<typeof journeyFormSchema>;

const defaultFormValues: JourneyFormValues = {
    title: "",
    content: "",
    category: "Personal",
    mood: "Neutral",
    entryDate: new Date(),
};

export const categoryIcons: Record<JourneyCategory, React.ReactNode> = {
  Work: <Sparkles className="h-4 w-4" />,
  Health: <Heart className="h-4 w-4" />,
  Learning: <BookOpen className="h-4 w-4" />,
  Personal: <Smile className="h-4 w-4" />,
  Relationships: <Heart className="h-4 w-4" />,
  Finance: <Landmark className="h-4 w-4" />,
};

const moodIcons: Record<JourneyMood, React.ReactNode> = {
  Happy: <Smile className="h-5 w-5 text-green-500" />,
  Content: <Smile className="h-5 w-5 text-blue-500" />,
  Neutral: <Meh className="h-5 w-5 text-gray-500" />,
  Challenged: <Frown className="h-5 w-5 text-orange-500" />,
  Sad: <Frown className="h-5 w-5 text-indigo-500" />,
};

function JourneyEntryCard({ entry, onDelete, onEdit }: { entry: JourneyEntry, onDelete: (id: number) => void, onEdit: (entry: JourneyEntry) => void }) {
  return (
    <Card className="shadow-lg hover:shadow-xl transition-shadow duration-300 flex flex-col">
      <CardHeader>
        <div className="flex justify-between items-start gap-4">
            <div className="flex-1">
                <CardTitle className="text-xl font-semibold text-primary">{entry.title}</CardTitle>
                <div className="flex items-center text-sm text-muted-foreground mt-2 gap-4">
                    <div className="flex items-center gap-1.5">
                        {categoryIcons[entry.category]}
                        <span>{entry.category}</span>
                    </div>
                     <div className="flex items-center gap-1.5">
                        {moodIcons[entry.mood]}
                        <span>{entry.mood}</span>
                    </div>
                </div>
            </div>
            <div className="flex items-center">
                 <Button variant="ghost" size="icon" className="flex-shrink-0 text-muted-foreground hover:text-primary" onClick={() => onEdit(entry)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                 <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon" className="flex-shrink-0 text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This action cannot be undone. This will permanently delete this journey entry.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => onDelete(entry.id)}>Delete</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
            </div>
        </div>
      </CardHeader>
      <CardContent className="flex-grow">
        <p className="text-foreground/90 whitespace-pre-wrap">{entry.content}</p>
      </CardContent>
      <CardFooter>
        <p className="text-xs text-muted-foreground">
          {format(new Date(entry.entryDate), "PPP")}
        </p>
      </CardFooter>
    </Card>
  );
}


export default function HomePage() {
  const [entries, setEntries] = useState<JourneyEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<number | null>(null);
  const { toast } = useToast();
  const formAccordionRef = useRef<HTMLButtonElement>(null);


  const { register, handleSubmit, control, reset, setValue, formState: { errors } } = useForm<JourneyFormValues>({
    resolver: zodResolver(journeyFormSchema),
    defaultValues: defaultFormValues,
  });
  
  const fetchEntries = useCallback(async () => {
    try {
      const fetchedEntries = await getJourneyEntries();
      setEntries(fetchedEntries);
    } catch (error) {
      console.error("Failed to fetch entries:", error);
      toast({
        title: "Error",
        description: "Could not load journey entries.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  const handleEdit = (entry: JourneyEntry) => {
    setEditingEntryId(entry.id);
    reset({
        id: entry.id,
        title: entry.title,
        content: entry.content,
        category: entry.category,
        mood: entry.mood,
        entryDate: new Date(entry.entryDate),
    });
     // Open the accordion if it's not already open
    if(formAccordionRef.current?.getAttribute('data-state') === 'closed') {
        formAccordionRef.current?.click();
    }
    // Scroll to top of page to make form visible
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  
  const handleCancelEdit = () => {
    setEditingEntryId(null);
    reset(defaultFormValues);
  };


  const onSubmit: SubmitHandler<JourneyFormValues> = async (data) => {
    setIsSubmitting(true);
    try {
      if (editingEntryId) {
        await updateJourneyEntry(editingEntryId, data.title, data.content, data.category, data.mood, data.entryDate);
        toast({
          title: "Entry Updated!",
          description: "Your journey entry has been successfully updated.",
        });
      } else {
        await addJourneyEntry(data.title, data.content, data.category, data.mood, data.entryDate);
        toast({
          title: "Entry Added!",
          description: "Your new journey entry has been saved.",
        });
      }
      handleCancelEdit(); // Reset form and editing state
      fetchEntries(); // Refetch entries to show the new/updated one
    } catch (error) {
      console.error("Failed to save entry:", error);
      toast({
        title: "Submission Failed",
        description: "Could not save your entry. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteJourneyEntry(id);
      toast({
        title: "Entry Deleted",
        description: "Your journey entry has been removed.",
        variant: "destructive",
      });
      fetchEntries(); // Refetch to update the list
    } catch (error) {
      console.error("Failed to delete entry:", error);
       toast({
        title: "Deletion Failed",
        description: "Could not remove the entry. Please try again.",
        variant: "destructive",
      });
    }
  };


  return (
     <div className="flex flex-col min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm p-4 border-b">
        <div className="container mx-auto">
          <AppHeader />
        </div>
      </header>
      <main className="flex-1 container mx-auto p-4 md:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 space-y-8 sticky top-24 self-start">
             <Accordion type="multiple" defaultValue={['add-entry']} className="w-full space-y-4">
                <AccordionItem value="add-entry" className="border-none">
                    <Card className="shadow-md">
                        <AccordionTrigger ref={formAccordionRef} className="p-6 hover:no-underline">
                             <CardTitle className="text-2xl font-semibold text-primary flex items-center">
                                {editingEntryId ? <Pencil className="mr-3 h-6 w-6" /> : <PlusCircle className="mr-3 h-6 w-6" />}
                                {editingEntryId ? 'Edit Entry' : 'Add a New Entry'}
                            </CardTitle>
                        </AccordionTrigger>
                        <AccordionContent className="px-6">
                            <CardDescription className="mb-6 -mt-4">
                                {editingEntryId ? 'Update the details of your journey entry.' : "What's on your mind today? Capture a moment in your journey."}
                            </CardDescription>
                            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                              <div>
                                <Label htmlFor="title">Title</Label>
                                <Input id="title" {...register("title")} placeholder="e.g., 'A Challenging Day'" className="mt-1" />
                                {errors.title && <p className="mt-1 text-sm text-destructive">{errors.title.message}</p>}
                              </div>
                               <div>
                                <Label htmlFor="content">Reflection</Label>
                                <Textarea id="content" {...register("content")} placeholder="Reflect on your day, your thoughts, and your feelings..." className="mt-1" rows={5} />
                                {errors.content && <p className="mt-1 text-sm text-destructive">{errors.content.message}</p>}
                              </div>
                               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                 <div>
                                  <Label>Category</Label>
                                   <Controller
                                      name="category"
                                      control={control}
                                      render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                          <SelectTrigger id="category" className="mt-1">
                                            <SelectValue placeholder="Select a category" />
                                          </SelectTrigger>
                                          <SelectContent>
                                            <SelectItem value="Work">Work</SelectItem>
                                            <SelectItem value="Health">Health</SelectItem>
                                            <SelectItem value="Learning">Learning</SelectItem>
                                            <SelectItem value="Personal">Personal</SelectItem>
                                            <SelectItem value="Relationships">Relationships</SelectItem>
                                            <SelectItem value="Finance">Finance</SelectItem>
                                          </SelectContent>
                                        </Select>
                                      )}
                                    />
                                 </div>
                                  <div>
                                  <Label>Mood</Label>
                                   <Controller
                                      name="mood"
                                      control={control}
                                      render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                          <SelectTrigger id="mood" className="mt-1">
                                            <SelectValue placeholder="Select your mood" />
                                          </SelectTrigger>
                                          <SelectContent>
                                            <SelectItem value="Happy">Happy</SelectItem>
                                            <SelectItem value="Content">Content</SelectItem>
                                            <SelectItem value="Neutral">Neutral</SelectItem>
                                            <SelectItem value="Challenged">Challenged</SelectItem>
                                            <SelectItem value="Sad">Sad</SelectItem>
                                          </SelectContent>
                                        </Select>
                                      )}
                                    />
                                 </div>
                               </div>
                               <div>
                                <Label>Date</Label>
                                <Controller
                                  name="entryDate"
                                  control={control}
                                  render={({ field }) => (
                                     <Popover>
                                        <PopoverTrigger asChild>
                                          <Button
                                            variant={"outline"}
                                            className={cn(
                                              "w-full justify-start text-left font-normal mt-1",
                                              !field.value && "text-muted-foreground"
                                            )}
                                          >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {field.value ? format(field.value, 'PPP', { locale: enGB }) : <span>Pick a date</span>}
                                          </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0">
                                          <Calendar
                                            mode="single"
                                            selected={field.value}
                                            onSelect={field.onChange}
                                            initialFocus
                                            locale={enGB}
                                            disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                                          />
                                        </PopoverContent>
                                      </Popover>
                                  )}
                                 />
                                {errors.entryDate && <p className="mt-1 text-sm text-destructive">{errors.entryDate.message}</p>}
                               </div>
                              <div className="flex items-center gap-2">
                                <Button type="submit" className="flex-1" disabled={isSubmitting}>
                                    {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                    {editingEntryId ? 'Save Changes' : 'Save Entry'}
                                </Button>
                                {editingEntryId && (
                                    <Button type="button" variant="outline" onClick={handleCancelEdit}>
                                        <XCircle className="mr-2 h-4 w-4" />
                                        Cancel
                                    </Button>
                                )}
                              </div>
                            </form>
                        </AccordionContent>
                    </Card>
                </AccordionItem>
                <AccordionItem value="set-goals" className="border-none">
                     <GoalManager />
                </AccordionItem>
             </Accordion>
          </div>
          <div className="lg:col-span-2">
            <h2 className="text-3xl font-bold text-foreground mb-6">My Journal</h2>
             {isLoading ? (
               <div className="grid grid-cols-1 gap-6">
                  <Skeleton className="h-48 w-full" />
                  <Skeleton className="h-48 w-full" />
               </div>
             ) : entries.length > 0 ? (
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 {entries.map(entry => (
                   <JourneyEntryCard key={entry.id} entry={entry} onDelete={handleDelete} onEdit={handleEdit} />
                 ))}
               </div>
             ) : (
                <div className="text-center py-16 px-6 border-2 border-dashed rounded-lg">
                    <Brain className="mx-auto h-12 w-12 text-muted-foreground" />
                    <h3 className="mt-4 text-lg font-semibold text-foreground">Your Journal is Empty</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Use the form on the left to add your first reflection and start your growth journey.
                    </p>
                </div>
             )}
          </div>
        </div>
      </main>
      <footer className="p-4 border-t text-center text-sm text-muted-foreground">
        My Growth Journey
      </footer>
    </div>
  );
}
