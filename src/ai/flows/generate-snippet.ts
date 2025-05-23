// use server'

/**
 * @fileOverview AI agent for generating code snippets based on user prompts.
 *
 * - generateSnippet - A function that handles the code snippet generation process.
 * - GenerateSnippetInput - The input type for the generateSnippet function.
 * - GenerateSnippetOutput - The return type for the generateSnippet function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateSnippetInputSchema = z.object({
  prompt: z.string().describe('A prompt describing the desired code snippet.'),
});
export type GenerateSnippetInput = z.infer<typeof GenerateSnippetInputSchema>;

const GenerateSnippetOutputSchema = z.object({
  code: z.string().describe('The generated code snippet.'),
});
export type GenerateSnippetOutput = z.infer<typeof GenerateSnippetOutputSchema>;

export async function generateSnippet(input: GenerateSnippetInput): Promise<GenerateSnippetOutput> {
  return generateSnippetFlow(input);
}

const generateSnippetPrompt = ai.definePrompt({
  name: 'generateSnippetPrompt',
  input: {schema: GenerateSnippetInputSchema},
  output: {schema: GenerateSnippetOutputSchema},
  prompt: `You are an AI coding assistant. Please generate a code snippet based on the following prompt:\n\nPrompt: {{{prompt}}}`,
});

const generateSnippetFlow = ai.defineFlow(
  {
    name: 'generateSnippetFlow',
    inputSchema: GenerateSnippetInputSchema,
    outputSchema: GenerateSnippetOutputSchema,
  },
  async input => {
    const {output} = await generateSnippetPrompt(input);
    return output!;
  }
);
