
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const KNOWN_ACRONYMS = new Set(['SQL', 'ACID', 'DML', 'DDL', 'DCL']);

/**
 * Normalizes a term for consistent display.
 * Capitalizes the first letter of each word, unless the word is a known acronym.
 * @param term The string to normalize.
 * @returns The normalized string.
 */
export function normalizeTerm(term: string): string {
  if (!term || typeof term !== 'string') return '';
  
  return term
    .split(' ')
    .map(word => {
      const upperWord = word.toUpperCase();
      if (KNOWN_ACRONYMS.has(upperWord)) {
        return upperWord;
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}
