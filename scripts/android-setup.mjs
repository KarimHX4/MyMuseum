// Prépare le projet Android généré par `npx cap add android` :
// permissions (appareil photo, localisation), icônes, numéro de version.
import { readFileSync, writeFileSync, cpSync, existsSync } from 'node:fs';

const manifest = 'android/app/src/main/AndroidManifest.xml';
if (!existsSync(manifest)) { console.error('Lancez d’abord : npx cap add android'); process.exit(1); }

let m = readFileSync(manifest, 'utf8');
const perms = [
  '<uses-permission android:name="android.permission.CAMERA" />',
  '<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />',
  '<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />',
  '<uses-feature android:name="android.hardware.camera" android:required="false" />',
  '<uses-feature android:name="android.hardware.location.gps" android:required="false" />',
];
const missing = perms.filter(p => !m.includes(p.match(/name="([^"]+)"/)[1] + '"'));
if (missing.length) m = m.replace('</manifest>', '    ' + missing.join('\n    ') + '\n</manifest>');
// Android 11+ : sans cette déclaration, la WebView ne « voit » pas l'appareil photo
// et le bouton « Prendre une photo » ouvre la galerie au lieu de la caméra.
if (!m.includes('android.media.action.IMAGE_CAPTURE')) {
  m = m.replace('</manifest>', '    <queries>\n        <intent>\n            <action android:name="android.media.action.IMAGE_CAPTURE" />\n        </intent>\n    </queries>\n</manifest>');
}
writeFileSync(manifest, m);

cpSync('android-res', 'android/app/src/main/res', { recursive: true });

// Nom de l'app : complet dans les réglages Android et le sélecteur d'apps,
// court sous l'icône (le lanceur coupe les noms longs).
const strings = 'android/app/src/main/res/values/strings.xml';
if (existsSync(strings)) {
  let x = readFileSync(strings, 'utf8');
  x = x.replace(/(<string name="app_name">)[^<]*(<\/string>)/, '$1MyMuseum : Carnet de musées$2')
       .replace(/(<string name="title_activity_main">)[^<]*(<\/string>)/, '$1MyMuseum$2');
  writeFileSync(strings, x);
}

const gradle = 'android/app/build.gradle';
const n = parseInt(process.env.BUILD_NUMBER || '1', 10);
let g = readFileSync(gradle, 'utf8');
// Signature fixe : chaque APK est signé avec la même clé (android-signing/debug.keystore),
// sinon Android refuse d'installer une mise à jour par-dessus la version précédente.
if (!g.includes('android-signing/debug.keystore')) {
  g = g.replace(/android\s*\{/, `android {
    signingConfigs {
        debug {
            storeFile file("\${rootDir}/../android-signing/debug.keystore")
            storePassword "android"
            keyAlias "androiddebugkey"
            keyPassword "android"
            storeType "pkcs12"
        }
    }`);
}
g = g.replace(/versionCode\s+\d+/, 'versionCode ' + n).replace(/versionName\s+"[^"]*"/, `versionName "1.0.${n}"`);
writeFileSync(gradle, g);
console.log(`Projet Android prêt (version 1.0.${n}, ${missing.length} permission(s) ajoutée(s)).`);
