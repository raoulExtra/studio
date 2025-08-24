
'use server';

import { getDb } from '@/lib/sqlite';
import type { LinkEn } from '@/lib/types';
import { seedLinksFlow } from '@/ai/flows/seed-links-flow';
import { normalizeTerm } from '@/lib/utils';


// Defines a conceptual hierarchy for database terms. Lower number = higher level.
const TERM_HIERARCHY: Map<string, number> = new Map([
    // Level 1: The Database itself
    ['database', 1],
    // Level 2: Major components and concepts
    ['schema', 2], ['table', 2], ['view', 2], ['query', 2], ['SQL', 2], ['transaction', 2], ['data', 2], ['entity', 2],
    // Level 3: Table components and query languages
    ['column', 3], ['row', 3], ['index', 3], ['key', 3], ['constraint', 3], ['trigger', 3], ['procedure', 3], ['function', 3], ['DML', 3], ['DDL', 3], ['DCL', 3], ['relationship', 3],
    // Level 4: Specific details and operations
    ['field', 4], ['record', 4], ['entry', 4], ['primary key', 4], ['foreign key', 4], ['datatype', 4], ['select', 4], ['insert', 4], ['update', 4], ['delete', 4], ['join', 4], ['ACID', 4], ['commit', 4], ['rollback', 4], ['attribute', 4],
    // Level 5: Lowest level details
    ['metadata', 5], ['cardinality', 5], ['normalization', 5], ['denormalization', 5], ['null', 5], ['unique', 5], ['default', 5], ['varchar', 5], ['integer', 5], ['boolean', 5], ['date', 5], ['blob', 5],
]);
const UNKNOWN_LEVEL = 99; // For terms not in the hierarchy

/**
 * Adds a new link to the database after normalizing src and target terms.
 * Enforces hierarchy: higher-level terms should be the source.
 * @returns The newly created link.
 */
export async function addLink(
    src: string, 
    target: string, 
    degree_direction: number, 
    distance: number
): Promise<LinkEn> {
  const db = await getDb();
  let normalizedSrc = normalizeTerm(src);
  let normalizedTarget = normalizeTerm(target);

  const srcLevel = TERM_HIERARCHY.get(normalizedSrc) ?? UNKNOWN_LEVEL;
  const targetLevel = TERM_HIERARCHY.get(normalizedTarget) ?? UNKNOWN_LEVEL;

  // If target is higher level than source, swap them
  if (targetLevel < srcLevel) {
      [normalizedSrc, normalizedTarget] = [normalizedTarget, normalizedSrc];
  }

  const result = await db.run(
    'INSERT INTO link_en (src, target, degree_direction, distance) VALUES (?, ?, ?, ?)',
    normalizedSrc,
    normalizedTarget,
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
 * Only adds links that do not already exist. Normalizes and enforces hierarchy on terms before insertion.
 * @param seedTerm The term to generate links for.
 * @returns An object with the count of new links added.
 */
export async function seedLinksWithAI(seedTerm: string): Promise<{ added: number }> {
    const normalizedSeedTerm = normalizeTerm(seedTerm);
    if (!normalizedSeedTerm.trim()) {
        throw new Error("Seed term cannot be empty.");
    }
    
    const aiResult = await seedLinksFlow({ seedTerm: normalizedSeedTerm });

    if (!aiResult || !aiResult.links || aiResult.links.length === 0) {
        return { added: 0 };
    }

    const db = await getDb();
    let addedCount = 0;

    for (const link of aiResult.links) {
        let normalizedSrc = normalizeTerm(link.src);
        let normalizedTarget = normalizeTerm(link.target);

        const srcLevel = TERM_HIERARCHY.get(normalizedSrc) ?? UNKNOWN_LEVEL;
        const targetLevel = TERM_HIERARCHY.get(normalizedTarget) ?? UNKNOWN_LEVEL;

        // If target is higher level than source, swap them
        if (targetLevel < srcLevel) {
            [normalizedSrc, normalizedTarget] = [normalizedTarget, normalizedSrc];
        }

        const existingLink = await db.get(
            'SELECT id FROM link_en WHERE src = ? AND target = ?',
            normalizedSrc,
            normalizedTarget
        );

        if (!existingLink) {
            await db.run(
                'INSERT INTO link_en (src, target, degree_direction, distance) VALUES (?, ?, ?, ?)',
                normalizedSrc,
                normalizedTarget,
                link.degree_direction,
                link.distance
            );
            addedCount++;
        }
    }

    return { added: addedCount };
}

/**
 * Normalizes all 'src' and 'target' entries in the link_en table.
 * This is an idempotent operation.
 * @returns An object with the count of updated rows.
 */
export async function normalizeAllLinks(): Promise<{ updated: number }> {
    const db = await getDb();
    const allLinks = await db.all<LinkEn[]>('SELECT id, src, target FROM link_en');
    
    let updatedCount = 0;

    // Use a transaction for performance and data integrity
    await db.run('BEGIN TRANSACTION');
    try {
        for (const link of allLinks) {
            const normalizedSrc = normalizeTerm(link.src);
            const normalizedTarget = normalizeTerm(link.target);

            if (link.src !== normalizedSrc || link.target !== normalizedTarget) {
                const result = await db.run(
                    'UPDATE link_en SET src = ?, target = ? WHERE id = ?',
                    normalizedSrc,
                    normalizedTarget,
                    link.id
                );
                if (result.changes) {
                    updatedCount += result.changes;
                }
            }
        }
        await db.run('COMMIT');
    } catch (error) {
        await db.run('ROLLBACK');
        console.error("Failed to normalize links:", error);
        throw new Error("An error occurred during link normalization.");
    }

    return { updated: updatedCount };
}
