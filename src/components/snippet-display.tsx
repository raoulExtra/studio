import { cn } from "@/lib/utils";

interface SnippetDisplayProps {
  code: string;
  language?: string;
  className?: string;
}

export function SnippetDisplay({ code, language, className }: SnippetDisplayProps) {
  return (
    <pre
      className={cn(
        "p-4 rounded-md bg-muted text-muted-foreground overflow-x-auto text-sm border border-border",
        className
      )}
    >
      <code className={language ? `language-${language}` : ""}>{code}</code>
    </pre>
  );
}
