#!/bin/bash
# Gera o site e publica no GitHub Pages (ramo gh-pages). Uso: ./publicar.sh
set -e
cd "$(dirname "$0")"
node build.mjs
touch publicar/.nojekyll
TMP=$(mktemp -d)
cp -R publicar/. "$TMP"
cd "$TMP"
git init -q -b gh-pages
git add -A
git commit -q -m "Publicação $(date '+%Y-%m-%d %H:%M')"
git push -q -f "$(git -C "$OLDPWD" remote get-url origin)" gh-pages
rm -rf "$TMP"
echo "Publicado: https://ferreira262880.github.io/site-diasferreira/"
