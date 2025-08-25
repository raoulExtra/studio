
"use client";

import React, { useMemo } from 'react';
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, Tooltip, Line, Label } from 'recharts';
import { type LinkEn } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface LinkGraphProps {
  links: LinkEn[];
}

type Node = {
  name: string;
  x: number;
  y: number;
  isRoot?: boolean;
};

type Edge = {
  source: string;
  target: string;
};

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-background border p-2 rounded-md shadow-lg">
        <p className="font-bold text-primary">{data.name}</p>
      </div>
    );
  }
  return null;
};


export function LinkGraph({ links }: LinkGraphProps) {
  const { nodes, edges } = useMemo(() => {
    const nodeMap = new Map<string, Node>();
    const edgeSet = new Set<string>();

    const processedEdges: Edge[] = [];

    // Find root nodes (nodes that are only sources)
    const targets = new Set(links.map(l => l.target));
    const sources = new Set(links.map(l => l.src));
    const rootNames = new Set([...sources].filter(s => !targets.has(s)));

    // Initialize root nodes at the center or in a line
    let rootIndex = 0;
    rootNames.forEach(name => {
        if (!nodeMap.has(name)) {
             nodeMap.set(name, { name, x: rootIndex * 200, y: 0, isRoot: true });
             rootIndex++;
        }
    });
    
    // If no clear root, pick the first source of the first link
    if (nodeMap.size === 0 && links.length > 0) {
        const fallbackRoot = links[0].src;
        nodeMap.set(fallbackRoot, { name: fallbackRoot, x: 0, y: 0, isRoot: true });
    }

    // Iteratively place nodes
    let nodesToProcess = [...nodeMap.keys()];
    const processedNodes = new Set<string>();

    while(nodesToProcess.length > 0) {
        const currentSrcName = nodesToProcess.shift();
        if (!currentSrcName || processedNodes.has(currentSrcName)) continue;
        processedNodes.add(currentSrcName);

        const parentNode = nodeMap.get(currentSrcName);
        if (!parentNode) continue;

        const childLinks = links.filter(l => l.src === currentSrcName);

        childLinks.forEach(link => {
            const angleRad = (link.degree_direction - 90) * (Math.PI / 180);
            const x = parentNode.x + link.distance * Math.cos(angleRad);
            const y = parentNode.y + link.distance * Math.sin(angleRad);
            
            if (!nodeMap.has(link.target)) {
                 nodeMap.set(link.target, { name: link.target, x, y });
                 nodesToProcess.push(link.target);
            }
            
            const edgeKey = [link.src, link.target].sort().join('-');
            if (!edgeSet.has(edgeKey)) {
                processedEdges.push({ source: link.src, target: link.target });
                edgeSet.add(edgeKey);
            }
        });
    }

    return { nodes: Array.from(nodeMap.values()), edges: processedEdges };
  }, [links]);

  const allNodes = nodes;
  const chartLines = edges.map((edge, index) => {
    const sourceNode = allNodes.find(n => n.name === edge.source);
    const targetNode = allNodes.find(n => n.name === edge.target);
    if (!sourceNode || !targetNode) return null;

    return (
      <Line
        key={`line-${index}`}
        points={[{ x: sourceNode.x, y: sourceNode.y }, { x: targetNode.x, y: targetNode.y }]}
        stroke="hsl(var(--muted-foreground))"
        strokeWidth={1}
        dot={false}
        isAnimationActive={false}
      />
    );
  });
  
  if (nodes.length === 0) {
    return (
       <Card>
            <CardHeader>
                <CardTitle>Knowledge Graph</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="flex items-center justify-center h-96 text-muted-foreground">
                    <p>Not enough data to display a graph. Add more links.</p>
                </div>
            </CardContent>
        </Card>
    )
  }

  return (
     <Card>
        <CardHeader>
            <CardTitle>Knowledge Graph</CardTitle>
        </CardHeader>
        <CardContent>
            <div style={{ width: '100%', height: 600 }}>
                <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                        <XAxis type="number" dataKey="x" name="x" hide />
                        <YAxis type="number" dataKey="y" name="y" hide />
                        <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: '3 3' }} />
                        
                        {chartLines}

                        <Scatter name="Nodes" data={allNodes} fill="hsl(var(--primary))">
                             {allNodes.map((node, index) => (
                                <Label
                                    key={`label-${index}`}
                                    value={node.name}
                                    position="top"
                                    offset={10}
                                    style={{
                                        fill: 'hsl(var(--foreground))',
                                        fontSize: 12,
                                    }}
                                    content={({ x, y, value, ...rest }) => (
                                        <text x={node.x} y={node.y - 10} {...rest} textAnchor="middle">
                                        {value}
                                        </text>
                                    )}
                                />
                            ))}
                        </Scatter>

                    </ScatterChart>
                </ResponsiveContainer>
            </div>
        </CardContent>
     </Card>
  );
}

