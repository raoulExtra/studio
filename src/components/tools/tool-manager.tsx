
"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, Trash2, Pencil, Bot, CheckCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import type { ToolDefinition } from "@/lib/types";
import { getToolDefinitions, deleteToolDefinition } from "@/app/actions/tool-actions";
import { EditToolDialog } from "./edit-tool-dialog";

export function ToolManager() {
  const [tools, setTools] = useState<ToolDefinition[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTool, setEditingTool] = useState<ToolDefinition | null>(null);

  const { toast } = useToast();

  const fetchTools = useCallback(async () => {
    setIsLoading(true);
    try {
      const fetchedTools = await getToolDefinitions();
      setTools(fetchedTools);
    } catch (error) {
      console.error("Failed to fetch tools:", error);
      toast({ title: "Error", description: "Could not load tools.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchTools();
  }, [fetchTools]);

  const handleAddClick = () => {
    setEditingTool(null);
    setIsDialogOpen(true);
  };

  const handleEditClick = (tool: ToolDefinition) => {
    setEditingTool(tool);
    setIsDialogOpen(true);
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setEditingTool(null);
  };
  
  const handleSuccess = () => {
    handleDialogClose();
    fetchTools(); // Refresh the list
  }

  const handleDelete = async (id: number) => {
    try {
      await deleteToolDefinition(id);
      toast({ title: "Tool Deleted", action: <CheckCircle className="h-5 w-5 text-green-500" /> });
      fetchTools();
    } catch (error) {
      console.error("Failed to delete tool:", error);
      toast({ title: "Error", description: "Could not delete tool.", variant: "destructive" });
    }
  };


  return (
    <>
    <Card className="shadow-md">
      <AccordionTrigger className="p-6 hover:no-underline w-full">
        <CardTitle className="text-2xl font-semibold text-primary flex items-center">
          <Bot className="mr-3 h-6 w-6" /> AI Tool Management
        </CardTitle>
      </AccordionTrigger>
      <AccordionContent className="px-6">
        <div className="flex justify-between items-center mb-6 -mt-4">
            <CardDescription>
              Define and manage the custom Java tools available to the AI.
            </CardDescription>
            <Button onClick={handleAddClick} size="sm">
              <Plus className="mr-2 h-4 w-4" /> Add Tool
            </Button>
        </div>

        <div className="border rounded-lg">
            {isLoading ? (
                <div className="p-4 space-y-2">
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-full" />
                </div>
            ) : (
                <Table>
                <TableHeader>
                    <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {tools.length > 0 ? (
                    tools.map((tool) => (
                        <TableRow key={tool.id}>
                        <TableCell className="font-mono text-xs">{tool.name}</TableCell>
                        <TableCell className="text-sm">{tool.description}</TableCell>
                        <TableCell className="text-right">
                           <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEditClick(tool)}>
                                <Pencil className="h-4 w-4" />
                            </Button>
                             <AlertDialog>
                                <AlertDialogTrigger asChild>
                                   <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                    This will permanently delete the tool definition and its associated Java file. This action cannot be undone.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDelete(tool.id)}>Delete</AlertDialogAction>
                                </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </TableCell>
                        </TableRow>
                    ))
                    ) : (
                    <TableRow>
                        <TableCell colSpan={3} className="text-center h-24">
                        No tools defined yet.
                        </TableCell>
                    </TableRow>
                    )}
                </TableBody>
                </Table>
            )}
            </div>
      </AccordionContent>
    </Card>

    <EditToolDialog
        isOpen={isDialogOpen}
        onClose={handleDialogClose}
        onSuccess={handleSuccess}
        tool={editingTool}
     />
    </>
  );
}
