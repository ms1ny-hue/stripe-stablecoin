export type StripeServiceStatus =
  | "sandbox connected"
  | "adapter ready"
  | "connect blocked"
  | "preview gated";

export interface StripeService {
  name: string;
  phase: "Fund" | "Route" | "Monetize" | "Operate" | "Expand";
  role: string;
  status: StripeServiceStatus;
  evidence: string;
}

export const STRIPE_SERVICES: readonly StripeService[] = [
  {
    name: "Checkout",
    phase: "Fund",
    role: "Hosted ACH, USDC, and subscription collection",
    status: "sandbox connected",
    evidence: "Open test Checkout Session",
  },
  {
    name: "Financial Connections",
    phase: "Fund",
    role: "Verified buyer bank ownership for ACH funding",
    status: "adapter ready",
    evidence: "ACH funding plan",
  },
  {
    name: "Crypto",
    phase: "Fund",
    role: "Eligible USDC buyer funding below Stripe limits",
    status: "adapter ready",
    evidence: "Crypto Checkout plan",
  },
  {
    name: "Radar",
    phase: "Fund",
    role: "Risk signals on Checkout and Billing payments",
    status: "adapter ready",
    evidence: "Payment session metadata",
  },
  {
    name: "Connect Accounts v2",
    phase: "Route",
    role: "Provider identity, onboarding, and capabilities",
    status: "connect blocked",
    evidence: "Account onboarding adapter",
  },
  {
    name: "Direct Charges + Application Fees",
    phase: "Route",
    role: "Provider-of-record payment with marketplace revenue",
    status: "connect blocked",
    evidence: "Server-owned fee plan",
  },
  {
    name: "Billing",
    phase: "Monetize",
    role: "$499 monthly treasury operations subscription",
    status: "sandbox connected",
    evidence: "Active product + recurring price",
  },
  {
    name: "Tax",
    phase: "Monetize",
    role: "Automatic tax calculation for subscription commerce",
    status: "sandbox connected",
    evidence: "Exclusive tax price + Checkout plan",
  },
  {
    name: "Verified Webhooks",
    phase: "Operate",
    role: "Async ACH, payout, and subscription state transitions",
    status: "adapter ready",
    evidence: "Signature + replay protection",
  },
  {
    name: "Balance + Reports",
    phase: "Operate",
    role: "Sandbox treasury telemetry and reconciliation evidence",
    status: "sandbox connected",
    evidence: "Live balance and object feed",
  },
  {
    name: "Stablecoin Financial Accounts v2",
    phase: "Expand",
    role: "Embedded balances and programmable outbound settlement",
    status: "preview gated",
    evidence: "Explicit capability gate",
  },
  {
    name: "Outbound Payments / Transfers v2",
    phase: "Expand",
    role: "Provider payout execution after delivery approval",
    status: "preview gated",
    evidence: "Explicit capability gate",
  },
  {
    name: "Stablecoin-Backed Issuing",
    phase: "Expand",
    role: "Working-capital cards for eligible businesses",
    status: "preview gated",
    evidence: "Explicit capability gate",
  },
];
