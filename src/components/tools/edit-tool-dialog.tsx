
"use client";

import { useEffect, useState, useCallback } from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Plus, Trash2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ToolDefinition } from '@/lib/types';
import { toolDefinitionSchema, type ToolDefinitionFormValues } from '@/lib/types';
import { addToolDefinition, updateToolDefinition, getJavaCode } from '@/app/actions/tool-actions';


interface EditToolDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tool: ToolDefinition | null; // null for 'Add' mode
}


const getDefaultJavaCode = (className: string) => {
    const [pkg, simpleName] = className.split('.');
    if (!pkg || !simpleName) return `// Invalid class name format. Expected 'package.ClassName'`;

    return `
package ${pkg};

import functions.Executable;

public class ${simpleName} implements Executable {
    /**
     * TODO: Add a description of what this function does.
     *
     * @param args An array of string arguments passed from the caller.
     * @return A string representing the output of the tool.
     */
    @Override
    public String execute(String[] args) {
        // TODO: Implement your logic here.
        // Example: check args, perform calculations, and return a result.
        if (args == null || args.length == 0) {
            return "Error: No arguments provided.";
        }

        return "Not implemented yet.";
    }
}
`.trim();
};


export function EditToolDialog({ isOpen, onClose, onSuccess, tool }: EditToolDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFetchingCode, setIsFetchingCode] = useState(false);
  const { toast } = useToast();

  const { register, handleSubmit, control, reset, formState: { errors }, watch, setValue } = useForm<ToolDefinitionFormValues>({
    resolver: zodResolver(toolDefinitionSchema),
    defaultValues: {
      name: '',
      description: '',
      parameters: [],
      javaCode: '',
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "parameters",
  });
  
  const toolName = watch('name');

  useEffect(() => {
    const fetchCodeAndResetForm = async () => {
      if (tool) {
          setIsFetchingCode(true);
          try {
              const { code } = await getJavaCode(tool.className);
              reset({
                  id: tool.id,
                  name: tool.name,
                  description: tool.description,
                  parameters: tool.parameters,
                  javaCode: code,
              });
          } catch(e) {
              toast({ title: 'Error', description: 'Failed to fetch existing Java code.', variant: 'destructive'});
              reset({ ...tool, javaCode: '// Could not load code' });
          } finally {
              setIsFetchingCode(false);
          }
      } else {
        // For a new tool, derive class name from initial name if any, or provide placeholder
        const initialName = 'new_package.NewTool';
        reset({
          name: '',
          description: '',
          parameters: [],
          javaCode: getDefaultJavaCode(initialName),
        });
      }
    };

    if (isOpen) {
       fetchCodeAndResetForm();
    }
  }, [tool, isOpen, reset, toast]);


  // Effect to update Java code template when tool name changes for a new tool
  useEffect(() => {
    if (!tool && toolName && toolName.match(/^[a-z0-9_]+\.[a-z0-9_]+$/i)) {
        const [pkg, funcName] = toolName.split('.');
        if (pkg && funcName) {
            const simpleClassName = funcName.charAt(0).toUpperCase() + funcName.slice(1);
            const fullClassName = `${pkg}.${simpleClassName}`;
            setValue('javaCode', getDefaultJavaCode(fullClassName));
        }
    }
  }, [tool, toolName, setValue]);


  const onSubmit = async (data: ToolDefinitionFormValues) => {
    setIsSubmitting(true);
    try {
      if (tool) { // Update mode
        await updateToolDefinition({ id: tool.id, ...data } as ToolDefinition & { javaCode: string });
        toast({ title: "Tool Updated!", description: "Your changes have been saved." });
      } else { // Add mode
        await addToolDefinition(data);
        toast({ title: "Tool Added!", description: "The new tool has been created." });
      }
      onSuccess();
    } catch (error) {
      const message = error instanceof Error ? error.message : "An unknown error occurred.";
      console.error("Failed to save tool:", error);
      toast({ title: "Save Failed", description: message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{tool ? 'Edit AI Tool' : 'Add a New AI Tool'}</DialogTitle>
          <DialogDescription>
            Define the tool's signature and provide the Java code for its execution.
          </DialogDescription>
        </DialogHeader>

        {isFetchingCode ? (
            <div className="flex-grow flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-6 overflow-hidden">
          {/* Left Panel: Settings */}
          <div className="flex flex-col gap-4 overflow-y-auto pr-2">
            <div>
              <Label htmlFor="name">Tool Name</Label>
              <Input id="name" {...register("name")} placeholder="package.function_name" className="mt-1 font-mono text-sm" />
              {errors.name && <p className="mt-1 text-sm text-destructive">{errors.name.message}</p>}
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" {...register("description")} placeholder="Describe what this tool does." className="mt-1" />
              {errors.description && <p className="mt-1 text-sm text-destructive">{errors.description.message}</p>}
            </div>
            
            <div>
              <Label>Parameters</Label>
              <div className="mt-1 space-y-3 rounded-md border p-4">
                {fields.map((field, index) => (
                  <div key={field.id} className="grid grid-cols-12 gap-2 items-start">
                    <Input {...register(`parameters.${index}.name`)} placeholder="Name" className="col-span-4" />
                    <div className="col-span-3">
                      <Controller
                        control={control}
                        name={`parameters.${index}.type`}
                        render={({ field }) => (
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <SelectTrigger><SelectValue/></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="string">String</SelectItem>
                              <SelectItem value="number">Number</SelectItem>
                              <SelectItem value="boolean">Boolean</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>
                    <Input {...register(`parameters.${index}.description`)} placeholder="Description (optional)" className="col-span-4" />
                    <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} className="col-span-1 text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                 {errors.parameters && <p className="mt-1 text-sm text-destructive">{errors.parameters.root?.message}</p>}
                <Button type="button" variant="outline" size="sm" onClick={() => append({ name: '', type: 'string', description: ''})}>
                  <Plus className="mr-2 h-4 w-4" /> Add Parameter
                </Button>
              </div>
            </div>
          </div>

          {/* Right Panel: Code Editor */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="javaCode">Java Implementation</Label>
            <Textarea 
              id="javaCode" 
              {...register("javaCode")} 
              placeholder="Enter your Java code here..."
              className="flex-grow font-mono text-xs resize-none"
            />
            {errors.javaCode && <p className="mt-1 text-sm text-destructive">{errors.javaCode.message}</p>}
          </div>
        </form>
        )}

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">Cancel</Button>
          </DialogClose>
          <Button type="submit" disabled={isSubmitting || isFetchingCode} onClick={handleSubmit(onSubmit)}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
