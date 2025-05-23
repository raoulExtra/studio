
"use client";

import { AppHeader } from "@/components/layout/app-header";
import { FileExplorer } from "@/components/file-explorer/FileExplorer";
import type { FileSystemItem } from "@/lib/types";
import { useState } from "react";
import { useEffect } from "react";
import { FileItem, Snippet } from '@/lib/database'; // Import models
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button"; // Assuming Button is still needed
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"; // Assuming Card components are still needed
import { Separator } from "@/components/ui/separator"; // Assuming Separator is still needed

export default function HomePage() {
  const [selectedItem, setSelectedItem] = useState<FileSystemItem | null>(null);
  const [fileContent, setFileContent] = useState<string>("");
  const [commandInput, setCommandInput] = useState<string>("");
  const [commandOutput, setCommandOutput] = useState<string>("");

  // State to hold file system data from the database
  const [fileSystemItems, setFileSystemItems] = useState<FileSystemItem[]>([]);

  // Function to fetch data from the database
  const fetchFileSystemData = async () => {
    try {
      // Fetch root items (parentId is null) and include children and associated data
      const rootItems = await FileItem.findAll({
        where: { parentId: null },
        include: [
          {
            model: FileItem,
            as: 'children',
            include: [
              {
                 model: Snippet,
              }
            ]
          },
           {
              model: Snippet,
           }
        ],
      });

      // Map Sequelize instances to FileSystemItem type (basic mapping)
      const mappedItems: FileSystemItem[] = rootItems.map(item => ({
        id: item.id.toString(), // Assuming id is number in DB, convert to string for FileSystemItem
        name: item.name,
        type: item.type as "folder" | "file", // Cast type
        children: item.children?.map((child: any) => ({ // Map children recursively
             id: child.id.toString(),
             name: child.name,
             type: child.type,
             // Add content for files with snippets
             content: child.type === 'file' && child.Snippet ? child.Snippet.content : undefined,
             children: child.children // Include nested children if your FileExplorer supports it
        })) || [], // Ensure children is an array
        // Add content for root files with snippets
        content: item.type === 'file' && item.Snippet ? item.Snippet.content : undefined,
      }));

      setFileSystemItems(mappedItems);
    } catch (error) {
      console.error("Error fetching file system data:", error);
      // Optionally set an error state or display a toast
    }
  };

  // Fetch data on component mount
  useEffect(() => {
    fetchFileSystemData();
  }, []); // Empty dependency array ensures this runs only once on mount

  const handleItemSelected = (item: FileSystemItem) => {
    setSelectedItem(item);
    if (item.type === "file") {
      // Access content based on the fetched data structure
      // If the item represents a snippet and has content from the DB
      if (item.content) {
        setFileContent(item.content);
      } else {
        // Fallback for files without content property or linked snippet
        setFileContent("This file is empty or content is not available.");
      }
    } else {
      setFileContent(""); // Clear content if a folder is selected
    }
  };

  const handleCommandProcess = () => {
    // For now, just echo the input to the output
    setCommandOutput(`Processed: ${commandInput}`);
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <header className="p-4 border-b">
        <AppHeader />
      </header>
      <main className="flex-1 flex flex-col md:flex-row items-start p-4 md:p-8 space-y-6 md:space-y-0 md:space-x-6">
        <div className="w-full md:w-1/3 lg:w-1/4">
          <FileExplorer items={mockFileSystemItems} onItemSelected={handleItemSelected} title="Coordinator" description="Browse and manage your items." />
        </div> {/* Changed from mockFileSystemItems to fileSystemItems */}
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
                  className="min-h-[200px] bg-muted/50 text-sm"
                  placeholder="Select a file to see its content."
                />
              </CardContent>
            </Card>
          ) : (
             <Card className="shadow-lg flex items-center justify-center min-h-[240px] bg-muted/10">
                <CardContent className="pt-6">
                    <p className="text-muted-foreground">
                        {selectedItem && selectedItem.type === 'folder'
                        ? `Selected folder: ${selectedItem.name}`
                        : "Select a file to view its content here."}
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
