"use client";

import { useEffect, useRef } from "react";

import styles from "./visual-refinement.module.css";

export interface V2MappedEvent {
  latitude: number;
  longitude: number;
  slug: string;
  title: string;
  venueName: string;
}

export function V2EventsMap({ events }: { events: V2MappedEvent[] }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    if (!container.current || !token || events.length === 0) return;
    let cancelled = false;
    let resize: ResizeObserver | undefined;
    let map: import("mapbox-gl").Map | undefined;
    const markers: import("mapbox-gl").Marker[] = [];

    void import("mapbox-gl")
      .then(({ default: mapboxgl }) => {
        if (cancelled || !container.current) return;
        const instance = new mapboxgl.Map({
          container: container.current,
          accessToken: token,
          style: "mapbox://styles/mapbox/standard",
          center: [25.2797, 54.6872],
          zoom: 11.6,
          pitch: 0,
          scrollZoom: false,
          attributionControl: false,
          config: {
            basemap: {
              theme: "custom",
              lightPreset: "day",
              colorLand: "#ece9df",
              colorWater: "#b4d9e5",
              colorGreenspace: "#a9c09b",
              colorBuildings: "#d8d0c2",
              show3dObjects: false,
              showPointOfInterestLabels: false,
              showTransitLabels: false,
            },
          },
        });
        map = instance;
        instance.addControl(
          new mapboxgl.NavigationControl({ showCompass: false }),
          "top-right",
        );
        instance.addControl(new mapboxgl.AttributionControl({ compact: true }));

        const grouped = new Map<string, V2MappedEvent[]>();
        events.forEach((event) => {
          const key = `${event.longitude.toFixed(5)},${event.latitude.toFixed(5)}`;
          grouped.set(key, [...(grouped.get(key) ?? []), event]);
        });

        const bounds = new mapboxgl.LngLatBounds();
        grouped.forEach((venueEvents) => {
          const first = venueEvents[0];
          const pin = document.createElement("a");
          pin.className = styles.eventMapPin;
          pin.href = `#${first.slug}`;
          pin.textContent = String(venueEvents.length);
          pin.setAttribute(
            "aria-label",
            `${venueEvents.length} ${venueEvents.length === 1 ? "event" : "events"} at ${first.venueName}; jump to ${first.title}`,
          );
          pin.title = `${first.venueName} · ${venueEvents.length} ${venueEvents.length === 1 ? "event" : "events"}`;
          markers.push(
            new mapboxgl.Marker({ element: pin })
              .setLngLat([first.longitude, first.latitude])
              .addTo(instance),
          );
          bounds.extend([first.longitude, first.latitude]);
        });

        instance.once("load", () => {
          if (!bounds.isEmpty())
            instance.fitBounds(bounds, { padding: 72, maxZoom: 13.5, duration: 0 });
        });
        resize = new ResizeObserver(() => instance.resize());
        resize.observe(container.current);
      })
      .catch(() => {
        /* The programme remains fully usable when the map cannot load. */
      });

    return () => {
      cancelled = true;
      resize?.disconnect();
      markers.forEach((marker) => marker.remove());
      map?.remove();
    };
  }, [events]);

  return (
    <div ref={container} className={styles.eventMap} aria-label="Mapped event venues" />
  );
}
