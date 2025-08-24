
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// A map where the key is the lowercase version and the value is the desired capitalization.
const SPECIAL_NAMES = new Map<string, string>([
  ['sql', 'SQL'],
  ['acid', 'ACID'],
  ['dml', 'DML'],
  ['ddl', 'DDL'],
  ['dcl', 'DCL'],
  ['mysql', 'MySQL'],
  ['postgresql', 'PostgreSQL'],
  ['sqlite', 'SQLite'],
  ['nosql', 'NoSQL'],
  ['api', 'API'],
]);

/**
 * Normalizes a term for consistent display and storage.
 * Converts words to lowercase by default, but uses a predefined capitalization for special names and acronyms.
 * @param term The string to normalize.
 * @returns The normalized string.
 */
export function normalizeTerm(term: string): string {
  if (!term || typeof term !== 'string') return '';
  
  return term
    .trim()
    .split(/\s+/) // Split by one or more spaces
    .map(word => {
      const lowerWord = word.toLowerCase();
      // If the word is a known special name, use its specific capitalization. Otherwise, use lowercase.
      return SPECIAL_NAMES.get(lowerWord) || lowerWord;
    })
    .join(' ');
}
