#!/usr/bin/env bash
# ينشر موقع سوشيال مايند على GitHub Pages.
# التوكن بيقرا من ملف خاص (مش بيطبع ولا بيتكتب في اللوج).
set -euo pipefail

TOKEN_FILE="${TOKEN_FILE:-/home/sandbox/.vault/github/token}"
REPO="${REPO:-social-mind-3d}"
SRC="${SRC:-/downloads/socialmind-3d}"
API="https://api.github.com"

TOKEN="$(tr -d '\r\n' < "$TOKEN_FILE")"
AUTH=(-H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json")

USER_JSON="$(curl -sS "${AUTH[@]}" "$API/user")"
LOGIN="$(printf '%s' "$USER_JSON" | jq -r '.login // empty')"
if [ -z "$LOGIN" ]; then
    echo "TOKEN_NOT_VALID"
    printf '%s' "$USER_JSON" | jq -r '.message // "no message"' >&2
    exit 2
fi
echo "login=$LOGIN"

PLAN="$(printf '%s' "$USER_JSON" | jq -r '.plan.name // "unknown"')"
echo "plan=$PLAN"

# 1) المستودع
curl -sS "${AUTH[@]}" "$API/repos/$LOGIN/$REPO" -o /tmp/repo.json -w '%{http_code}\n' > /tmp/repo.status
STATUS="$(cat /tmp/repo.status)"
if [ "$STATUS" = "404" ]; then
    echo "creating repo"
    curl -sS -X POST "${AUTH[@]}" "$API/user/repos" \
        -d "{\"name\":\"$REPO\",\"description\":\"Social Mind - 3D office website (three.js / WebGL)\",\"private\":false,\"has_issues\":false,\"has_wiki\":false}" \
        -o /tmp/create.json
    jq -r '.full_name // .message' /tmp/create.json
else
    echo "repo exists"
fi

# 2) رفع الملفات
cd "$SRC"
rm -rf .git
git init -q -b main
printf 'node_modules/\n' > .gitignore
git add -A
git -c user.email="agent@instinct.local" -c user.name="Instinct" commit -q -m "Social Mind 3D office: three.js scene, Arabic RTL panels, Cairo clock"
git remote add origin "https://x-access-token:$TOKEN@github.com/$LOGIN/$REPO.git"
git push -q -f origin main
git remote remove origin
echo "pushed"

# 3) تشغيل Pages
CODE="$(curl -sS -o /tmp/pages.json -w '%{http_code}' "${AUTH[@]}" "$API/repos/$LOGIN/$REPO/pages")"
if [ "$CODE" = "200" ]; then
    echo "pages already on"
else
    curl -sS -X POST "${AUTH[@]}" "$API/repos/$LOGIN/$REPO/pages" \
        -d '{"source":{"branch":"main","path":"/"}}' -o /tmp/pages.json
    jq -r '.html_url // .message' /tmp/pages.json
fi

echo "URL=https://$LOGIN.github.io/$REPO/"

# 4) استنى الـ build
for i in $(seq 1 30); do
    sleep 10
    STATE="$(curl -sS "${AUTH[@]}" "$API/repos/$LOGIN/$REPO/pages/builds/latest" | jq -r '.status // "none"')"
    echo "build=$STATE"
    if [ "$STATE" = "built" ]; then break; fi
    if [ "$STATE" = "errored" ]; then echo "BUILD_ERROR"; break; fi
done
