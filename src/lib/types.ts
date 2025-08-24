
export type JourneyCategory = 'Work' | 'Health' | 'Learning' | 'Personal' | 'Relationships' | 'Finance';
export type JourneyMood = 'Happy' | 'Content' | 'Neutral' | 'Challenged' | 'Sad';

export interface JourneyEntry {
  id: number;
  title: string;
  content: string;
  category: JourneyCategory;
  mood: JourneyMood;
  entryDate: string; // ISO date string
  createdAt: string; // ISO date string
}

export interface Goal {
    id: number;
    category: JourneyCategory;
    description: string;
    displayOrder: number;
}
