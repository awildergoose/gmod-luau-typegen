import * as z from "zod";

const GMInnerArg = z.strictObject({
	name: z.string().optional(),
	type: z.string(),
	altType: z.string().optional(),
	description: z.string(),
	default: z.string().optional(),
	get callback() {
		return z
			.strictObject({
				arguments: GMInnerArgs,
				returns: GMReturns,
			})
			.optional();
	},
});

export type GMInnerArg = z.infer<typeof GMInnerArg>;

const GMInnerArgs: z.ZodLazy = z.lazy(() => z.array(GMInnerArg));

const GMArgs = z.lazy(() =>
	z.array(
		z.strictObject({
			args: GMInnerArgs,
		})
	)
);

const GMReturns: z.ZodLazy = z.lazy(() =>
	z.array(
		z.strictObject({
			name: z.optional(z.string()),
			type: z.string(),
			description: z.string(),
			default: z.optional(z.string()),
			callback: z.optional(
				z.strictObject({
					arguments: GMInnerArgs,
					returns: GMReturns,
				})
			),
		})
	)
);

const GMDef = z.strictObject({
	type: z.string(),
	name: z.string(),
	address: z.string(),
	description: z.string(),
	url: z.string(),
	deprecated: z.optional(z.string()),
});

export type GMDef = z.infer<typeof GMDef>;

const GMLibrary = GMDef.extend({
	type: z.literal("library"),
});

type GMLibrary = z.infer<typeof GMLibrary>;

const GMLibraryFunc = GMDef.extend({
	type: z.literal("libraryfunc"),
	realm: z.string(),
	parent: z.string(),
	arguments: GMArgs,
	returns: GMReturns,
	dontDefineParent: z.optional(z.boolean()),
});

type GMLibraryFunc = z.infer<typeof GMLibraryFunc>;

const GMClassFunc = GMDef.extend({
	type: z.literal("classfunc"),
	parent: z.string(),
	realm: z.string(),
	arguments: GMArgs,
	returns: GMReturns,
});

type GMClassFunc = z.infer<typeof GMClassFunc>;

const GMClass = GMDef.extend({
	type: z.literal("class"),
	parent: z.optional(z.string()),
});

type GMClass = z.infer<typeof GMClass>;

const GMPanel = GMDef.extend({
	type: z.literal("panel"),
	realm: z.string(),
	parent: z.string(),
});

type GMPanel = z.infer<typeof GMPanel>;

const GMPanelFunc = GMDef.extend({
	type: z.literal("panelfunc"),
	realm: z.string(),
	parent: z.string(),
	arguments: GMArgs,
	returns: GMReturns,
	isPanelFunction: z.literal("yes"),
});

type GMPanelFunc = z.infer<typeof GMPanelFunc>;

const GMStruct = GMDef.extend({
	type: z.literal("struct"),
	realm: z.string(),
	fields: z.array(
		z.strictObject({
			name: z.string(),
			type: z.string(),
			description: z.string(),
			default: z.optional(z.string()),
			deprecated: z.optional(z.string()),
			callback: z.optional(
				z.strictObject({
					arguments: GMInnerArgs,
					returns: GMReturns,
				})
			),
		})
	),
});

type GMStruct = z.infer<typeof GMStruct>;

const GMHook = GMDef.extend({
	type: z.literal("hook"),
	realm: z.string(),
	parent: z.string(),
	arguments: GMArgs,
	returns: GMReturns,
	isHook: z.literal("yes"),
});

type GMHook = z.infer<typeof GMHook>;

const GMEnum = GMDef.extend({
	type: z.literal("enum"),
	realm: z.string(),
	items: z.array(
		z.strictObject({
			key: z.string(),
			value: z.string(),
			description: z.string(),
			deprecated: z.optional(z.string()),
		})
	),
});

type GMEnum = z.infer<typeof GMEnum>;

const GMDefinition = z.discriminatedUnion("type", [
	GMLibrary,
	GMLibraryFunc,
	GMPanel,
	GMPanelFunc,
	GMClassFunc,
	GMClass,
	GMStruct,
	GMHook,
	GMEnum,
]);

type UnionType = z.infer<typeof GMDefinition>;
type TypeMap = {
	library: z.infer<typeof GMLibrary>;
	panel: z.infer<typeof GMPanel>;
	libraryfunc: z.infer<typeof GMLibraryFunc>;
	classfunc: z.infer<typeof GMClassFunc>;
	class: z.infer<typeof GMClass>;
};

export function parseByType(obj: unknown): z.ZodSafeParseResult<UnionType> {
	return GMDefinition.safeParse(obj);
}

export function getTyped<T extends keyof TypeMap>(
	obj: unknown,
	t: T
): TypeMap[T] {
	const parsed = GMDefinition.parse(obj);
	if (parsed.type !== t)
		throw new Error(`Expected type ${t}, got ${parsed.type}`);
	return parsed as TypeMap[T];
}
