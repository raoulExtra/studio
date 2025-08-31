
'use client';

import {
  BookHeart,
  Bot,
  Briefcase,
  CandlestickChart,
  CircleUser,
  FileCode,
  Goal,
  Heart,
  Home,
  IterationCcw,
  Library,
  Link as LinkIcon,
  MessageSquare,
  Plus,
  Settings,
  Sparkles,
  Target,
  TestTube,
} from 'lucide-react';
import React, { useState } from 'react';

import { addJourneyEntry, getJourneyEntries } from '@/app/actions/journey-actions';
import { executeJavaFunction } from '@/app/actions/java-actions';
import { AppHeader } from '@/components/layout/app-header';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { journeyFormSchema, type JourneyCategory, type JourneyFormValues, type JourneyMood } from '@/lib/types';

import { GoalManager } from '@/components/goals/goal-manager';
import { LinkManager } from '@/components/links/link-manager';
import { ToolManager } from '@/components/tools/tool-manager';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { enGB } from 'date-fns/locale';

export default function HomePage() {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTestRunning, setIsTestRunning] = useState(false);
  const [testOutput, setTestOutput] = useState('');

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<JourneyFormValues>({
    resolver: zodResolver(journeyFormSchema.omit({ id: true })),
    defaultValues: {
      title: '',
      content: '',
      category: 'Personal',
      mood: 'Neutral',
      entryDate: new Date(),
    },
  });

  const onSubmit = async (data: JourneyFormValues) => {
    setIsSubmitting(true);
    try {
      await addJourneyEntry(data.title, data.content, data.category, data.mood, data.entryDate);
      toast({ title: 'Journal Entry Added!', description: 'Your new entry has been saved.' });
      reset();
    } catch (error) {
      console.error('Failed to add journey entry:', error);
      toast({ title: 'Error', description: 'Could not save your entry.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTestExecution = async () => {
    setIsTestRunning(true);
    setTestOutput('');
    try {
      const result = await executeJavaFunction('num.Add', ['1', '2']);
      if (result.stderr) {
        toast({ title: 'Execution Error', description: result.stderr, variant: 'destructive' });
        setTestOutput(`Error: ${result.stderr}`);
      } else {
        toast({ title: 'Execution Success', description: `Output: ${result.stdout}` });
        setTestOutput(`Output: ${result.stdout}`);
      }
    } catch (error: any) {
      toast({ title: 'Failed to Run Test', description: error.message, variant: 'destructive' });
      setTestOutput(`Failed to run: ${error.message}`);
    } finally {
      setIsTestRunning(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <div className="flex flex-col sm:gap-4 sm:py-4">
        <main className="grid flex-1 items-start gap-4 p-4 sm:px-6 sm:py-0 md:gap-8 lg:grid-cols-3 xl:grid-cols-3">
          <div className="grid auto-rows-max items-start gap-4 md:gap-8 lg:col-span-2">
            <AppHeader />
            <Card>
              <CardHeader>
                <CardTitle>Journal Feed</CardTitle>
                <CardDescription>Your recent reflections and activities.</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">Your journal entries will appear here.</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid auto-rows-max items-start gap-4 md:gap-8 lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>Controls</CardTitle>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="add-entry">
                    <AccordionTrigger>
                      <div className="flex items-center gap-2">
                        <Plus /> Add New Entry
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 py-4">
                        <div className="space-y-2">
                          <Label htmlFor="title">Title</Label>
                          <Textarea id="title" {...register('title')} placeholder="What's the title of your entry?" />
                          {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="content">Reflection</Label>
                          <Textarea
                            id="content"
                            {...register('content')}
                            rows={5}
                            placeholder="What's on your mind?"
                          />
                          {errors.content && <p className="text-sm text-destructive">{errors.content.message}</p>}
                        </div>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div className="space-y-2">
                            <Label>Category</Label>
                            <Controller
                              name="category"
                              control={control}
                              render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <SelectTrigger>
                                    <SelectValue />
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
                          <div className="space-y-2">
                            <Label>Mood</Label>
                            <Controller
                              name="mood"
                              control={control}
                              render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value}>
                                  <SelectTrigger>
                                    <SelectValue />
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
                        <div className="space-y-2">
                          <Label>Date</Label>
                          <Controller
                            name="entryDate"
                            control={control}
                            render={({ field }) => (
                              <Popover>
                                <PopoverTrigger asChild>
                                  <Button
                                    variant={'outline'}
                                    className={cn(
                                      'w-full justify-start text-left font-normal',
                                      !field.value && 'text-muted-foreground'
                                    )}
                                  >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {field.value ? (
                                      format(field.value, 'PPP', { locale: enGB })
                                    ) : (
                                      <span>Pick a date</span>
                                    )}
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                  <Calendar
                                    mode="single"
                                    selected={field.value}
                                    onSelect={field.onChange}
                                    initialFocus
                                    locale={enGB}
                                    disabled={(date) => date > new Date() || date < new Date('1900-01-01')}
                                  />
                                </PopoverContent>
                              </Popover>
                            )}
                          />
                          {errors.entryDate && <p className="mt-1 text-sm text-destructive">{errors.entryDate.message}</p>}
                        </div>
                        <Button type="submit" disabled={isSubmitting}>
                          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Save Entry
                        </Button>
                      </form>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="goal-manager">
                    <AccordionTrigger>
                      <div className="flex items-center gap-2">
                        <Target /> Goal Setting
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <GoalManager />
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="link-manager">
                    <AccordionTrigger>
                      <div className="flex items-center gap-2">
                        <LinkIcon /> Link Management
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <LinkManager />
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="tool-manager">
                    <AccordionTrigger>
                      <div className="flex items-center gap-2">
                        <Bot /> AI Tool Management
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <ToolManager />
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="java-tester">
                    <AccordionTrigger>
                      <div className="flex items-center gap-2">
                        <TestTube /> Java Execution Tester
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-4 pt-4">
                        <p className="text-sm text-muted-foreground">
                          Click the button to test the `num.Add` function with inputs 1 and 2.
                        </p>
                        <Button onClick={handleTestExecution} disabled={isTestRunning}>
                          {isTestRunning && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Run Test
                        </Button>
                        {testOutput && (
                          <div className="mt-4 rounded-md bg-muted p-3">
                            <pre className="text-sm text-foreground">
                              <code>{testOutput}</code>
                            </pre>
                          </div>
                        )}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
