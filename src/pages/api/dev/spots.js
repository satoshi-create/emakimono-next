import { assertDevOnly } from "@/libs/dev/assertDevOnly";
import { aggregateSpotCatalog } from "@/libs/dev/spots/spotCatalogAggregator";

export default function handler(req, res) {
  if (!assertDevOnly(res)) return;

  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    return res.status(200).json(aggregateSpotCatalog());
  } catch {
    return res.status(500).json({ error: "Failed to aggregate spots" });
  }
}
