
'use server';
/**
 * @fileOverview An AI flow to generate semantic links for a knowledge graph.
 *
 * - seedLinksFlow - A function that generates new links based on a seed term.
 */

import { ai } from '@/ai/genkit';
import { SeedLinksInputSchema, SeedLinksOutputSchema, type SeedLinksInput } from '@/lib/types';


const prompt = ai.definePrompt({
  name: 'seedLinksPrompt',
  input: { schema: SeedLinksInputSchema },
  output: { schema: SeedLinksOutputSchema },
  prompt: `
    You are a knowledge graph specialist. Your task is to generate a list of semantically related terms and concepts based on a given seed term.
    For the seed term '{{{seedTerm}}}', generate up to 10 related terms.
    For each generated term, create a link object.
    - The 'src' field must be the original seed term '{{{seedTerm}}}'.
    - The 'target' field must be the newly generated related term.
    - The 'degree_direction' must be a random integer between 0 and 359.
    - The 'distance' must be a random integer between 50 and 200.
    
    Return the result as a JSON object conforming to the output schema.
  `,
});


export const seedLinksFlow = ai.defineFlow(
  {
    name: 'seedLinksFlow',
    inputSchema: SeedLinksInputSchema,
    outputSchema: SeedLinksOutputSchema,
  },
  async (input: SeedLinksInput) => {
    const { output } = await prompt(input);
    return output!;
  }
);
