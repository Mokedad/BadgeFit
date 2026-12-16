#!/bin/bash
# Turns the iPhone project into PCT Lite, on the Mac runner, just before it is archived
# (.github/workflows/pctlite-testflight.yml). PCT Lite is its own app on the same server and
# accounts as BadgeFit (Ronald, 14 Dec 2026), so it starts from BadgeFit's branding
# (badgefit-brand.sh: the plugins, Sign in with Apple, the version) and then takes its own bundle
# id, name, icon and link name. Done at build time, not committed.
#
#   scripts/ios/pctlite-brand.sh <build number>
set -euo pipefail
BUILD=${1:?build number}
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
APP="$ROOT/frontend/ios/App"
BF_ID='au.com.badgefit.app'
NEW_ID='au.com.badgefit.pct'

bash "$ROOT/scripts/ios/badgefit-brand.sh" "$BUILD"

# Its own bundle id, and everything named after it (Pods and build output left alone).
grep -rIl --exclude-dir=Pods --exclude-dir=build --exclude-dir=public "$BF_ID" "$APP" | while read -r f; do
  sed -i '' "s/au\\.com\\.badgefit\\.app/$NEW_ID/g" "$f"
done

PLIST="$APP/App/Info.plist"
ENT="$APP/App/App.entitlements"
/usr/libexec/PlistBuddy -c "Set :CFBundleDisplayName PCT Lite" "$PLIST"
/usr/libexec/PlistBuddy -c "Set :CFBundleName PCT Lite" "$PLIST"
# pctlite:// links are PCT Lite's own; badgefit:// stays BadgeFit's, so a link meant for BadgeFit
# never opens PCT Lite. (The web sign-in still comes back through its own session.)
/usr/libexec/PlistBuddy -c "Delete :CFBundleURLTypes:0:CFBundleURLSchemes" "$PLIST" 2>/dev/null || true
/usr/libexec/PlistBuddy -c "Add :CFBundleURLTypes:0:CFBundleURLSchemes array" "$PLIST"
/usr/libexec/PlistBuddy -c "Add :CFBundleURLTypes:0:CFBundleURLSchemes:0 string pctlite" "$PLIST"
# What the camera and microphone are for, in PCT Lite's words.
/usr/libexec/PlistBuddy -c "Set :NSCameraUsageDescription Used to watch the finish line when you time your agility run, and to check your form and count your reps. Pictures stay on the phone and are not kept." "$PLIST"
/usr/libexec/PlistBuddy -c "Set :NSMicrophoneUsageDescription Used if you speak to the app. Nothing is recorded or kept." "$PLIST"
# The BadgeFit website's app links stay BadgeFit's.
/usr/libexec/PlistBuddy -c "Delete :com.apple.developer.associated-domains" "$ENT" 2>/dev/null || true
# PCT Lite's icon: BadgeFit's shield on the sky to sage background, 1024 px, no transparency.
cp "$ROOT/scripts/ios/pctlite/AppIcon-1024.png" "$APP/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png"

echo "PCT Lite $NEW_ID ($BUILD)"
grep -c "$NEW_ID" "$APP/App.xcodeproj/project.pbxproj"
/usr/libexec/PlistBuddy -c "Print :CFBundleDisplayName" "$PLIST"
