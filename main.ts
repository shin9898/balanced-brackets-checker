// Balanced brackets checker (make.fun program/v1, Node.js 22).
// Reads the single file /input/<id>.in and writes /output/<id>.out:
// one lowercase "true" or "false" per input line, each followed by an LF.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";

// The grader passes no argument; the optional two let the program run locally
// against another input and output directory.
const INPUT_DIR = process.argv[2] ?? "/input";
const OUTPUT_DIR = process.argv[3] ?? "/output";

const name = readdirSync(INPUT_DIR).find((f) => f.endsWith(".in"));
const id = name.slice(0, -3);
const text = readFileSync(`${INPUT_DIR}/${name}`, "utf8");

// A line ends at an LF and nowhere else. The file ends with an LF, so the last
// piece after splitting is empty and is no line; should a file ever lack that
// final LF, its last piece is still a line and is kept.
const lines = text.split("\n");
if (lines[lines.length - 1] === "") lines.pop();

const out = [];
for (const line of lines) {
  const stack = [];
  let ok = true;
  for (const ch of line) {
    if (ch === "(" || ch === "[" || ch === "{") {
      stack.push(ch);
    } else if (ch === ")" || ch === "]" || ch === "}") {
      const open = stack.pop();
      if (
        (ch === ")" && open !== "(") ||
        (ch === "]" && open !== "[") ||
        (ch === "}" && open !== "{")
      ) {
        ok = false;
        break;
      }
    }
  }
  if (stack.length !== 0) ok = false;
  out.push(ok ? "true\n" : "false\n");
}

writeFileSync(`${OUTPUT_DIR}/${id}.out`, out.join(""));
