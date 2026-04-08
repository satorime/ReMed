// ============================================================
// seed-admin.js
// Creates the admin account in Firebase Auth + Firestore.
// Run once: node scripts/seed-admin.js
//
// Optional overrides via CLI args:
//   node scripts/seed-admin.js admin@remed.com Admin1234! "Admin"
// ============================================================

const https = require('https');
const fs    = require('fs');
const path  = require('path');

// ─── Load .env manually (no dotenv dependency needed) ────────
function loadEnv() {
  const envPath = path.resolve(__dirname, '../.env');
  if (!fs.existsSync(envPath)) return {};
  return Object.fromEntries(
    fs.readFileSync(envPath, 'utf8')
      .split('\n')
      .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
      .map((l) => {
        const [k, ...v] = l.split('=');
        return [k.trim(), v.join('=').trim().replace(/^["']|["']$/g, '')];
      })
  );
}
const env = loadEnv();

// ─── Config (read from .env) ──────────────────────────────────
const API_KEY    = env.EXPO_PUBLIC_FIREBASE_API_KEY;
const PROJECT_ID = env.EXPO_PUBLIC_FIREBASE_PROJECT_ID;

if (!API_KEY || !PROJECT_ID) {
  console.error('✗ Missing EXPO_PUBLIC_FIREBASE_API_KEY or EXPO_PUBLIC_FIREBASE_PROJECT_ID in .env');
  process.exit(1);
}

// ─── Admin credentials (pass via CLI args) ────────────────────
const ADMIN_EMAIL    = process.argv[2];
const ADMIN_PASSWORD = process.argv[3];
const ADMIN_NAME     = process.argv[4] ?? 'Admin';

if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('Usage: node scripts/seed-admin.js <email> <password> [name]');
  console.error('Example: node scripts/seed-admin.js admin@remed.com MySecurePass123! "Admin"');
  process.exit(1);
}

// ─── Helpers ─────────────────────────────────────────────────

function request(method, url, body, authToken) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const urlObj  = new URL(url);
    const options = {
      hostname: urlObj.hostname,
      path:     urlObj.pathname + urlObj.search,
      method,
      headers: {
        'Content-Type':   'application/json',
        'Content-Length': Buffer.byteLength(payload),
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(parsed);
          } else {
            reject(new Error(parsed?.error?.message ?? `HTTP ${res.statusCode}: ${data}`));
          }
        } catch {
          reject(new Error(`Non-JSON response (${res.statusCode}): ${data}`));
        }
      });
    });

    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

// ─── Main ─────────────────────────────────────────────────────

async function main() {
  console.log(`\nCreating admin account...`);
  console.log(`  Email   : ${ADMIN_EMAIL}`);
  console.log(`  Name    : ${ADMIN_NAME}`);
  console.log(`  Project : ${PROJECT_ID}\n`);

  // 1. Create Firebase Auth user
  let uid, idToken;
  try {
    const authRes = await request(
      'POST',
      `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`,
      { email: ADMIN_EMAIL, password: ADMIN_PASSWORD, returnSecureToken: true }
    );
    uid      = authRes.localId;
    idToken  = authRes.idToken;
    console.log(`✓ Firebase Auth user created  (uid: ${uid})`);
  } catch (err) {
    if (err.message === 'EMAIL_EXISTS') {
      console.error('✗ That email is already registered in Firebase Auth.');
      console.error('  If you forgot the password, reset it in the Firebase Console.');
    } else {
      console.error('✗ Auth creation failed:', err.message);
    }
    process.exit(1);
  }

  // 2. Write user document to Firestore
  const now = new Date().toISOString();
  try {
    await request(
      'PATCH',
      `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/users/${uid}`,
      {
        fields: {
          email:     { stringValue: ADMIN_EMAIL.toLowerCase().trim() },
          name:      { stringValue: ADMIN_NAME.trim() },
          role:      { stringValue: 'admin' },
          createdAt: { timestampValue: now },
          updatedAt: { timestampValue: now },
        },
      },
      idToken
    );
    console.log('✓ Firestore user document written');
  } catch (err) {
    console.error('✗ Firestore write failed:', err.message);
    console.error('  The Auth user was created — delete it in Firebase Console before retrying.');
    process.exit(1);
  }

  console.log('\n✅ Admin account ready!');
  console.log(`   Email    : ${ADMIN_EMAIL}`);
  console.log(`   Password : ${ADMIN_PASSWORD}`);
  console.log('\n   Sign in with these credentials to access the Admin dashboard.\n');
}

main().catch((err) => {
  console.error('Unexpected error:', err);
  process.exit(1);
});
