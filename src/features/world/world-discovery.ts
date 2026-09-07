import type { DiscoveryCategory, GeographicPoint } from "@/features/discoveries/discovery";
import type {
  QualitativeMatch,
  RankedDiscoveryView,
} from "@/features/recommendations/ranking-contract";

/**
 * The map can display editorial stops as well as ranked recommendations. Optional
 * ranking fields retain Explore's visual treatment without assigning rank to a route.
 */
export interface WorldDiscovery extends Partial<Pick<RankedDiscoveryView, "rank">> {
  category?: DiscoveryCategory;
  communityFlag?: boolean;
  id: string;
  location: GeographicPoint;
  name: string;
  qualitativeMatch?: QualitativeMatch;
  timeContext?: "daylight" | "evening" | "scheduled" | "anytime";
}
