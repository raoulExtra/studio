
"use client";

import { AppHeader } from "@/components/layout/app-header";
import { FileExplorer } from "@/components/file-explorer/FileExplorer";
import type { FileSystemItem, CommandDefinition, ArgumentDefinition } from "@/lib/types";
import { useState, useEffect, useCallback } from "react";
import { useForm, Controller, SubmitHandler, useFieldArray } from "react-hook-form";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { getFileSystemItems, createDirectory, removeDirectory } from "@/app/actions/file-system-actions";
import { addCommand, getCommandDefinitions, getArgumentDefinitions, createFullCommandDefinition } from "@/app/actions/command-actions";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Loader2, PlusCircle, Trash2 } from "lucide-react";

type CommandFormValues = Record<string, any>;

type DefineCommandFormValues = {
  commandName: string;
  commandDescription: string;
  arguments: Array<{
    argName: string;
    argDescription: string;
    dataType: 'string' | 'number' | 'boolean' | 'json';
    isMandatory: boolean;
    exampleValue: string;
  }>;
};

function formatFileSystemItemsToString(items: FileSystemItem[], indentLevel = 0): string {
  if (items.length === 0 && indentLevel === 0) { 
    // This case handled by caller now
  }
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
  const [isDefiningCommand, setIsDefiningCommand] = useState(false);
  
  const [commandDefinitions, setCommandDefinitions] = useState<CommandDefinition[]>([]);
  const [isLoadingCommandDefs, setIsLoadingCommandDefs] = useState(true);
  const [selectedCommandDef, setSelectedCommandDef] = useState<CommandDefinition | null>(null);
  
  const [argumentDefinitions, setArgumentDefinitions] = useState<ArgumentDefinition[]>([]);
  const [isLoadingArgDefs, setIsLoadingArgDefs] = useState(false);

  const { toast } = useToast();

  const { 
    control: processCmdControl, 
    handleSubmit: handleProcessCmdSubmit, 
    reset: resetProcessCmdForm, 
    formState: { errors: processCmdErrors } 
  } = useForm<CommandFormValues>({ defaultValues: {} });

  const { 
    control: defineCmdControl, 
    handleSubmit: handleDefineCmdSubmit, 
    reset: resetDefineCmdForm, 
    register: registerDefineCmdField,
    formState: { errors: defineCmdErrors } 
  } = useForm<DefineCommandFormValues>({
    defaultValues: {
      commandName: "",
      commandDescription: "",
      arguments: [{ argName: "", argDescription: "", dataType: "string", isMandatory: false, exampleValue: "" }],
    },
  });

  const { fields: argFields, append: appendArgument, remove: removeArgument } = useFieldArray({
    control: defineCmdControl,
    name: "arguments",
  });

  const fetchFsItems = useCallback(async (targetPath?: string) => {
    setIsLoadingFileSystem(true);
    try {
      const items = await getFileSystemItems(targetPath); 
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

  const fetchCmdDefs = useCallback(async () => {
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
  }, [toast]);

  useEffect(() => {
    fetchFsItems(); 
    fetchCmdDefs();
  }, [fetchFsItems, fetchCmdDefs]);

  useEffect(() => {
    if (selectedCommandDef) {
      async function fetchArgDefs() {
        setIsLoadingArgDefs(true);
        setArgumentDefinitions([]); 
        const defaultValues: CommandFormValues = {};
        try {
          const argDefs = await getArgumentDefinitions(selectedCommandDef.id);
          setArgumentDefinitions(argDefs);
          argDefs.forEach(arg => {
            if (arg.dataType === 'boolean') {
              defaultValues[arg.argName] = arg.example_value === 'true' ? true : false;
            } else if (arg.dataType === 'number') {
              const numVal = arg.example_value ? parseFloat(arg.example_value) : NaN;
              defaultValues[arg.argName] = isNaN(numVal) ? '' : numVal;
            } else {
              defaultValues[arg.argName] = arg.example_value || '';
            }
          });
          resetProcessCmdForm(defaultValues); 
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
      resetProcessCmdForm({}); 
    }
  }, [selectedCommandDef, resetProcessCmdForm, toast]);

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
      toast({ title: "No Command Selected", description: "Please select a command to process.", variant: "destructive" });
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
          if (argDef.is_mandatory) value = null; 
          else if (value === '' || value === null || value === undefined) value = null; 
          else value = null; 
        } else { value = numValue; }
      } else if (argDef.dataType === 'json') {
        try { value = JSON.parse(value); } 
        catch (e) {
          if(argDef.is_mandatory || (typeof value === 'string' && value.trim() !== '')) {
            toast({ title: "Invalid JSON", description: `Argument "${argDef.argName}" is not valid JSON.`, variant: "destructive" });
            formIsValid = false; setCommandOutput(`Error: Argument "${argDef.argName}" is not valid JSON.`); return; 
          } else { value = null; }
        }
      }
      processedArgumentValues[argDef.argName] = value;
    });

    if (!formIsValid) { setIsProcessingCommand(false); return; }

    try {
      const logResult = await addCommand(selectedCommandDef.name, processedArgumentValues);
      let outputMessage = `Command "${selectedCommandDef.name}" logged with ID: ${logResult.id}. Arguments: ${JSON.stringify(processedArgumentValues, null, 2)}`;
      
      if (selectedCommandDef.name === 'list_files') {
        const dirPath = processedArgumentValues.directory_path as string | undefined;
        toast({ title: "Listing Files", description: `Fetching file system structure for path: ${dirPath || '(root)'}...` });
        
        const currentFileSystemItems = await getFileSystemItems(dirPath);
        let formattedItems = "";
        if (currentFileSystemItems.length > 0) {
          formattedItems = formatFileSystemItemsToString(currentFileSystemItems);
        } else {
          // Check if the path actually exists but is just empty
          const allItemsForCheck = await getFileSystemItems(); 
          let pathSeemsValid = false;
          if (!dirPath || dirPath === '/' || dirPath.trim() === '') {
            pathSeemsValid = true; // Root always exists
          } else {
            const segments = dirPath.replace(/^\/+|\/+$/g, '').split('/');
            let tempItems = allItemsForCheck;
            let segmentFound = true; // assume found until proven otherwise for the current segment
            for (const seg of segments) {
                const found = tempItems.find(i => i.name === seg && i.type === 'folder');
                if (found) { // Segment is a folder
                    tempItems = found.children || []; // If it has children, explore them, else it's an empty folder
                    pathSeemsValid = true; // Path segment is valid
                } else { // Segment not found or not a folder
                    pathSeemsValid = false;
                    segmentFound = false;
                    break;
                }
            }
             if (segments.length > 0 && !segmentFound && !pathSeemsValid) { 
                 // Path is invalid, it doesn't exist.
             } else if (segments.length > 0 && segmentFound) {
                // Path segments were all found and were folders.
                pathSeemsValid = true; 
             }
          }

          // Message generation logic based on path validity and item count
          if (dirPath && dirPath !== '/' && dirPath.trim() !== '' && !pathSeemsValid && currentFileSystemItems.length === 0) {
             formattedItems = `Directory "${dirPath}" not found.`;
          } else { // Path is valid (could be root, or a found folder)
            formattedItems = `No items found in "${dirPath || '(root)'}".`; // This message means the directory exists but is empty.
          }
        }

        setCommandOutput(`--- File System List for "${dirPath || '(root)'}" ---\n${formattedItems}\n\n--- Log Entry ---\n${outputMessage}`);
        toast({ title: "Files Listed & Command Logged", description: `File structure for "${dirPath || '(root)'}" displayed and "${selectedCommandDef.name}" was successfully logged.` });
        await fetchFsItems(); // Refresh the main file explorer
      } else if (selectedCommandDef.name === 'md') {
        const dirPath = processedArgumentValues.path as string;
        if (!dirPath) {
          setCommandOutput(`Error: Path argument is missing for 'md' command.\n\n--- Log Entry ---\n${outputMessage}`);
          toast({ title: "MD Error", description: "Path argument is missing.", variant: "destructive" });
        } else {
          toast({ title: "Creating Directory", description: `Attempting to create directory: ${dirPath}...` });
          const mdResult = await createDirectory(dirPath);
          if (mdResult.success) {
            setCommandOutput(`${mdResult.message}\n\n--- Log Entry ---\n${outputMessage}`);
            toast({ title: "Directory Created", description: mdResult.message });
            await fetchFsItems(); // Refresh file explorer
          } else {
            setCommandOutput(`Error creating directory: ${mdResult.message}\n\n--- Log Entry ---\n${outputMessage}`);
            toast({ title: "MD Error", description: mdResult.message, variant: "destructive" });
          }
        }
      } else if (selectedCommandDef.name === 'rd') {
        const dirPath = processedArgumentValues.path as string;
        if (!dirPath) {
          setCommandOutput(`Error: Path argument is missing for 'rd' command.\n\n--- Log Entry ---\n${outputMessage}`);
          toast({ title: "RD Error", description: "Path argument is missing.", variant: "destructive" });
        } else {
          toast({ title: "Removing Directory", description: `Attempting to remove directory: ${dirPath}...` });
          const rdResult = await removeDirectory(dirPath);
          if (rdResult.success) {
            setCommandOutput(`${rdResult.message}\n\n--- Log Entry ---\n${outputMessage}`);
            toast({ title: "Directory Removed", description: rdResult.message });
            await fetchFsItems(); // Refresh file explorer
          } else {
            setCommandOutput(`Error removing directory: ${rdResult.message}\n\n--- Log Entry ---\n${outputMessage}`);
            toast({ title: "RD Error", description: rdResult.message, variant: "destructive" });
          }
        }
      } else {
        setCommandOutput(outputMessage);
        toast({ title: "Command Logged", description: `Command "${selectedCommandDef.name}" was successfully logged.` });
      }

      // Reset form with default example values
      const defaultValues: CommandFormValues = {};
      argumentDefinitions.forEach(arg => {
        if (arg.dataType === 'boolean') defaultValues[arg.argName] = arg.example_value === 'true' ? true : false;
        else if (arg.dataType === 'number') {
            const numVal = arg.example_value ? parseFloat(arg.example_value) : NaN;
            defaultValues[arg.argName] = isNaN(numVal) ? '' : numVal;
        }
        else defaultValues[arg.argName] = arg.example_value || '';
      });
      resetProcessCmdForm(defaultValues);
    } catch (error) {
      console.error("Error processing command:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      setCommandOutput(`Error processing command: ${errorMessage}`);
      toast({ title: "Command Error", description: `Could not process the command. ${errorMessage}`, variant: "destructive" });
    } finally {
      setIsProcessingCommand(false);
    }
  };

  const renderArgumentInput = (argDef: ArgumentDefinition) => {
    const commonProps = { name: argDef.argName, control: processCmdControl };
    switch (argDef.dataType) {
      case 'string':
        return <Controller {...commonProps} rules={{ required: argDef.is_mandatory ? `${argDef.argName} is required.` : false }} render={({ field }) => <Input {...field} placeholder={argDef.example_value || `Enter ${argDef.argName}`} className="mt-1" disabled={isProcessingCommand} />} />;
      case 'number':
        return <Controller {...commonProps} rules={{ required: argDef.is_mandatory ? `${argDef.argName} is required.` : false, validate: (value) => argDef.is_mandatory || value === '' || !isNaN(parseFloat(value)) || 'Must be a number or empty for optional.'}} render={({ field }) => <Input type="number" {...field} onChange={e => field.onChange(e.target.value === '' && !argDef.is_mandatory ? '' : e.target.valueAsNumber)} placeholder={argDef.example_value || `Enter ${argDef.argName}`} className="mt-1" disabled={isProcessingCommand} />} />;
      case 'boolean':
        return <Controller {...commonProps} render={({ field }) => <div className="flex items-center space-x-2 mt-2"><Checkbox id={argDef.argName} checked={field.value} onCheckedChange={field.onChange} disabled={isProcessingCommand} /><Label htmlFor={argDef.argName} className="text-sm font-normal">{argDef.arg_description || argDef.argName}{argDef.is_mandatory ? '*' : ''}</Label></div>} />;
      case 'json':
        return <Controller {...commonProps} rules={{ required: argDef.is_mandatory ? `${argDef.argName} is required.` : false, validate: (value) => { if (!value && !argDef.is_mandatory) return true; try { JSON.parse(value); return true; } catch (e) { return "Invalid JSON format."; }}}} render={({ field }) => <Textarea {...field} placeholder={argDef.example_value || `Enter JSON for ${argDef.argName}`} className="mt-1 min-h-[80px] font-mono text-sm" rows={3} disabled={isProcessingCommand} />} />;
      default: return <p className="text-destructive text-sm">Unsupported data type: {argDef.dataType}</p>;
    }
  };

  const onDefineCommandSubmit: SubmitHandler<DefineCommandFormValues> = async (data) => {
    setIsDefiningCommand(true);
    try {
      const argsToCreate = data.arguments.map(arg => ({
        argName: arg.argName,
        argDescription: arg.argDescription,
        dataType: arg.dataType,
        isMandatory: !!arg.isMandatory, 
        exampleValue: arg.exampleValue,
      }));

      await createFullCommandDefinition(data.commandName, data.commandDescription, argsToCreate);
      toast({
        title: "Command Defined!",
        description: `Command "${data.commandName}" has been successfully defined.`,
      });
      resetDefineCmdForm({
        commandName: "",
        commandDescription: "",
        arguments: [{ argName: "", argDescription: "", dataType: "string", isMandatory: false, exampleValue: "" }],
      });
      await fetchCmdDefs(); 
    } catch (error) {
      console.error("Error defining command:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error during command definition.";
      toast({
        title: "Definition Error",
        description: `Could not define the command. ${errorMessage}`,
        variant: "destructive",
      });
    } finally {
      setIsDefiningCommand(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <header className="p-4 border-b"><AppHeader /></header>
      <main className="flex-1 flex flex-col md:flex-row items-start p-4 md:p-8 space-y-6 md:space-y-0 md:space-x-6">
        <div className="w-full md:w-1/3 lg:w-1/4">
          {isLoadingFileSystem ? (
            <Card className="w-full max-w-md shadow-lg"><CardHeader><Skeleton className="h-6 w-3/4 mb-2" /><Skeleton className="h-4 w-1/2" /></CardHeader><CardContent className="h-[400px] space-y-3 pr-4"><Skeleton className="h-8 w-full" /><Skeleton className="h-8 w-full" /><Skeleton className="h-8 w-full" /><Skeleton className="h-8 w-full" /><Skeleton className="h-8 w-full" /><Skeleton className="h-8 w-full" /></CardContent></Card>
          ) : (
            <FileExplorer items={fileSystemItems} onItemSelected={handleItemSelected} title="Coordinator" description="Browse and manage your items." />
          )}
        </div>
        <div className="w-full md:w-2/3 lg:w-3/4 flex flex-col space-y-6">
          {selectedItem && selectedItem.type === 'file' ? (
            <Card className="shadow-lg"><CardHeader><CardTitle>File Content: {selectedItem.name}</CardTitle></CardHeader><CardContent><Label htmlFor="file-content-display" className="sr-only">File Content</Label><Textarea id="file-content-display" value={fileContent} readOnly className="min-h-[200px] bg-muted/50 text-sm font-mono" placeholder="Select a file to see its content." /></CardContent></Card>
          ) : (
             <Card className="shadow-lg flex items-center justify-center min-h-[calc(200px+2*theme(padding.6)+theme(spacing.[1.5]))] bg-muted/10"><CardContent className="pt-6 text-center"><p className="text-muted-foreground">{isLoadingFileSystem ? "Loading file system..." : selectedItem && selectedItem.type === 'folder' ? `Selected folder: ${selectedItem.name}` : "Select a file to view its content or a folder to see its name."}</p></CardContent></Card>
          )}

          <Separator />

          <Card className="shadow-lg">
            <CardHeader><CardTitle>Command Processor</CardTitle><CardDescription>Select a command and provide its arguments. Mandatory arguments are marked with *.</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleProcessCmdSubmit(onProcessCommandSubmit)} className="space-y-4">
                <div>
                  <Label htmlFor="command-select">Command</Label>
                  {isLoadingCommandDefs ? <Skeleton className="h-10 w-full mt-1" /> : (
                    <Select onValueChange={(value) => { const selectedDef = commandDefinitions.find(def => def.id.toString() === value); setSelectedCommandDef(selectedDef || null);}} value={selectedCommandDef ? selectedCommandDef.id.toString() : ""} disabled={isProcessingCommand || isDefiningCommand}>
                      <SelectTrigger id="command-select" className="mt-1"><SelectValue placeholder="Select a command" /></SelectTrigger>
                      <SelectContent>{commandDefinitions.map(def => <SelectItem key={def.id} value={def.id.toString()}>{def.name} - {def.description}</SelectItem>)}</SelectContent>
                    </Select>
                  )}
                </div>
                {isLoadingArgDefs && selectedCommandDef && (<div className="space-y-3 mt-4"><Skeleton className="h-8 w-1/3" /><Skeleton className="h-10 w-full" /><Skeleton className="h-8 w-1/3" /><Skeleton className="h-10 w-full" /></div>)}
                {!isLoadingArgDefs && argumentDefinitions.length > 0 && (
                  <div className="space-y-4 mt-4 border-t pt-4">
                    <h3 className="text-md font-semibold">Arguments for {selectedCommandDef?.name}:</h3>
                    {argumentDefinitions.map(argDef => (
                      <div key={argDef.id}>
                        <Label htmlFor={argDef.argName}>{argDef.arg_description || argDef.argName}{argDef.is_mandatory ? <span className="text-destructive">*</span> : ""}{argDef.example_value && <span className="text-xs text-muted-foreground ml-2">(e.g., {argDef.example_value})</span>}</Label>
                        {renderArgumentInput(argDef)}
                        {processCmdErrors[argDef.argName] && <p className="text-sm text-destructive mt-1">{processCmdErrors[argDef.argName]?.message?.toString()}</p>}
                      </div>
                    ))}
                  </div>
                )}
                 {!isLoadingArgDefs && selectedCommandDef && argumentDefinitions.length === 0 && (<p className="text-sm text-muted-foreground mt-4 border-t pt-4">This command takes no arguments.</p>)}
                <Button type="submit" className="w-full md:w-auto" disabled={isProcessingCommand || !selectedCommandDef || isLoadingArgDefs || isDefiningCommand}>{isProcessingCommand ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Process Command</Button>
              </form>
              <div><Label htmlFor="command-output">Output</Label><Textarea id="command-output" value={commandOutput} readOnly placeholder="Output will appear here..." className="mt-1 min-h-[100px] bg-muted/50 font-mono"/></div>
            </CardContent>
          </Card>

          <Separator />

          <Card className="shadow-lg">
            <CardHeader><CardTitle>Define New Command</CardTitle><CardDescription>Create a new command definition with its arguments.</CardDescription></CardHeader>
            <CardContent>
              <form onSubmit={handleDefineCmdSubmit(onDefineCommandSubmit)} className="space-y-6">
                <div>
                  <Label htmlFor="define-command-name">Command Name <span className="text-destructive">*</span></Label>
                  <Input id="define-command-name" {...registerDefineCmdField("commandName", { required: "Command name is required." })} placeholder="e.g., create_file" className="mt-1" disabled={isDefiningCommand} />
                  {defineCmdErrors.commandName && <p className="text-sm text-destructive mt-1">{defineCmdErrors.commandName.message}</p>}
                </div>
                <div>
                  <Label htmlFor="define-command-description">Command Description</Label>
                  <Textarea id="define-command-description" {...registerDefineCmdField("commandDescription")} placeholder="e.g., Creates a new file at the specified path." className="mt-1" rows={2} disabled={isDefiningCommand} />
                </div>

                <div className="space-y-4 border-t pt-4">
                  <h3 className="text-md font-semibold">Arguments:</h3>
                  {argFields.map((field, index) => (
                    <Card key={field.id} className="p-4 space-y-3 bg-muted/30 relative">
                       <Button type="button" variant="ghost" size="icon" className="absolute top-2 right-2 h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => removeArgument(index)} disabled={isDefiningCommand || argFields.length <=1}>
                          <Trash2 size={16}/>
                          <span className="sr-only">Remove Argument</span>
                        </Button>
                      <div>
                        <Label htmlFor={`arguments.${index}.argName`}>Argument Name <span className="text-destructive">*</span></Label>
                        <Input {...registerDefineCmdField(`arguments.${index}.argName`, { required: "Argument name is required." })} placeholder="e.g., file_path" className="mt-1 bg-background" disabled={isDefiningCommand} />
                        {defineCmdErrors.arguments?.[index]?.argName && <p className="text-sm text-destructive mt-1">{defineCmdErrors.arguments?.[index]?.argName?.message}</p>}
                      </div>
                      <div>
                        <Label htmlFor={`arguments.${index}.argDescription`}>Argument Description</Label>
                        <Textarea {...registerDefineCmdField(`arguments.${index}.argDescription`)} placeholder="e.g., The full path where the file should be created." className="mt-1 bg-background" rows={2} disabled={isDefiningCommand} />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor={`arguments.${index}.dataType`}>Data Type <span className="text-destructive">*</span></Label>
                          <Controller
                            name={`arguments.${index}.dataType`}
                            control={defineCmdControl}
                            defaultValue="string"
                            render={({ field }) => (
                              <Select onValueChange={field.onChange} value={field.value} disabled={isDefiningCommand}>
                                <SelectTrigger className="mt-1 bg-background"><SelectValue placeholder="Select data type" /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="string">String</SelectItem>
                                  <SelectItem value="number">Number</SelectItem>
                                  <SelectItem value="boolean">Boolean</SelectItem>
                                  <SelectItem value="json">JSON</SelectItem>
                                </SelectContent>
                              </Select>
                            )}
                          />
                        </div>
                        <div>
                          <Label htmlFor={`arguments.${index}.exampleValue`}>Example Value</Label>
                          <Input {...registerDefineCmdField(`arguments.${index}.exampleValue`)} placeholder="e.g., /data/new.txt or true" className="mt-1 bg-background" disabled={isDefiningCommand} />
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 mt-2">
                         <Controller
                            name={`arguments.${index}.isMandatory`}
                            control={defineCmdControl}
                            defaultValue={false}
                            render={({ field }) => (
                                <Checkbox id={`arguments.${index}.isMandatory`} checked={field.value} onCheckedChange={field.onChange} disabled={isDefiningCommand} />
                            )}
                          />
                        <Label htmlFor={`arguments.${index}.isMandatory`} className="text-sm font-normal">Is Mandatory?</Label>
                      </div>
                    </Card>
                  ))}
                  <Button type="button" variant="outline" onClick={() => appendArgument({ argName: "", argDescription: "", dataType: "string", isMandatory: false, exampleValue: "" })} disabled={isDefiningCommand}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Argument
                  </Button>
                </div>
                <Button type="submit" className="w-full md:w-auto" disabled={isDefiningCommand || isProcessingCommand}>
                  {isDefiningCommand ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Save Command Definition
                </Button>
              </form>
            </CardContent>
          </Card>

        </div>
      </main>
      <footer className="p-4 border-t text-center text-sm text-muted-foreground">SnippetFlow - AI Powered Code Snippets</footer>
    </div>
  );
}


    
