export interface KnipRow {
  id: string;
  type: string;
  file: string;
  symbol: string;
  line?: number;
}

export interface KnipAuditPayload {
  generatedAt: string;
  rows: KnipRow[];
  errorMessage?: string;
}
