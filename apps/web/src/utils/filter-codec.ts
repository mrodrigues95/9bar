import { z } from "zod";
import { resolveOperator } from "@9bar/toolkit/components/composed";
import type { FilterBarDefinition, FilterBarFilterState } from "@9bar/toolkit/components/composed";

export const FILTER_OPERATORS = [
	{ id: "is", label: "is" },
	{ id: "is-not", label: "is not" },
	{ id: "is-any-of", label: "is any of" },
	{ id: "is-none-of", label: "is none of" },
] as const;

export const FILTER_OPERATOR_PAIRS = [
	{ singular: "is", plural: "is-any-of" },
	{ singular: "is-not", plural: "is-none-of" },
] as const;

export const DEFAULT_FILTER_OPERATOR_ID = FILTER_OPERATORS[0].id;

export const filterStateSchema = z.object({
	filterId: z.string(),
	operatorId: z.enum(FILTER_OPERATORS.map(({ id }) => id)),
	values: z.array(z.string()),
});

export type FilterState = z.infer<typeof filterStateSchema>;

export const filtersSchema = z.array(filterStateSchema);

export const filterParamSchema = z.string().optional().catch(undefined);

export const decodeFilters = <TFilterId extends string>(
	definitions: ReadonlyArray<FilterBarDefinition & { id: TFilterId }>,
	params: Partial<Record<TFilterId, string | undefined>>,
) => {
	const filters: Array<FilterBarFilterState> = [];
	for (const definition of definitions) {
		const param = params[definition.id];
		if (param === undefined || param === "") {
			continue;
		}
		const operatorSeparator = param.indexOf(".");
		if (operatorSeparator < 0) {
			continue;
		}
		const operatorId = param.slice(0, operatorSeparator);
		if (!definition.operators.some((operator) => operator.id === operatorId)) {
			continue;
		}
		const values = [...new Set(param.slice(operatorSeparator + 1).split("|"))].filter((value) =>
			definition.options.some((option) => option.id === value),
		);
		if (values.length === 0) {
			continue;
		}
		filters.push({
			filterId: definition.id,
			operatorId: resolveOperator(operatorId, values.length, definition.operatorPairs),
			values,
		});
	}
	return filters;
};

export const encodeFilters = <TFilterId extends string>(
	definitions: ReadonlyArray<FilterBarDefinition & { id: TFilterId }>,
	filters: Array<FilterBarFilterState>,
) => {
	const params: Partial<Record<TFilterId, string | undefined>> = {};
	const filterByFilterId = new Map<string, FilterBarFilterState>(
		filters.map((filter) => [filter.filterId, filter]),
	);
	for (const definition of definitions) {
		const filter = filterByFilterId.get(definition.id);
		params[definition.id] =
			filter !== undefined && filter.values.length > 0
				? `${filter.operatorId}.${filter.values.join("|")}`
				: undefined;
	}
	return params;
};

export const matchesOperator = (
	operatorId: FilterState["operatorId"],
	selected: Array<string>,
	value: string | null,
) => {
	if (value === null) {
		return false;
	}
	switch (operatorId) {
		case "is":
		case "is-any-of":
			return selected.includes(value);
		case "is-not":
		case "is-none-of":
			return !selected.includes(value);
	}
};
