import mongoose, { Schema, type Model } from "mongoose";

const RISK_TIERS = ["A", "B", "C"] as const;
const AMOUNT_BRACKETS = [
  "1k-10k",
  "10k-50k",
  "50k-100k",
  "100k-500k",
  "500k+",
] as const;
const MATURITY_BUCKETS = ["30d", "60d", "90d", "120d"] as const;
const INVOICE_STATUSES = [
  "draft",
  "protecting",
  "protected",
  "scoring",
  "scored",
  "listed",
  "funded",
  "settled",
  "defaulted",
] as const;
const LISTING_STATUSES = ["open", "funded", "settled", "cancelled", "defaulted"] as const;

const ListingSchema = new Schema(
  {
    status: { type: String, enum: LISTING_STATUSES, default: "open" },
    discountBps: { type: Number },
    listedAt: { type: Number, default: () => Date.now() },
    askAmount: { type: String },
    totalFunded: { type: String },
    listingTxHash: { type: String },
  },
  { _id: false }
);

const FileRefSchema = new Schema(
  {
    filename: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    storageKey: { type: String, required: true },
    iv: { type: String, required: true },
    uploadedAt: { type: Number, default: () => Date.now() },
  },
  { _id: true }
);

const GrantLogSchema = new Schema(
  {
    grantedTo: { type: String, required: true },
    app: { type: String },
    volume: { type: Number, default: 1 },
    grantedAt: { type: Number, default: () => Date.now() },
  },
  { _id: false }
);

const ScoringSchema = new Schema(
  {
    riskTier: { type: String, enum: RISK_TIERS },
    amountRisk: { type: String },
    maturityRisk: { type: String },
    scoredAt: { type: Number },
    taskId: { type: String },
    dealId: { type: String },
  },
  { _id: false }
);

const InvoiceSchema = new Schema(
  {
    invoiceId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    protectedDataAddress: { type: String, index: true },
    name: { type: String, required: true },
    status: { type: String, enum: INVOICE_STATUSES, default: "draft" },
    riskTier: { type: String, enum: RISK_TIERS },
    amountBracket: { type: String, enum: AMOUNT_BRACKETS },
    maturityBucket: { type: String, enum: MATURITY_BUCKETS },
    discountBps: { type: Number },
    owner: { type: String, required: true, index: true },
    txHash: { type: String },
    schema: { type: Schema.Types.Mixed },
    multiaddr: { type: String },
    createdAt: { type: Number, default: () => Date.now() },
    listingId: { type: Number },
    askAmount: { type: String },
    verifiedAmount: { type: String }, // Actual invoice amount (from form / TEE attestation)
    stripeInvoiceId: { type: String },
    stripeVerified: { type: Boolean, default: false },
    stripeVerifiedAt: { type: Number },

    listing: { type: ListingSchema },
    scoring: { type: ScoringSchema },
    files: [FileRefSchema],
    grantLog: [GrantLogSchema],
  },
  {
    timestamps: false,
    collection: "invoices",
  }
);

export interface IInvoice {
  invoiceId: string;
  protectedDataAddress?: string;
  name: string;
  status: string;
  riskTier?: string;
  amountBracket?: string;
  maturityBucket?: string;
  discountBps?: number;
  owner: string;
  txHash?: string;
  schema?: Record<string, string>;
  multiaddr?: string;
  createdAt: number;
  listingId?: number;
  askAmount?: string;
  verifiedAmount?: string;
  stripeInvoiceId?: string;
  stripeVerified?: boolean;
  stripeVerifiedAt?: number;
  listing?: {
    status: string;
    discountBps?: number;
    listedAt: number;
    askAmount?: string;
    totalFunded?: string;
    listingTxHash?: string;
  };
  scoring?: {
    riskTier?: string;
    amountRisk?: string;
    maturityRisk?: string;
    scoredAt?: number;
    taskId?: string;
    dealId?: string;
  };
  files: Array<{
    _id: mongoose.Types.ObjectId;
    filename: string;
    mimeType: string;
    size: number;
    storageKey: string;
    iv: string;
    uploadedAt: number;
  }>;
  grantLog: Array<{
    grantedTo: string;
    app?: string;
    volume: number;
    grantedAt: number;
  }>;
}

const InvoiceModel: Model<IInvoice> =
  mongoose.models.Invoice ||
  mongoose.model<IInvoice>("Invoice", InvoiceSchema);

export default InvoiceModel;
