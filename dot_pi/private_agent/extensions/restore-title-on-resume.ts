/**
 * Restores Pi's terminal title after Ctrl+Z / `fg`.
 *
 * Pi's SIGCONT handler redraws the TUI but doesn't re-send the title, so the
 * shell's title (e.g. the command name or cwd) sticks after resuming. This
 * remembers the last OSC 0/2 title written to stdout and re-sends it on SIGCONT.
 *
 * Installed once per process (survives /reload) and only when stdout is a TTY.
 */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const STATE = Symbol.for("noah.restore-title-on-resume");
const TITLE_RE = /\x1b\](?:0|2);([^\x07\x1b]*)(?:\x07|\x1b\\)/g;

type State = { title?: string };

function install(): void {
	const g = globalThis as { [STATE]?: State };
	if (g[STATE] || !process.stdout.isTTY) return;
	const state: State = (g[STATE] = {});

	const originalWrite = process.stdout.write.bind(process.stdout);
	process.stdout.write = function (chunk: unknown, ...rest: unknown[]) {
		if (typeof chunk === "string" && chunk.includes("\x1b]")) {
			for (const m of chunk.matchAll(TITLE_RE)) state.title = m[1];
		}
		return (originalWrite as (...args: unknown[]) => boolean)(chunk, ...rest);
	} as typeof process.stdout.write;

	process.on("SIGCONT", () => {
		if (state.title !== undefined) originalWrite(`\x1b]0;${state.title}\x07`);
	});
}

export default function (_pi: ExtensionAPI) {
	install();
}
