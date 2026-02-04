export type RiskTier = "A" | "B" | "C";

export type AmountBracket =
  | "1k-10k"
  | "10k-50k"
  | "50k-100k"
  | "100k-500k"
  | "500k+";

export type MaturityBucket = "30d" | "60d" | "90d" | "120d";

export type InvoiceStatus =
  | "draft"
  | "protecting"
  | "protected"
  | "scoring"
  | "scored"
  | "listed"
  | "funded"
  | "settled";

export interface Invoice {
  id: string;
  protectedDataAddress?: string;
  name: string;
  status: InvoiceStatus;
  riskTier?: RiskTier;
  amountBracket?: AmountBracket;
  maturityBucket?: MaturityBucket;
  discountBps?: number;
  createdAt: number;
  // Verification data from DataProtector
  owner?: string;
  txHash?: string;
  schema?: Record<string, string>;
  multiaddr?: string;
}

export interface FileRef {
  _id: string;
  filename: string;
  mimeType: string;
  size: number;
  storageKey: string;
  iv: string;
  uploadedAt: number;
}

export interface GrantLogEntry {
  grantedTo: string;
  app?: string;
  volume: number;
  grantedAt: number;
}

export interface MarketplaceListing {
  id: string;
  seller: string;
  protectedDataAddress: string;
  riskTier: RiskTier;
  amountBracket: AmountBracket;
  maturityBucket: MaturityBucket;
  discountBps: number;
  funder?: string;
  status: "open" | "funded" | "settled";
  listedAt: number;
}

export interface InvoiceFormData {
  clientName: string;
  amount: string;
  currency: string;
  dueDate: string;
  description: string;
}
