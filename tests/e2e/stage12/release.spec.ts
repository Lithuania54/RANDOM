import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

const evidenceRoot = path.resolve("artifacts/stage-12");
const screenshotRoot = path.join(evidenceRoot, "screenshots");

async function observeWebVitals(page: Page) {
  await page.addInitScript(() => {
    const result = { cls: 0, inp: null as number | null, lcp: null as number | null };
    Object.defineProperty(window, "__stage12Vitals", { value: result });
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      result.lcp = entries.at(-1)?.startTime ?? result.lcp;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as Array<
        PerformanceEntry & { hadRecentInput?: boolean; value?: number }
      >) {
        if (!entry.hadRecentInput) result.cls += entry.value ?? 0;
      }
    }).observe({ type: "layout-shift", buffered: true });
    try {
      new PerformanceObserver((list) => {
        const durations = list.getEntries().map((entry) => entry.duration);
        result.inp = durations.length
          ? Math.max(result.inp ?? 0, ...durations)
          : result.inp;
      }).observe({
        type: "event",
        buffered: true,
        durationThreshold: 16,
      } as PerformanceObserverInit);
    } catch {
      // Event Timing is not available in every practical browser.
    }
  });
}

interface ContrastTarget {
  label: string;
  selector: string;
}

async function measureContrast(page: Page, targets: ContrastTarget[]) {
  return page.evaluate((requestedTargets) => {
    type Rgba = [number, number, number, number];

    const parseColor = (value: string): Rgba => {
      const values = value.match(/[\d.]+/g)?.map(Number) ?? [];
      return [values[0] ?? 0, values[1] ?? 0, values[2] ?? 0, values[3] ?? 1];
    };
    const blend = (foreground: Rgba, background: Rgba): Rgba => {
      const alpha = foreground[3] + background[3] * (1 - foreground[3]);
      return [
        (foreground[0] * foreground[3] +
          background[0] * background[3] * (1 - foreground[3])) /
          alpha,
        (foreground[1] * foreground[3] +
          background[1] * background[3] * (1 - foreground[3])) /
          alpha,
        (foreground[2] * foreground[3] +
          background[2] * background[3] * (1 - foreground[3])) /
          alpha,
        alpha,
      ];
    };
    const luminance = ([red, green, blue]: Rgba) => {
      const channel = (value: number) => {
        const normalized = value / 255;
        return normalized <= 0.04045
          ? normalized / 12.92
          : ((normalized + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
    };

    return requestedTargets.map(({ label, selector }) => {
      const element = document.querySelector<HTMLElement>(selector);
      if (!element) throw new Error(`Contrast target not found: ${selector}`);
      const ancestors: HTMLElement[] = [];
      for (
        let current: HTMLElement | null = element;
        current;
        current = current.parentElement
      ) {
        ancestors.unshift(current);
      }
      const background = ancestors.reduce<Rgba>(
        (result, current) => {
          return blend(parseColor(getComputedStyle(current).backgroundColor), result);
        },
        [255, 255, 255, 1],
      );
      const foreground = blend(parseColor(getComputedStyle(element).color), background);
      const foregroundLuminance = luminance(foreground);
      const backgroundLuminance = luminance(background);
      const ratio =
        (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
        (Math.min(foregroundLuminance, backgroundLuminance) + 0.05);
      return {
        label,
        selector,
        foreground: getComputedStyle(element).color,
        background: background.slice(0, 3).map((value) => Math.round(value)),
        ratio: Number(ratio.toFixed(2)),
      };
    });
  }, targets);
}

test("release routes, dependency health, headers, and review-route boundaries", async ({
  page,
}) => {
  const checks: Array<{ route: string; status: number }> = [];
  for (const [route, expected] of [
    ["/", 200],
    ["/api/health/live", 200],
    ["/api/health/ready", 200],
    ["/robots.txt", 200],
    ["/sitemap.xml", 200],
    ["/explore", 200],
    ["/discoveries/open-gallery", 200],
    ["/collections/four-versions-of-vilnius-collection", 200],
    ["/routes/four-versions-of-vilnius", 200],
    ["/events/swedbank-vilnius-marathon-2026", 200],
    ["/discoveries/not-a-place", 404],
    ["/collections/not-a-collection", 404],
    ["/routes/not-a-route", 404],
    ["/events/not-an-event", 404],
    ["/design-review/collections", 404],
    ["/design-review/community", 404],
    ["/design-review/events", 404],
    ["/design-review/journey-playground", 404],
    ["/design-review/mapbox", 404],
    ["/design-review/onboarding", 404],
    ["/design-review/playful-3d", 404],
    ["/design-review/ranking", 404],
    ["/design-review/routes", 404],
    ["/design-review/saved-places", 404],
  ] as const) {
    const response = await page.request.get(route);
    checks.push({ route, status: response.status() });
    expect(response.status(), route).toBe(expected);
  }

  const response = await page.request.get("/explore");
  const headers = response.headers();
  await expect((await page.request.get("/api/health/live")).json()).resolves.toEqual({
    status: "live",
  });
  await expect((await page.request.get("/api/health/ready")).json()).resolves.toEqual({
    status: "ready",
  });
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["content-security-policy"]).toContain("https://api.mapbox.com");
  expect(headers["content-security-policy"]).toContain("wss://*.supabase.co");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toContain("geolocation=(self)");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["strict-transport-security"]).toContain("max-age=31536000");

  const metadataChecks: Array<{
    canonical: string | null;
    openGraphTitle: string | null;
    route: string;
  }> = [];
  for (const route of [
    "/explore",
    "/discoveries/open-gallery",
    "/collections/four-versions-of-vilnius-collection",
    "/routes/four-versions-of-vilnius",
    "/events/swedbank-vilnius-marathon-2026",
  ]) {
    await page.goto(route, { waitUntil: "domcontentloaded" });
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    const openGraphTitle = await page
      .locator('meta[property="og:title"]')
      .getAttribute("content");
    expect(canonical).toBe(`http://localhost:3000${route}`);
    expect(openGraphTitle).toBeTruthy();
    metadataChecks.push({ canonical, openGraphTitle, route });
  }

  mkdirSync(evidenceRoot, { recursive: true });
  writeFileSync(
    path.join(evidenceRoot, "route-and-header-evidence.json"),
    `${JSON.stringify(
      {
        checks,
        metadataChecks,
        headers: {
          contentSecurityPolicy: headers["content-security-policy"],
          referrerPolicy: headers["referrer-policy"],
          permissionsPolicy: headers["permissions-policy"],
          contentTypeOptions: headers["x-content-type-options"],
          frameOptions: headers["x-frame-options"],
          hsts: headers["strict-transport-security"],
        },
      },
      null,
      2,
    )}\n`,
  );
});

test("anonymous discovery, focus recovery, responsive reflow, route, and event journeys", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/explore");
  await expect(page.locator('[data-map-status="ready"]')).toBeVisible();
  mkdirSync(screenshotRoot, { recursive: true });
  await page.screenshot({
    path: path.join(screenshotRoot, "01-desktop-explore.png"),
    fullPage: true,
  });
  const firstBeacon = page
    .getByRole("button", { name: /keyboard focus preview|match/ })
    .first();
  await firstBeacon.focus();
  await firstBeacon.press("Enter");
  const selectedHeading = page.locator(".discovery-detail h1");
  await expect(selectedHeading).toBeFocused();
  await expect(page.getByRole("navigation", { name: "Product navigation" })).toHaveCount(0);
  await page.getByRole("button", { name: "Close selected discovery" }).press("Enter");
  await expect(firstBeacon).toBeFocused();

  const responsive: Array<{ width: number; height: number; scrollWidth: number }> = [];
  for (const [width, height] of [
    [320, 720],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 900],
    [844, 390],
  ] as const) {
    await page.setViewportSize({ width, height });
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    responsive.push({ width, height, scrollWidth });
    expect(scrollWidth).toBeLessThanOrEqual(width);
    if (width === 390) {
      await page.screenshot({
        path: path.join(screenshotRoot, "02-mobile-explore.png"),
        fullPage: true,
      });
    }
  }

  await page.goto("/routes/four-versions-of-vilnius");
  await expect(
    page.getByRole("heading", { name: "Four versions of Vilnius" }),
  ).toBeVisible();
  await expect(
    page.getByText(/not directions, navigation, or an optimized route/i),
  ).toBeVisible();
  await page.goto("/events/swedbank-vilnius-marathon-2026");
  await expect(page.getByText("Europe/Vilnius")).toBeVisible();
  await expect(page.getByRole("link", { name: /Event source/ })).toBeVisible();
  expect(errors).toEqual([]);

  mkdirSync(evidenceRoot, { recursive: true });
  writeFileSync(
    path.join(evidenceRoot, "responsive-matrix.json"),
    `${JSON.stringify({ responsive, pageErrors: errors }, null, 2)}\n`,
  );
});

test("Mapbox outage keeps the semantic discovery index usable", async ({ page }) => {
  await page.route(/https:\/\/(api|events)\.mapbox\.com\/.*/, (route) => route.abort());
  await page.goto("/explore");
  await expect(
    page.getByText(/mapped world is unavailable|could not be rendered/i),
  ).toBeVisible();
  await page.getByRole("button", { name: "Open the index" }).click();
  await expect(
    page.getByRole("heading", { name: /places worth a closer look/i }),
  ).toBeVisible();
  mkdirSync(screenshotRoot, { recursive: true });
  await page.screenshot({
    path: path.join(screenshotRoot, "03-degraded-map-index.png"),
    fullPage: true,
  });
});

test("representative text and overlay states meet WCAG AA contrast", async ({ page }) => {
  await page.goto("/explore");
  await expect(page.locator('[data-map-status="ready"]')).toBeVisible();
  const results = await measureContrast(page, [
    { label: "muted location metadata", selector: ".location-context > span" },
  ]);
  await page
    .getByRole("button", { name: /keyboard focus preview|match/ })
    .first()
    .click();
  await expect(page.locator(".discovery-detail h1")).toBeVisible();

  results.push(
    ...(await measureContrast(page, [
      { label: "selected-place metadata", selector: ".discovery-detail__context" },
      { label: "selected-place editorial copy", selector: ".discovery-detail__sentence" },
      { label: "selected Beacon label", selector: ".beacon--selected .beacon__label" },
    ])),
  );

  await page.goto("/auth/error?kind=unexpected");
  results.push(
    ...(await measureContrast(page, [
      {
        label: "auth error eyebrow",
        selector: "main > section:first-of-type > p:first-child",
      },
      {
        label: "auth error explanation",
        selector: "main > section:first-of-type > p:nth-of-type(2)",
      },
    ])),
  );

  for (const result of results)
    expect(result.ratio, result.label).toBeGreaterThanOrEqual(4.5);
  mkdirSync(evidenceRoot, { recursive: true });
  writeFileSync(
    path.join(evidenceRoot, "contrast-evidence.json"),
    `${JSON.stringify({ standard: "WCAG 2.x AA normal text (4.5:1)", results }, null, 2)}\n`,
  );
});

test("desktop production lab captures declared map and Web Vitals budget evidence", async ({
  page,
}) => {
  await observeWebVitals(page);
  await page.goto("/explore", { waitUntil: "domcontentloaded" });
  const surface = page.locator(".mapbox-spatial-surface");
  await expect(surface).toHaveAttribute("data-map-status", "ready", { timeout: 30_000 });
  await page.getByRole("button", { name: "Quiet" }).click();
  await page.waitForTimeout(750);

  const metrics = await page.evaluate(() => {
    const navigation = performance.getEntriesByType(
      "navigation",
    )[0] as PerformanceNavigationTiming;
    const resources = performance.getEntriesByType(
      "resource",
    ) as PerformanceResourceTiming[];
    const scripts = resources.filter(
      (entry) => entry.name.includes("/_next/static") && entry.name.includes(".js"),
    );
    return {
      ttfbMs: navigation.responseStart,
      transferredJsBytes: scripts.reduce(
        (total, entry) => total + entry.encodedBodySize,
        0,
      ),
      vitals: (window as typeof window & { __stage12Vitals: unknown }).__stage12Vitals,
    };
  });
  const mapReadyMs = Number(await surface.getAttribute("data-map-ready-ms"));
  const initializationCount = Number(
    await surface.getAttribute("data-map-initializations"),
  );
  const longTasks = Number(await surface.getAttribute("data-map-long-tasks"));

  mkdirSync(evidenceRoot, { recursive: true });
  writeFileSync(
    path.join(evidenceRoot, "desktop-performance.json"),
    `${JSON.stringify(
      {
        ...metrics,
        mapReadyMs,
        initializationCount,
        longTasks,
        budgetResults: {
          ttfb: metrics.ttfbMs <= 800,
          javascript: metrics.transferredJsBytes <= 750 * 1024,
          mapReady: mapReadyMs <= 4_000,
          lcp:
            (metrics.vitals as { lcp: number | null }).lcp !== null &&
            (metrics.vitals as { lcp: number }).lcp <= 2_500,
          inp:
            (metrics.vitals as { inp: number | null }).inp === null ||
            (metrics.vitals as { inp: number }).inp <= 200,
          cls: (metrics.vitals as { cls: number }).cls <= 0.1,
          postReadyLongTasks: longTasks <= 5,
        },
        method:
          "Local production build in headless Chrome at 1440x900; lab evidence, not field RUM.",
      },
      null,
      2,
    )}\n`,
  );

  expect(initializationCount).toBe(1);
  expect(Number.isFinite(metrics.ttfbMs)).toBe(true);
  expect(Number.isFinite(mapReadyMs)).toBe(true);
});

test("constrained mobile lab captures Web Vitals, bundle, image, and map evidence", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", {
      configurable: true,
      value: { downlink: 1.6, effectiveType: "3g", saveData: false },
    });
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
    connectionType: "cellular3g",
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await observeWebVitals(page);

  await page.goto("/explore", { waitUntil: "domcontentloaded" });
  await expect(page.locator('[data-map-status="ready"]')).toBeVisible({ timeout: 45_000 });
  await page.getByRole("button", { name: "Quiet" }).click();
  await page.waitForTimeout(750);
  const metrics = await page.evaluate(() => {
    const navigation = performance.getEntriesByType(
      "navigation",
    )[0] as PerformanceNavigationTiming;
    const resources = performance.getEntriesByType(
      "resource",
    ) as PerformanceResourceTiming[];
    const js = resources.filter(
      (entry) => entry.name.includes("/_next/static") && entry.name.includes(".js"),
    );
    const images = resources.filter((entry) => entry.initiatorType === "img");
    return {
      ttfbMs: navigation.responseStart,
      domContentLoadedMs: navigation.domContentLoadedEventEnd,
      transferredJsBytes: js.reduce((total, entry) => total + entry.encodedBodySize, 0),
      largestImageBytes: Math.max(0, ...images.map((entry) => entry.encodedBodySize)),
      resourceCount: resources.length,
      vitals: (window as typeof window & { __stage12Vitals: unknown }).__stage12Vitals,
    };
  });
  const mapReadyMs = Number(
    await page.locator(".mapbox-spatial-surface").getAttribute("data-map-ready-ms"),
  );
  const runtimeQuality = await page
    .locator(".mapbox-spatial-surface")
    .getAttribute("data-quality");
  mkdirSync(screenshotRoot, { recursive: true });
  await page.screenshot({
    path: path.join(screenshotRoot, "04-constrained-mobile-explore.png"),
    fullPage: true,
  });
  mkdirSync(evidenceRoot, { recursive: true });
  writeFileSync(
    path.join(evidenceRoot, "constrained-mobile-performance.json"),
    `${JSON.stringify(
      {
        ...metrics,
        mapReadyMs,
        runtimeQuality,
        budgetResults: {
          ttfb: metrics.ttfbMs <= 800,
          javascript: metrics.transferredJsBytes <= 750 * 1024,
          largestImage: metrics.largestImageBytes <= 350 * 1024,
          mapReady: mapReadyMs <= 8_000,
          lcp:
            (metrics.vitals as { lcp: number | null }).lcp !== null &&
            (metrics.vitals as { lcp: number }).lcp <= 2_500,
          inp:
            (metrics.vitals as { inp: number | null }).inp !== null &&
            (metrics.vitals as { inp: number }).inp <= 200,
          cls: (metrics.vitals as { cls: number }).cls <= 0.1,
        },
        method:
          "Local production build; Chrome 4x CPU slowdown, 150 ms latency, 1.6 Mbps down / 750 Kbps up. Lab evidence, not field RUM or physical-device proof.",
      },
      null,
      2,
    )}\n`,
  );
  expect(Number.isFinite(metrics.ttfbMs)).toBe(true);
  expect(Number.isFinite(mapReadyMs)).toBe(true);
  expect(runtimeQuality).toBe("low");
});
