"use client";
import { useEffect, useRef } from "react";
import type { Discovery } from "@/features/discoveries/discovery";
import type { MapSurfaceStatus } from "@/features/world/mapbox-spatial-model";
import styles from "./studio.module.css";

type Props = {
  discoveries: readonly Discovery[];
  recommendedIds: readonly string[];
  selectedId: string | null;
  onSelect: (id: string, origin?: HTMLElement) => void;
  onStatus: (status: MapSurfaceStatus) => void;
};

const PHOTO_LANDMARKS: Record<string, { src: string; width: number; height: number }> = {
  "Church of St. Anne, Vilnius": {
    src: "/images/photo-city/st-anne-cutout.png",
    width: 80,
    height: 112,
  },
  "Gediminas' Tower": {
    src: "/images/photo-city/gediminas-tower-cutout.png",
    width: 92,
    height: 92,
  },
  "Halės Market": {
    src: "/images/photo-city/hales-market-cutout.png",
    width: 116,
    height: 78,
  },
  "Lukiškės Prison 2.0": {
    src: "/images/photo-city/lukiskes-prison-cutout.png",
    width: 120,
    height: 78,
  },
  "Palace of the Grand Dukes of Lithuania": {
    src: "/images/photo-city/grand-dukes-palace-cutout.png",
    width: 118,
    height: 88,
  },
  "Vilnius Cathedral Bell Tower": {
    src: "/images/photo-city/cathedral-bell-tower-cutout.png",
    width: 54,
    height: 116,
  },
  "Vilnius Town Hall": {
    src: "/images/photo-city/town-hall-cutout.png",
    width: 112,
    height: 76,
  },
};

export function V2CityMap(props: Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<import("mapbox-gl").Map | null>(null);
  const live = useRef(props);
  const pins = useRef(new Map<string, HTMLButtonElement>());
  useEffect(() => {
    live.current = props;
  }, [props]);
  useEffect(() => {
    const currentPins = pins.current;
    const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    if (!token || !container.current) {
      live.current.onStatus("token-missing");
      return;
    }
    let cancelled = false;
    let resize: ResizeObserver | undefined;
    const markers: import("mapbox-gl").Marker[] = [];
    void import("mapbox-gl")
      .then(({ default: mapboxgl }) => {
        if (cancelled || !container.current) return;
        if (!mapboxgl.supported()) {
          live.current.onStatus("webgl-unsupported");
          return;
        }
        const instance = new mapboxgl.Map({
          container: container.current,
          accessToken: token,
          style: "mapbox://styles/mapbox/standard",
          center: [25.282, 54.687],
          zoom: 14.65,
          pitch: 52,
          bearing: -28,
          minZoom: 10,
          maxZoom: 19,
          attributionControl: false,
          config: {
            basemap: {
              theme: "custom",
              lightPreset: "day",
              colorLand: "#f4efdf",
              colorWater: "#9edbe5",
              colorGreenspace: "#bcd9a8",
              colorBuildings: "#e6bfa2",
              colorRoads: "#fffdf5",
              show3dObjects: true,
              show3dBuildings: true,
              show3dLandmarks: true,
              show3dTrees: true,
              showPointOfInterestLabels: false,
              showTransitLabels: false,
              showRoadLabels: false,
            },
          },
        });
        map.current = instance;
        instance.addControl(new mapboxgl.AttributionControl({ compact: true }));
        const popup = new mapboxgl.Popup({
          closeButton: false,
          closeOnClick: false,
          offset: 18,
          className: styles.mapTooltip,
        });
        const recommended = new Set(live.current.recommendedIds);
        for (const place of live.current.discoveries) {
          const purpose =
            "activityLabel" in place ? String(place.activityLabel) : place.category;
          const photoLandmark = PHOTO_LANDMARKS[place.name];
          const button = document.createElement("button");
          button.type = "button";
          button.className = styles.cityPin;
          button.dataset.recommended = String(recommended.has(place.id));
          button.dataset.discoveryId = place.id;
          button.setAttribute("aria-label", `${place.name}, ${purpose}`);
          button.setAttribute("aria-pressed", String(place.id === live.current.selectedId));
          if (photoLandmark) {
            button.dataset.photoLandmark = "true";
            button.style.setProperty("--landmark-width", `${photoLandmark.width}px`);
            button.style.setProperty("--landmark-height", `${photoLandmark.height}px`);
            const image = document.createElement("img");
            image.src = photoLandmark.src;
            image.alt = "";
            image.loading = "eager";
            image.decoding = "async";
            const caption = document.createElement("span");
            caption.className = styles.cityPinCaption;
            caption.textContent = place.name;
            button.append(image, caption);
          }
          const show = () => {
            const content = document.createElement("div");
            const name = document.createElement("strong");
            name.textContent = place.name;
            const label = document.createElement("span");
            label.textContent = purpose;
            content.append(name, label);
            popup
              .setLngLat([place.location.longitude, place.location.latitude])
              .setDOMContent(content)
              .addTo(instance);
          };
          button.addEventListener("pointerenter", show);
          button.addEventListener("focus", show);
          button.addEventListener("pointerleave", () => {
            if (document.activeElement !== button) popup.remove();
          });
          button.addEventListener("blur", () => popup.remove());
          button.addEventListener("click", () => {
            popup.remove();
            live.current.onSelect(place.id, button);
          });
          currentPins.set(place.id, button);
          markers.push(
            new mapboxgl.Marker({
              element: button,
              anchor: photoLandmark ? "bottom" : "center",
            })
              .setLngLat([place.location.longitude, place.location.latitude])
              .addTo(instance),
          );
        }
        instance.once("load", () => {
          live.current.onStatus("ready");
        });
        instance.on("error", () => {
          if (!instance.isStyleLoaded()) live.current.onStatus("error");
        });
        resize = new ResizeObserver(() => instance.resize());
        resize.observe(container.current);
      })
      .catch(() => live.current.onStatus("error"));
    return () => {
      cancelled = true;
      resize?.disconnect();
      markers.forEach((marker) => marker.remove());
      currentPins.clear();
      map.current?.remove();
      map.current = null;
    };
  }, []);
  useEffect(() => {
    const recommended = new Set(props.recommendedIds);
    pins.current.forEach((pin, id) => {
      pin.dataset.recommended = String(recommended.has(id));
    });
  }, [props.recommendedIds]);
  useEffect(() => {
    pins.current.forEach((pin, id) =>
      pin.setAttribute("aria-pressed", String(id === props.selectedId)),
    );
    const selected = props.discoveries.find((place) => place.id === props.selectedId);
    if (selected)
      map.current?.easeTo({
        center: [selected.location.longitude, selected.location.latitude],
        duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 700,
      });
  }, [props.selectedId, props.discoveries]);
  return (
    <div
      ref={container}
      className={styles.cityMap}
      aria-label="Bright interactive map of verified Vilnius places with photo landmarks"
    />
  );
}
