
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

export interface LinkEn {
    id: number;
    src: string;
    target: string;
    degree_direction: number;
    distance: number;
    createdAt: string; // ISO date string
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

export const linkFormSchema = z.object({
    src: z.string().min(1, "Source is required."),
    target: z.string().min(1, "Target is required."),
    degree_direction: z.number().min(0, "Degree must be positive.").max(360, "Degree cannot exceed 360."),
    distance: z.number().min(0, "Distance must be a positive number."),
});

export type LinkFormValues = z.infer<typeof linkFormSchema>;

// Zod schemas for the AI Seeding Flow
export const SeedLinksInputSchema = z.object({
  seedTerm: z.string().describe('The central term to generate related links for.'),
});
export type SeedLinksInput = z.infer<typeof SeedLinksInputSchema>;

export const SeedLinksOutputSchema = z.object({
    links: z.array(z.object({
        src: z.string().describe('The original seed term.'),
        target: z.string().describe('A semantically related term or concept.'),
        degree_direction: z.number().describe('A random direction for the link, from 0 to 359.'),
        distance: z.number().describe('A random distance for the link, from 50 to 200.'),
    })).describe('An array of generated semantic links.'),
});
export type SeedLinksOutput = z.infer<typeof SeedLinksOutputSchema>;


// Types and schemas for Dynamic Tool/Function Definitions
export const toolParameterSchema = z.object({
  name: z.string().min(1, "Parameter name is required."),
  type: z.enum(['string', 'number', 'boolean']),
  description: z.string().optional(),
});

export const toolDefinitionSchema = z.object({
    id: z.number().optional(),
    name: z.string().min(1, "Tool name is required (e.g., 'text.summarize').").regex(/^[a-z0-9_]+\.[a-z0-9_]+$/, "Name must be in 'package.function' format."),
    description: z.string().min(1, "Description is required."),
    parameters: z.array(toolParameterSchema),
    javaCode: z.string().min(1, "Java code cannot be empty."),
}).superRefine((data, ctx) => {
    // From the tool name, derive the expected class name and validate it
    const [pkg, funcName] = data.name.split('.');
    if (!pkg || !funcName) {
        // This case is already handled by the regex, but for safety:
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Invalid name format.", path: ["name"] });
        return;
    }
    const expectedClassName = `${pkg}.${funcName.charAt(0).toUpperCase() + funcName.slice(1)}`;

    // Add a synthetic field to the data for use in the action
    (data as any).className = expectedClassName;
});


export type ToolParameter = z.infer<typeof toolParameterSchema>;
export type ToolDefinitionFormValues = z.infer<typeof toolDefinitionSchema>;
export interface ToolDefinition {
    id: number;
    name: string;
    description: string;
    parameters: ToolParameter[];
    className: string;
}
