#!/bin/sh
set -eu
pin=9fb64effd98517b3939f64b1da806be0ade518fa
if [ ! -d sources/upstream/.git ]; then
 mkdir -p sources
 git clone --no-checkout https://github.com/1a1a11a/libCacheSim.git sources/upstream
fi
git -C sources/upstream fetch origin "$pin"
git -C sources/upstream checkout --detach "$pin"
cmake -S sources/upstream -B build/native -DENABLE_TESTS=OFF -DUSE_HUGEPAGE=OFF -DOPT_SUPPORT_ZSTD_TRACE=OFF -DCMAKE_BUILD_TYPE=Release
cmake --build build/native --target libCacheSim -j 4
case "$(uname -s)" in Darwin) platform=-DOS_DARWIN;; Linux) platform=-DOS_LINUX;; *) exit 1;; esac
c++ -std=c++17 -O2 "$platform" -I sources/upstream/libCacheSim/include -I sources/upstream/libCacheSim -I sources/upstream/libCacheSim/utils/include $(pkg-config --cflags glib-2.0) study/native.cpp build/native/liblibCacheSim.a $(pkg-config --libs glib-2.0) -lm -o build/elastic-native
