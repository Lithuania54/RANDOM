import type { Discovery } from "@/features/discoveries/discovery";
import {
  type DiscoveryRepository,
  type DiscoveryViewport,
  VILNIUS_DISCOVERY_VIEWPORT,
} from "@/features/discoveries/discovery-repository";

export class FixtureDiscoveryRepository implements DiscoveryRepository {
  constructor(private readonly discoveries: readonly Discovery[]) {}

  async listVerifiedDiscoveries(
    viewport: DiscoveryViewport = VILNIUS_DISCOVERY_VIEWPORT,
  ): Promise<Discovery[]> {
    return this.discoveries
      .filter(
        (discovery) =>
          discovery.verificationStatus === "verified" &&
          discovery.location.longitude >= viewport.west &&
          discovery.location.longitude <= viewport.east &&
          discovery.location.latitude >= viewport.south &&
          discovery.location.latitude <= viewport.north,
      )
      .slice(0, viewport.limit);
  }
}
