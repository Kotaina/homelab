#!/usr/bin/env node
import {
  readFileSync, writeFileSync, mkdirSync, rmSync,
  readdirSync, copyFileSync, existsSync, statSync,
} from "node:fs";
import { join, extname } from "node:path";

const SRC = "src";
const OUT = "dist";

// Расширения, в которых имеет смысл подставлять. "" — это _headers.
const TEXT = new Set([".html", ".webmanifest", ".js", ".json", ".txt", ""]);

const KEYS = ["DOMAIN", "PORT", "LAN_IP"];
// LAN_IP необязателен: пусто = Shift-режим (локальные ссылки) выключен.
const env = { PORT: "8444", LAN_IP: "" };

// .env рядом с этим файлом — для локальных сборок (в гит не уезжает).
if (existsSync(".env")) {
  for (const line of readFileSync(".env", "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
// Переменные окружения перекрывают файл — так CI выигрывает у локального .env.
for (const k of KEYS) if (process.env[k]) env[k] = process.env[k];

// Fail-fast: лучше упасть на сборке, чем выкатить страницу с __DOMAIN__.
if (!env.DOMAIN) {
  console.error(
    "DOMAIN не задан.\n" +
    "  Локально:   скопируй .env.example в .env и впиши значение\n" +
    "  Cloudflare: воркер -> Settings -> Build -> Variables"
  );
  process.exit(1);
}

const substitute = (s) =>
  KEYS.reduce((acc, k) => acc.replaceAll(`__${k}__`, env[k]), s);

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

let copied = 0;
const walk = (dir, rel = "") => {
  for (const name of readdirSync(dir)) {
    const from = join(dir, name);
    const to = join(OUT, rel, name);
    if (statSync(from).isDirectory()) {
      mkdirSync(to, { recursive: true });
      walk(from, join(rel, name));
    } else if (TEXT.has(extname(name))) {
      writeFileSync(to, substitute(readFileSync(from, "utf8")));
      copied++;
    } else {
      copyFileSync(from, to);
      copied++;
    }
  }
};
walk(SRC);

const leftovers = readdirSync(OUT)
  .filter((n) => TEXT.has(extname(n)))
  .filter((n) => /__[A-Z_]+__/.test(readFileSync(join(OUT, n), "utf8")));
if (leftovers.length) {
  console.error("Незаполненные плейсхолдеры в:", leftovers.join(", "));
  process.exit(1);
}

console.log(`dist/: ${copied} файлов`);
