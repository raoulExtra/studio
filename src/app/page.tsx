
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
import { Loader2, PlusCircle, Trash2, BookOpen, Smile, Meh, Frown, Sparkles, Brain, Heart, Target, Landmark, CalendarIcon, Pencil, Link, Bot, Beaker } from "lucide-react";
import { format } from 'date-fns';
import { enGB } from 'date-fns/locale';

import type { JourneyEntry, JourneyCategory, JourneyMood } from "@/lib/types";
import { journeyFormSchema, type JourneyFormValues } from "@/lib/types";
import { addJourneyEntry, getJourneyEntries, deleteJourneyEntry } from "@/app/actions/journey-actions";
import { executeJavaFunction } from "@/app/actions/java-actions";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { AppHeader } from "@/components/layout/app-header";
import { GoalManager } from "@/components/goals/goal-manager";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { EditJourneyEntryDialog } from "@/components/journey/edit-journey-entry-dialog";
import { LinkManager } from "@/components/links/link-manager";
import { ToolManager } from "@/components/tools/tool-manager";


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

function JourneyEntryCard({ entry, onDelete, onEditRequest }: { entry: JourneyEntry, onDelete: (id: number) => void, onEditRequest: (entry: JourneyEntry) => void }) {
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
                 <Button variant="ghost" size="icon" className="flex-shrink-0 text-muted-foreground hover:text-primary" onClick={() => onEditRequest(entry)}>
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
  const [isTesting, setIsTesting] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JourneyEntry | null>(null);
  const { toast } = useToast();

  const { register, handleSubmit, control, reset, formState: { errors } } = useForm<JourneyFormValues>({
    resolver: zodResolver(journeyFormSchema),
    defaultValues: defaultFormValues,
  });
  
  const fetchEntries = useCallback(async () => {
    setIsLoading(true);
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

 const onSubmit: SubmitHandler<JourneyFormValues> = async (data) => {
    setIsSubmitting(true);
    try {
      const newEntry = await addJourneyEntry(data.title, data.content, data.category, data.mood, data.entryDate);
      setEntries(prevEntries => [newEntry, ...prevEntries].sort((a, b) => new Date(b.entryDate).getTime() - new Date(a.entryDate).getTime()));
      toast({
        title: "Entry Added!",
        description: "Your new journey entry has been saved.",
      });
      reset(defaultFormValues);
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
    const originalEntries = [...entries];
    setEntries(prevEntries => prevEntries.filter(entry => entry.id !== id));
    try {
      await deleteJourneyEntry(id);
      toast({
        title: "Entry Deleted",
        description: "Your journey entry has been removed.",
      });
    } catch (error) {
      console.error("Failed to delete entry:", error);
      toast({
        title: "Deletion Failed",
        description: "Could not remove the entry. Please try again.",
        variant: "destructive",
      });
      setEntries(originalEntries);
    }
  };

  const handleEditRequest = (entry: JourneyEntry) => {
      setEditingEntry(entry);
  };
  
  const handleEditCancel = () => {
      setEditingEntry(null);
  };

  const handleEditSuccess = () => {
      setEditingEntry(null);
      fetchEntries();
  };
  
  const handleTestExecution = async (className: string, args: string[]) => {
      setIsTesting(true);
      try {
          const { stdout, stderr } = await executeJavaFunction(className, args);
          if (stderr) {
              toast({
                  title: `Execution Error: ${className}`,
                  description: <pre className="mt-2 w-full rounded-md bg-slate-950 p-4"><code className="text-white">{stderr}</code></pre>,
                  variant: "destructive"
              });
          } else {
              toast({
                  title: "Execution Successful",
                  description: `Output for ${className}(${args.join(', ')}):\n${stdout}`,
              });
          }
      } catch (error: any) {
          toast({
              title: "Failed to run Java function",
              description: error.message,
              variant: "destructive"
          });
      } finally {
          setIsTesting(false);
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
          <div className="lg:col-span-1 space-y-8">
             <Card className="shadow-md">
                <Accordion type="multiple" defaultValue={['add-entry']} className="w-full">
                    <AccordionItem value="add-entry" className="border-b">
                        <AccordionTrigger className="p-6 hover:no-underline">
                             <div className="flex items-center text-lg font-semibold">
                                <PlusCircle className="mr-3 h-5 w-5 text-primary" />
                                Add a New Entry
                            </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-6">
                            <p className="text-sm text-muted-foreground mb-6">
                                What's on your mind today? Capture a moment in your journey.
                            </p>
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
                                <Button type="submit" className="w-full" disabled={isSubmitting}>
                                    {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                    Save Entry
                                </Button>
                            </form>
                        </AccordionContent>
                    </AccordionItem>
                     <AccordionItem value="set-goals" className="border-b">
                         <AccordionTrigger className="p-6 hover:no-underline w-full">
                            <div className="flex items-center text-lg font-semibold">
                              <Target className="mr-3 h-5 w-5 text-primary" /> Goal Setting
                            </div>
                         </AccordionTrigger>
                         <AccordionContent className="px-6">
                           <GoalManager />
                         </AccordionContent>
                     </AccordionItem>
                     <AccordionItem value="manage-links" className="border-b">
                         <AccordionTrigger className="p-6 hover:no-underline w-full">
                            <div className="flex items-center text-lg font-semibold">
                              <Link className="mr-3 h-5 w-5 text-primary" /> Link Management
                            </div>
                         </AccordionTrigger>
                         <AccordionContent className="px-6">
                           <LinkManager />
                         </AccordionContent>
                     </AccordionItem>
                     <AccordionItem value="manage-tools" className="border-b">
                         <AccordionTrigger className="p-6 hover:no-underline w-full">
                            <div className="flex items-center text-lg font-semibold">
                              <Bot className="mr-3 h-5 w-5 text-primary" /> AI Tool Management
                            </div>
                         </AccordionTrigger>
                         <AccordionContent className="px-6">
                            <ToolManager />
                         </AccordionContent>
                     </AccordionItem>
                     <AccordionItem value="test-java" className="border-none">
                        <AccordionTrigger className="p-6 hover:no-underline">
                             <div className="flex items-center text-lg font-semibold">
                                <Beaker className="mr-3 h-5 w-5 text-primary" />
                                Java Execution Tester
                            </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-6 space-y-4">
                            <p className="text-sm text-muted-foreground mb-2">
                                Use these buttons to test the end-to-end Java execution pipeline.
                            </p>
                            <Button className="w-full" onClick={() => handleTestExecution('num.Add', ['1', '2'])} disabled={isTesting}>
                                {isTesting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                Execute num.Add(1, 2)
                            </Button>
                             <Button className="w-full" variant="outline" onClick={() => handleTestExecution('str.Concat', ['Hello, ', 'World!'])} disabled={isTesting}>
                                {isTesting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                Execute str.Concat("Hello, ", "World!")
                            </Button>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
             </Card>
          </div>
          <div className="lg:col-span-2">
             <Card className="shadow-md">
                <CardHeader>
                     <CardTitle className="text-3xl font-bold text-foreground">My Journal</CardTitle>
                </CardHeader>
                <CardContent>
                     {isLoading ? (
                       <div className="grid grid-cols-1 gap-6">
                          <Skeleton className="h-48 w-full" />
                          <Skeleton className="h-48 w-full" />
                       </div>
                     ) : entries.length > 0 ? (
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         {entries.map(entry => (
                           <JourneyEntryCard key={entry.id} entry={entry} onDelete={handleDelete} onEditRequest={handleEditRequest} />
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
                </CardContent>
            </Card>
          </div>
        </div>
        {editingEntry && (
            <EditJourneyEntryDialog
                entry={editingEntry}
                isOpen={!!editingEntry}
                onClose={handleEditCancel}
                onSuccess={handleEditSuccess}
            />
        )}
      </main>
      <footer className="p-4 border-t text-center text-sm text-muted-foreground">
        My Growth Journey
      </footer>
    </div>
  );
}
