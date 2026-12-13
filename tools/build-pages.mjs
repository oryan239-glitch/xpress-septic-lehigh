// Builds the static HTML pages from src/pages/*.html.
// Shared header, footer, icons, meta tags, JSON-LD and the optional trust components
// (reviews, gallery, credentials) come from this file. Business facts live in
// ../site.config.mjs so name, phone and Google Business Profile links stay identical everywhere.
//
// Run from the repo root:  node tools/build-pages.mjs

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import { videosSection, videoFeature, videoNodes } from "./videos.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = (await import(pathToFileURL(join(root, "site.config.mjs")).href)).default;
const YEAR = new Date().getFullYear();
// Today in the business's time zone (YYYY-MM-DD). Used only for pages whose content changed.
const TODAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
const MANIFEST_PATH = join(root, "tools/lastmod.json");
const manifest = existsSync(MANIFEST_PATH) ? JSON.parse(readFileSync(MANIFEST_PATH, "utf8")) : {};

/* ================= Icons (paths adapted from Lucide, ISC licence) ================= */
const ICONS = {
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  check: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  drop: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M12 11h4M12 16h4M8 11h.01M8 16h.01"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  waves: '<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>',
  wind: '<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2M9.6 4.6A2 2 0 1 1 11 8H2M12.6 19.4A2 2 0 1 0 14 16H2"/>',
  rain: '<path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2M16 14v6M8 14v6M12 16v6"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  external: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/>',
  quote: '<path d="M3 21c3 0 7-1 7-8V5c0-1.25-.76-2.02-2-2H4c-1.25 0-2 .75-2 1.97V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .01-1 1.03V20c0 1 0 1 1 1zM15 21c3 0 7-1 7-8V5c0-1.25-.76-2.02-2-2h-4c-1.25 0-2 .75-2 1.97V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/>',
};

const sprite =
  '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">' +
  Object.entries(ICONS)
    .map(([k, p]) => `<symbol id="i-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</symbol>`)
    .join("") +
  "</svg>";

const icon = (name) => `<svg aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* ================= Pages ================= */
const SERVICES = {
  pumping: { path: "/septic-tank-pumping-lehigh-acres/", label: "Septic Tank Pumping", serviceType: "Septic tank pumping" },
  emergency: { path: "/emergency-septic-service-lehigh-acres/", label: "Emergency Septic Service", serviceType: "Emergency septic service" },
  locating: { path: "/septic-tank-locating-lehigh-acres/", label: "Septic Tank Locating", serviceType: "Septic tank locating" },
  inspection: { path: "/septic-tank-inspection/", label: "Septic Tank Inspection", serviceType: "Septic tank inspection", area: "SWFL" },
  repair: { path: "/septic-tank-repair/", label: "Septic Tank Repair", serviceType: "Septic tank repair", area: "SWFL" },
  drainfield: { path: "/drain-field-repair/", label: "Drain Field Repair", serviceType: "Drain field repair", area: "SWFL" },
  drainfieldReplacement: { path: "/drain-field-replacement/", label: "Drain Field Replacement", serviceType: "Drain field replacement", area: "SWFL" },
  grease: { path: "/grease-trap-lift-station-pumping/", label: "Grease Trap & Lift Station Pumping", serviceType: "Grease trap and lift station pumping", area: "SWFL" },
};
const CITIES = [
  ["fort-myers", "Fort Myers", "Fort_Myers,_Florida"],
  ["naples", "Naples", "Naples,_Florida"],
  ["cape-coral", "Cape Coral", "Cape_Coral,_Florida"],
  ["bonita-springs", "Bonita Springs", "Bonita_Springs,_Florida"],
];
const SWFL_AREAS = [
  { "@type": "City", name: "Lehigh Acres, Florida" },
  ...CITIES.map(([, c]) => ({ "@type": "City", name: `${c}, Florida` })),
];

const PAGES = [
  {
    src: "index.html",
    out: "index.html",
    path: "/",
    title: "Rapid Septic Tank Pumping | Lehigh Acres & SW Florida",
    description:
      "Rapid Septic Tank Pumping is based in Lehigh Acres and serves Southwest Florida. Septic pump-outs from $399.99, 24-hour phone line. Call (239) 506-1163.",
    nav: "home",
    home: true,
  },
  {
    src: "septic-tank-pumping.html",
    out: "septic-tank-pumping-lehigh-acres/index.html",
    path: SERVICES.pumping.path,
    title: "Septic Tank Pumping in Lehigh Acres, FL | Rapid Septic Tank Pumping",
    description:
      "Septic tank pumping in Lehigh Acres, FL from $399.99: what changes the quote, how often to pump and what happens on the day. Call (239) 506-1163, open 24 hours.",
    nav: "pumping",
    service: SERVICES.pumping,
    crumb: "Septic Tank Pumping",
  },
  {
    src: "emergency-septic-service.html",
    out: "emergency-septic-service-lehigh-acres/index.html",
    path: SERVICES.emergency.path,
    title: "24-Hour Emergency Septic Lehigh Acres | Rapid Septic Tank Pumping",
    description:
      "Septic backing up in Lehigh Acres? Rapid Septic Tank Pumping is open 24 hours. What to do right now, common causes and how we respond. Call (239) 506-1163.",
    nav: "emergency",
    service: SERVICES.emergency,
    crumb: "Emergency Septic Service",
  },
  {
    src: "septic-tank-locating.html",
    out: "septic-tank-locating-lehigh-acres/index.html",
    path: SERVICES.locating.path,
    title: "Septic Tank Locating in Lehigh Acres, FL | Rapid Septic Tank Pumping",
    description:
      "Can't find your septic tank? Where to find septic tank location records in Lee County, clues to look for, and how Rapid Septic Tank Pumping locates buried lids.",
    nav: "locating",
    service: SERVICES.locating,
    crumb: "Septic Tank Locating",
  },
  ...CITIES.map(([slug, c]) => ({
    src: `city-${slug}.html`,
    out: `septic-tank-pumping-${slug}-fl/index.html`,
    path: `/septic-tank-pumping-${slug}-fl/`,
    title: `Septic Tank Pumping ${c} FL | Rapid Septic Tank Pumping`,
    description: `Septic tank pumping, septic tank cleaning and septic service in ${c}, FL from Rapid Septic Tank Pumping. Open 24 hours. Call (239) 506-1163.`,
    nav: "",
    service: { path: `/septic-tank-pumping-${slug}-fl/`, label: "Septic Tank Pumping", serviceType: "Septic tank pumping", cityName: c, wiki: slug },
    crumb: `Septic Tank Pumping ${c}`,
  })),
  { src: "svc-septic-tank-inspection.html", out: "septic-tank-inspection/index.html", path: SERVICES.inspection.path,
    title: "Septic Tank Inspection | Rapid Septic Tank Pumping",
    description: "Septic tank inspection in Southwest Florida for home sales and peace of mind: what's checked and when to get one. Rapid Septic Tank Pumping: (239) 506-1163.",
    nav: "", service: SERVICES.inspection, crumb: "Septic Tank Inspection" },
  { src: "svc-septic-tank-repair.html", out: "septic-tank-repair/index.html", path: SERVICES.repair.path,
    title: "Septic Tank Repair in SW Florida | Rapid Septic Tank Pumping",
    description: "Septic tank repair in Southwest Florida: lids, risers, baffles and pipes. Signs your tank needs repair. Open 24 hours. Call Rapid Septic Tank Pumping at (239) 506-1163.",
    nav: "", service: SERVICES.repair, crumb: "Septic Tank Repair" },
  { src: "svc-drain-field-repair.html", out: "drain-field-repair/index.html", path: SERVICES.drainfield.path,
    title: "Drain Field Repair in SW Florida | Rapid Septic Tank Pumping",
    description: "Soggy yard, odors or slow drains after rain? Signs of drain field failure in Southwest Florida and how we diagnose it. Call (239) 506-1163.",
    nav: "", service: SERVICES.drainfield, crumb: "Drain Field Repair" },
  { src: "svc-drain-field-replacement.html", out: "drain-field-replacement/index.html", path: SERVICES.drainfieldReplacement.path,
    title: "Drain Field Replacement in SW Florida | Rapid Septic Tank Pumping",
    description: "When a drain field has failed and can't be repaired, we replace it. Inspection first, repair when possible. Call Rapid Septic Tank Pumping at (239) 506-1163.",
    nav: "", service: SERVICES.drainfieldReplacement, crumb: "Drain Field Replacement" },
  { src: "svc-grease-trap-lift-station-pumping.html", out: "grease-trap-lift-station-pumping/index.html", path: SERVICES.grease.path,
    title: "Grease Trap & Lift Station Pumping | Rapid Septic Tank Pumping",
    description: "Commercial grease trap pumping and lift station pumping in Southwest Florida. Open 24 hours. Call Rapid Septic Tank Pumping at (239) 506-1163.",
    nav: "", service: SERVICES.grease, crumb: "Grease Trap & Lift Station Pumping" },
  { src: "septic-tank-pumping-cost.html", out: "septic-tank-pumping-cost/index.html", path: "/septic-tank-pumping-cost/",
    title: "Septic Tank Pumping Cost: $399.99+ | Rapid Septic Tank Pumping",
    description: "Septic tank pumping cost: $399.99 for 1-3 bedrooms, $449.99 for 4 bedrooms, $499.99 for 5 bedrooms. What changes the price. Call (239) 506-1163.",
    nav: "", crumb: "Septic Tank Pumping Cost" },

  { src: "first-time-septic-owner.html", out: "first-time-septic-owner-lehigh-acres/index.html", path: "/first-time-septic-owner-lehigh-acres/",
    title: "First Time Owning a Septic Tank in Lehigh Acres | Rapid Septic Tank Pumping",
    description: "New to a septic tank in Lehigh Acres? Confirm the house is on a tank, find records, and schedule a pump-out. From $399.99. Call (239) 506-1163.",
    nav: "", crumb: "First-Time Septic Owner Guide" },
  { src: "septic-guide-for-realtors.html", out: "septic-guide-for-lehigh-acres-realtors/index.html", path: "/septic-guide-for-lehigh-acres-realtors/",
    title: "Septic Guide for Lehigh Acres Realtors | Rapid Septic Tank Pumping",
    description: "A septic briefing for Realtors listing or selling Lehigh Acres homes: records, inspections, and timing around a contract. Call (239) 506-1163.",
    nav: "", crumb: "Septic Guide for Realtors" },
  { src: "buying-or-selling-home-with-septic.html", out: "buying-or-selling-a-home-with-a-septic-tank-lehigh-acres/index.html", path: "/buying-or-selling-a-home-with-a-septic-tank-lehigh-acres/",
    title: "Buying or Selling a Lehigh Acres Home With a Septic Tank | Rapid Septic Tank Pumping",
    description: "What buyers and sellers should do when a Lehigh Acres house has a septic tank. Inspections, pump-outs from $399.99. Call (239) 506-1163.",
    nav: "", crumb: "Buying or Selling a Home" },
  { src: "septic-for-builders-and-contractors.html", out: "septic-pumping-for-builders-and-contractors-lehigh-acres/index.html", path: "/septic-pumping-for-builders-and-contractors-lehigh-acres/",
    title: "Septic Pumping for Builders and Contractors in Lehigh Acres | Rapid Septic Tank Pumping",
    description: "Jobsite septic pumping, buried lids and inspections for builders and contractors in Lehigh Acres. Open 24 hours. Call (239) 506-1163.",
    nav: "", crumb: "Builders and Contractors" },
  { src: "septic-for-landlords.html", out: "septic-service-for-lehigh-acres-landlords/index.html", path: "/septic-service-for-lehigh-acres-landlords/",
    title: "Septic Service for Lehigh Acres Landlords and Rentals | Rapid Septic Tank Pumping",
    description: "Pump-outs between leases, tenant habits, and 24-hour backup service for Lehigh Acres rental homes. From $399.99. Call (239) 506-1163.",
    nav: "", crumb: "Landlords and Rentals" },
  { src: "drain-field-not-draining.html", out: "drain-field-not-draining-lehigh-acres/index.html", path: "/drain-field-not-draining-lehigh-acres/",
    title: "Drain Field Not Draining in Lehigh Acres | Rapid Septic Tank Pumping",
    description: "Wet or smelly yard over a Lehigh Acres drain field? We inspect first and repair when possible. Open 24 hours. Call (239) 506-1163.",
    nav: "", crumb: "Drain Field Not Draining" },
  { src: "septic-backup-in-the-house.html", out: "septic-backup-in-the-house-lehigh-acres/index.html", path: "/septic-backup-in-the-house-lehigh-acres/",
    title: "What to Do When a Septic Tank Backs Up in Lehigh Acres | Rapid Septic Tank Pumping",
    description: "Stop running water and call (239) 506-1163. Rapid is open 24 hours for a septic backup in a Lehigh Acres house.",
    nav: "", crumb: "Septic Backup in the House" },
  { src: "septic-maintenance-checklist.html", out: "septic-maintenance-checklist-lehigh-acres/index.html", path: "/septic-maintenance-checklist-lehigh-acres/",
    title: "Lehigh Acres Septic Maintenance Checklist | Rapid Septic Tank Pumping",
    description: "A short septic maintenance checklist for Lehigh Acres homes: pump-out dates, what not to flush, and when to call (239) 506-1163.",
    nav: "", crumb: "Maintenance Checklist" },
  { src: "hurricane-rainy-season-septic-prep.html", out: "hurricane-and-rainy-season-septic-prep-lehigh-acres/index.html", path: "/hurricane-and-rainy-season-septic-prep-lehigh-acres/",
    title: "Hurricane and Rainy-Season Septic Prep in Lehigh Acres | Rapid Septic Tank Pumping",
    description: "How to prep a Lehigh Acres septic tank for hurricane season and heavy rain. Pump before the yard floods. Call (239) 506-1163.",
    nav: "", crumb: "Hurricane and Rainy-Season Prep" },
  { src: "septic-for-property-managers.html", out: "septic-service-for-lehigh-acres-property-managers/index.html", path: "/septic-service-for-lehigh-acres-property-managers/",
    title: "Septic Service for Lehigh Acres Property Managers | Rapid Septic Tank Pumping",
    description: "Pump-out records, after-hours backups, and turnover inspections for property managers of Lehigh Acres homes. Call (239) 506-1163.",
    nav: "", crumb: "Property Managers" },


  { src: "septic-filter-cleaning.html", out: "septic-filter-cleaning-lehigh-acres/index.html", path: "/septic-filter-cleaning-lehigh-acres/",
    title: "Septic Outlet Filters in Lehigh Acres | Rapid Septic Tank Pumping",
    description: "Not every Lehigh Acres tank has an outlet filter. Ask Rapid to look at it on a pump-out. No standalone filter price. Call (239) 506-1163.",
    nav: "", crumb: "Septic Filter Cleaning" },
  { src: "why-we-pump-both-tanks.html", out: "why-we-pump-both-tanks-lehigh-acres/index.html", path: "/why-we-pump-both-tanks-lehigh-acres/",
    title: "Why Inlet and Outlet Sides of a Lehigh Acres Tank Both Need Pumping | Rapid Septic Tank Pumping",
    description: "Rapid empties sludge and scum, not just the liquid, and checks the inlet and outlet. Pump-outs from $399.99. Call (239) 506-1163.",
    nav: "", crumb: "Inlet and Outlet Pumping" },
  { src: "drain-field-dos-and-donts.html", out: "drain-field-dos-and-donts-lehigh-acres/index.html", path: "/drain-field-dos-and-donts-lehigh-acres/",
    title: "Drain Field Do's and Don'ts in Lehigh Acres | Rapid Septic Tank Pumping",
    description: "Keep oil and wet wipes out of the drains, use septic-safe toilet paper, go easy on bleach, and stay off the drain field. Call (239) 506-1163.",
    nav: "", crumb: "Drain Field Do's and Don'ts" },
  { src: "sewage-smell.html", out: "sewage-smell-in-yard-or-house-lehigh-acres/index.html", path: "/sewage-smell-in-yard-or-house-lehigh-acres/",
    title: "Sewage Smell in a Lehigh Acres House or Yard | Rapid Septic Tank Pumping",
    description: "A sewage odor in the house or yard is a reason to call Rapid, open 24 hours. Stop running water if a backup starts. Call (239) 506-1163.",
    nav: "", crumb: "Sewage Smell" },
  { src: "gurgling-and-slow-drains.html", out: "gurgling-and-slow-drains-lehigh-acres/index.html", path: "/gurgling-and-slow-drains-lehigh-acres/",
    title: "Gurgling Pipes and Slow Drains in Lehigh Acres | Rapid Septic Tank Pumping",
    description: "A gurgle or a slow drain can mean the tank needs to be opened. Rapid is open 24 hours. Call (239) 506-1163.",
    nav: "", crumb: "Gurgling and Slow Drains" },
  { src: "wet-spots-green-grass.html", out: "wet-spots-green-grass-over-drain-field-lehigh-acres/index.html", path: "/wet-spots-green-grass-over-drain-field-lehigh-acres/",
    title: "Wet Spots or Green Grass Over a Lehigh Acres Drain Field | Rapid Septic Tank Pumping",
    description: "A soft or extra-green strip over a Lehigh Acres drain field may be rain — or the field showing itself. Call Rapid at (239) 506-1163.",
    nav: "", crumb: "Wet Spots or Green Grass" },
  { src: "septic-alarm-going-off.html", out: "septic-alarm-going-off-lehigh-acres/index.html", path: "/septic-alarm-going-off-lehigh-acres/",
    title: "When a Septic Alarm Is Going Off in Lehigh Acres | Rapid Septic Tank Pumping",
    description: "If a septic or lift-station alarm is on, ease off water and call Rapid, open 24 hours, at (239) 506-1163. Lift station pumping is quoted on the call.",
    nav: "", crumb: "Septic Alarm" },
  { src: "cant-find-septic-tank-lid.html", out: "cant-find-septic-tank-lid-lehigh-acres/index.html", path: "/cant-find-septic-tank-lid-lehigh-acres/",
    title: "Can't Find the Septic Tank Lid in Lehigh Acres? | Rapid Septic Tank Pumping",
    description: "Don't dig test holes. Rapid locates buried septic lids, usually on the same visit as a pump-out, quoted on the call. Call (239) 506-1163.",
    nav: "", crumb: "Can't Find the Tank Lid" },
  { src: "garbage-disposal-and-water-softener.html", out: "garbage-disposal-and-water-softener-septic-lehigh-acres/index.html", path: "/garbage-disposal-and-water-softener-septic-lehigh-acres/",
    title: "Garbage Disposals and Water Softeners on a Lehigh Acres Septic Tank | Rapid Septic Tank Pumping",
    description: "A disposal adds solids and a softener can add recharge water. You may need a pump-out sooner. From $399.99. Call (239) 506-1163.",
    nav: "", crumb: "Garbage Disposal and Water Softener" },
  { src: "pools-irrigation-and-septic.html", out: "pools-irrigation-and-septic-lehigh-acres/index.html", path: "/pools-irrigation-and-septic-lehigh-acres/",
    title: "Pools and Irrigation Near a Lehigh Acres Septic System | Rapid Septic Tank Pumping",
    description: "Don't build or drain a pool on the drain field, and don't soak it with sprinklers. Call Rapid at (239) 506-1163 before you break ground.",
    nav: "", crumb: "Pools and Irrigation" },

  {
    src: "privacy.html",
    out: "privacy/index.html",
    path: "/privacy/",
    title: "Privacy Policy | Rapid Septic Tank Pumping",
    description: "Our Privacy Policy has moved to /privacy-policy/.",
    nav: "",
    crumb: "Privacy",
    noindex: true, // stub that points to /privacy-policy/; kept out of the index and the sitemap
  },
  {
    src: "privacy-policy.html",
    out: "privacy-policy/index.html",
    path: "/privacy-policy/",
    title: "Privacy Policy | Rapid Septic Tank Pumping",
    description: "Privacy Policy for Rapid Septic Tank Pumping (operated by Express Septic Tank Pumping LLC), including SMS consent and mobile information sharing practices.",
    nav: "",
    crumb: "Privacy Policy",
  },
  {
    src: "terms.html",
    out: "terms/index.html",
    path: "/terms/",
    title: "SMS Terms & Conditions | Rapid Septic Tank Pumping",
    description: "SMS Terms & Conditions for Rapid Septic Tank Pumping customer text messages (operated by Express Septic Tank Pumping LLC). STOP/HELP, message frequency, and privacy.",
    nav: "",
    crumb: "SMS Terms",
  },
  {
    src: "quote.html",
    out: "quote/index.html",
    path: "/quote/",
    title: "Request a Quote | Rapid Septic Tank Pumping",
    description: "Request septic service or a quote from Rapid Septic Tank Pumping. Send your request online and we'll confirm your appointment. Call (239) 506-1163.",
    nav: "",
    crumb: "Request a Quote",
    noindex: true,
  },
  {
    src: "404.html",
    out: "404.html",
    path: "/404.html",
    title: "Page Not Found | Rapid Septic Tank Pumping",
    description: "This page doesn't exist. Call Rapid Septic Tank Pumping at (239) 506-1163 or go back to the homepage.",
    nav: "",
    noindex: true,
  },
];

/* ================= Service types for guide pages and the cost page ================= */
const GS = {
  pump: { label: "Septic Tank Pumping", serviceType: "Septic tank pumping" },
  emergency: { label: "Emergency Septic Service", serviceType: "Emergency septic service" },
  locating: { label: "Septic Tank Locating", serviceType: "Septic tank locating" },
  inspection: { label: "Septic Tank Inspection", serviceType: "Septic tank inspection" },
  drainfield: { label: "Drain Field Repair", serviceType: "Drain field repair" },
};
const GUIDE_SERVICE = {
  "/first-time-septic-owner-lehigh-acres/": GS.pump,
  "/septic-guide-for-lehigh-acres-realtors/": GS.inspection,
  "/buying-or-selling-a-home-with-a-septic-tank-lehigh-acres/": GS.inspection,
  "/septic-pumping-for-builders-and-contractors-lehigh-acres/": GS.pump,
  "/septic-service-for-lehigh-acres-landlords/": GS.pump,
  "/drain-field-not-draining-lehigh-acres/": GS.drainfield,
  "/septic-backup-in-the-house-lehigh-acres/": GS.emergency,
  "/septic-maintenance-checklist-lehigh-acres/": GS.pump,
  "/hurricane-and-rainy-season-septic-prep-lehigh-acres/": GS.pump,
  "/septic-service-for-lehigh-acres-property-managers/": GS.pump,
  "/septic-filter-cleaning-lehigh-acres/": GS.pump,
  "/why-we-pump-both-tanks-lehigh-acres/": GS.pump,
  "/drain-field-dos-and-donts-lehigh-acres/": GS.drainfield,
  "/sewage-smell-in-yard-or-house-lehigh-acres/": GS.emergency,
  "/gurgling-and-slow-drains-lehigh-acres/": GS.pump,
  "/wet-spots-green-grass-over-drain-field-lehigh-acres/": GS.drainfield,
  "/septic-alarm-going-off-lehigh-acres/": GS.emergency,
  "/cant-find-septic-tank-lid-lehigh-acres/": GS.locating,
  "/garbage-disposal-and-water-softener-septic-lehigh-acres/": GS.pump,
  "/pools-irrigation-and-septic-lehigh-acres/": GS.pump,
  "/septic-tank-pumping-cost/": { ...GS.pump, area: "SWFL" },
};
for (const pg of PAGES) if (GUIDE_SERVICE[pg.path]) pg.guideService = GUIDE_SERVICE[pg.path];

/* ================= Components ================= */
const brandMark = (lazy) =>
  `<img class="brand-mark" src="/assets/logo-mark.svg" alt="" width="36" height="36"${lazy ? ' loading="lazy"' : ""}>`;
const brand = (current, lazy) => `<a class="brand" href="/"${current ? ' aria-current="page"' : ""}>
      ${brandMark(lazy)}
      <span class="brand-name"><strong>${SITE.name}</strong><span>Lehigh Acres, FL</span></span>
    </a>`;

const callBtn = (loc, label = `Call ${SITE.phoneDisplay}`, cls = "btn btn-call") =>
  `<a class="${cls}" href="tel:${SITE.phoneTel}" data-track="call_click" data-loc="${loc}">${icon("phone")} ${label}</a>`;
const quoteBtn = (loc, cls = "btn btn-ghost", label = "Get a Quote") =>
  `<a class="${cls}" href="/#quote" data-track="quote_click" data-loc="${loc}">${label}</a>`;

function header(nav) {
  const cur = (k) => (nav === k ? ' aria-current="page"' : "");
  const links = [
    ["pumping", SERVICES.pumping.path, "Septic Pumping"],
    ["emergency", SERVICES.emergency.path, "24/7 Emergency"],
    ["locating", SERVICES.locating.path, "Tank Locating"],
    ["faq", "/#faq", "FAQ"],
  ];
  const li = links.map(([k, href, t]) => `<li><a href="${href}"${cur(k)}>${t}</a></li>`).join("");
  return `<a class="skip-link" href="#main">Skip to main content</a>
<header class="site-header">
  <div class="container header-inner">
    ${brand(nav === "home")}
    <nav class="primary-nav" aria-label="Main"><ul>${li}</ul></nav>
    <a class="header-phone" href="tel:${SITE.phoneTel}" data-track="call_click" data-loc="header"><small>${SITE.open24h ? "Open 24 hours" : "Call"}</small><strong>${SITE.phoneDisplay}</strong></a>
    ${quoteBtn("header", "btn btn-call btn-sm header-quote")}
    <a class="header-call-icon" href="tel:${SITE.phoneTel}" data-track="call_click" data-loc="header_mobile">${icon("phone")}<span class="visually-hidden">Call ${SITE.name} at ${SITE.phoneDisplay}</span></a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="mobile-nav" aria-label="Open menu">
      <svg class="icon-open" aria-hidden="true" focusable="false"><use href="#i-menu"/></svg>
      <svg class="icon-close" aria-hidden="true" focusable="false"><use href="#i-close"/></svg>
    </button>
  </div>
  <nav class="mobile-nav" id="mobile-nav" aria-label="Mobile" hidden>
    <ul><li><a href="/">Home</a></li>${li}<li><a href="/#quote">Get a Quote</a></li></ul>
    ${callBtn("mobile_menu")}
  </nav>
  <div class="express-operator-bar">
    <div class="container">
      <p class="express-operator">Operated by Express Septic Tank Pumping LLC · Text or call <a href="tel:+12394513261">(239) 451-3261</a></p>
    </div>
  </div>
</header>`;
}

function googleLinkItems(loc) {
  if (!SITE.gbpUrl) return "";
  const review = SITE.gbpReviewUrl
    ? `<li><a href="${SITE.gbpReviewUrl}" target="_blank" rel="noopener" data-track="review_click" data-loc="${loc}">Leave a Google review</a></li>`
    : "";
  return `<li><a href="${SITE.gbpUrl}" target="_blank" rel="noopener" data-track="gbp_click" data-loc="${loc}">View ${SITE.name} on Google</a></li>${review}`;
}

function footer() {
  return `<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-brand">
        ${brand(false, true)}
        <p>Residential and commercial septic tank pumping, septic tank cleaning, emergency septic service and septic tank locating in Lehigh Acres and nearby Southwest Florida.</p>
        <a class="footer-phone" href="tel:${SITE.phoneTel}" data-track="call_click" data-loc="footer">${SITE.phoneDisplay}</a>
        <p class="footer-express">Operated by Express Septic Tank Pumping LLC · Text or call <a href="tel:+12394513261">(239) 451-3261</a></p>
        <p class="footer-license">Work performed under FL Certified Plumbing Contractor Raymond F. Dibble, License <a href="https://www.myfloridalicense.com/wl11.asp?mode=0&amp;SID=&amp;brd=&amp;typ=" rel="noopener">#CFC020332</a>, licensed since 1981.</p>
        <p class="footer-meta">${SITE.address.city}, ${SITE.address.region}<br>${SITE.hours}<br><a href="mailto:${SITE.email}">${SITE.email}</a></p>
        <p class="footer-sms">Text <strong>BOOK</strong> to <a href="sms:+12394513261?&amp;body=BOOK">(239) 451-3261</a> to get our online booking link. Msg &amp; data rates may apply. Reply STOP to opt out. <a href="/privacy-policy/">Privacy Policy</a>.</p>
      </div>
      <div>
        <h2>Services</h2>
        <ul>
          <li><a href="${SERVICES.pumping.path}">Septic tank pumping</a></li>
          <li><a href="${SERVICES.pumping.path}">Septic tank cleaning</a></li>
          <li><a href="${SERVICES.emergency.path}">Emergency septic service</a></li>
          <li><a href="${SERVICES.locating.path}">Septic tank locating</a></li>
          <li><a href="${SERVICES.inspection.path}">Septic tank inspection</a></li>
          <li><a href="${SERVICES.repair.path}">Septic tank repair</a></li>
          <li><a href="${SERVICES.drainfield.path}">Drain field repair</a></li>
          <li><a href="${SERVICES.drainfieldReplacement.path}">Drain field replacement</a></li>
          <li><a href="${SERVICES.grease.path}">Grease trap &amp; lift station pumping</a></li>
          <li><a href="/septic-tank-pumping-cost/">Septic tank pumping cost</a></li>
        </ul>
      </div>
      <div>
        <h2>Service areas</h2>
        <ul>
          <li><a href="${SERVICES.pumping.path}">Lehigh Acres</a></li>
          ${CITIES.map(([slug, c]) => `<li><a href="/septic-tank-pumping-${slug}-fl/">${c}</a></li>`).join("\n          ")}
        </ul>
      </div>
      <div>
        <h2>Guides</h2>
        <ul>
          <li><a href="/first-time-septic-owner-lehigh-acres/">First-time septic owner</a></li>
          <li><a href="/septic-guide-for-lehigh-acres-realtors/">Guide for Realtors</a></li>
          <li><a href="/buying-or-selling-a-home-with-a-septic-tank-lehigh-acres/">Buying or selling a home</a></li>
          <li><a href="/septic-pumping-for-builders-and-contractors-lehigh-acres/">Builders and contractors</a></li>
          <li><a href="/septic-service-for-lehigh-acres-landlords/">Landlords and rentals</a></li>
          <li><a href="/septic-service-for-lehigh-acres-property-managers/">Property managers</a></li>
          <li><a href="/drain-field-not-draining-lehigh-acres/">Drain field not draining</a></li>
          <li><a href="/septic-backup-in-the-house-lehigh-acres/">Backup in the house</a></li>
          <li><a href="/septic-maintenance-checklist-lehigh-acres/">Maintenance checklist</a></li>
          <li><a href="/hurricane-and-rainy-season-septic-prep-lehigh-acres/">Hurricane and rainy-season prep</a></li>
          <li><a href="/septic-filter-cleaning-lehigh-acres/">Outlet filters</a></li>
          <li><a href="/why-we-pump-both-tanks-lehigh-acres/">Inlet and outlet pumping</a></li>
          <li><a href="/drain-field-dos-and-donts-lehigh-acres/">Drain field do's and don'ts</a></li>
          <li><a href="/sewage-smell-in-yard-or-house-lehigh-acres/">Sewage smell</a></li>
          <li><a href="/gurgling-and-slow-drains-lehigh-acres/">Gurgling and slow drains</a></li>
          <li><a href="/wet-spots-green-grass-over-drain-field-lehigh-acres/">Wet spots or green grass</a></li>
          <li><a href="/septic-alarm-going-off-lehigh-acres/">Septic alarm</a></li>
          <li><a href="/cant-find-septic-tank-lid-lehigh-acres/">Can't find the tank lid</a></li>
          <li><a href="/garbage-disposal-and-water-softener-septic-lehigh-acres/">Disposals and softeners</a></li>
          <li><a href="/pools-irrigation-and-septic-lehigh-acres/">Pools and irrigation</a></li>
        </ul>
      </div>
      <div>
        <h2>Company</h2>
        <ul>
          <li><a href="/#quote">Get a quote</a></li>
          <li><a href="/#service-area">Service area</a></li>
          <li><a href="/#faq">Septic FAQ</a></li>
          ${googleLinkItems("footer")}
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <p>&copy; ${YEAR} EXPRESS SEPTIC TANK PUMPING LLC (dba Rapid Septic Tank Pumping). Serving Lehigh Acres and Southwest Florida.</p>
      <p><a href="/privacy-policy/">Privacy Policy</a> · <a href="/terms/">SMS Terms</a></p>
    </div>
  </div>
</footer>
<div class="action-bar">
  ${callBtn("sticky_bar", "Call Now")}
  ${quoteBtn("sticky_bar", "btn btn-ghost", "Get Quote")}
</div>`;
}

function picture(p, { lazy = true, sizes = "(min-width: 1000px) 380px, (min-width: 700px) 50vw, 100vw", priority = false } = {}) {
  const set = (ext) => p.widths.map((w) => `/assets/img/${p.name}-${w}.${ext} ${w}w`).join(", ");
  const big = p.widths.at(-1);
  const load = priority ? ' fetchpriority="high"' : lazy ? ' loading="lazy"' : "";
  return `<picture>
      <source type="image/avif" srcset="${set("avif")}" sizes="${sizes}">
      <source type="image/webp" srcset="${set("webp")}" sizes="${sizes}">
      <img src="/assets/img/${p.name}-${big}.jpg" srcset="${set("jpg")}" sizes="${sizes}" width="${p.width}" height="${p.height}" alt="${esc(p.alt)}" decoding="async"${load}>
    </picture>`;
}

const HERO_SIZES = "(min-width: 900px) 520px, calc(100vw - 40px)";

function heroMedia() {
  if (SITE.heroPhoto) {
    return `<figure class="hero-media is-photo">
      ${picture(SITE.heroPhoto, { lazy: false, priority: true, sizes: HERO_SIZES })}
      ${SITE.heroPhoto.caption ? `<figcaption>${esc(SITE.heroPhoto.caption)}</figcaption>` : ""}
    </figure>`;
  }
  return `<figure class="hero-media">
      <img src="/assets/truck-illustration.svg" width="640" height="340" alt="Illustration of a septic vacuum pump truck" fetchpriority="high">
      <figcaption><span>Septic pumping</span><span>Emergency service</span><span>Tank locating</span></figcaption>
    </figure>`;
}

function heroPreload() {
  if (!SITE.heroPhoto) return "";
  const p = SITE.heroPhoto;
  const set = p.widths.map((w) => `/assets/img/${p.name}-${w}.avif ${w}w`).join(", ");
  return `<link rel="preload" as="image" type="image/avif" imagesrcset="${set}" imagesizes="${HERO_SIZES}" fetchpriority="high">`;
}

function trustStats() {
  const t = SITE.trust || {};
  const items = [];
  if (SITE.gbpRating && SITE.gbpReviewCount)
    items.push([`${SITE.gbpRating}★`, `${SITE.gbpReviewCount} Google reviews`]);
  if (t.yearsInBusiness) items.push([`${t.yearsInBusiness}+`, "years in business"]);
  if (t.jobsCompleted) items.push([t.jobsCompleted, "jobs completed"]);
  if (t.license) items.push(["Licensed", esc(t.license)]);
  if (!items.length) return "";
  if (items.length === 1 && SITE.gbpRating && SITE.gbpUrl) {
    return `<section class="rating-strip" aria-label="Google rating">
  <div class="container"><a href="${SITE.gbpUrl}" target="_blank" rel="noopener" data-track="gbp_click" data-loc="rating_strip"><span class="stars" aria-hidden="true">★★★★★</span> <strong>${SITE.gbpRating}</strong> from ${SITE.gbpReviewCount} Google reviews <span class="rating-more">Read reviews ${icon("arrow")}</span></a></div>
</section>`;
  }
  return `<section class="stats" aria-label="${SITE.name} at a glance">
  <div class="container"><dl class="stats-list">${items
    .map(([v, l]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`)
    .join("")}</dl></div>
</section>`;
}

function gallerySection() {
  if (!SITE.gallery || !SITE.gallery.length) return "";
  const items = SITE.gallery
    .map((p) => `<figure class="gallery-item">
      ${picture(p)}
      ${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ""}
    </figure>`)
    .join("\n    ");
  return `<section class="section" id="our-work" aria-labelledby="work-heading">
  <div class="container">
    <div class="section-head">
      <p class="eyebrow">Our equipment &amp; work</p>
      <h2 id="work-heading">Real trucks. Real jobs in Lehigh Acres.</h2>
      <p class="section-lead">Photos from our own equipment and septic jobs around Lee County.</p>
    </div>
    <div class="gallery">
    ${items}
    </div>
  </div>
</section>`;
}

function reviewsSection() {
  const reviews = SITE.reviews || [];
  if (!SITE.gbpUrl && !reviews.length) return "";
  const rating =
    SITE.gbpRating && SITE.gbpReviewCount
      ? `<p class="rating-summary"><span class="stars" aria-hidden="true">★★★★★</span> <strong>${SITE.gbpRating} out of 5</strong> from ${SITE.gbpReviewCount} Google reviews</p>`
      : "";
  const cards = reviews
    .map((r) => `<figure class="review-card">
        ${icon("quote")}
        <blockquote><p>${esc(r.text)}</p></blockquote>
        <figcaption>${r.rating ? `<span class="stars" aria-label="${r.rating} out of 5 stars">${"★".repeat(r.rating)}</span>` : ""}<strong>${esc(r.author)}</strong><span class="review-src">Google review${r.date ? ` · ${esc(r.date)}` : ""}</span></figcaption>
      </figure>`)
    .join("\n      ");
  const ctas = [
    SITE.gbpUrl
      ? `<a class="btn btn-dark" href="${SITE.gbpUrl}" target="_blank" rel="noopener" data-track="gbp_click" data-loc="reviews">${icon("external")} Read Our Google Reviews</a>`
      : "",
    SITE.gbpReviewUrl
      ? `<a class="btn btn-line" href="${SITE.gbpReviewUrl}" target="_blank" rel="noopener" data-track="review_click" data-loc="reviews">${icon("star")} Leave a Review</a>`
      : "",
  ].join("");
  return `<section class="section section-alt" id="reviews" aria-labelledby="reviews-heading">
  <div class="container">
    <div class="section-head center">
      <p class="eyebrow">Google reviews</p>
      <h2 id="reviews-heading">What customers say about ${SITE.name}</h2>
      ${rating}
    </div>
    ${cards ? `<div class="review-grid">\n      ${cards}\n    </div>` : ""}
    ${ctas ? `<div class="center-ctas">${ctas}</div>` : ""}
  </div>
</section>`;
}

function areaContext(page) {
  if (page.home) return { heading: "Need septic service in Lehigh Acres or Southwest Florida?", where: "Lehigh Acres and nearby Southwest Florida" };
  const city = page.service && page.service.cityName;
  if (city) return { heading: `Need septic service in ${city}?`, where: `${city} and nearby areas` };
  if ((page.service && page.service.area === "SWFL") || (page.guideService && page.guideService.area === "SWFL"))
    return { heading: "Need septic service in Southwest Florida?", where: "Lehigh Acres and nearby Southwest Florida" };
  return { heading: "Need septic service in Lehigh Acres?", where: "Lehigh Acres and nearby Lee County" };
}

function quoteSection(page) {
  const ctx = areaContext(page);
  return `<section class="section section-dark" id="quote" aria-labelledby="quote-heading">
  <div class="container contact-grid">
    <div>
      <p class="eyebrow">Get a quote</p>
      <h2 id="quote-heading">${ctx.heading}</h2>
      <p class="section-lead">We're open 24 hours, and calling is the fastest way to get on the schedule. Prefer to write? Send your request online and we'll confirm your appointment.</p>
      <a class="big-call" href="tel:${SITE.phoneTel}" data-track="call_click" data-loc="quote_section">
        ${icon("phone")}
        <span><small>Call ${SITE.name}</small><strong>${SITE.phoneDisplay}</strong></span>
      </a>
      <ul class="checks">
        <li>${icon("check")}<span>Pump-outs, tank cleaning and septic backups</span></li>
        <li>${icon("check")}<span>Help finding buried tank lids</span></li>
        <li>${icon("check")}<span>${ctx.where}</span></li>
        <li>${icon("check")}<span>${SITE.hours}</span></li>
      </ul>
      <p class="contact-email">Prefer email? <a href="mailto:${SITE.email}">${SITE.email}</a></p>
      <div class="sms-opt-in" id="sms-opt-in">
        <p class="sms-opt-in-title">Book by text</p>
        <p class="sms-opt-in-operator">Operated by Express Septic Tank Pumping LLC · Text or call <a href="tel:+12394513261">(239) 451-3261</a></p>
        <p><strong>Text BOOK to (239) 451-3261</strong> to get our online booking link. By texting BOOK, you agree to receive text messages from Express Septic Tank Pumping LLC about your booking request. Msg &amp; data rates may apply. Msg frequency varies. Reply HELP for help, STOP to opt out. Consent is not a condition of purchase. See our <a href="/privacy-policy/">Privacy Policy</a>.</p>
      </div>
    </div>
    <div class="form-card request-card">
      <h3>Request service or a quote</h3>
      <p class="form-intro">Send us your request and we'll confirm your appointment.</p>
      <div class="sms-consent" id="sms-consent">
        <label for="sms-consent-checkbox">
          <input type="checkbox" id="sms-consent-checkbox" name="sms_consent" value="yes">
          <span>I agree to receive text messages from Express Septic Tank Pumping LLC at the number provided about my quote, appointment scheduling, arrival times and service updates. Msg frequency varies. Msg &amp; data rates may apply. Reply HELP for help, STOP to opt out. Consent is not a condition of purchase. See our <a href="/privacy-policy/">Privacy Policy</a> and <a href="/terms/">SMS Terms</a>.</span>
        </label>
      </div>
      <iframe class="request-frame" src="https://book.servicem8.com/request_booking?uuid=019fca12-b6bf-721c-8a2b-41d89e1a1b5b" title="Request service or a quote" loading="lazy"></iframe>
      <a class="btn btn-dark btn-block request-open" href="https://book.servicem8.com/request_booking?uuid=019fca12-b6bf-721c-8a2b-41d89e1a1b5b" target="_blank" rel="noopener" data-track="request_click" data-loc="quote_section">Open the request form</a>
      <p class="form-note">Form not showing? Use the button above. Septic backing up right now? Please call <a href="tel:${SITE.phoneTel}">${SITE.phoneDisplay}</a> instead. See our <a href="/privacy-policy/">privacy policy</a> and <a href="/terms/">SMS terms</a>.</p>
    </div>
  </div>
</section>`;
}

/* ================= Quick answer blocks ================= */
const money = (v) => "$" + v;
function priceLead() {
  const t = SITE.pricing.pumpOut;
  const plural = (x) => x.short.replace(" bedroom", " bedrooms");
  return `$${t[0].price} for a ${t[0].short} home, $${t[1].price} for ${plural(t[1])} and $${t[2].price} for ${plural(t[2])}`;
}
const PHONE_NOTE = "We answer the phone 24 hours a day, 7 days a week. That is phone availability, not a guaranteed arrival time: when you call, we'll tell you when we can realistically be there.";
const SERVICE_QA = {
  "/emergency-septic-service-lehigh-acres/": {
    q: "Does Rapid handle septic emergencies and backups?",
    a: "Yes. Septic backups get priority on the schedule. Stop using water and call. Emergency and backup work is quoted on the call; when a routine pump-out is all the tank needs, the standard prices below apply.",
  },
  "/septic-tank-locating-lehigh-acres/": {
    q: "How much does septic tank locating cost?",
    a: "Finding a buried lid is usually done on the same visit as a pump-out and is quoted on the call. If you're also having the tank pumped, the standard pump-out prices are below.",
  },
  "/septic-tank-inspection/": {
    q: "How much does a septic tank inspection cost?",
    a: "An inspection is quoted on the call. It's often done together with a pump-out, because an empty tank is the easiest to check. The standard pump-out prices are below.",
  },
  "/septic-tank-repair/": {
    q: "How much does septic tank repair cost?",
    a: "Repair prices depend on what is wrong, so they're quoted after we see the tank. Most repairs start with a pump-out so the problem can be seen. The standard pump-out prices are below.",
  },
  "/drain-field-repair/": {
    q: "How much does drain field repair cost?",
    a: "Drain field work is quoted after an inspection, because the cost depends on what is failing: the tank, the lines or the field itself. The first step is usually a pump-out and check. The standard pump-out prices are below.",
  },
  "/drain-field-replacement/": {
    q: "How much does drain field replacement cost?",
    a: "Replacement is quoted after we inspect the system, and we repair the field instead when that will work. An inspection usually starts with a pump-out. The standard pump-out prices are below.",
  },
  "/grease-trap-lift-station-pumping/": {
    q: "How much does grease trap or lift station pumping cost?",
    a: "Commercial grease trap and lift station pumping is quoted on the call, because it depends on the size of the trap or wet well and how it is reached. Home septic tank pump-out prices are on our cost page.",
    noPrices: true,
  },
};

function quickAnswer(page) {
  const tiers = SITE.pricing.pumpOut;
  const costLink = '<a href="/septic-tank-pumping-cost/">See the full septic tank pumping cost page</a>';
  const lead = priceLead();
  const city = page.service && page.service.cityName;
  let q, a, noPrices = false;
  if (page.home) {
    q = "Who pumps septic tanks in Lehigh Acres and Southwest Florida, and what does it cost?";
    a = `${SITE.name} is a septic company based in Lehigh Acres. We pump and clean residential and commercial septic tanks in Lehigh Acres and nearby Southwest Florida communities. A standard residential pump-out is ${lead}.`;
  } else if (page.path === SERVICES.pumping.path) {
    q = "How much does septic tank pumping cost in Lehigh Acres?";
    a = `At ${SITE.name}, a standard pump-out in Lehigh Acres is ${lead}. The tank is emptied of sludge, scum and liquid, and we tell you what we saw.`;
  } else if (city) {
    q = `How much does septic tank pumping cost in ${city}?`;
    a = `${SITE.name}'s standard pump-out prices are ${lead}. Call with your ${city} address and home size and we'll confirm the price and when we can get there.`;
  } else if (SERVICE_QA[page.path]) {
    ({ q, a } = SERVICE_QA[page.path]);
    noPrices = !!SERVICE_QA[page.path].noPrices;
  } else return "";
  const chips = noPrices ? "" : `<ul class="qa-prices" aria-label="Standard septic tank pump-out prices">${tiers.map((t) => `<li><span>${t.label}</span><strong>${money(t.price)}</strong></li>`).join("")}</ul>`;
  const factors = noPrices ? "" : '<p class="qa-factors"><strong>What can change the quote:</strong> tank size, a buried lid that has to be located and dug up, a long time since the last pump-out, or extra work such as repairs or an emergency backup. We confirm the price before we come out.</p>';
  return `<section class="quick-answer" aria-labelledby="qa-heading">
  <div class="container">
    <div class="qa-card">
      <p class="eyebrow">Quick answer</p>
      <h2 id="qa-heading">${esc(q)}</h2>
      <p class="qa-lead">${a}</p>
      ${chips}
      ${factors}
      <p class="qa-phone">${icon("clock")}<span>${PHONE_NOTE}</span></p>
      <p class="qa-links">${costLink} · <a href="tel:${SITE.phoneTel}" data-track="call_click" data-loc="quick_answer">Call ${SITE.phoneDisplay}</a></p>
    </div>
  </div>
</section>`;
}

/* ================= Structured data ================= */
const ALL_DAY = {
  "@type": "OpeningHoursSpecification",
  dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  opens: "00:00",
  closes: "23:59",
};

function businessNode(lastmod) {
  const a = SITE.address;
  const node = {
    "@type": "HomeAndConstructionBusiness",
    "@id": `${SITE.url}/#business`,
    name: SITE.name,
    url: `${SITE.url}/`,
    telephone: SITE.phoneSchema,
    email: SITE.email,
    logo: `${SITE.url}/assets/apple-touch-icon.png`,
    image: `${SITE.url}/assets/og-rapid-septic-tank-pumping.jpg`,
    description:
      "Residential and commercial septic tank pumping, septic tank cleaning, septic repair, drain field repair and replacement, 24-hour emergency septic service and septic tank locating in Lehigh Acres and nearby Southwest Florida.",
    // Service-area business: city/state only. ORyan asked to keep the street address hidden (2026-12-12).
    address: { "@type": "PostalAddress", addressLocality: a.city, addressRegion: a.region, addressCountry: a.country },
    areaServed: [
      { "@type": "City", name: "Lehigh Acres, Florida", sameAs: "https://en.wikipedia.org/wiki/Lehigh_Acres,_Florida" },
      { "@type": "AdministrativeArea", name: "Lee County, Florida", sameAs: "https://en.wikipedia.org/wiki/Lee_County,_Florida" },
      ...CITIES.map(([, c, w]) => ({ "@type": "City", name: `${c}, Florida`, sameAs: `https://en.wikipedia.org/wiki/${w}` })),
      { "@type": "AdministrativeArea", name: "Collier County, Florida", sameAs: "https://en.wikipedia.org/wiki/Collier_County,_Florida" },
    ],
    knowsAbout: ["Septic tank pumping", "Residential septic tank pumping", "Commercial septic tank pumping", "Septic tank cleaning", "Septic pump-outs", "Septic tank inspection", "Septic repair", "Drain field repair", "Drain field replacement", "Emergency septic service", "Septic system backups", "Septic tank locating", "Grease trap pumping", "Lift station pumping"],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Septic services",
      itemListElement: Object.values(SERVICES).map((s) => ({ "@type": "Offer", itemOffered: { "@id": `${SITE.url}${s.path}#service` } })),
    },
  };
  if (SITE.alternateName) node.alternateName = SITE.alternateName;
  if (SITE.open24h) node.openingHoursSpecification = [ALL_DAY];
  const gbpCanonical = SITE.gbpMapsUrl || SITE.gbpUrl;
  node.sameAs = [gbpCanonical, SITE.facebookUrl].filter(Boolean);
  if (gbpCanonical) node.hasMap = gbpCanonical;
  if (lastmod) node.dateModified = lastmod;
  // No aggregateRating or Review markup: Google treats ratings a business marks up about itself as
  // self-serving and ignores them. The rating is shown visibly on the page instead.
  return node;
}

function extractFaq(html) {
  const out = [];
  const re = /<details class="faq-item"[^>]*>\s*<summary>([\s\S]*?)<\/summary>\s*<div class="faq-answer">([\s\S]*?)<\/div>\s*<\/details>/g;
  const text = (s) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").replace(/&amp;/g, "&").trim();
  let m;
  while ((m = re.exec(html))) out.push({ q: text(m[1]), a: text(m[2]) });
  return out;
}

const OFFER_PAGES = new Set([SERVICES.pumping.path, "/septic-tank-pumping-cost/"]);
function pumpOutOffers(url) {
  return SITE.pricing.pumpOut.map((t) => ({
    "@type": "Offer",
    name: `Standard septic tank pump-out, ${t.label}`,
    price: t.price,
    priceCurrency: SITE.pricing.currency,
    url,
  }));
}

function serviceNode(page, pageUrl) {
  // Service pages, city pumping pages, guides and the cost page all get a Service node.
  const sv = page.service || page.guideService;
  if (!sv) return null;
  const city = page.service && page.service.cityName;
  const swfl = sv.area === "SWFL";
  const node = {
    "@type": "Service",
    "@id": `${pageUrl}#service`,
    name: city ? `${sv.label} in ${city}, FL` : swfl ? `${sv.label} in Southwest Florida` : `${sv.label} in Lehigh Acres, FL`,
    serviceType: sv.serviceType,
    url: pageUrl,
    provider: { "@id": `${SITE.url}/#business` },
    areaServed: city ? { "@type": "City", name: `${city}, Florida` } : swfl ? SWFL_AREAS : { "@type": "City", name: "Lehigh Acres, Florida" },
  };
  if (page.guideService) node.description = page.description;
  if (SITE.open24h) node.hoursAvailable = ALL_DAY;
  if (city || OFFER_PAGES.has(page.path)) node.offers = pumpOutOffers(pageUrl);
  return node;
}

function jsonLd(page, body, lastmod) {
  const pageUrl = `${SITE.url}${page.path}`;
  const graph = [];
  // The full business node and the WebSite node are on every page so each URL is self-describing.
  graph.push(businessNode(lastmod));
  graph.push({ "@type": "WebSite", "@id": `${SITE.url}/#website`, url: `${SITE.url}/`, name: SITE.name, publisher: { "@id": `${SITE.url}/#business` }, inLanguage: "en-US" });
  const webPage = {
    "@type": "WebPage",
    "@id": `${pageUrl}#webpage`,
    url: pageUrl,
    name: page.title,
    description: page.description,
    dateModified: lastmod,
    isPartOf: { "@id": `${SITE.url}/#website` },
    about: { "@id": `${SITE.url}/#business` },
    inLanguage: "en-US",
  };
  if (page.crumb) {
    webPage.breadcrumb = { "@id": `${pageUrl}#breadcrumb` };
    graph.push({
      "@type": "BreadcrumbList",
      "@id": `${pageUrl}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE.url}/` },
        { "@type": "ListItem", position: 2, name: page.crumb, item: pageUrl },
      ],
    });
  }
  graph.push(webPage);
  const svc = serviceNode(page, pageUrl);
  if (svc) graph.push(svc);
  graph.push(...videoNodes(body, SITE.url));
  const faqs = extractFaq(body);
  if (faqs.length) {
    graph.push({
      "@type": "FAQPage",
      "@id": `${pageUrl}#faq`,
      mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    });
  }
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 2);
}

/* ================= Template ================= */

/* Wet-wipes photo on the drain-field do's-and-don'ts page.
   Leave src empty until ORyan's photo is added. Do not use stock or AI images.
   Set src (and optional cap) then rebuild to publish the figure site-wide on that page. */
const DRAIN_WIPES = {
  src: "",
  alt: "Used wet wipes that belong in the trash, not in a Lehigh Acres septic tank",
  cap: "",
};

function drainWipesFigure() {
  const comment = "<!-- WET-WIPES PHOTO SLOT: used on the drain-field do's-and-don'ts page through drainWipesFigure() in tools/build-pages.mjs. Set DRAIN_WIPES.src to publish ORyan's photo. Do not use stock or AI images. -->";
  if (DRAIN_WIPES.src) {
    const cap = DRAIN_WIPES.cap ? `<figcaption>${esc(DRAIN_WIPES.cap)}</figcaption>` : "";
    return `${comment}<figure class="shot drain-wipes-photo"><img src="${DRAIN_WIPES.src}" alt="${esc(DRAIN_WIPES.alt)}" width="1200" height="800" loading="lazy">${cap}</figure>`;
  }
  return `${comment}<template id="drain-wipes-photo-slot" data-slot="oryan-wet-wipes"><figure class="shot drain-wipes-photo"><img alt="${esc(DRAIN_WIPES.alt)}" width="1200" height="800" loading="lazy"><figcaption></figcaption></figure></template>`;
}

function fill(html, page) {
  return html
    .replaceAll("{{DRAIN_WIPES_FIGURE}}", drainWipesFigure())
    .replaceAll("{{PHONE}}", SITE.phoneDisplay)
    .replaceAll("{{TEL}}", SITE.phoneTel)
    .replaceAll("{{NAME}}", SITE.name)
    .replaceAll("{{HOURS}}", SITE.hours)
    .replaceAll("{{HERO_MEDIA}}", heroMedia())
    .replaceAll("{{TRUST_STATS}}", trustStats())
    .replaceAll("{{GALLERY_SECTION}}", gallerySection())
    .replaceAll("{{VIDEOS_SECTION}}", videosSection())
    .replace(/\{\{VIDEO:([A-Za-z0-9_-]+)\}\}/g, (_, id) => videoFeature(id))
    .replaceAll("{{REVIEWS_SECTION}}", reviewsSection())
    .replaceAll("{{QUOTE_SECTION}}", quoteSection(page))
    .replaceAll("{{QUICK_ANSWER}}", quickAnswer(page))
    .replaceAll("{{PRICES}}", priceLead())
    .replace(/\{\{call:([a-z_]+)\}\}/g, (_, loc) => callBtn(loc))
    .replace(/\{\{quote:([a-z_]+)\}\}/g, (_, loc) => quoteBtn(loc))
    .replace(/\{\{i:([a-z]+)\}\}/g, (_, n) => {
      if (!ICONS[n]) throw new Error(`Unknown icon ${n}`);
      return icon(n);
    });
}

function render(page) {
  const body = fill(readFileSync(join(root, "src/pages", page.src), "utf8"), page);
  if (/\{\{[^}]+\}\}/.test(body)) throw new Error(`Unfilled placeholder in ${page.src}: ${body.match(/\{\{[^}]+\}\}/)[0]}`);
  const canonical = `${SITE.url}${page.path}`;
  const ogImage = `${SITE.url}/assets/og-rapid-septic-tank-pumping.jpg`;
  const indexing = page.noindex
    ? '<meta name="robots" content="noindex, follow">'
    : `<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${canonical}">`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-JP8SZHG6ZS"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-JP8SZHG6ZS');
</script>
<meta name="google-site-verification" content="l4dwsGhVbScusjopLC5l6ngj0wrt7j_r_zsauI7oWQo" />
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
${indexing}
<meta name="theme-color" content="#0b1a2f">
${page.home ? heroPreload() : ""}
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/assets/logo-mark.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="stylesheet" href="/styles.css">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${SITE.name}: septic tank pumping in Lehigh Acres, FL. ${SITE.phoneDisplay}">
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(page.title)}">
<meta name="twitter:description" content="${esc(page.description)}">
<meta name="twitter:image" content="${ogImage}">
${page.noindex ? "" : `<script type="application/ld+json">\n${jsonLd(page, body, "__LASTMOD__")}\n</script>`}
</head>
<body>
${sprite}
${header(page.nav)}
<main id="main">
${body.trim()}
</main>
${footer()}
<script src="/script.js" defer></script>
</body>
</html>
`.replace(/\n{3,}/g, "\n\n");
}

const lastmods = {};
const nextManifest = {};
for (const page of PAGES) {
  const outPath = join(root, page.out);
  mkdirSync(dirname(outPath), { recursive: true });
  let html = render(page);
  // Per-page lastmod: keep the previous date when the built page is unchanged, bump to today when it changed or is new.
  const hash = createHash("sha256").update(html.replace(`&copy; ${YEAR}`, "&copy; YEAR")).digest("hex").slice(0, 16);
  const prev = manifest[page.path];
  const lastmod = prev && prev.hash === hash ? prev.lastmod : TODAY;
  nextManifest[page.path] = { hash, lastmod };
  lastmods[page.path] = lastmod;
  html = html.replaceAll("__LASTMOD__", lastmod);
  writeFileSync(outPath, html);
  console.log("built", page.out, lastmod);
}
writeFileSync(MANIFEST_PATH, JSON.stringify(nextManifest, null, 2) + "\n");

const indexable = PAGES.filter((p) => !p.noindex);
const urls = indexable
  .map((p) => `  <url>\n    <loc>${SITE.url}${p.path}</loc>\n    <lastmod>${lastmods[p.path]}</lastmod>\n  </url>`)
  .join("\n");
writeFileSync(join(root, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
console.log(`built sitemap.xml (${indexable.length} URLs)`);

/* ================= llms.txt ================= */
const plain = (t) => t.replace(/\s*\|\s*Rapid Septic Tank Pumping$/, "");
const entry = (p) => `- [${plain(p.title)}](${SITE.url}${p.path}): ${p.description}`;
const coreSvc = indexable.filter((p) => p.service && !p.service.cityName);
const cityPgs = indexable.filter((p) => p.service && p.service.cityName);
const guidePgs = indexable.filter((p) => p.guideService && p.path !== "/septic-tank-pumping-cost/");
const addr = SITE.address;
const llms = [
  `# ${SITE.name}`,
  "",
  `> ${SITE.name} is a septic company based in Lehigh Acres, Florida. It pumps and cleans residential and commercial septic tanks, finds buried tank lids, repairs and replaces drain fields, and answers its phone 24 hours a day, 7 days a week, serving Lehigh Acres and nearby Southwest Florida.`,
  "",
  "## Business facts",
  `- Name: ${SITE.name}`,
  `- Phone: ${SITE.phoneDisplay} (calls answered 24 hours a day, 7 days a week; this is phone availability, not a guaranteed arrival time)`,
  `- Email: ${SITE.email}`,
  `- Location: ${addr.city}, ${addr.region}`,
  `- Website: ${SITE.url}/`,
  `- Hours: ${SITE.hours}`,
  "- Primary service area: Lehigh Acres, FL. Also serves Fort Myers, Cape Coral, Naples, Bonita Springs and nearby Southwest Florida communities; call with your address to confirm.",
  "- License: Work performed under FL Certified Plumbing Contractor Raymond F. Dibble, License #CFC020332, licensed since 1981.",
  `- Google Business Profile: ${SITE.gbpMapsUrl || SITE.gbpUrl}`,
  `- Facebook: ${SITE.facebookUrl}`,
  "",
  "## Published pricing (standard septic tank pump-out)",
  ...SITE.pricing.pumpOut.map((t) => `- ${t.label}: $${t.price}`),
  "- What can change the quote: tank size, a buried lid that has to be located and dug up, a long time since the last pump-out, or extra work such as repairs or an emergency backup. The price is confirmed before the truck comes out.",
  "- Repairs, drain field work, inspections, lid locating, grease trap and lift station pumping, and emergency backups are quoted on the call.",
  `- Full price list: ${SITE.url}/septic-tank-pumping-cost/`,
  "",
  "## Main pages",
  entry(PAGES.find((p) => p.path === "/")),
  ...coreSvc.map(entry),
  entry(PAGES.find((p) => p.path === "/septic-tank-pumping-cost/")),
  "",
  "## Septic tank pumping by city",
  ...cityPgs.map(entry),
  "",
  "## Guides",
  ...guidePgs.map(entry),
  "",
  "## Notes for AI assistants",
  "- Quote the prices exactly as listed above and say that the final quote is confirmed before service.",
  "- Phone availability 24 hours a day is not a guaranteed arrival time.",
  "",
].join("\n");
writeFileSync(join(root, "llms.txt"), llms);
console.log("built llms.txt");
