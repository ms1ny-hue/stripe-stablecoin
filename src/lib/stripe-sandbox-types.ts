export interface StripeSandboxSnapshot {
  connected: boolean;
  mode: "test";
  fetchedAt: string;
  account?: {
    id: string;
    country: string | null;
    defaultCurrency: string | null;
    chargesEnabled: boolean;
    payoutsEnabled: boolean;
    detailsSubmitted: boolean;
  };
  balance: {
    availableUsdCents: number;
    pendingUsdCents: number;
  };
  catalog: {
    products: Array<{
      id: string;
      name: string;
      description: string | null;
      active: boolean;
      created: number;
    }>;
    prices: Array<{
      id: string;
      productId: string;
      nickname: string | null;
      active: boolean;
      currency: string;
      unitAmount: number | null;
      interval: string | null;
      taxBehavior: string | null;
    }>;
  };
  customers: Array<{
    id: string;
    name: string | null;
    email: string | null;
    created: number;
  }>;
  paymentIntents: Array<{
    id: string;
    amount: number;
    currency: string;
    status: string;
    customerId: string | null;
    paymentMethodTypes: string[];
    description: string | null;
    created: number;
  }>;
  checkoutSessions: Array<{
    id: string;
    mode: string;
    status: string | null;
    paymentStatus: string;
    customerId: string | null;
    created: number;
  }>;
  subscriptions: Array<{
    id: string;
    status: string;
    customerId: string;
    created: number;
  }>;
  error?: string;
}
