import { API_BASE } from "@/config/api";
import axios from "axios";
import { useCallback, useEffect, useState } from "react";

export type AIStatus = "collecting" | "learning" | "active" | "insufficient";

export interface AIStatusData {
  status: AIStatus;
  productCount: number;
  salesCount: number;
  daysActive: number;
  progress: number;
  message: string;
}

const LABELS: Record<AIStatus, string> = {
  active: "Active",
  learning: "Learning",
  collecting: "Collecting data",
  insufficient: "Needs more data",
};

/** How far the shop's predictions have got, for a one-line summary in settings. */
export function useAIStatus() {
  const [data, setData] = useState<AIStatusData | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE}/analytics/ai-status`);
      if (res.data.success) setData(res.data.data);
    } catch (error) {
      console.error("Error fetching AI status:", error);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const label = data ? LABELS[data.status] ?? data.status : undefined;
  const detail = !data
    ? "Expiry risk and sales speed"
    : data.status === "active"
      ? "Active for every product"
      : `${label}: ${data.productCount} of 10 products, ${data.salesCount} of 20 sales`;

  return { data, label, detail, refresh };
}
