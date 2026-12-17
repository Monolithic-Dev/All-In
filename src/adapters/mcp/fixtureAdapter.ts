import type { EvidenceFactInput } from "@/domains/planning/solver";

export interface McpAdapterCapabilities {
  readonly mode: "FIXTURE";
  readonly allowExternalWrites: false;
  readonly allowedTools: readonly ["search_venues", "get_menu_facts", "get_slot_facts"];
}

export const FIXTURE_MCP_CAPABILITIES: McpAdapterCapabilities = {
  mode: "FIXTURE",
  allowExternalWrites: false,
  allowedTools: ["search_venues", "get_menu_facts", "get_slot_facts"],
};

export function fetchFixtureEvidenceBundle(
  areaLabel: string,
  slotStartIso: string,
  slotEndIso: string,
): EvidenceFactInput[] {
  return [
    {
      id: "mcp-fixture-menu-1",
      category: "MENU",
      evidenceRef: `fixture:mcp:${areaLabel.toLowerCase().replace(/\s+/g, "-")}:bowl`,
      payload: {
        venueId: "venue-fixture-1",
        venueName: "Green Bowl Kitchen (Fixture)",
        mealId: "meal-veg-1",
        mealName: "Harvest Grain Bowl",
        basePricePaise: 38000,
        dietaryTags: ["veg"],
      },
    },
    {
      id: "mcp-fixture-charge-1",
      category: "CHARGE",
      evidenceRef: "fixture:mcp:charge:1",
      payload: { compulsoryFeePaise: 4000 },
    },
    {
      id: "mcp-fixture-slot-1",
      category: "SLOT",
      evidenceRef: "fixture:mcp:slot:1",
      payload: { slotStartIso, slotEndIso },
    },
    {
      id: "mcp-fixture-cap-1",
      category: "CAPACITY",
      evidenceRef: "fixture:mcp:cap:1",
      payload: { maxCapacity: 8 },
    },
  ];
}
