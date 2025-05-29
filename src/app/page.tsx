
"use client";

import { AppHeader } from "@/components/layout/app-header";
import { FileExplorer } from "@/components/file-explorer/FileExplorer";
import type { FileSystemItem, CommandDefinition, ArgumentDefinition } from "@/lib/types";
import { useState, useEffect, useCallback } from "react";
import { useForm, Controller, SubmitHandler } from "react-hook-form";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { getFileSystemItems } from "@/app/actions/file-system-actions";
import { addCommand, getCommandDefinitions, getArgumentDefinitions } from "@/app/actions/command-actions";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

type CommandFormValues = Record<string, any>;

function formatFileSystemItemsToString(items: FileSystemItem[], indentLevel = 0): string {
  let output = "";
  const indentation = "  ".repeat(indentLevel);
  for (const item of items) {
    output += `${indentation}${item.type === 'folder' ? '[D]' : '[F]'} ${item.name}\n`;
    if (item.type === 'folder' && item.children && item.children.length > 0) {
      output += formatFileSystemItemsToString(item.children, indentLevel + 1);
    }
  }
  return output;
}

export default function HomePage() {
  const [selectedItem, setSelectedItem] = useState<FileSystemItem | null>(null);
  const [fileContent, setFileContent] = useState<string>("");
  
  const [commandOutput, setCommandOutput] = useState<string>("");
  
  const [fileSystemItems, setFileSystemItems] = useState<FileSystemItem[]>([]);
  const [isLoadingFileSystem, setIsLoadingFileSystem] = useState(true);
  const [isProcessingCommand, setIsProcessingCommand] = useState(false);
  
  const [commandDefinitions, setCommandDefinitions] = useState<CommandDefinition[]>([]);
  const [isLoadingCommandDefs, setIsLoadingCommandDefs] = useState(true);
  const [selectedCommandDef, setSelectedCommandDef] = useState<CommandDefinition | null>(null);
  
  const [argumentDefinitions, setArgumentDefinitions] = useState<ArgumentDefinition[]>([]);
  const [isLoadingArgDefs, setIsLoadingArgDefs] = useState(false);

  const { toast } = useToast();
  const { control, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<CommandFormValues>({
    defaultValues: {},
  });

  const fetchFsItems = useCallback(async () => {
    setIsLoadingFileSystem(true);
    try {
      const items = await getFileSystemItems();
      setFileSystemItems(items);
    } catch (error) {
      console.error("Error fetching file system items:", error);
      toast({
        title: "Error Loading Files",
        description: "Could not load file system items.",
        variant: "destructive",
      });
      setFileSystemItems([]); 
    } finally {
      setIsLoadingFileSystem(false);
    }
  }, [toast]);


  // Fetch file system items
  useEffect(() => {
    fetchFsItems();
  }, [fetchFsItems]);

  // Fetch command definitions
  useEffect(() => {
    async function fetchCmdDefs() {
      setIsLoadingCommandDefs(true);
      try {
        const defs = await getCommandDefinitions();
        setCommandDefinitions(defs);
      } catch (error) {
        console.error("Error fetching command definitions:", error);
        toast({
          title: "Error Loading Commands",
          description: "Could not load command definitions.",
          variant: "destructive",
        });
      } finally {
        setIsLoadingCommandDefs(false);
      }
    }
    fetchCmdDefs();
  }, [toast]);

  // Fetch argument definitions when a command definition is selected
  useEffect(() => {
    if (selectedCommandDef) {
      async function fetchArgDefs() {
        setIsLoadingArgDefs(true);
        setArgumentDefinitions([]); // Clear previous args
        const defaultValues: CommandFormValues = {};
        try {
          const argDefs = await getArgumentDefinitions(selectedCommandDef.id);
          setArgumentDefinitions(argDefs);
          argDefs.forEach(arg => {
            if (arg.dataType === 'boolean') {
              defaultValues[arg.argName] = arg.example_value === 'true' ? true : false; // Default booleans based on example or false
            } else if (arg.dataType === 'number') {
              defaultValues[arg.argName] = arg.example_value ? parseFloat(arg.example_value) : ''; // allow empty for optional numbers
            } else {
              defaultValues[arg.argName] = arg.example_value || '';
            }
          });
          reset(defaultValues); 
        } catch (error) {
          console.error(`Error fetching argument definitions for ${selectedCommandDef.name}:`, error);
          toast({
            title: "Error Loading Arguments",
            description: `Could not load arguments for ${selectedCommandDef.name}.`,
            variant: "destructive",
          });
        } finally {
          setIsLoadingArgDefs(false);
        }
      }
      fetchArgDefs();
    } else {
      setArgumentDefinitions([]);
      reset({}); 
    }
  }, [selectedCommandDef, reset, toast]);


  const handleItemSelected = (item: FileSystemItem) => {
    setSelectedItem(item);
    if (item.type === "file") {
      setFileContent(item.content || "This file is empty or content is not available.");
    } else {
      setFileContent(""); 
    }
  };

  const onProcessCommandSubmit: SubmitHandler<CommandFormValues> = async (data) => {
    if (!selectedCommandDef) {
      toast({
        title: "No Command Selected",
        description: "Please select a command to process.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessingCommand(true);
    setCommandOutput("Processing command...");

    const processedArgumentValues: Record<string, any> = {};
    let formIsValid = true;
    argumentDefinitions.forEach(argDef => {
      let value = data[argDef.argName];
      if (argDef.dataType === 'number') {
        const numValue = parseFloat(value);
        if (isNaN(numValue)) {
          if (argDef.is_mandatory) {
             // This case should be caught by react-hook-form validation if rules are set
             value = null; // Or handle error, prevent submission
          } else if (value === '' || value === null || value === undefined) {
             value = null; // Store as null if optional and empty
          } else {
             // Invalid number for optional field
             value = null; // Or some other default/error indicator
          }
        } else {
            value = numValue;
        }
      } else if (argDef.dataType === 'json') {
        try {
          value = JSON.parse(value);
        } catch (e) {
          if(argDef.is_mandatory || value.trim() !== '') {
            toast({
              title: "Invalid JSON",
              description: `Argument "${argDef.argName}" is not valid JSON.`,
              variant: "destructive",
            });
            formIsValid = false;
            setCommandOutput(`Error: Argument "${argDef.argName}" is not valid JSON.`);
            return; 
          } else {
            value = null; // Optional and empty JSON is fine as null
          }
        }
      }
      processedArgumentValues[argDef.argName] = value;
    });

    if (!formIsValid) {
        setIsProcessingCommand(false);
        return;
    }

    try {
      // Log the command first
      const logResult = await addCommand(selectedCommandDef.name, processedArgumentValues);
      let outputMessage = `Command "${selectedCommandDef.name}" logged with ID: ${logResult.id}. Arguments: ${JSON.stringify(processedArgumentValues, null, 2)}`;
      
      // Specific execution logic for 'list_files'
      if (selectedCommandDef.name === 'list_files') {
        toast({
          title: "Listing Files",
          description: "Fetching file system structure...",
        });
        const currentFileSystemItems = await getFileSystemItems(); // Fetch fresh data
        const formattedItems = formatFileSystemItemsToString(currentFileSystemItems);
        setCommandOutput(`--- File System List ---\n${formattedItems}\n\n--- Log Entry ---\n${outputMessage}`);
        toast({
          title: "Files Listed & Command Logged",
          description: `File structure displayed and "${selectedCommandDef.name}" was successfully logged.`,
        });
        await fetchFsItems(); // Refresh file explorer in case underlying data changed by other means
      } else {
        // For other commands, just show the log message
        setCommandOutput(outputMessage);
        toast({
          title: "Command Logged",
          description: `Command "${selectedCommandDef.name}" was successfully logged.`,
        });
      }

      // Reset form to default values for the selected command
        const defaultValues: CommandFormValues = {};
        argumentDefinitions.forEach(arg => {
            if (arg.dataType === 'boolean') defaultValues[arg.argName] = arg.example_value === 'true' ? true : false;
            else if (arg.dataType === 'number') defaultValues[arg.argName] = arg.example_value ? parseFloat(arg.example_value) : '';
            else defaultValues[arg.argName] = arg.example_value || '';
        });
        reset(defaultValues);

    } catch (error) {
      console.error("Error processing command:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      setCommandOutput(`Error processing command: ${errorMessage}`);
      toast({
        title: "Command Error",
        description: `Could not process the command. ${errorMessage}`,
        variant: "destructive",
      });
    } finally {
      setIsProcessingCommand(false);
    }
  };

  const renderArgumentInput = (argDef: ArgumentDefinition) => {
    const commonProps = {
      name: argDef.argName,
      control: control,
    };
    const label = `${argDef.argName}${argDef.is_mandatory ? '*' : ''} (${argDef.dataType})`;

    switch (argDef.dataType) {
      case 'string':
        return (
          <Controller
            {...commonProps}
            rules={{ required: argDef.is_mandatory ? `${argDef.argName} is required.` : false }}
            render={({ field }) => (
              <Input {...field} placeholder={argDef.example_value || `Enter ${argDef.argName}`} className="mt-1" disabled={isProcessingCommand} />
            )}
          />
        );
      case 'number':
        return (
          <Controller
            {...commonProps}
            rules={{ 
              required: argDef.is_mandatory ? `${argDef.argName} is required.` : false,
              validate: (value) => argDef.is_mandatory || value === '' || !isNaN(parseFloat(value)) || 'Must be a number or empty for optional.'
            }}
            render={({ field }) => (
              <Input type="number" {...field} onChange={e => field.onChange(e.target.value === '' && !argDef.is_mandatory ? '' : e.target.valueAsNumber)} placeholder={argDef.example_value || `Enter ${argDef.argName}`} className="mt-1" disabled={isProcessingCommand} />
            )}
          />
        );
      case 'boolean':
        return (
          <Controller
            {...commonProps}
            render={({ field }) => (
              <div className="flex items-center space-x-2 mt-2">
                <Checkbox
                  id={argDef.argName}
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={isProcessingCommand}
                />
                <Label htmlFor={argDef.argName} className="text-sm font-normal">
                  {argDef.arg_description || argDef.argName}
                  {argDef.is_mandatory ? '*' : ''}
                </Label>
              </div>
            )}
          />
        );
      case 'json':
        return (
          <Controller
            {...commonProps}
            rules={{ 
                required: argDef.is_mandatory ? `${argDef.argName} is required.` : false,
                validate: (value) => {
                    if (!value && !argDef.is_mandatory) return true; // Allow empty for optional
                    try {
                        JSON.parse(value);
                        return true;
                    } catch (e) {
                        return "Invalid JSON format.";
                    }
                }
            }}
            render={({ field }) => (
              <Textarea
                {...field}
                placeholder={argDef.example_value || `Enter JSON for ${argDef.argName}`}
                className="mt-1 min-h-[80px] font-mono text-sm"
                rows={3}
                disabled={isProcessingCommand}
              />
            )}
          />
        );
      default:
        return <p className="text-destructive text-sm">Unsupported data type: {argDef.dataType}</p>;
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
              <CardDescription>Select a command and provide its arguments. Mandatory arguments are marked with *.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleSubmit(onProcessCommandSubmit)} className="space-y-4">
                <div>
                  <Label htmlFor="command-select">Command</Label>
                  {isLoadingCommandDefs ? (
                    <Skeleton className="h-10 w-full mt-1" />
                  ) : (
                    <Select
                      onValueChange={(value) => {
                        const selectedDef = commandDefinitions.find(def => def.id.toString() === value);
                        setSelectedCommandDef(selectedDef || null);
                      }}
                      value={selectedCommandDef ? selectedCommandDef.id.toString() : ""}
                      disabled={isProcessingCommand}
                    >
                      <SelectTrigger id="command-select" className="mt-1">
                        <SelectValue placeholder="Select a command" />
                      </SelectTrigger>
                      <SelectContent>
                        {commandDefinitions.map(def => (
                          <SelectItem key={def.id} value={def.id.toString()}>
                            {def.name} - {def.description}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                {isLoadingArgDefs && selectedCommandDef && (
                  <div className="space-y-3 mt-4">
                    <Skeleton className="h-8 w-1/3" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-8 w-1/3" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                )}

                {!isLoadingArgDefs && argumentDefinitions.length > 0 && (
                  <div className="space-y-4 mt-4 border-t pt-4">
                    <h3 className="text-md font-semibold">Arguments for {selectedCommandDef?.name}:</h3>
                    {argumentDefinitions.map(argDef => (
                      <div key={argDef.id}>
                        <Label htmlFor={argDef.argName}>
                          {argDef.arg_description || argDef.argName}
                          {argDef.is_mandatory ? <span className="text-destructive">*</span> : ""}
                          {argDef.example_value && <span className="text-xs text-muted-foreground ml-2">(e.g., {argDef.example_value})</span>}
                        </Label>
                        {renderArgumentInput(argDef)}
                        {errors[argDef.argName] && <p className="text-sm text-destructive mt-1">{errors[argDef.argName]?.message?.toString()}</p>}
                      </div>
                    ))}
                  </div>
                )}
                 {!isLoadingArgDefs && selectedCommandDef && argumentDefinitions.length === 0 && (
                    <p className="text-sm text-muted-foreground mt-4 border-t pt-4">This command takes no arguments.</p>
                )}


                <Button type="submit" className="w-full md:w-auto" disabled={isProcessingCommand || !selectedCommandDef || isLoadingArgDefs}>
                  {isProcessingCommand ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Process Command
                </Button>
              </form>
              <div>
                <Label htmlFor="command-output">Output</Label>
                <Textarea
                  id="command-output"
                  value={commandOutput}
                  readOnly
                  placeholder="Output will appear here..."
                  className="mt-1 min-h-[100px] bg-muted/50 font-mono"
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

