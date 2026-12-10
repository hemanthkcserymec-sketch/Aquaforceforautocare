#!/usr/bin/env node
/**
 * Pre-Release Quality, Asset, Funnel & Tracking Verification Gate (Autocare)
 *
 * Usage:
 *   node scripts/verify-release.mjs                  # Static checks only
 *   node scripts/verify-release.mjs --build --server # Static + production build + local server route/API checks
 *   node scripts/verify-release.mjs --url=https://www.promectools.in
 */

import fs from "node:fs";
import path from "node:path";
import { spawn, execSync } from "node:child_process";

const ROOT = process.cwd();
const BASE_PATH = "/aquaforceforautocare";
const MAX_WEBP_BYTES = 450 * 1024;

const args = process.argv.slice(2);
const shouldBuild = args.includes("--build");
const shouldStartServer = args.includes("--server");
const urlArg = args.find((a) => a.startsWith("--url="));
const externalBaseUrl = urlArg ? urlArg.slice("--url=".length).replace(/\/+$/, "") : "";

let failures = 0;
let warnings = 0;

function pass(msg) {
  console.log(`  [PASS] ${msg}`);
}

function warn(msg) {
  warnings += 1;
  console.warn(`  [WARN] ${msg}`);
}

function fail(msg) {
  failures += 1;
  console.error(`  [FAIL] ${msg}`);
}

function walkFiles(dir, predicate) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, predicate));
    } else if (!predicate || predicate(full)) {
      out.push(full);
    }
  }
  return out;
}

function runStaticChecks() {
  console.log("\n=== 1. Static Asset, Performance & Tracking Checks (Autocare) ===");

  const codeFiles = [
    ...walkFiles(path.join(ROOT, "app"), (f) => /\.(tsx|ts)$/.test(f)),
    ...walkFiles(path.join(ROOT, "components"), (f) => /\.(tsx|ts)$/.test(f)),
    ...walkFiles(path.join(ROOT, "lib"), (f) => /\.(tsx|ts)$/.test(f)),
  ];

  // 1a. Verify all local static asset URLs exist in public/ and have no unencoded '&'
  const assetRegex = /\/aquaforceforautocare\/((?:images|cart page images|UPI options|wallet-options)[^"'`\s)]+\.(?:webp|png|jpe?g|svg|ico)|[^"'`\s)]+\.mp4)/gi;
  const checkedAssets = new Set();

  for (const file of codeFiles) {
    const content = fs.readFileSync(file, "utf8");
    const relFile = path.relative(ROOT, file);

    for (const match of content.matchAll(assetRegex)) {
      const rawSubpath = match[1];
      if (rawSubpath.includes("${")) continue;
      if (rawSubpath.includes("&")) {
        fail(`Unencoded '&' in asset URL in ${relFile}: ${match[0]} (use %26)`);
      }

      const decodedSubpath = decodeURIComponent(rawSubpath);
      if (!checkedAssets.has(decodedSubpath)) {
        checkedAssets.add(decodedSubpath);
        const diskPath = path.join(ROOT, "public", decodedSubpath);
        if (!fs.existsSync(diskPath)) {
          fail(`Missing public asset referenced in ${relFile}: public/${decodedSubpath}`);
        }
      }
    }
  }
  pass(`Verified ${checkedAssets.size} referenced static assets exist in public/ with clean URL encoding`);

  // 1b. Guard against oversized .webp images in public/images and public/cart page images
  const webpFiles = [
    ...walkFiles(path.join(ROOT, "public", "images"), (f) => /\.webp$/i.test(f)),
    ...walkFiles(path.join(ROOT, "public", "cart page images"), (f) => /\.webp$/i.test(f)),
  ];
  const oversized = [];
  for (const f of webpFiles) {
    const size = fs.statSync(f).size;
    if (size > MAX_WEBP_BYTES) {
      oversized.push(`${path.relative(ROOT, f)} (${(size / 1024).toFixed(0)} KB)`);
    }
  }
  if (oversized.length > 0) {
    fail(`Oversized .webp images (> ${MAX_WEBP_BYTES / 1024} KB): ${oversized.join(", ")}`);
  } else {
    pass(`All ${webpFiles.length} .webp images are <= ${MAX_WEBP_BYTES / 1024} KB`);
  }

  // 1c. Guard against duplicate PerformanceVideoPlayer mount or eager video autoplay
  const engPerf = fs.readFileSync(path.join(ROOT, "components", "EngineeredPerformance.tsx"), "utf8");
  const pvpMounts = (engPerf.match(/<PerformanceVideoPlayer/g) || []).length;
  if (pvpMounts !== 1) {
    fail(`Expected exactly 1 <PerformanceVideoPlayer /> mount in EngineeredPerformance.tsx, found ${pvpMounts}`);
  } else {
    pass("Single <PerformanceVideoPlayer /> mount verified in EngineeredPerformance.tsx");
  }

  const pvpSrc = fs.readFileSync(path.join(ROOT, "components", "PerformanceVideoPlayer.tsx"), "utf8");
  if (/autoPlay\b/.test(pvpSrc) || !pvpSrc.includes('preload="none"')) {
    fail('PerformanceVideoPlayer.tsx must use preload="none" and viewport-gated playback');
  } else {
    pass('PerformanceVideoPlayer.tsx uses preload="none" and viewport-gated playback');
  }

  // 1d. Guard against Header Categories hover+click collision
  const headerSrc = fs.readFileSync(path.join(ROOT, "components", "Header.tsx"), "utf8");
  if (!headerSrc.includes("categoriesPinnedRef") || !headerSrc.includes("https://www.promectools.in/aquaforceforgigworkers")) {
    fail("Header.tsx missing categoriesPinnedRef hover/click guard or Service Partners link");
  } else {
    pass("Header.tsx Categories dropdown guard & cross-page navigation verified");
  }

  // 1e. Verify Meta Pixel + GTM + conversion tracking hooks
  const layoutSrc = fs.readFileSync(path.join(ROOT, "app", "layout.tsx"), "utf8");
  if (!layoutSrc.includes("GTM-W9LLLTN9") || !layoutSrc.includes("1598152518363621")) {
    fail("app/layout.tsx missing GTM-W9LLLTN9 or Meta Pixel ID 1598152518363621");
  } else {
    pass("GTM (GTM-W9LLLTN9) and Meta Pixel (1598152518363621) present in app/layout.tsx");
  }

  const orderModalSrc = fs.readFileSync(path.join(ROOT, "components", "OrderModal.tsx"), "utf8");
  const thankYouSrc = fs.readFileSync(path.join(ROOT, "app", "thank-you", "page.tsx"), "utf8");
  const inquiryThankYouSrc = fs.readFileSync(path.join(ROOT, "app", "inquiryform", "thank-you", "page.tsx"), "utf8");
  const otpModalSrc = fs.readFileSync(path.join(ROOT, "components", "MobileVerificationModal.tsx"), "utf8");

  if (
    !orderModalSrc.includes("trackBeginCheckout") ||
    !orderModalSrc.includes("trackPurchase") ||
    !thankYouSrc.includes("trackPurchase") ||
    !inquiryThankYouSrc.includes("trackLead") ||
    !otpModalSrc.includes("trackLead")
  ) {
    fail("Missing unified conversion tracking hooks (BeginCheckout / Lead / Purchase)");
  } else {
    pass("All funnel conversion tracking hooks (BeginCheckout, Lead, Purchase) verified");
  }
}

async function checkRoute(baseUrl, routePath, expectedStatuses = [200]) {
  const target = `${baseUrl}${routePath}`;
  const res = await fetch(target, { redirect: "manual" });
  if (expectedStatuses.includes(res.status)) {
    pass(`GET ${routePath} -> HTTP ${res.status}`);
  } else {
    fail(`GET ${routePath} -> HTTP ${res.status} (expected ${expectedStatuses.join("/")})`);
  }
  return res;
}

async function checkApiValidation(baseUrl, routePath, body, expectedStatuses = [400]) {
  const target = `${baseUrl}${routePath}`;
  const res = await fetch(target, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (expectedStatuses.includes(res.status)) {
    pass(`POST ${routePath} (validation check) -> HTTP ${res.status}`);
  } else {
    fail(`POST ${routePath} -> HTTP ${res.status} (expected ${expectedStatuses.join("/")})`);
  }
}

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Server at ${url} did not become ready within ${timeoutMs}ms`);
}

async function runLiveChecks(baseUrl) {
  console.log(`\n=== 2. Routes, Assets & API Checks (${baseUrl}) ===`);

  const healthRes = await checkRoute(baseUrl, `${BASE_PATH}/api/health`, [200]);
  try {
    const healthJson = await healthRes.json();
    if (healthJson?.status === "ok" || healthJson?.status === "healthy") {
      pass(`Health endpoint payload status === '${healthJson.status}'`);
    } else {
      fail(`Unexpected health payload: ${JSON.stringify(healthJson)}`);
    }
  } catch {
    fail("Health endpoint did not return valid JSON");
  }

  await checkRoute(baseUrl, "/", [307, 308, 200]);

  const pages = [
    `${BASE_PATH}`,
    `${BASE_PATH}/inquiryform`,
    `${BASE_PATH}/inquiryform/thank-you`,
    `${BASE_PATH}/thank-you`,
    `${BASE_PATH}/account`,
    `${BASE_PATH}/privacy-policy`,
    `${BASE_PATH}/terms-of-service`,
    `${BASE_PATH}/terms-and-conditions`,
    `${BASE_PATH}/cancellation-policy`,
    `${BASE_PATH}/refund-policy`,
  ];
  for (const p of pages) {
    await checkRoute(baseUrl, p, [200]);
  }

  const criticalAssets = [
    `${BASE_PATH}/images/promec-logo.svg`,
    `${BASE_PATH}/images/Hero%20section%20Images/1.webp`,
    `${BASE_PATH}/images/Hero%20section%20Images/1.1.webp`,
    `${BASE_PATH}/images/icons/icon-1.svg`,
    `${BASE_PATH}/images/icons/engineering-1.svg`,
    `${BASE_PATH}/images/Engineered/Precision%20engineering-04%20Cordless%20%26%20Portable.svg`,
    `${BASE_PATH}/images/Engineered/Precision%20engineering-08%20Compact%20%26%20Easy%20to%20Carry.svg`,
    `${BASE_PATH}/images/TRUCK-03.svg`,
    `${BASE_PATH}/UPI%20options/google.png`,
    `${BASE_PATH}/UPI%20options/phonepe_symbol.svg.png`,
    `${BASE_PATH}/ASMR_PROMEC_LAPTOP_compressed.mp4`,
  ];
  for (const asset of criticalAssets) {
    const res = await fetch(`${baseUrl}${asset}`, {
      headers: asset.endsWith(".mp4") ? { Range: "bytes=0-1023" } : undefined,
    });
    if (res.status === 200 || res.status === 206) {
      pass(`Asset ${asset} -> HTTP ${res.status}`);
    } else {
      fail(`Asset ${asset} -> HTTP ${res.status}`);
    }
  }

  await checkApiValidation(baseUrl, `${BASE_PATH}/api/otp/send`, {}, [400]);
  await checkApiValidation(baseUrl, `${BASE_PATH}/api/otp/verify`, {}, [400]);
  await checkApiValidation(baseUrl, `${BASE_PATH}/api/enquiry`, {}, [400]);
  await checkApiValidation(baseUrl, `${BASE_PATH}/api/orders/create`, {}, [400]);
  await checkApiValidation(baseUrl, `${BASE_PATH}/api/payments/verify`, {}, [400]);
}

async function main() {
  runStaticChecks();

  if (shouldBuild) {
    console.log("\n=== Running Production Build ===");
    execSync("npm run build", { stdio: "inherit", cwd: ROOT });
    pass("Production build succeeded");
  }

  if (externalBaseUrl) {
    await runLiveChecks(externalBaseUrl);
  } else if (shouldStartServer) {
    const port = 3098;
    const baseUrl = `http://127.0.0.1:${port}`;
    const npxCmd = process.platform === "win32" ? "npx.cmd" : "npx";
    const child = spawn(npxCmd, ["next", "start", "-p", String(port)], {
      cwd: ROOT,
      stdio: "ignore",
      shell: process.platform === "win32",
    });

    try {
      await waitForServer(`${baseUrl}${BASE_PATH}/api/health`);
      await runLiveChecks(baseUrl);
    } finally {
      if (process.platform === "win32" && child.pid) {
        try {
          execSync(`taskkill /PID ${child.pid} /T /F`, { stdio: "ignore" });
        } catch {
          child.kill("SIGTERM");
        }
      } else {
        child.kill("SIGTERM");
      }
    }
  } else {
    warn("Live HTTP checks skipped (run with --build --server or --url=https://www.promectools.in)");
  }

  console.log(`\nSummary: ${failures} failure(s), ${warnings} warning(s).`);
  if (failures > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Verification runner crashed:", err);
  process.exit(1);
});
