
import { BookHeart } from 'lucide-react';

export function AppHeader() {
  return (
    <div className="flex items-center space-x-3">
      <BookHeart className="h-8 w-8 text-primary" />
      <h1 className="text-3xl font-bold text-foreground tracking-tight">My Growth Journey</h1>
    </div>
  );
}
