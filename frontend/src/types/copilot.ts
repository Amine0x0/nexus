export type PartitionInfo = {
  title: string;
  type: 'minority' | 'majority';
  nodes: string[];
  description: string;
};

export type CopilotResponse = {
  id: string;
  sender: 'user' | 'assistant';
  content: string;
  timestamp: string;
  latencyMs?: number;
  statusLabel?: string;
  partitions?: PartitionInfo[];
  tokenUsage?: {
    used: number;
    total: number;
  };
  
};