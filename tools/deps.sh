#!/bin/sh
# Sens des dépendances (doc/architecture.md). Échoue aussi si l'analyse est incomplète :
# sans compilateur TypeScript compatible, dependency-cruiser ne lit aucun fichier et réussit.
out=$(npx depcruise . --config .dependency-cruiser.cjs 2>&1)
rc=$?
echo "$out"
case "$out" in
  *missing-tsc-transpiler*|*"(0 modules"*)
    echo "✗ analyse des dépendances incomplète : aucun fichier TypeScript lu"
    exit 1 ;;
esac
exit $rc
