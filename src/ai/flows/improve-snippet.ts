'use server';
/**
 * @fileOverview AI agent that improves code snippets based on natural language descriptions.
 *
 * - improveSnippet - A function that improves a given code snippet based on a description.
 * - ImproveSnippetInput - The input type for the improveSnippet function.
 * - ImproveSnippetOutput - The return type for the improveSnippet function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ImproveSnippetInputSchema = z.object({
  snippet: z.string().describe('The code snippet to improve.'),
  description: z.string().describe('A natural language description of what the code snippet should do.'),
});
export type ImproveSnippetInput = z.infer<typeof ImproveSnippetInputSchema>;

const ImproveSnippetOutputSchema = z.object({
  improvedSnippet: z.string().describe('The improved code snippet.'),
});
export type ImproveSnippetOutput = z.infer<typeof ImproveSnippetOutputSchema>;

export async function improveSnippet(input: ImproveSnippetInput): Promise<ImproveSnippetOutput> {
  return improveSnippetFlow(input);
}

const prompt = ai.definePrompt({
  name: 'improveSnippetPrompt',
  input: {schema: ImproveSnippetInputSchema},
  output: {schema: ImproveSnippetOutputSchema},
  prompt: `You are an AI expert in improving code snippets.  Given the code snippet and the description, you will improve the code snippet to better match the description.  You should only return the improved code snippet, and nothing else. Do not include any explanation.

Code Snippet:
{{snippet}}

Description:
{{description}}`,
});

const improveSnippetFlow = ai.defineFlow(
  {
    name: 'improveSnippetFlow',
    inputSchema: ImproveSnippetInputSchema,
    outputSchema: ImproveSnippetOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
