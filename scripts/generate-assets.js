// ============================================================
// Asset Generator for MediCare Reminder
// Run: node scripts/generate-assets.js
// Requires: npm install --save-dev sharp
//
// Place your icon image at assets/icon-source.png first.
// ============================================================

const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const ASSETS_DIR = path.join(__dirname, '..', 'assets');
const SOURCE = path.join(ASSETS_DIR, 'icon-source.png');
const PRIMARY_COLOR = '#1565C0'; // app brand blue

if (!fs.existsSync(SOURCE)) {
  console.error('ERROR: Place your icon image at assets/icon-source.png first.');
  process.exit(1);
}

async function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { r, g, b };
}

async function generate() {
  console.log('Generating assets from assets/icon-source.png...\n');

  // ── 1. icon.png — 1024x1024, blue circle bg + white icon ──────
  // Strategy: negate the icon (dark lines → white, white bg → black),
  // then blend onto blue circle using 'screen' mode.
  // screen(src, dst) makes black=transparent, white=white → white icon on blue bg.
  const iconNegated = await sharp(SOURCE)
    .resize(620, 620, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .flatten({ background: '#ffffff' })
    .greyscale()
    .negate()
    .png()
    .toBuffer();

  const blueBadge = Buffer.from(
    `<svg width="1024" height="1024">
      <circle cx="512" cy="512" r="512" fill="${PRIMARY_COLOR}"/>
    </svg>`
  );

  await sharp(blueBadge)
    .composite([{ input: iconNegated, gravity: 'center', blend: 'screen' }])
    .png()
    .toFile(path.join(ASSETS_DIR, 'icon.png'));
  console.log('✓  icon.png          (1024×1024, circular blue bg)');

  // ── 2. adaptive-icon.png — 1024x1024, transparent bg ──────────
  await sharp(SOURCE)
    .resize(820, 820, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
    .extend({ top: 102, bottom: 102, left: 102, right: 102, background: { r: 255, g: 255, b: 255, alpha: 0 } })
    .png()
    .toFile(path.join(ASSETS_DIR, 'adaptive-icon.png'));
  console.log('✓  adaptive-icon.png (1024×1024, transparent)');

  // ── 3. favicon.png — 64x64 ─────────────────────────────────────
  await sharp(SOURCE)
    .resize(64, 64, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .flatten({ background: '#ffffff' })
    .png()
    .toFile(path.join(ASSETS_DIR, 'favicon.png'));
  console.log('✓  favicon.png       (64×64)');

  // ── 4. notification-icon.png — 96x96, white on transparent ─────
  // Android notification icons must be white/transparent only
  await sharp(SOURCE)
    .resize(72, 72, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .greyscale()
    .threshold(200)         // convert to solid white silhouette
    .negate()               // invert to white on black
    .extend({ top: 12, bottom: 12, left: 12, right: 12, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(path.join(ASSETS_DIR, 'notification-icon.png'));
  console.log('✓  notification-icon.png (96×96, white silhouette)');

  // ── 5. splash.png — 1284x2778 brand blue bg + icon in white circle ──
  const { r, g, b } = await hexToRgb(PRIMARY_COLOR);

  const BADGE = 460;   // white circle diameter
  const ICON_SIZE = 300; // icon inside the circle

  // Resize the icon
  const iconBuf = await sharp(SOURCE)
    .resize(ICON_SIZE, ICON_SIZE, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .flatten({ background: '#ffffff' })
    .png()
    .toBuffer();

  // White circle badge via SVG
  const badgeSvg = Buffer.from(
    `<svg width="${BADGE}" height="${BADGE}">
      <circle cx="${BADGE / 2}" cy="${BADGE / 2}" r="${BADGE / 2}" fill="white"/>
    </svg>`
  );

  // Compose: white circle + icon centered on it
  const iconOffset = Math.round((BADGE - ICON_SIZE) / 2);
  const badge = await sharp(badgeSvg)
    .composite([{ input: iconBuf, left: iconOffset, top: iconOffset }])
    .png()
    .toBuffer();

  // Full splash background
  const splashSvg = Buffer.from(
    `<svg width="1284" height="2778">
      <rect width="1284" height="2778" fill="${PRIMARY_COLOR}"/>
    </svg>`
  );

  const badgeLeft = Math.round((1284 - BADGE) / 2);
  const badgeTop = 960;

  // Text overlay
  const textSvg = Buffer.from(
    `<svg width="1284" height="220">
      <text x="642" y="80" font-family="Arial, sans-serif" font-size="68"
        font-weight="bold" fill="white" text-anchor="middle">MediCare Reminder</text>
      <text x="642" y="150" font-family="Arial, sans-serif" font-size="34"
        fill="rgba(255,255,255,0.80)" text-anchor="middle">Your Health, On Time</text>
    </svg>`
  );

  await sharp(splashSvg)
    .composite([
      { input: badge, left: badgeLeft, top: badgeTop },
      { input: textSvg, left: 0, top: badgeTop + BADGE + 56 },
    ])
    .png()
    .toFile(path.join(ASSETS_DIR, 'splash.png'));
  console.log('✓  splash.png        (1284×2778, blue background)');

  console.log('\nAll assets generated in /assets. Done!');
}

generate().catch((err) => {
  console.error('Failed:', err.message);
  process.exit(1);
});
