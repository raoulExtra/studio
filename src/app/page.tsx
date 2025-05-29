
"use client";

import { AppHeader } from "@/components/layout/app-header";
import { FileExplorer } from "@/components/file-explorer/FileExplorer";
import type { FileSystemItem } from "@/lib/types";
import { useState, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getFileSystemItems } from "@/app/actions/file-system-actions";
import { Skeleton } from "@/components/ui/skeleton";


export default function HomePage() {
  const [selectedItem, setSelectedItem] = useState<FileSystemItem | null>(null);
  const [fileContent, setFileContent] = useState<string>("");
  const [commandInput, setCommandInput] = useState<string>("");
  const [commandOutput, setCommandOutput] = useState<string>("");
  const [fileSystemItems, setFileSystemItems] = useState<FileSystemItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      try {
        const items = await getFileSystemItems();
        setFileSystemItems(items);
      } catch (error) {
        console.error("Error fetching file system items:", error);
        // Optionally set an error state here for the user
        setFileSystemItems([]); // Set to empty array on error
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, []);


  const handleItemSelected = (item: FileSystemItem) => {
    setSelectedItem(item);
    if (item.type === "file") {
      setFileContent(item.content || "This file is empty or content is not available.");
    } else {
      setFileContent(""); // Clear content if a folder is selected
    }
  };

  const handleCommandProcess = () => {
    setCommandOutput(`Processed: ${commandInput}`);
    // Later, this could call an AI flow or other server action
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <header className="p-4 border-b">
        <AppHeader />
      </header>
      <main className="flex-1 flex flex-col md:flex-row items-start p-4 md:p-8 space-y-6 md:space-y-0 md:space-x-6">
        <div className="w-full md:w-1/3 lg:w-1/4">
          {isLoading ? (
            <Card className="w-full max-w-md shadow-lg">
              <CardHeader>
                <Skeleton className="h-6 w-3/4 mb-2" /> {/* For Title */}
                <Skeleton className="h-4 w-1/2" />      {/* For Description */}
              </CardHeader>
              <CardContent className="h-[400px] space-y-3 pr-4"> {/* Adjusted space-y and added pr-4 like FileExplorer */}
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </CardContent>
            </Card>
          ) : (
            <FileExplorer 
              items={fileSystemItems} 
              onItemSelected={handleItemSelected} 
              title="Coordinator" 
              description="Browse and manage your items." 
            />
          )}
        </div>
        <div className="w-full md:w-2/3 lg:w-3/4 flex flex-col space-y-6">
          {selectedItem && selectedItem.type === 'file' ? (
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle>File Content: {selectedItem.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <Label htmlFor="file-content-display" className="sr-only">File Content</Label>
                <Textarea
                  id="file-content-display"
                  value={fileContent}
                  readOnly
                  className="min-h-[200px] bg-muted/50 text-sm font-mono" // Added font-mono
                  placeholder="Select a file to see its content."
                />
              </CardContent>
            </Card>
          ) : (
             <Card className="shadow-lg flex items-center justify-center min-h-[calc(200px+2*theme(padding.6)+theme(spacing.[1.5]))] bg-muted/10"> {/* Matched height approx */}
                <CardContent className="pt-6 text-center"> {/* Added text-center and pt-6 */}
                    <p className="text-muted-foreground">
                        {isLoading ? "Loading file system..." : 
                         selectedItem && selectedItem.type === 'folder'
                        ? `Selected folder: ${selectedItem.name}`
                        : "Select a file to view its content or a folder to see its name."}
                    </p>
                </CardContent>
             </Card>
          )}

          <Separator />

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Command Processor</CardTitle>
              <CardDescription>Enter your command below and click process.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="command-input">Your Command</Label>
                <Textarea
                  id="command-input"
                  value={commandInput}
                  onChange={(e) => setCommandInput(e.target.value)}
                  placeholder="Type your command here..."
                  className="mt-1 min-h-[100px]"
                />
              </div>
              <Button onClick={handleCommandProcess} className="w-full md:w-auto">
                Process Command
              </Button>
              <div>
                <Label htmlFor="command-output">Output</Label>
                <Textarea
                  id="command-output"
                  value={commandOutput}
                  readOnly
                  placeholder="Output will appear here..."
                  className="mt-1 min-h-[100px] bg-muted/50"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <footer className="p-4 border-t text-center text-sm text-muted-foreground">
        SnippetFlow - AI Powered Code Snippets
      </footer>
    </div>
  );
}
