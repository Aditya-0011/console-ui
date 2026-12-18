import { useDataQuery } from "@/api/handler";
import type { McpAppsResponse } from "@/lib/types";

export function useMcpApps() {
  return useDataQuery<null, McpAppsResponse>(
    "auth",
    ["mcp-apps"],
    "/tokens/apps",
    false,
    { staleTime: 5 * 60 * 1000 },
  );
}
