
"use client";

import { AppHeader } from "@/components/layout/app-header";
import { FileExplorer } from "@/components/file-explorer/FileExplorer";
import type { FileSystemItem } from "@/lib/types";
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

// Mock data for the file explorer
const mockFileSystemItems: FileSystemItem[] = [
  {
    id: "1",
    name: "snippet", // Changed from "Documents"
    type: "folder",
    children: [
      {
        id: "2",
        name: "commands", // Changed from "Work"
        type: "folder",
        children: [
          { id: "3", name: "Report.docx", type: "file", content: "This is the content of Report.docx" },
          { id: "10", name: "Presentation.pptx", type: "file", content: "Content of Presentation.pptx" },
        ],
      },
      {
        id: "4",
        name: "Personal",
        type: "folder",
        children: [
            { id: "11", name: "Journal.txt", type: "file", content: "My personal thoughts." },
        ],
      },
      { id: "12", name: "Taxes.pdf", type: "file", content: "Tax document content." },
    ],
  },
  {
    id: "5",
    name: "agents", // Changed from "Pictures"
    type: "folder",
    children: [
      { id: "6", name: "Vacation.jpg", type: "file", content: "A picture from my vacation (image data would go here)." },
      { id: "7", name: "Family.png", type: "file", content: "A family portrait (image data would go here)." },
      {
        id: "13",
        name: "Empty Folder",
        type: "folder",
        children: []
      },
    ],
  },
  {
    id: "14", // New ID for the thread folder
    name: "threads", // Changed from "thread"
    type: "folder",
    children: [], // Starts as an empty folder
  },
  { id: "8", name: "README.md", type: "file", content: "# Project Readme\n\nThis is the main readme file." },
  { id: "9", name: "config.json", type: "file", content: "{ \"setting\": \"value\" }" },
];

export default function HomePage() {
  const [selectedItem, setSelectedItem] = useState<FileSystemItem | null>(null);
  const [fileContent, setFileContent] = useState<string>("");
  const [commandInput, setCommandInput] = useState<string>("");
  const [commandOutput, setCommandOutput] = useState<string>("");

  const handleItemSelected = (item: FileSystemItem) => {
    setSelectedItem(item);
    if (item.type === "file") {
      setFileContent(item.content || "This file is empty or content is not available.");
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
