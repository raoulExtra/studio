
"use client";

import type { FileSystemItem } from "@/lib/types";
import { useState } from "react";
import { Folder, File as FileIcon, ChevronRight, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface FileItemProps {
  item: FileSystemItem;
  onSelect: (item: FileSystemItem) => void;
  level?: number;
}

export function FileItem({ item, onSelect, level = 0 }: FileItemProps) {
  const [isOpen, setIsOpen] = useState(false);

  const isFolder = item.type === "folder";
  const hasChildren = !!item.children && item.children.length > 0;

  const handleToggle = () => {
    if (isFolder) {
      setIsOpen(!isOpen);
      if (!hasChildren) { // If it's an empty folder, still treat as selected
        onSelect(item);
      }
    } else {
      onSelect(item);
    }
  };

  const handleItemClick = () => {
    if (isFolder && hasChildren) {
        // Only toggle if it's a folder with children, selection happens via onSelect prop
    } else {
        onSelect(item); // Select files or empty folders directly
    }
  }

  return (
    <div>
      <div
        className={cn(
          "flex items-center p-2 rounded-md hover:bg-accent cursor-pointer",
          "transition-colors duration-150 ease-in-out"
        )}
        style={{ paddingLeft: `${level * 1.5 + 0.5}rem` }}
        onClick={handleItemClick}
        onDoubleClick={isFolder && hasChildren ? handleToggle : undefined}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { isFolder && hasChildren ? handleToggle() : handleItemClick(); }}}
        aria-expanded={isFolder && hasChildren ? isOpen : undefined}
        aria-label={item.name}
      >
        {isFolder && hasChildren && (
          <button
            onClick={(e) => { e.stopPropagation(); handleToggle(); }}
            className="mr-2 p-0.5 rounded hover:bg-muted-foreground/20"
            aria-label={isOpen ? `Collapse ${item.name}` : `Expand ${item.name}`}
          >
            {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </button>
        )}
        {!isFolder && <div className="w-6 mr-2"></div>} {/* Placeholder for alignment */}
        {isFolder && !hasChildren && <div className="w-6 mr-2"></div>} {/* Placeholder for alignment of empty folders */}
        
        {isFolder ? <Folder size={18} className="mr-2 text-primary" /> : <FileIcon size={18} className="mr-2 text-muted-foreground" />}
        <span className="text-sm select-none">{item.name}</span>
      </div>
      {isFolder && hasChildren && isOpen && (
        <div className="mt-1">
          {item.children?.map((child) => (
            <FileItem key={child.id} item={child} onSelect={onSelect} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
