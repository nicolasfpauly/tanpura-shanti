#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
WASM_CC=${WASM_CC:-/opt/homebrew/opt/llvm/bin/clang}
"$WASM_CC" --target=wasm32 -fuse-ld=/private/tmp/rangoli-lld22/lld/22.1.8/bin/wasm-ld -O2 -nostdlib -Isrc src/engine.c src/preview.c \
 -Wl,--no-entry -Wl,--export=controls -Wl,--export=note -Wl,--export=off -Wl,--export=panic \
 -Wl,--export=process -Wl,--export=drawing -Wl,--export=energy -Wl,--export-memory -Wl,--initial-memory=262144 \
 -o preview/engine.wasm
