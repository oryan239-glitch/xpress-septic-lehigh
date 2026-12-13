// Pumpout videos (O'Ryan Builds YouTube Shorts) for Rapid Septic.
// Click-to-play facade: a self-hosted WebP poster of the official YouTube thumbnail links to the Short;
// script.js swaps in the youtube-nocookie iframe on click, so no YouTube code loads until a visitor asks.
// Rapid and Express use different videos: never add an Express video here (no duplicate content across brands).
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const VIDEOS = {
  hydVXNx05FI: {
    title: "Septic Emergency on Thanksgiving Morning: Problem, Fix, Paid",
    up: "2026-11-26T13:59:01-08:00", secs: 85,
    desc: "Thanksgiving, 7:30 AM: a tenant's septic was backing up at a rental, and the landlord said we had to do it. The tank was full and the water level too high, so we pumped both tanks down, got everything flowing, cleaned up and checked on the tenant. Holidays included, that's the emergency help Lehigh Acres, Fort Myers and Cape Coral homeowners and landlords can call.",
    alt: "Septic tank outlet pumped down on an emergency call",
  },
  vQYH3PYUpk4: {
    title: "After Dark. Still Pumping.",
    up: "2026-11-06T10:45:22-08:00", secs: 80,
    desc: "Boots on, hoses out: another septic job after dark, finished with one last check for forgotten tools. Septic problems don't keep business hours, and we answer 24/7 for pump-outs in Lehigh Acres, Fort Myers and Cape Coral.",
    alt: "Vacuum truck with work lights on during a septic pump-out at night",
  },
  Cc8TZLAqEkI: {
    title: "Crust Buster First Day on a Pump-Out",
    up: "2026-11-09T02:11:53-08:00", secs: 152,
    desc: "First real day with the Crust Buster on a pump-out. The lid handle was shot, so we worked it open, then stuck the Crust Buster deep and mixed until the crust broke down and the tank pumped out easily. Wash-down after, no mess. Thick crust is common on tanks that have gone too long between pumpings in Lehigh Acres, Fort Myers and Cape Coral.",
    alt: "Crust Buster mixer set up next to an opened septic tank",
  },
};
const HOME = ["hydVXNx05FI", "vQYH3PYUpk4", "Cc8TZLAqEkI"];
const dur = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
const PLAY = '<span class="yt-play" aria-hidden="true"><svg viewBox="0 0 68 48" width="68" height="48" focusable="false"><path class="yt-bg" d="M66.5 7.7a8.5 8.5 0 0 0-6-6C55.3.3 34 .3 34 .3s-21.3 0-26.5 1.4a8.5 8.5 0 0 0-6 6C.1 12.9.1 24 .1 24s0 11.1 1.4 16.3a8.5 8.5 0 0 0 6 6C12.7 47.7 34 47.7 34 47.7s21.3 0 26.5-1.4a8.5 8.5 0 0 0 6-6c1.4-5.2 1.4-16.3 1.4-16.3s0-11.1-1.4-16.3z"/><path d="M27 34V14l18 10z" fill="#fff"/></svg></span>';

function facade(id, sizes) {
  const v = VIDEOS[id];
  return '<a class="yt" href="https://www.youtube.com/shorts/' + id + '" data-yt="' + id + '" data-title="' + esc(v.title) + '" aria-label="Play video: ' + esc(v.title) + ' (' + dur(v.secs) + ')">' +
    '<img src="/assets/img/videos/' + id + '-360.webp" srcset="/assets/img/videos/' + id + '-360.webp 360w, /assets/img/videos/' + id + '-540.webp 540w" sizes="' + sizes + '" width="540" height="960" alt="' + esc(v.alt) + '" loading="lazy" decoding="async">' +
    PLAY + '<span class="yt-dur" aria-hidden="true">' + dur(v.secs) + '</span></a>';
}
function card(id) {
  const v = VIDEOS[id];
  return '<figure class="vcard">' + facade(id, "(min-width: 1040px) 300px, (min-width: 640px) 45vw, 78vw") +
    '<figcaption><h3>' + esc(v.title) + '</h3><p>' + esc(v.desc) + '</p><a class="vlink" href="https://www.youtube.com/shorts/' + id + '" rel="noopener">Watch on YouTube</a></figcaption></figure>';
}
export function videosSection() {
  return '<section class="section" id="videos" aria-labelledby="videos-heading">\n  <div class="container">\n    <div class="section-head">\n      <p class="eyebrow">Real pumpout videos</p>\n      <h2 id="videos-heading">Watch our crew in action</h2>\n      <p class="section-lead">Short clips from real pump-outs: holiday emergency calls, night jobs and breaking up a crusted-over tank. Filmed by owner ORyan Atkinson for the O\'Ryan Builds channel.</p>\n    </div>\n    <div class="vgrid">' +
    HOME.map(card).join("") +
    '</div>\n    <p class="vmore"><a href="https://www.youtube.com/@oryan.builds" rel="noopener">More on the O\'Ryan Builds YouTube channel</a></p>\n  </div>\n</section>';
}
export function videoFeature(id) {
  const v = VIDEOS[id];
  if (!v) throw new Error("Unknown video " + id);
  return '<section class="section section-alt" aria-labelledby="video-' + id + '">\n  <div class="container">\n    <div class="vfeat">' + facade(id, "(min-width: 640px) 300px, 78vw") +
    '<div><p class="eyebrow">Watch the job</p><h2 id="video-' + id + '">' + esc(v.title) + '</h2><p>' + esc(v.desc) + '</p><p><a class="vlink" href="https://www.youtube.com/shorts/' + id + '" rel="noopener">Watch on YouTube</a> · <a href="/#videos">More pumpout videos</a></p></div></div>\n  </div>\n</section>';
}
export function videoNodes(body, siteUrl) {
  const ids = [...new Set([...body.matchAll(/data-yt="([^"]+)"/g)].map((m) => m[1]))].filter((id) => VIDEOS[id]);
  return ids.map((id) => {
    const v = VIDEOS[id];
    return {
      "@type": "VideoObject", "@id": siteUrl + "/#video-" + id, name: v.title, description: v.desc,
      thumbnailUrl: ["https://i.ytimg.com/vi/" + id + "/oar2.jpg", "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg", siteUrl + "/assets/img/videos/" + id + "-540.webp"],
      uploadDate: v.up, duration: "PT" + Math.floor(v.secs / 60) + "M" + (v.secs % 60) + "S",
      embedUrl: "https://www.youtube.com/embed/" + id, contentUrl: "https://www.youtube.com/shorts/" + id,
      publisher: { "@id": siteUrl + "/#business" },
    };
  });
}
