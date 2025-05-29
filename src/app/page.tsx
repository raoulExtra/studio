
"use client";

import { AppHeader } from "@/components/layout/app-header";
import { FileExplorer } from "@/components/file-explorer/FileExplorer";
import type { FileSystemItem } from "@/lib/types";
import { useState, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input"; // Added Input
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getFileSystemItems } from "@/app/actions/file-system-actions";
import { addCommand } from "@/app/actions/command-actions";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";


export default function HomePage() {
  const [selectedItem, setSelectedItem] = useState<FileSystemItem | null>(null);
  const [fileContent, setFileContent] = useState<string>("");
  
  const [commandNameInput, setCommandNameInput] = useState<string>(""); // New state for command name
  const [commandArgsInput, setCommandArgsInput] = useState<string>(""); // New state for JSON args
  const [commandOutput, setCommandOutput] = useState<string>("");
  
  const [fileSystemItems, setFileSystemItems] = useState<FileSystemItem[]>([]);
  const [isLoadingFileSystem, setIsLoadingFileSystem] = useState(true);
  const [isProcessingCommand, setIsProcessingCommand] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    async function fetchData() {
      setIsLoadingFileSystem(true);
      try {
        const items = await getFileSystemItems();
        setFileSystemItems(items);
      } catch (error) {
        console.error("Error fetching file system items:", error);
        toast({
          title: "Error",
          description: "Could not load file system items.",
          variant: "destructive",
        });
        setFileSystemItems([]); 
      } finally {
        setIsLoadingFileSystem(false);
      }
    }
    fetchData();
  }, [toast]);


  const handleItemSelected = (item: FileSystemItem) => {
    setSelectedItem(item);
    if (item.type === "file") {
      setFileContent(item.content || "This file is empty or content is not available.");
    } else {
      setFileContent(""); 
    }
  };

  const handleCommandProcess = async () => {
    if (!commandNameInput.trim()) {
      setCommandOutput("Please enter a command name.");
      toast({
        title: "Input Missing",
        description: "Command name is required.",
        variant: "destructive",
      });
      return;
    }

    let parsedArgs: Record<string, any> = {};
    if (commandArgsInput.trim()) {
      try {
        parsedArgs = JSON.parse(commandArgsInput);
        if (typeof parsedArgs !== 'object' || parsedArgs === null || Array.isArray(parsedArgs)) {
          throw new Error("Arguments must be a JSON object.");
        }
      } catch (error) {
        setCommandOutput(`Error parsing arguments JSON: ${error instanceof Error ? error.message : "Invalid JSON format"}`);
        toast({
          title: "Invalid Arguments",
          description: "Argument values must be a valid JSON object.",
          variant: "destructive",
        });
        return;
      }
    }

    setIsProcessingCommand(true);
    setCommandOutput("Processing command...");

    try {
      const result = await addCommand(commandNameInput, parsedArgs);
      setCommandOutput(`Command "${commandNameInput}" stored with ID: ${result.id}. Arguments: ${JSON.stringify(parsedArgs)}`);
      // Clear inputs after successful processing
      setCommandNameInput(""); 
      setCommandArgsInput("");
      toast({
        title: "Command Stored",
        description: `Command "${commandNameInput}" was successfully stored.`,
      });
    } catch (error) {
      console.error("Error processing command:", error);
      setCommandOutput(`Error storing command: ${error instanceof Error ? error.message : "Unknown error"}`);
      toast({
        title: "Command Error",
        description: `Could not store the command. ${error instanceof Error ? error.message : ""}`,
        variant: "destructive",
      });
    } finally {
      setIsProcessingCommand(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <header className="p-4 border-b">
        <AppHeader />
      </header>
      <main className="flex-1 flex flex-col md:flex-row items-start p-4 md:p-8 space-y-6 md:space-y-0 md:space-x-6">
        <div className="w-full md:w-1/3 lg:w-1/4">
          {isLoadingFileSystem ? (
            <Card className="w-full max-w-md shadow-lg">
              <CardHeader>
                <Skeleton className="h-6 w-3/4 mb-2" /> 
                <Skeleton className="h-4 w-1/2" />      
              </CardHeader>
              <CardContent className="h-[400px] space-y-3 pr-4"> 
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
                  className="min-h-[200px] bg-muted/50 text-sm font-mono"
                  placeholder="Select a file to see its content."
                />
              </CardContent>
            </Card>
          ) : (
             <Card className="shadow-lg flex items-center justify-center min-h-[calc(200px+2*theme(padding.6)+theme(spacing.[1.5]))] bg-muted/10">
                <CardContent className="pt-6 text-center"> 
                    <p className="text-muted-foreground">
                        {isLoadingFileSystem ? "Loading file system..." : 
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
              <CardDescription>Enter command name and arguments (as JSON object). It will be stored.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="command-name-input">Command Name</Label>
                <Input
                  id="command-name-input"
                  value={commandNameInput}
                  onChange={(e) => setCommandNameInput(e.target.value)}
                  placeholder="e.g., run_script"
                  className="mt-1"
                  disabled={isProcessingCommand}
                />
              </div>
              <div>
                <Label htmlFor="command-args-input">Argument Values (JSON format)</Label>
                <Textarea
                  id="command-args-input"
                  value={commandArgsInput}
                  onChange={(e) => setCommandArgsInput(e.target.value)}
                  placeholder={'e.g., {"script_path": "/path/to/script.js", "debug_mode": true}'}
                  className="mt-1 min-h-[100px] font-mono text-sm"
                  disabled={isProcessingCommand}
                />
              </div>
              <Button onClick={handleCommandProcess} className="w-full md:w-auto" disabled={isProcessingCommand}>
                {isProcessingCommand ? "Processing..." : "Process Command"}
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
