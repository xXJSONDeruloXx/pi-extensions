import type { ExtensionAPI, ExtensionContext } from "@mariozechner/pi-coding-agent";

const STATUS_KEY = "upstream-master-diff";
const BASE_REF = "upstream/master";

type DiffStats = {
	added: number;
	removed: number;
	files: number;
	binary: number;
};

type FooterStats = {
	upstream: DiffStats | null;
	uncommitted: DiffStats | null;
};

function parseNumstat(output: string): DiffStats {
	const stats: DiffStats = { added: 0, removed: 0, files: 0, binary: 0 };
	const lines = output.split(/\r?\n/).filter((line) => line.trim().length > 0);
	for (const line of lines) {
		const [addedRaw = "", removedRaw = ""] = line.split("\t", 3);
		const added = Number.parseInt(addedRaw, 10);
		const removed = Number.parseInt(removedRaw, 10);

		if (Number.isFinite(added)) stats.added += added;
		if (Number.isFinite(removed)) stats.removed += removed;
		if (!Number.isFinite(added) || !Number.isFinite(removed)) stats.binary += 1;
		stats.files += 1;
	}
	return stats;
}

async function computeStats(pi: ExtensionAPI): Promise<FooterStats | null> {
	const inRepo = await pi.exec("git", ["rev-parse", "--is-inside-work-tree"], { timeout: 1500 });
	if (inRepo.code !== 0 || inRepo.stdout.trim() !== "true") {
		return null;
	}

	let upstream: DiffStats | null = null;
	const hasBase = await pi.exec("git", ["rev-parse", "--verify", "--quiet", `${BASE_REF}^{commit}`], {
		timeout: 1500,
	});
	if (hasBase.code === 0) {
		const diff = await pi.exec(
			"git",
			["diff", "--numstat", "--find-renames", "--diff-filter=ACDMRTUXB", BASE_REF],
			{ timeout: 4000 },
		);
		if (diff.code === 0) {
			upstream = parseNumstat(diff.stdout);
		}
	}

	let uncommitted: DiffStats | null = null;
	const head = await pi.exec("git", ["rev-parse", "--verify", "--quiet", "HEAD^{commit}"], {
		timeout: 1500,
	});
	if (head.code === 0) {
		const diff = await pi.exec(
			"git",
			["diff", "--numstat", "--find-renames", "--diff-filter=ACDMRTUXB", "HEAD"],
			{ timeout: 4000 },
		);
		if (diff.code === 0) {
			uncommitted = parseNumstat(diff.stdout);
		}
	}

	return { upstream, uncommitted };
}

function renderDiffStats(ctx: ExtensionContext, stats: DiffStats, label: string): string {
	const theme = ctx.ui.theme;
	const plus = theme.fg("toolDiffAdded", `+${stats.added}`);
	const minus = theme.fg("toolDiffRemoved", `-${stats.removed}`);
	const files = theme.fg("dim", `${stats.files}f`);
	const base = theme.fg("muted", label);
	const binary = stats.binary > 0 ? ` ${theme.fg("dim", `bin:${stats.binary}`)}` : "";
	return `${plus} ${minus} ${files} ${base}${binary}`;
}

function renderStatus(ctx: ExtensionContext, stats: FooterStats): string {
	const sections: string[] = [];
	if (stats.upstream) {
		sections.push(renderDiffStats(ctx, stats.upstream, `vs ${BASE_REF}`));
	}
	if (stats.uncommitted) {
		sections.push(renderDiffStats(ctx, stats.uncommitted, "uncommitted"));
	}
	return sections.join(` ${ctx.ui.theme.fg("dim", "·")} `);
}

export default function (pi: ExtensionAPI) {
	let refreshing = false;
	let refreshQueued = false;

	const refresh = async (ctx: ExtensionContext) => {
		if (!ctx.hasUI) return;

		if (refreshing) {
			refreshQueued = true;
			return;
		}

		refreshing = true;
		try {
			do {
				refreshQueued = false;
				const stats = await computeStats(pi);
				if (stats && (stats.upstream || stats.uncommitted)) {
					ctx.ui.setStatus(STATUS_KEY, renderStatus(ctx, stats));
				} else {
					ctx.ui.setStatus(STATUS_KEY, undefined);
				}
			} while (refreshQueued);
		} finally {
			refreshing = false;
		}
	};

	const triggerRefresh = async (_event: unknown, ctx: ExtensionContext) => {
		await refresh(ctx);
	};

	pi.on("session_start", triggerRefresh);
	pi.on("session_switch", triggerRefresh);
	pi.on("turn_end", triggerRefresh);
	pi.on("tool_execution_end", triggerRefresh);

	pi.registerCommand("diff-footer-refresh", {
		description: `Refresh footer diff status against ${BASE_REF} and uncommitted changes`,
		handler: async (_args, ctx) => {
			await refresh(ctx);
			ctx.ui.notify(`Diff footer refreshed against ${BASE_REF} and uncommitted changes`, "info");
		},
	});
}
