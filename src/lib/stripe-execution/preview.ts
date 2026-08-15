export type PreviewStripeProduct =
  | "financial_accounts_v2"
  | "outbound_payments_v2"
  | "outbound_transfers_v2"
  | "stablecoin_connect_payouts"
  | "stablecoin_backed_issuing";

export interface PreviewAdapterPlan {
  readonly product: PreviewStripeProduct;
  readonly status: "preview_access_required";
  readonly purpose: string;
  readonly api?: string;
  readonly requiredConfiguration: readonly string[];
}

export const PREVIEW_ADAPTERS: readonly PreviewAdapterPlan[] = Object.freeze([
  {
    product: "financial_accounts_v2",
    status: "preview_access_required",
    purpose: "Receive, store, and send eligible fiat and stablecoin balances.",
    api: "/v2/money_management/financial_accounts",
    requiredConfiguration: [
      "Stripe preview access",
      "storer capability",
      "supported currency",
    ],
  },
  {
    product: "outbound_payments_v2",
    status: "preview_access_required",
    purpose:
      "Send supplier funds from a Financial Account to an external recipient.",
    api: "/v2/money_management/outbound_payments",
    requiredConfiguration: [
      "Financial Account",
      "verified recipient",
      "payout method",
    ],
  },
  {
    product: "outbound_transfers_v2",
    status: "preview_access_required",
    purpose: "Move funds to an account belonging to the same user.",
    api: "/v2/money_management/outbound_transfers",
    requiredConfiguration: ["Financial Account", "eligible payout method"],
  },
  {
    product: "stablecoin_connect_payouts",
    status: "preview_access_required",
    purpose: "Pay eligible connected individuals or sole proprietors in USDC.",
    requiredConfiguration: [
      "US platform",
      "private preview",
      "eligible recipient",
    ],
  },
  {
    product: "stablecoin_backed_issuing",
    status: "preview_access_required",
    purpose: "Issue eligible cards backed by stablecoin balances.",
    requiredConfiguration: ["private preview", "Connect", "Issuing approval"],
  },
]);
