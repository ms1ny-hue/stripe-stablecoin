import { readDurableJson, writeDurableJson } from "@/lib/storage/durable-store";

export async function persistReceipt(
  settlementId: string,
  receipt: unknown,
): Promise<void> {
  await writeDurableJson(receiptKey(settlementId), receipt);
}

export async function loadReceipt<T>(
  settlementId: string,
): Promise<T | undefined> {
  return readDurableJson<T>(receiptKey(settlementId));
}

function receiptKey(settlementId: string): string {
  return `receipt:${settlementId}`;
}
