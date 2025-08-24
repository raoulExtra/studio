
'use server';

import { getDb } from '@/lib/sqlite';
import type { LinkEn } from '@/lib/types';
import { seedLinksFlow } from '@/ai/flows/seed-links-flow';

/**
 * Adds a new link to the database.
 * @returns The newly created link.
 */
export async function addLink(
    src: string, 
    target: string, 
    degree_direction: number, 
    distance: number
): Promise<LinkEn> {
  const db = await getDb();
  const result = await db.run(
    'INSERT INTO link_en (src, target, degree_direction, distance) VALUES (?, ?, ?, ?)',
    src,
    target,
    degree_direction,
    distance
  );

  if (result.lastID === undefined) {
    throw new Error('Failed to insert link, no ID returned.');
  }

  const newLink = await db.get<LinkEn>(
      'SELECT * FROM link_en WHERE id = ?',
      result.lastID
  );

  if (!newLink) {
      throw new Error('Failed to retrieve newly created link.');
  }

  return newLink;
}

/**
 * Retrieves all links from the database, ordered by most recent first.
 * @returns A promise that resolves to an array of links.
 */
export async function getLinks(): Promise<LinkEn[]> {
  const db = await getDb();
  const links = await db.all<LinkEn[]>(`
    SELECT 
      id,
      src,
      target,
      degree_direction,
      distance,
      createdAt
    FROM link_en
    ORDER BY createdAt DESC
  `);
  return links;
}

/**
 * Deletes a link from the database.
 * @param id The ID of the link to delete.
 * @returns A promise resolving to an object indicating success.
 */
export async function deleteLink(id: number): Promise<{ success: boolean }> {
  const db = await getDb();
  const result = await db.run('DELETE FROM link_en WHERE id = ?', id);
  if (result.changes === 0) {
      console.warn(`Attempted to delete non-existent link with id: ${id}`);
  }
  return { success: result.changes > 0 };
}


/**
 * Seeds the link_en table with AI-generated links for a given term.
 * Only adds links that do not already exist.
 * @param seedTerm The term to generate links for.
 * @returns An object with the count of new links added.
 */
export async function seedLinksWithAI(seedTerm: string): Promise<{ added: number }> {
    if (!seedTerm.trim()) {
        throw new Error("Seed term cannot be empty.");
    }
    
    // 1. Call the AI flow to get potential links
    const aiResult = await seedLinksFlow({ seedTerm });

    if (!aiResult || !aiResult.links || aiResult.links.length === 0) {
        return { added: 0 };
    }

    const db = await getDb();
    let addedCount = 0;

    // 2. Check each link for existence before inserting
    for (const link of aiResult.links) {
        const existingLink = await db.get(
            'SELECT id FROM link_en WHERE src = ? AND target = ?',
            link.src,
            link.target
        );

        if (!existingLink) {
            await db.run(
                'INSERT INTO link_en (src, target, degree_direction, distance) VALUES (?, ?, ?, ?)',
                link.src,
                link.target,
                link.degree_direction,
                link.distance
            );
            addedCount++;
        }
    }

    return { added: addedCount };
}
