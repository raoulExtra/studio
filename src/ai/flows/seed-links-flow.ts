
'use server';
/**
 * @fileOverview An AI flow to generate semantic links for a knowledge graph.
 *
 * - seedLinksFlow - A function that generates new links based on a seed term.
 */

import { ai } from '@/ai/genkit';
import { SeedLinksInputSchema, SeedLinksOutputSchema, type SeedLinksInput } from '@/lib/types';

// FLOW IS CURRENTLY DISABLED TO PREVENT STARTUP ERRORS.

/*
const prompt = ai.definePrompt({
  name: 'seedLinksPrompt',
  input: { schema: SeedLinksInputSchema },
  output: { schema: SeedLinksOutputSchema },
  prompt: `
    You are a knowledge graph specialist with a deep understanding of semantics and hierarchical relationships.
    Your task is to generate a list of semantically related terms and concepts based on a given seed term.

    For each generated term, consider if it's a component of, an example of, or a more specific concept than the seed term.
    For example, a 'word' is a component of 'vocabulary', so a link should be from 'vocabulary' (source) to 'word' (target).

    For the given seed term '{{{seedTerm}}}', generate up to 10 related terms.
    For each generated term, create a link object with the following rules:
    - The 'src' field should be the higher-level concept.
    - The 'target' field should be the lower-level or component concept.
    - The 'degree_direction' must be a random integer between 0 and 359.
    - The 'distance' should represent the semantic distance between the source and target terms. Use a smaller distance (e.g., around 50) for very closely related concepts (like 'table' to 'column') and a larger distance (e.g., up to 200) for more distantly related concepts.

    If '{{{seedTerm}}}' is the higher-level concept, it should be the 'src'.
    If '{{{seedTerm}}}' is the lower-level concept, the generated term should be the 'src' and '{{{seedTerm}}}' should be the 'target'.
    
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
*/
export const seedLinksFlow = async (input: SeedLinksInput): Promise<SeedLinksOutput> => {
    console.log("seedLinksFlow is currently disabled.");
    return { links: [] };
}
