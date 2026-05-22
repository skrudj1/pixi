#!/usr/bin/env bash
# Сборка CanvasKit с поддержкой Skia PDF backend (skia_enable_pdf=true).
# Требует: depot_tools, emsdk, клон Skia (https://skia.org/docs/user/build/).
#
# После успешной сборки скопируйте артефакты:
#   modules/canvaskit/npm_build/canvaskit-wasm/bin/canvaskit.wasm -> public/wasm/
#   (или используйте готовый пакет @rollerbird/canvaskit-wasm-pdf из npm)

set -euo pipefail

SKIA_ROOT="${SKIA_ROOT:-}"

if [[ -z "${SKIA_ROOT}" || ! -d "${SKIA_ROOT}/modules/canvaskit" ]]; then
  echo "Укажите путь к репозиторию Skia: export SKIA_ROOT=/path/to/skia"
  echo "Документация: https://skia.org/docs/user/modules/canvaskit/"
  exit 1
fi

cd "${SKIA_ROOT}/modules/canvaskit"

# В compile.sh включите skia_enable_pdf=true (или use_skia_pdf) и пересоберите WASM.
echo "Сборка CanvasKit с PDF (release)..."
./compile.sh release pdf

echo "Готово. Скопируйте bin/canvaskit.wasm в public/wasm/ проекта."
