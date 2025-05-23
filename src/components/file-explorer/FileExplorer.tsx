
"use client";

import type { FileSystemItem } from "@/lib/types";
import { FileItem } from "./FileItem";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";

interface FileExplorerProps {
  items: FileSystemItem[];
  onItemSelected: (item: FileSystemItem) => void;
  title?: string;
  description?: string;
}

export function FileExplorer({ items, onItemSelected, title = "File Explorer", description = "Browse files and folders." }: FileExplorerProps) {
  return (
    <Card className="w-full max-w-md shadow-lg">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px] pr-4">
          {items.length > 0 ? (
            items.map((item) => (
              <FileItem key={item.id} item={item} onSelect={onItemSelected} />
            ))
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No items to display.</p>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
