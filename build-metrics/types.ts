export interface ByteStats {
  bytes: number;
  gzipBytes: number;
}

export interface LazyChunkStats extends ByteStats {
  name: string;
}

export interface JsPartStat {
  label: string;
  bytes: number;
  gzipBytes?: number;
  sharePct: number;
}

export interface ChunkGraphNode {
  chunk: string;
  loads?: string[];
  shares?: string[];
}

export interface PartTiming {
  durationMs: number;
  payloadBytes?: number;
}

export interface AppMetricEntry {
  tag?: string;
  timestamp: string;
  machine: string;
  durationMs: number;
  distTotalBytes: number;
  mainJs?: ByteStats;
  mainCss?: ByteStats;
  lazyChunks?: LazyChunkStats[];
  mainJsParts?: JsPartStat[];
  chunkGraph?: ChunkGraphNode[];
}

export interface StorybookMetricEntry {
  tag?: string;
  timestamp: string;
  machine: string;
  durationMs: number;
  coreMs?: number;
  parts: Record<string, PartTiming>;
  storybookTotalBytes: number;
}
