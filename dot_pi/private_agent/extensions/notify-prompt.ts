/**
 * Notifies when Pi is blocked on a dialog (confirm/select/input) during a run.
 * Complements pi-notify, which only covers "finished". OSC 777 for Ghostty, tmux-aware.
 */

import path from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

function notify(title: string, body: string): void {
	const clean = (s: string) => s.replace(/[\p{Cc};]/gu, " ");
	let seq = `\x1b]777;notify;${clean(title)};${clean(body)}\x07`;
	if (process.env.TMUX) seq = `\x1bPtmux;${seq.split("\x1b").join("\x1b\x1b")}\x1b\\`;
	process.stdout.write(seq);
}

export default function (pi: ExtensionAPI) {
	// Only notify for prompts raised mid-run, not dialogs from commands you just typed.
	let running = false;
	pi.on("agent_start", () => {
		running = true;
	});
	pi.on("agent_settled", () => {
		running = false;
	});

	pi.on("ui_prompt_start", (event, ctx) => {
		if (!running || ctx.mode !== "tui") return;
		const name = pi.getSessionName() || path.basename(ctx.cwd);
		notify(`Pi (${name})`, event.title || "Needs your input");
	});
}
