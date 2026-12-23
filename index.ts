#!/usr/bin/env node
// vatag: Finds http, https and www. addresses in Markdown prose that are not inside a link, an autolink, a reference definition or code.
// Usage: node index.ts [--json] [--quiet] [--max N] FILE [FILE ...]
// Exit status: 0 nothing found, 1 findings, 2 a file could not be read.
// Needs Node.js 22.18 or newer (runs TypeScript directly). MIT License. See LICENSE.
import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";

export type Finding = { line: number; message: string };

function prose(text: string): [number, string][] {
  // Markdown lines outside fenced code blocks, with inline code spans blanked out.
  const out: [number, string][] = [];
  let fence = "";
  text.split(/\r?\n/).forEach((l, i) => {
    const m = l.match(/^ {0,3}(`{3,}|~{3,})/);
    if (fence) {
      if (m && m[1][0] === fence[0] && m[1].length >= fence.length && l.trim() === m[1]) fence = "";
      return;
    }
    if (m) {
      fence = m[1];
      return;
    }
    out.push([i + 1, l.replace(/(`+)[\s\S]*?\1/g, (s) => " ".repeat(s.length))]);
  });
  return out;
}

const URL_RE = /\b(?:https?:\/\/|www\.)[^\s<>()\[\]"']+/g;

export function check(text: string, base = "."): Finding[] {
  const out: Finding[] = [];
  for (const [line, l] of prose(text)) {
    if (/^ {0,3}\[[^\]]+\]:\s/.test(l)) continue;
    const s = l
      .replace(/!?\[[^\]]*\]\([^)]*\)/g, " ")
      .replace(/<(?:https?:\/\/|mailto:)[^>]*>/gi, " ")
      .replace(/<[^>]+>/g, " ");
    for (const m of s.matchAll(URL_RE)) {
      const url = m[0].replace(/[.,;:!?]+$/, "");
      const full = url.startsWith("www.") ? "https://" + url : url;
      out.push({ line, message: `bare URL ${url}; write <${full}> or [text](${full})` });
    }
  }
  return out;
}

export function main(argv: string[]): number {
  const files: string[] = [];
  let json = false;
  let quiet = false;
  let max = 0;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") json = true;
    else if (a === "--quiet") quiet = true;
    else if (a === "--max") max = Number(argv[++i] ?? "0");
    else files.push(a);
  }
  if (files.length === 0 || Number.isNaN(max)) {
    console.error("usage: node index.ts [--json] [--quiet] [--max N] FILE [FILE ...]");
    return 2;
  }
  let total = 0;
  for (const f of files) {
    let text: string;
    try {
      text = readFileSync(f === "-" ? 0 : f, "utf8");
    } catch (e) {
      console.error(`vatag: ${f}: ${(e as Error).message}`);
      return 2;
    }
    const found = check(text, f === "-" ? "." : dirname(f));
    found.sort((x, y) => x.line - y.line || (x.message < y.message ? -1 : x.message > y.message ? 1 : 0));
    for (const x of found) {
      total++;
      if (!quiet) console.log(json ? JSON.stringify({ file: f, line: x.line, message: x.message }) : `${f}:${x.line}: ${x.message}`);
      if (max && total >= max) return 1;
    }
  }
  return total ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
