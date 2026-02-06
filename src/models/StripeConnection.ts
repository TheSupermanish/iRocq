import mongoose, { Schema, type Model } from "mongoose";

export interface IStripeConnection {
  walletAddress: string;
  stripeAccountId: string;
  businessName: string;
  connectedAt: number;
  accountAge: number; // milliseconds since Stripe account created
  totalVolume: string; // aggregated invoice volume in USD
  invoiceCount: number;
}

const StripeConnectionSchema = new Schema(
  {
    walletAddress: { type: String, required: true, unique: true, index: true },
    stripeAccountId: { type: String, required: true },
    businessName: { type: String, required: true },
    connectedAt: { type: Number, default: () => Date.now() },
    accountAge: { type: Number, default: 0 },
    totalVolume: { type: String, default: "0" },
    invoiceCount: { type: Number, default: 0 },
  },
  {
    timestamps: false,
    collection: "stripe_connections",
  }
);

const StripeConnectionModel: Model<IStripeConnection> =
  mongoose.models.StripeConnection ||
  mongoose.model<IStripeConnection>("StripeConnection", StripeConnectionSchema);

export default StripeConnectionModel;
