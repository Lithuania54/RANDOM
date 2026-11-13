"use client";

import { useEffect, useRef } from "react";
import type { Discovery } from "@/features/discoveries/discovery";
import styles from "./studio.module.css";

export function V2LocationPreview({
  place,
  route,
}: {
  place: Discovery;
  route?: readonly Discovery[];
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<import("mapbox-gl").Map | null>(null);
  const marker = useRef<import("mapbox-gl").Marker | null>(null);
  const latest = useRef(place);
  useEffect(() => {
    latest.current = place;
  }, [place]);
  useEffect(() => {
    const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    if (!container.current || !token) return;
    let cancelled = false;
    let resize: ResizeObserver | undefined;
    void import("mapbox-gl")
      .then(({ default: mapboxgl }) => {
        if (cancelled || !container.current) return;
        const current = latest.current;
        const instance = new mapboxgl.Map({
          container: container.current,
          accessToken: token,
          style: "mapbox://styles/mapbox/standard",
          center: [current.location.longitude, current.location.latitude],
          zoom: route ? 12.8 : 13.6,
          pitch: 0,
          interactive: false,
          attributionControl: false,
          config: {
            basemap: {
              theme: "custom",
              lightPreset: "day",
              colorLand: "#e9e6da",
              colorWater: "#81c9de",
              colorGreenspace: "#a1bd87",
              colorBuildings: "#d3cbbb",
              show3dObjects: false,
              showPointOfInterestLabels: false,
              showTransitLabels: false,
              showRoadLabels: false,
            },
          },
        });
        map.current = instance;
        instance.addControl(new mapboxgl.AttributionControl({ compact: true }));
        const pin = document.createElement("span");
        pin.className = styles.locationDot;
        marker.current = new mapboxgl.Marker({ element: pin })
          .setLngLat([current.location.longitude, current.location.latitude])
          .addTo(instance);
        instance.on("load", () => {
          if (route && route.length > 1) {
            const bounds = new mapboxgl.LngLatBounds();
            route.forEach((stop) =>
              bounds.extend([stop.location.longitude, stop.location.latitude]),
            );
            instance.fitBounds(bounds, { padding: 45, duration: 0 });
            instance.addSource("review-story", {
              type: "geojson",
              data: {
                type: "Feature",
                properties: {},
                geometry: {
                  type: "LineString",
                  coordinates: route.map((stop) => [
                    stop.location.longitude,
                    stop.location.latitude,
                  ]),
                },
              },
            });
            instance.addLayer({
              id: "review-story",
              type: "line",
              source: "review-story",
              slot: "top",
              paint: { "line-color": "#244bd7", "line-width": 3, "line-dasharray": [2, 2] },
            });
          }
        });
        resize = new ResizeObserver(() => instance.resize());
        resize.observe(container.current);
      })
      .catch(() => {
        /* The name and area remain available when the map is unavailable. */
      });
    return () => {
      cancelled = true;
      resize?.disconnect();
      marker.current?.remove();
      map.current?.remove();
      map.current = null;
    };
  }, [route]);
  useEffect(() => {
    const center: [number, number] = [place.location.longitude, place.location.latitude];
    marker.current?.setLngLat(center);
    map.current?.easeTo({
      center,
      duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 650,
    });
  }, [place]);
  return (
    <aside className={styles.locationPreview} aria-label={`Location of ${place.name}`}>
      <div ref={container} className={styles.locationCanvas} aria-hidden="true" />
      <div className={styles.locationCaption}>
        <span className={styles.locationPulse} />
        <strong>{place.name}</strong>
        <span>{place.neighborhood}</span>
      </div>
    </aside>
  );
}
