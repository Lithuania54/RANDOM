import type { Discovery } from "@/features/discoveries/discovery";

export interface DiscoveryViewport {
  west: number;
  south: number;
  east: number;
  north: number;
  limit: number;
}

export interface DiscoveryRepository {
  listVerifiedDiscoveries(viewport?: DiscoveryViewport): Promise<Discovery[]>;
}

export const VILNIUS_DISCOVERY_VIEWPORT: DiscoveryViewport = {
  west: 25.05,
  south: 54.55,
  east: 25.5,
  north: 54.85,
  limit: 100,
};
