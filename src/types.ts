export type TransactionType = "earning" | "spending" | "saving" | "saving-goal" | "buying-goal";

export interface FinanceItem {
  id: string;
  name: string;
  type: TransactionType;
  amount: number;
  targetAmount: number | null; // only relevant for goals
  category: string;
  date: string;
}

export interface NotionConfig {
  token: string;
  databaseId: string;
  isEnabled: boolean;
}
