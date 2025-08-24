
'use server';

import { getDb } from '@/lib/sqlite';
import type { JourneyEntry, JourneyCategory, JourneyMood } from '@/lib/types';

/**
 * Adds a new journey entry to the database.
 * @returns The ID of the newly inserted entry.
 */
export async function addJourneyEntry(
    title: string, 
    content: string, 
    category: JourneyCategory, 
    mood: JourneyMood
): Promise<{ id: number }> {
  const db = await getDb();
  const result = await db.run(
    'INSERT INTO journey_entries (title, content, category, mood) VALUES (?, ?, ?, ?)',
    title,
    content,
    category,
    mood
  );

  if (result.lastID === undefined) {
    throw new Error('Failed to insert journey entry, no ID returned.');
  }
  return { id: result.lastID };
}

/**
 * Retrieves all journey entries from the database, ordered by most recent first.
 * @returns A promise that resolves to an array of journey entries.
 */
export async function getJourneyEntries(): Promise<JourneyEntry[]> {
  const db = await getDb();
  const entries = await db.all<JourneyEntry[]>(`
    SELECT 
      id,
      title,
      content,
      category,
      mood,
      createdAt
    FROM journey_entries
    ORDER BY createdAt DESC
  `);
  return entries;
}

/**
 * Deletes a journey entry from the database.
 * @param id The ID of the entry to delete.
 * @returns A promise resolving to an object indicating success.
 */
export async function deleteJourneyEntry(id: number): Promise<{ success: boolean }> {
  const db = await getDb();
  const result = await db.run('DELETE FROM journey_entries WHERE id = ?', id);
  if (result.changes === 0) {
      console.warn(`Attempted to delete non-existent journey entry with id: ${id}`);
  }
  return { success: result.changes > 0 };
}
