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
  | "settled"
  | "defaulted";

export interface Invoice {
  id: string;
  protectedDataAddress?: string;
  name: string;
  status: InvoiceStatus;
  riskTier?: RiskTier;
  amountBracket?: AmountBracket;
  maturityBucket?: MaturityBucket;
  discountBps?: number;
  askAmount?: string;
  verifiedAmount?: string;
  stripeVerified?: boolean;
  stripeInvoiceId?: string;
  createdAt: number;
  // Verification data from DataProtector
  owner?: string;
  txHash?: string;
  schema?: Record<string, string>;
  multiaddr?: string;
  // TEE scoring task tracking
  scoringTaskId?: string;
  scoringDealId?: string;
  // On-chain marketplace listing ID
  listingId?: number;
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
  sellerBusinessName?: string;
  protectedDataAddress: string;
  riskTier: RiskTier;
  amountBracket: AmountBracket;
  maturityBucket: MaturityBucket;
  discountBps: number;
  faceValue?: string;
  askAmount?: string;
  totalFunded?: string;
  stripeVerified?: boolean;
  status: "open" | "funded" | "settled" | "cancelled" | "defaulted";
  listedAt: number;
  listingId?: number;
  scoringTaskId?: string;
  scoringDealId?: string;
}

export interface InvoiceFormData {
  clientName: string;
  amount: string;
  currency: string;
  dueDate: string;
  description: string;
  documentBase64?: string;
  documentName?: string;
  documentType?: string;
}
