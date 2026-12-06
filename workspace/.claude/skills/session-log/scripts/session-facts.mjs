#!/usr/bin/env node
// Claude Code のセッションのトランスクリプト（~/.claude/projects/*/<session>.jsonl）から、
// 記録に書く「セッションから取れる事実」を集めて JSON で出す。依存パッケージはない。
//
//   node session-facts.mjs --list [--all]   このフォルダ（--all ならすべて）のセッションを新しい順に一覧する
//   node session-facts.mjs <session-id>     そのセッションの事実を出す（id は先頭の数文字でもよい）
//   node session-facts.mjs --latest         このフォルダで最後に更新されたセッションの事実を出す
//
// トランスクリプトの形式は Claude Code の内部形式で、公開仕様ではない。
// 読めない行は飛ばし、何件飛ばしたかを skipped_lines に出す。

import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const ConfigDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude");
const ProjectsDir = path.join(ConfigDir, "projects");
const TextLimit = 200;

// テストの実行とみなすコマンド
const TestCommandPattern =
  /\b(gradlew?|mvnw?)\b[^\n]*\b(test|check|build|verify)\b|\b(npm|pnpm|yarn|npx)\b[^\n]*\b(test|vitest|jest)\b|\bvitest\b|\bjest\b|\bplaywright\s+test\b/;
// 人が中断したときに Claude Code がユーザー側に残す文言
const InterruptPattern = /\[Request interrupted by user/;
// 権限の確認で拒否されたとき・hook や設定で止められたときの tool_result
const DeniedPattern =
  /doesn't want to proceed with this tool use|tool use was rejected|Permission to use .* has been denied|blocked by .*hook|denied by .*permission/i;

function truncate(text) {
  const oneLine = String(text).replace(/\s+/g, " ").trim();
  return oneLine.length > TextLimit ? `${oneLine.slice(0, TextLimit)}…` : oneLine;
}

function listTranscripts() {
  if (!fs.existsSync(ProjectsDir)) return [];
  return fs
    .readdirSync(ProjectsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap((d) =>
      fs
        .readdirSync(path.join(ProjectsDir, d.name))
        .filter((f) => f.endsWith(".jsonl"))
        .map((f) => path.join(ProjectsDir, d.name, f)),
    )
    .map((file) => ({ file, mtime: fs.statSync(file).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);
}

function readEntries(file) {
  const lines = fs.readFileSync(file, "utf8").split("\n").filter((l) => l.trim() !== "");
  const entries = [];
  let skipped = 0;
  for (const line of lines) {
    try {
      entries.push(JSON.parse(line));
    } catch {
      skipped += 1;
    }
  }
  return { entries, skipped };
}

function contentBlocks(entry) {
  const content = entry?.message?.content;
  if (typeof content === "string") return [{ type: "text", text: content }];
  return Array.isArray(content) ? content : [];
}

function resultText(block) {
  if (typeof block.content === "string") return block.content;
  if (Array.isArray(block.content)) return block.content.map((c) => c.text ?? "").join("\n");
  return "";
}

// 人が打った指示だけを残す（tool_result・スラッシュコマンドの出力・Claude Code が差し込んだ行を除く）
function isHumanPrompt(entry, text) {
  const injected = entry.isMeta || entry.isCompactSummary || entry.isSidechain;
  const commandOutput = /^<(local-command-|command-(name|message|args)|bash-(input|stdout|stderr))/.test(text.trim());
  return !injected && !commandOutput && !InterruptPattern.test(text) && text.trim() !== "";
}

function summarize(file) {
  const { entries, skipped } = readEntries(file);
  const toolUses = new Map();
  const toolCounts = {};
  const prompts = [];
  const failedCommands = [];
  const denied = [];
  const editedFiles = new Set();
  const tests = { runs: 0, failed: 0 };
  let interrupts = 0;
  let compactBoundaries = 0;
  let compactSummaries = 0;
  const timestamps = [];
  let sessionId = path.basename(file, ".jsonl");
  let cwd = null;

  for (const entry of entries) {
    if (entry.timestamp) timestamps.push(Date.parse(entry.timestamp));
    if (entry.sessionId) sessionId = entry.sessionId;
    if (entry.cwd && !cwd) cwd = entry.cwd;
    if (entry.subtype === "compact_boundary") compactBoundaries += 1;
    if (entry.isCompactSummary) compactSummaries += 1;
    if (entry.isSidechain) continue;

    for (const block of contentBlocks(entry)) {
      if (entry.type === "assistant" && block.type === "tool_use") {
        toolUses.set(block.id, block);
        toolCounts[block.name] = (toolCounts[block.name] ?? 0) + 1;
        const filePath = block.input?.file_path ?? block.input?.notebook_path;
        const isEdit = ["Edit", "Write", "MultiEdit", "NotebookEdit"].includes(block.name);
        if (isEdit && filePath) editedFiles.add(filePath);
        const isTest = block.name === "Bash" && TestCommandPattern.test(block.input?.command ?? "");
        if (isTest) tests.runs += 1;
      }
      if (entry.type === "user" && block.type === "text") {
        if (InterruptPattern.test(block.text)) interrupts += 1;
        else if (isHumanPrompt(entry, block.text)) prompts.push(truncate(block.text));
      }
      if (entry.type === "user" && block.type === "tool_result") {
        const use = toolUses.get(block.tool_use_id);
        const text = resultText(block);
        const target = use?.input?.command ?? use?.input?.file_path ?? use?.input?.pattern ?? "";
        if (DeniedPattern.test(text)) {
          denied.push({ tool: use?.name ?? "?", target: truncate(target), reason: truncate(text) });
          continue;
        }
        if (block.is_error && use?.name === "Bash") {
          failedCommands.push({ command: truncate(target), error: truncate(text) });
          if (TestCommandPattern.test(target)) tests.failed += 1;
        }
      }
    }
  }

  const valid = timestamps.filter((t) => !Number.isNaN(t));
  const start = valid.length ? new Date(Math.min(...valid)) : null;
  const end = valid.length ? new Date(Math.max(...valid)) : null;
  return {
    session_id: sessionId,
    cwd,
    started_at: start?.toISOString() ?? null,
    ended_at: end?.toISOString() ?? null,
    duration_min: start && end ? Math.round((end - start) / 60000) : null,
    prompts,
    interrupts,
    tool_calls: Object.values(toolCounts).reduce((a, b) => a + b, 0),
    tool_calls_by_name: toolCounts,
    failed_commands: failedCommands,
    denied_operations: denied,
    tests,
    edited_files: [...editedFiles].sort(),
    // 1 回のコンパクションで境界の行と要約の行の両方が残ることがあるので、境界があればそちらを数える
    compactions: compactBoundaries || compactSummaries,
    skipped_lines: skipped,
  };
}

function belongsHere(file) {
  const { entries } = readEntries(file);
  const entryCwd = entries.find((e) => e.cwd)?.cwd;
  const here = process.cwd();
  return entryCwd !== undefined && (entryCwd === here || entryCwd.startsWith(`${here}/`));
}

function firstPrompt(file) {
  const { entries } = readEntries(file);
  for (const entry of entries) {
    if (entry.type !== "user") continue;
    const block = contentBlocks(entry).find((b) => b.type === "text" && isHumanPrompt(entry, b.text));
    if (block) return truncate(block.text);
  }
  return "";
}

function main(args) {
  const all = args.includes("--all");
  const transcripts = listTranscripts().filter((t) => all || belongsHere(t.file));

  if (args.includes("--list")) {
    const rows = transcripts.map((t) => ({
      session_id: path.basename(t.file, ".jsonl"),
      updated_at: new Date(t.mtime).toISOString(),
      first_prompt: firstPrompt(t.file),
    }));
    console.log(JSON.stringify(rows, null, 2));
    return 0;
  }

  const wanted = args.find((a) => !a.startsWith("--"));
  const target = args.includes("--latest")
    ? transcripts[0]
    : transcripts.find((t) => wanted && path.basename(t.file).startsWith(wanted));
  if (!target) {
    console.error(`セッションが見つかりません（探した場所: ${ProjectsDir}）。--list で一覧を確認してください。`);
    return 1;
  }
  console.log(JSON.stringify(summarize(target.file), null, 2));
  return 0;
}

process.exit(main(process.argv.slice(2)));
