
'use server';

import { getDb } from '@/lib/sqlite';
import { LinkEn } from '@/lib/types';
import fs from 'fs/promises';
import path from 'path';

// Define a type for the grouped links
type GroupedLinks = {
  [src: string]: {
    targets: { target: string; degree: number; distance: number }[];
  };
};

/**
 * Generates HTML files from the link_en table and returns the path to the file
 * with the most outgoing links.
 * @returns The path to the HTML file to be opened.
 */
export async function generateAndOpenHtml(): Promise<{ path: string }> {
  const db = await getDb();
  const links = await db.all<LinkEn[]>('SELECT src, target, degree_direction, distance FROM link_en');

  if (links.length === 0) {
    throw new Error('No links found in the database to generate HTML from.');
  }

  const outputDir = path.join(process.cwd(), 'public', 'html');
  await fs.mkdir(outputDir, { recursive: true });

  const groupedLinks: GroupedLinks = {};
  const allTerms = new Set<string>();

  for (const link of links) {
    if (!groupedLinks[link.src]) {
      groupedLinks[link.src] = { targets: [] };
    }
    groupedLinks[link.src].targets.push({
      target: link.target,
      degree: link.degree_direction,
      distance: link.distance,
    });
    allTerms.add(link.src);
    allTerms.add(link.target);
  }

  // Generate an HTML file for each term
  for (const term of allTerms) {
    const linksForTerm = groupedLinks[term]?.targets || [];
    const content = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Links for ${term}</title>
        <style>
          body { font-family: sans-serif; line-height: 1.6; padding: 2em; max-width: 800px; margin: auto; background: #f9f9f9; color: #333; }
          h1 { color: #9400D3; }
          ul { list-style-type: none; padding: 0; }
          li { background: white; margin-bottom: 0.5em; padding: 0.5em 1em; border-radius: 4px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
          a { text-decoration: none; color: #1a0dab; }
          a:hover { text-decoration: underline; }
          .details { font-size: 0.8em; color: #666; }
        </style>
      </head>
      <body>
        <h1>${term}</h1>
        <h2>Outgoing Links:</h2>
        ${linksForTerm.length > 0 ? `
          <ul>
            ${linksForTerm.map(link => `<li><a href="/html/${link.target}.html">${link.target}</a> <span class="details">(Degree: ${link.degree}°, Distance: ${link.distance})</span></li>`).join('')}
          </ul>
        ` : '<p>No outgoing links.</p>'}
      </body>
      </html>
    `;
    await fs.writeFile(path.join(outputDir, `${term}.html`), content, 'utf-8');
  }

  // Find the src with the most targets
  let mainSrc = '';
  let maxTargets = -1;
  for (const src in groupedLinks) {
    if (groupedLinks[src].targets.length > maxTargets) {
      maxTargets = groupedLinks[src].targets.length;
      mainSrc = src;
    }
  }

  if (!mainSrc) {
    mainSrc = Array.from(allTerms)[0]; // Fallback to the first term
  }

  return { path: `/html/${mainSrc}.html` };
}
