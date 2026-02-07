export const MARKETPLACE_ADDRESS =
  (process.env.NEXT_PUBLIC_MARKETPLACE_ADDRESS as `0x${string}`) ??
  "0x0000000000000000000000000000000000000000";

export const MOCKUSD_ADDRESS =
  (process.env.NEXT_PUBLIC_MOCKUSD_ADDRESS as `0x${string}`) ??
  "0x0000000000000000000000000000000000000000";

// MockUSD ERC-20 — full ABI from compiled artifact
export const MOCKUSD_ABI = [
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "address",
        name: "owner",
        type: "address",
      },
      {
        indexed: true,
        internalType: "address",
        name: "spender",
        type: "address",
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "value",
        type: "uint256",
      },
    ],
    name: "Approval",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "address",
        name: "from",
        type: "address",
      },
      {
        indexed: true,
        internalType: "address",
        name: "to",
        type: "address",
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "value",
        type: "uint256",
      },
    ],
    name: "Transfer",
    type: "event",
  },
  {
    inputs: [
      { internalType: "address", name: "", type: "address" },
      { internalType: "address", name: "", type: "address" },
    ],
    name: "allowance",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { internalType: "address", name: "spender", type: "address" },
      { internalType: "uint256", name: "amount", type: "uint256" },
    ],
    name: "approve",
    outputs: [{ internalType: "bool", name: "", type: "bool" }],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ internalType: "address", name: "", type: "address" }],
    name: "balanceOf",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "decimals",
    outputs: [{ internalType: "uint8", name: "", type: "uint8" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { internalType: "address", name: "to", type: "address" },
      { internalType: "uint256", name: "amount", type: "uint256" },
    ],
    name: "mint",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [],
    name: "name",
    outputs: [{ internalType: "string", name: "", type: "string" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "symbol",
    outputs: [{ internalType: "string", name: "", type: "string" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "totalSupply",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { internalType: "address", name: "to", type: "address" },
      { internalType: "uint256", name: "amount", type: "uint256" },
    ],
    name: "transfer",
    outputs: [{ internalType: "bool", name: "", type: "bool" }],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { internalType: "address", name: "from", type: "address" },
      { internalType: "address", name: "to", type: "address" },
      { internalType: "uint256", name: "amount", type: "uint256" },
    ],
    name: "transferFrom",
    outputs: [{ internalType: "bool", name: "", type: "bool" }],
    stateMutability: "nonpayable",
    type: "function",
  },
] as const;

// RocqMarketplace — full ABI from compiled artifact
export const MARKETPLACE_ABI = [
  {
    inputs: [
      { internalType: "address", name: "_token", type: "address" },
      {
        internalType: "address",
        name: "_platformWallet",
        type: "address",
      },
    ],
    stateMutability: "nonpayable",
    type: "constructor",
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "uint256",
        name: "listingId",
        type: "uint256",
      },
      {
        indexed: true,
        internalType: "address",
        name: "funder",
        type: "address",
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "amount",
        type: "uint256",
      },
    ],
    name: "FundsRedeemed",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "uint256",
        name: "listingId",
        type: "uint256",
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "sellerAmount",
        type: "uint256",
      },
    ],
    name: "FundsReleased",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "uint256",
        name: "listingId",
        type: "uint256",
      },
    ],
    name: "InvoiceCancelled",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "uint256",
        name: "listingId",
        type: "uint256",
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "slashedAmount",
        type: "uint256",
      },
    ],
    name: "InvoiceDefaulted",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "uint256",
        name: "listingId",
        type: "uint256",
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "totalFunded",
        type: "uint256",
      },
    ],
    name: "InvoiceFullyFunded",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "uint256",
        name: "listingId",
        type: "uint256",
      },
      {
        indexed: true,
        internalType: "address",
        name: "funder",
        type: "address",
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "amount",
        type: "uint256",
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "totalFunded",
        type: "uint256",
      },
    ],
    name: "InvoiceFunded",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "uint256",
        name: "listingId",
        type: "uint256",
      },
      {
        indexed: true,
        internalType: "address",
        name: "seller",
        type: "address",
      },
      {
        indexed: false,
        internalType: "address",
        name: "protectedDataAddr",
        type: "address",
      },
      {
        indexed: false,
        internalType: "uint8",
        name: "riskTier",
        type: "uint8",
      },
      {
        indexed: false,
        internalType: "uint8",
        name: "amountBracket",
        type: "uint8",
      },
      {
        indexed: false,
        internalType: "uint16",
        name: "maturityDays",
        type: "uint16",
      },
      {
        indexed: false,
        internalType: "uint16",
        name: "discountBps",
        type: "uint16",
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "faceValue",
        type: "uint256",
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "askAmount",
        type: "uint256",
      },
    ],
    name: "InvoiceListed",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "uint256",
        name: "listingId",
        type: "uint256",
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "repaidAmount",
        type: "uint256",
      },
    ],
    name: "InvoiceSettled",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "uint256",
        name: "listingId",
        type: "uint256",
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "fee",
        type: "uint256",
      },
    ],
    name: "PlatformFeeCollected",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "address",
        name: "seller",
        type: "address",
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "amount",
        type: "uint256",
      },
    ],
    name: "SellerDepositWithdrawn",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "address",
        name: "seller",
        type: "address",
      },
      {
        indexed: false,
        internalType: "uint256",
        name: "deposit",
        type: "uint256",
      },
    ],
    name: "SellerRegistered",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "address",
        name: "seller",
        type: "address",
      },
    ],
    name: "SellerVerified",
    type: "event",
  },
  {
    inputs: [],
    name: "MAX_DISCOUNT_BPS",
    outputs: [{ internalType: "uint16", name: "", type: "uint16" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "MIN_DISCOUNT_BPS",
    outputs: [{ internalType: "uint16", name: "", type: "uint16" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "MIN_REGISTRATION_DEPOSIT",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "admin",
    outputs: [{ internalType: "address", name: "", type: "address" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { internalType: "uint256", name: "_listingId", type: "uint256" },
    ],
    name: "cancelInvoice",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { internalType: "uint256", name: "_listingId", type: "uint256" },
    ],
    name: "claimDefault",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { internalType: "uint256", name: "_listingId", type: "uint256" },
      { internalType: "uint256", name: "_amount", type: "uint256" },
    ],
    name: "fundInvoice",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { internalType: "uint256", name: "_listingId", type: "uint256" },
    ],
    name: "getContributionCount",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { internalType: "uint256", name: "_listingId", type: "uint256" },
    ],
    name: "getContributions",
    outputs: [
      {
        components: [
          { internalType: "address", name: "funder", type: "address" },
          { internalType: "uint256", name: "amount", type: "uint256" },
          { internalType: "uint64", name: "fundedAt", type: "uint64" },
          { internalType: "bool", name: "redeemed", type: "bool" },
        ],
        internalType: "struct RocqMarketplace.Contribution[]",
        name: "",
        type: "tuple[]",
      },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { internalType: "uint256", name: "_listingId", type: "uint256" },
    ],
    name: "getListing",
    outputs: [
      {
        components: [
          { internalType: "address", name: "seller", type: "address" },
          {
            internalType: "address",
            name: "protectedDataAddr",
            type: "address",
          },
          { internalType: "uint8", name: "riskTier", type: "uint8" },
          {
            internalType: "uint8",
            name: "amountBracket",
            type: "uint8",
          },
          {
            internalType: "uint16",
            name: "maturityDays",
            type: "uint16",
          },
          {
            internalType: "uint16",
            name: "discountBps",
            type: "uint16",
          },
          {
            internalType: "uint256",
            name: "faceValue",
            type: "uint256",
          },
          {
            internalType: "uint256",
            name: "askAmount",
            type: "uint256",
          },
          {
            internalType: "uint256",
            name: "totalFunded",
            type: "uint256",
          },
          {
            internalType: "uint256",
            name: "totalRepaid",
            type: "uint256",
          },
          { internalType: "bool", name: "fundsReleased", type: "bool" },
          {
            internalType: "uint64",
            name: "listedAt",
            type: "uint64",
          },
          {
            internalType: "enum RocqMarketplace.ListingStatus",
            name: "status",
            type: "uint8",
          },
        ],
        internalType: "struct RocqMarketplace.Listing",
        name: "",
        type: "tuple",
      },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "getListingCount",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "getOpenListings",
    outputs: [
      {
        components: [
          { internalType: "address", name: "seller", type: "address" },
          {
            internalType: "address",
            name: "protectedDataAddr",
            type: "address",
          },
          { internalType: "uint8", name: "riskTier", type: "uint8" },
          {
            internalType: "uint8",
            name: "amountBracket",
            type: "uint8",
          },
          {
            internalType: "uint16",
            name: "maturityDays",
            type: "uint16",
          },
          {
            internalType: "uint16",
            name: "discountBps",
            type: "uint16",
          },
          {
            internalType: "uint256",
            name: "faceValue",
            type: "uint256",
          },
          {
            internalType: "uint256",
            name: "askAmount",
            type: "uint256",
          },
          {
            internalType: "uint256",
            name: "totalFunded",
            type: "uint256",
          },
          {
            internalType: "uint256",
            name: "totalRepaid",
            type: "uint256",
          },
          { internalType: "bool", name: "fundsReleased", type: "bool" },
          {
            internalType: "uint64",
            name: "listedAt",
            type: "uint64",
          },
          {
            internalType: "enum RocqMarketplace.ListingStatus",
            name: "status",
            type: "uint8",
          },
        ],
        internalType: "struct RocqMarketplace.Listing[]",
        name: "",
        type: "tuple[]",
      },
      { internalType: "uint256[]", name: "", type: "uint256[]" },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { internalType: "address", name: "_seller", type: "address" },
    ],
    name: "getSellerProfile",
    outputs: [
      {
        components: [
          {
            internalType: "uint256",
            name: "deposit",
            type: "uint256",
          },
          { internalType: "bool", name: "verified", type: "bool" },
          {
            internalType: "uint32",
            name: "totalListed",
            type: "uint32",
          },
          {
            internalType: "uint32",
            name: "totalFunded",
            type: "uint32",
          },
          {
            internalType: "uint32",
            name: "totalSettled",
            type: "uint32",
          },
          {
            internalType: "uint32",
            name: "totalDefaulted",
            type: "uint32",
          },
        ],
        internalType: "struct RocqMarketplace.SellerProfile",
        name: "",
        type: "tuple",
      },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { internalType: "address", name: "_protectedDataAddr", type: "address" },
      { internalType: "uint8", name: "_riskTier", type: "uint8" },
      { internalType: "uint8", name: "_amountBracket", type: "uint8" },
      { internalType: "uint16", name: "_maturityDays", type: "uint16" },
      { internalType: "uint16", name: "_discountBps", type: "uint16" },
      { internalType: "uint256", name: "_faceValue", type: "uint256" },
    ],
    name: "listInvoice",
    outputs: [
      { internalType: "uint256", name: "listingId", type: "uint256" },
    ],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    name: "listings",
    outputs: [
      { internalType: "address", name: "seller", type: "address" },
      {
        internalType: "address",
        name: "protectedDataAddr",
        type: "address",
      },
      { internalType: "uint8", name: "riskTier", type: "uint8" },
      { internalType: "uint8", name: "amountBracket", type: "uint8" },
      { internalType: "uint16", name: "maturityDays", type: "uint16" },
      { internalType: "uint16", name: "discountBps", type: "uint16" },
      { internalType: "uint256", name: "faceValue", type: "uint256" },
      { internalType: "uint256", name: "askAmount", type: "uint256" },
      {
        internalType: "uint256",
        name: "totalFunded",
        type: "uint256",
      },
      {
        internalType: "uint256",
        name: "totalRepaid",
        type: "uint256",
      },
      { internalType: "bool", name: "fundsReleased", type: "bool" },
      { internalType: "uint64", name: "listedAt", type: "uint64" },
      {
        internalType: "enum RocqMarketplace.ListingStatus",
        name: "status",
        type: "uint8",
      },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "platformFeeBps",
    outputs: [{ internalType: "uint16", name: "", type: "uint16" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "platformWallet",
    outputs: [{ internalType: "address", name: "", type: "address" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { internalType: "uint256", name: "_listingId", type: "uint256" },
    ],
    name: "redeemFunds",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      {
        internalType: "uint256",
        name: "_depositAmount",
        type: "uint256",
      },
    ],
    name: "registerSeller",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ internalType: "address", name: "", type: "address" }],
    name: "sellers",
    outputs: [
      { internalType: "uint256", name: "deposit", type: "uint256" },
      { internalType: "bool", name: "verified", type: "bool" },
      { internalType: "uint32", name: "totalListed", type: "uint32" },
      { internalType: "uint32", name: "totalFunded", type: "uint32" },
      { internalType: "uint32", name: "totalSettled", type: "uint32" },
      {
        internalType: "uint32",
        name: "totalDefaulted",
        type: "uint32",
      },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ internalType: "uint16", name: "_feeBps", type: "uint16" }],
    name: "setPlatformFee",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { internalType: "address", name: "_wallet", type: "address" },
    ],
    name: "setPlatformWallet",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { internalType: "uint256", name: "_listingId", type: "uint256" },
    ],
    name: "settleInvoice",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [],
    name: "token",
    outputs: [
      { internalType: "contract IERC20", name: "", type: "address" },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { internalType: "uint256", name: "_amount", type: "uint256" },
    ],
    name: "topUpDeposit",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { internalType: "address", name: "_seller", type: "address" },
    ],
    name: "verifySeller",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { internalType: "uint256", name: "_amount", type: "uint256" },
    ],
    name: "withdrawDeposit",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
] as const;
