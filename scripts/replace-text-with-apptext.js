// ============================================================
// replace-text-with-apptext.js
// Replaces React Native's <Text> with <AppText> across the
// entire src/ tree, and updates imports accordingly.
//
// Run once: node scripts/replace-text-with-apptext.js
// ============================================================

const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'src');
const APPTEXT_COMPONENT_PATH = 'src/components/common/AppText.tsx';

// ── File targets ─────────────────────────────────────────────
const FILES = [
  // Screens
  'screens/dashboard/DashboardScreen.tsx',
  'screens/auth/LoginScreen.tsx',
  'screens/auth/RegisterScreen.tsx',
  'screens/auth/ForgotPasswordScreen.tsx',
  'screens/medicines/MedicineListScreen.tsx',
  'screens/medicines/MedicineDetailScreen.tsx',
  'screens/medicines/AddMedicineScreen.tsx',
  'screens/adherence/AdherenceScreen.tsx',
  'screens/profile/ProfileScreen.tsx',
  'screens/patients/PatientListScreen.tsx',
  'screens/patients/PatientDetailScreen.tsx',
  'screens/patients/NurseMonitorScreen.tsx',
  // Components
  'components/dashboard/TodayMedicineItem.tsx',
  'components/dashboard/HealthTip.tsx',
  'components/dashboard/AdherenceCircle.tsx',
  'components/medicine/MedicineCard.tsx',
  'components/medicine/MedicineTypeIcon.tsx',
  'components/patient/PatientCard.tsx',
  'components/common/EmptyState.tsx',
  'components/common/LoadingSpinner.tsx',
  'components/common/Header.tsx',
  // Navigation
  'navigation/TabNavigator.tsx',
];

// Compute relative import path from a source file to AppText
function getRelativeImport(srcRelative) {
  const srcDir = path.dirname(srcRelative);   // e.g. "screens/dashboard"
  const appTextDir = 'components/common';      // relative to src/
  const rel = path.relative(srcDir, appTextDir).replace(/\\/g, '/');
  return rel + '/AppText';                     // e.g. "../../components/common/AppText"
}

let totalFiles = 0;
let changedFiles = 0;

for (const rel of FILES) {
  const fullPath = path.join(SRC, rel);
  if (!fs.existsSync(fullPath)) {
    console.warn(`  SKIP (not found): ${rel}`);
    continue;
  }

  let src = fs.readFileSync(fullPath, 'utf8');
  const original = src;

  // ── 1. Remove `Text` from the react-native import ───────────
  // Handles both single-line and multiline imports
  src = src.replace(
    /(\bimport\s+\{[^}]*?),?\s*\bText\b\s*,?([^}]*?\}\s*from\s*'react-native')/gs,
    (match, before, after) => {
      // Clean up dangling commas
      let combined = before + after;
      combined = combined.replace(/,\s*,/g, ',');         // double comma
      combined = combined.replace(/\{\s*,/g, '{');         // leading comma
      combined = combined.replace(/,\s*\}/g, ' }');        // trailing comma
      combined = combined.replace(/\{\s*\}/g, '{}');       // empty braces → might signal nothing left
      return combined;
    }
  );

  // If the import is now `import {} from 'react-native'`, remove entire line
  src = src.replace(/^import\s+\{\s*\}\s*from\s*'react-native';\n/gm, '');

  // ── 2. Add AppText import (after the last import line) ──────
  // Only add if not already present
  if (!src.includes("from '") || !src.includes('AppText')) {
    const importPath = getRelativeImport(rel);
    const importLine = `import AppText from '${importPath}';`;

    // Insert after the last import statement
    const lastImportIdx = src.lastIndexOf('\nimport ');
    if (lastImportIdx !== -1) {
      const endOfLastImport = src.indexOf('\n', lastImportIdx + 1);
      // Find end of that import (could be multi-line, ending at ';')
      let insertAt = endOfLastImport;
      // Scan forward to find the semicolon-terminated end
      let semiScan = lastImportIdx;
      while (semiScan < src.length) {
        if (src[semiScan] === ';') { insertAt = semiScan + 1; break; }
        semiScan++;
      }
      src = src.slice(0, insertAt) + '\n' + importLine + src.slice(insertAt);
    }
  }

  // ── 3. Replace JSX <Text ...> with <AppText ...> ────────────
  // Replace opening tags: <Text or <Text> or <Text\n
  src = src.replace(/<Text(\s|>)/g, '<AppText$1');
  // Replace closing tags: </Text>
  src = src.replace(/<\/Text>/g, '</AppText>');

  if (src !== original) {
    fs.writeFileSync(fullPath, src, 'utf8');
    console.log(`  ✓  ${rel}`);
    changedFiles++;
  } else {
    console.log(`  –  ${rel} (no changes needed)`);
  }
  totalFiles++;
}

console.log(`\nDone. ${changedFiles}/${totalFiles} files updated.`);
