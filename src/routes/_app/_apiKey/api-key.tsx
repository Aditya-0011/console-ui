import { createFileRoute } from "@tanstack/react-router";

import ApiKey from "@/pages/ApiKey";

export const Route = createFileRoute("/_app/_apiKey/api-key")({
  component: ApiKey,
});
