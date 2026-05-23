import type { GMDef } from "./defs";

export function sortTypesInDependencyOrder(
	types: (GMDef & { parent?: string })[]
) {
	const map = new Map<string, GMDef>(types.map((t) => [t.name, t]));

	const adj = new Map<string, string[]>();
	for (const t of types) adj.set(t.name, []);
	for (const t of types) {
		const rawBase = t.parent;
		if (!rawBase) continue;
		if (map.has(rawBase)) {
			adj.get(rawBase)!.push(t.name);
		}
	}

	const indegree = new Map<string, number>();
	for (const name of map.keys()) indegree.set(name, 0);
	for (const [, neigh] of adj.entries()) {
		for (const v of neigh) indegree.set(v, (indegree.get(v) ?? 0) + 1);
	}

	const queue: string[] = [];
	for (const [name, d] of indegree.entries()) if (d === 0) queue.push(name);

	const orderedNames: string[] = [];
	while (queue.length) {
		const n = queue.shift()!;
		orderedNames.push(n);
		for (const m of adj.get(n) ?? []) {
			indegree.set(m, indegree.get(m)! - 1);
			if (indegree.get(m) === 0) queue.push(m);
		}
	}

	if (orderedNames.length !== types.length) {
		const remaining = types
			.map((t) => t.name)
			.filter((n) => !orderedNames.includes(n));
		console.warn(
			`sort incomplete: ${remaining.length} remaining`,
			remaining
		);
		orderedNames.push(...remaining);
	}

	return orderedNames.map((n) => map.get(n)!);
}

export function getAllDerivedClasses(
	base: string,
	childrenByBase: Map<string, Set<string>>
): Set<string> {
	const result = new Set<string>();

	function visit(name: string) {
		const children = childrenByBase.get(name);
		if (!children) return;

		for (const child of children) {
			if (result.has(child)) continue;
			result.add(child);
			visit(child);
		}
	}

	visit(base);
	return result;
}

export function sortNamespaces(
	namespaces: Record<string, GMDef[]>
): Record<string, GMDef[]> {
	const entries = Object.entries(namespaces).flatMap(([ns, arr]) =>
		(arr || []).map((t) => ({
			qualified: `${ns}.${t.name}`,
			name: t.name,
			ns,
			src: t,
			rawParent: (t as any).parent as string | undefined,
		}))
	);

	const simpleToQualified = new Map<string, string[]>();
	for (const e of entries) {
		const list = simpleToQualified.get(e.name) ?? [];
		list.push(e.qualified);
		simpleToQualified.set(e.name, list);
	}

	function resolveQualifiedParent(childNs: string, rawParent?: string) {
		if (!rawParent) return undefined;
		if (
			rawParent.includes(".") &&
			entries.find((x) => x.qualified === rawParent)
		)
			return rawParent;

		const candidates = simpleToQualified.get(rawParent) ?? [];
		if (candidates.length === 0) return undefined;
		if (candidates.length === 1) return candidates[0];
		const sameNs = candidates.find((c) => c.startsWith(`${childNs}.`));
		if (sameNs) return sameNs;
		return candidates.slice().sort()[0];
	}

	const sortInput = entries.map((e) => ({
		name: e.qualified,
		parent: resolveQualifiedParent(e.ns, e.rawParent),
		__src: e.src,
	}));

	const sorted = sortTypesInDependencyOrder(
		sortInput as unknown as (GMDef & { parent?: string })[]
	);

	const byQualified = new Map<string, GMDef>();
	for (const item of sorted) {
		const q = item.name;
		const src = sortInput.find((s) => s.name === q)!.__src;
		byQualified.set(q, src);
	}

	const result: Record<string, GMDef[]> = {};

	for (const [qualified, src] of byQualified.entries()) {
		const ns = qualified.split(".")[0]!;
		result[ns] = result[ns] ?? [];
		result[ns].push(src);
	}

	return result;
}
