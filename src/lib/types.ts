
import { z } from "zod";

export type JourneyCategory = 'Work' | 'Health' | 'Learning' | 'Personal' | 'Relationships' | 'Finance';
export type JourneyMood = 'Happy' | 'Content' | 'Neutral' | 'Challenged' | 'Sad';

export interface JourneyEntry {
  id: number;
  title: string;
  content: string;
  category: JourneyCategory;
  mood: JourneyMood;
  entryDate: string; // ISO date string
  createdAt: string; // ISO date string
}

export interface Goal {
    id: number;
    category: JourneyCategory;
    description: string;
    displayOrder: number;
}


// Zod schema for form validation
export const journeyFormSchema = z.object({
  id: z.number().optional(),
  title: z.string().min(3, "Title must be at least 3 characters.").max(100),
  content: z.string().min(10, "Content must be at least 10 characters.").max(5000),
  category: z.enum(['Work', 'Health', 'Learning', 'Personal', 'Relationships', 'Finance']),
  mood: z.enum(['Happy', 'Content', 'Neutral', 'Challenged', 'Sad']),
  entryDate: z.date({
    required_error: "A date for the entry is required.",
  }),
});

export type JourneyFormValues = z.infer<typeof journeyFormSchema>;

    