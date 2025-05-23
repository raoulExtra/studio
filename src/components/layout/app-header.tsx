import { AppLogo } from "@/components/icons/app-logo";

export function AppHeader() {
  return (
    <div className="flex items-center space-x-3 mb-8">
      <AppLogo className="h-8 w-8 text-primary" />
      <h1 className="text-3xl font-bold text-foreground">SnippetFlow</h1>
    </div>
  );
}
