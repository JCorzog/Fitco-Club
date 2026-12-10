/**
 * Script idempotente para configurar los permisos nativos exigidos por
 * App Store (iOS) y Google Play (Android) tras ejecutar `cap add`.
 *
 * Uso: node scripts/configure-native-permissions.js
 */

const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();

const IOS_LOCATION_DESCRIPTION =
  'Orza Guide utiliza tu ubicación puntual únicamente cuando tocas "Cerca de mí" para mostrar estudios cercanos o al validar tu check-in de Passport dentro de un radio de 200 metros. No rastreamos tu ubicación en segundo plano.';

function patchIosInfoPlist() {
  const plistPath = path.join(ROOT, 'ios', 'App', 'App', 'Info.plist');
  if (!fs.existsSync(plistPath)) {
    process.stdout.write('[iOS] Info.plist no encontrado (ejecuta primero: npx cap add ios)\n');
    return;
  }

  let content = fs.readFileSync(plistPath, 'utf8');

  // Asegurar que NUNCA existan permisos de ubicación en segundo plano
  content = content.replace(
    /\s*<key>NSLocationAlwaysAndWhenInUseUsageDescription<\/key>\s*<string>[\s\S]*?<\/string>/g,
    ''
  );
  content = content.replace(
    /\s*<key>NSLocationAlwaysUsageDescription<\/key>\s*<string>[\s\S]*?<\/string>/g,
    ''
  );

  const keyBlock = `\t<key>NSLocationWhenInUseUsageDescription</key>\n\t<string>${IOS_LOCATION_DESCRIPTION}</string>`;

  if (content.includes('<key>NSLocationWhenInUseUsageDescription</key>')) {
    content = content.replace(
      /<key>NSLocationWhenInUseUsageDescription<\/key>\s*<string>[\s\S]*?<\/string>/,
      `<key>NSLocationWhenInUseUsageDescription</key>\n\t<string>${IOS_LOCATION_DESCRIPTION}</string>`
    );
  } else {
    content = content.replace(/<\/dict>\s*<\/plist>/, `${keyBlock}\n</dict>\n</plist>`);
  }

  fs.writeFileSync(plistPath, content, 'utf8');
  process.stdout.write('[iOS] Info.plist actualizado con NSLocationWhenInUseUsageDescription\n');
}

function patchAndroidManifest() {
  const manifestPath = path.join(
    ROOT,
    'android',
    'app',
    'src',
    'main',
    'AndroidManifest.xml'
  );
  if (!fs.existsSync(manifestPath)) {
    process.stdout.write(
      '[Android] AndroidManifest.xml no encontrado (ejecuta primero: npx cap add android)\n'
    );
    return;
  }

  let content = fs.readFileSync(manifestPath, 'utf8');

  // Asegurar que NUNCA exista ubicación en segundo plano
  content = content.replace(
    /\s*<uses-permission[^>]*android\.permission\.ACCESS_BACKGROUND_LOCATION[^>]*\/>/g,
    ''
  );

  const requiredPermissions = [
    'android.permission.INTERNET',
    'android.permission.ACCESS_COARSE_LOCATION',
    'android.permission.ACCESS_FINE_LOCATION',
  ];

  const missingTags = requiredPermissions
    .filter((perm) => !content.includes(perm))
    .map((perm) => `    <uses-permission android:name="${perm}" />`);

  if (missingTags.length > 0) {
    content = content.replace(
      /<\/manifest>/,
      `\n${missingTags.join('\n')}\n</manifest>`
    );
  }

  fs.writeFileSync(manifestPath, content, 'utf8');
  process.stdout.write(
    '[Android] AndroidManifest.xml actualizado con INTERNET, ACCESS_COARSE_LOCATION y ACCESS_FINE_LOCATION\n'
  );
}

patchIosInfoPlist();
patchAndroidManifest();
