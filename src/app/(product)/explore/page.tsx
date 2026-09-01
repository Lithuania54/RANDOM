import type { LensId } from "@/features/discoveries/discovery";
import { getCurrentAccount } from "@/features/auth/authorization";
import { isLensId } from "@/features/discoveries/discovery";
import { hasExactDiscoveryMedia } from "@/features/discoveries/discovery-media";
import { ExploreExperience } from "@/features/explore/explore-experience";
import type { ExploreMode } from "@/features/explore/explore-experience";
import { createServerDiscoveryRepository } from "@/features/discoveries/server-discovery-repository";
import type { MapLightPreset } from "@/features/world/mapbox-spatial-model";

interface ExplorePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const [discoveries, account] = await Promise.all([
    createServerDiscoveryRepository().listVerifiedDiscoveries(),
    getCurrentAccount(),
  ]);
  const params = await searchParams;
  const lensParam = firstValue(params.lens);
  const selectedSlug = firstValue(params.selected);
  const viewParam = firstValue(params.view);
  const modeParam = firstValue(params.mode);
  const lightParam = firstValue(params.light);
  const initialLens: LensId = isLensId(lensParam) ? lensParam : "for-you";
  const initialSelectedId =
    discoveries.find(
      (discovery) => discovery.slug === selectedSlug && hasExactDiscoveryMedia(discovery),
    )?.id ?? null;
  const initialView = viewParam === "list" ? "list" : "world";
  const initialMode: ExploreMode = modeParam === "journey" ? "journey" : "browse";
  const initialLightPreset: MapLightPreset =
    lightParam === "dawn" || lightParam === "dusk" || lightParam === "night"
      ? lightParam
      : "day";

  return (
    <ExploreExperience
      discoveries={discoveries}
      initialLens={initialLens}
      initialSelectedId={initialSelectedId}
      initialView={initialView}
      initialMode={initialMode}
      initialLightPreset={initialLightPreset}
      accountDisplayName={account?.displayName ?? null}
    />
  );
}
