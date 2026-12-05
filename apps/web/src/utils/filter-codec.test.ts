import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
	decodeFilters,
	encodeFilters,
	FILTER_OPERATOR_PAIRS,
	FILTER_OPERATORS,
	filterStateSchema,
	matchesOperator,
} from "./filter-codec";

const slugArb = fc.stringMatching(/^[a-z0-9][a-z0-9-]{0,7}$/);

const definitionsArb = fc
	.uniqueArray(slugArb, { minLength: 1, maxLength: 4 })
	.chain((ids) =>
		fc.tuple(
			...ids.map((id) =>
				fc.tuple(fc.constant(id), fc.uniqueArray(slugArb, { minLength: 1, maxLength: 6 })),
			),
		),
	)
	.map((entries) =>
		entries.map(([id, optionIds]) => ({
			id,
			label: id,
			pluralLabel: id,
			operators: FILTER_OPERATORS,
			defaultOperatorId: "is",
			operatorPairs: FILTER_OPERATOR_PAIRS,
			options: optionIds.map((optionId) => ({ id: optionId, label: optionId })),
		})),
	);

const scenarioArb = definitionsArb.chain((definitions) =>
	fc.tuple(
		fc.constant(definitions),
		fc.tuple(
			...definitions.map((definition) =>
				fc.option(
					fc
						.record({
							pair: fc.constantFrom(...FILTER_OPERATOR_PAIRS),
							values: fc.subarray(
								definition.options.map((option) => option.id),
								{ minLength: 1 },
							),
						})
						.map(({ pair, values }) => ({
							filterId: definition.id,
							operatorId: values.length > 1 ? pair.plural : pair.singular,
							values,
						})),
					{ nil: undefined },
				),
			),
		),
	),
);

const operatorIds = FILTER_OPERATORS.map((operator) => operator.id);
const positiveOperatorIds = new Set<string>(["is", "is-any-of"]);

const writtenParamArb = fc.uniqueArray(slugArb, { minLength: 1, maxLength: 4 }).chain((optionIds) =>
	fc.record({
		definition: fc.constant({
			id: "method",
			label: "Method",
			pluralLabel: "methods",
			operators: FILTER_OPERATORS,
			defaultOperatorId: "is",
			operatorPairs: FILTER_OPERATOR_PAIRS,
			options: optionIds.map((optionId) => ({ id: optionId, label: optionId })),
		}),
		operatorId: fc.constantFrom(...operatorIds),
		segments: fc.array(fc.constantFrom(...optionIds, "", "not-an-option!"), {
			minLength: 1,
			maxLength: 6,
		}),
	}),
);

type WrittenParam = typeof writtenParamArb extends fc.Arbitrary<infer T> ? T : never;

const decodeWritten = ({ definition, operatorId, segments }: WrittenParam) => {
	const named = segments.filter((segment) =>
		definition.options.some((option) => option.id === segment),
	);
	const [filter] = decodeFilters([definition], {
		method: `${operatorId}.${segments.join("|")}`,
	});
	return { named, filter };
};

describe("filter codec", () => {
	it("decodes what it encodes", () => {
		fc.assert(
			fc.property(scenarioArb, ([definitions, maybeFilters]) => {
				const filters = maybeFilters.filter((filter) => filter !== undefined);
				expect(decodeFilters(definitions, encodeFilters(definitions, filters))).toEqual(filters);
			}),
		);
	});

	it("drops params that name an unknown operator or option", () => {
		fc.assert(
			fc.property(definitionsArb, fc.string(), (definitions, param) => {
				const params = Object.fromEntries(definitions.map((definition) => [definition.id, param]));
				const decoded = decodeFilters(definitions, params);
				for (const filter of decoded) {
					const definition = definitions.find((candidate) => candidate.id === filter.filterId);
					expect(definition?.operators.map((operator) => operator.id)).toContain(filter.operatorId);
					expect(filter.values.length).toBeGreaterThan(0);
					for (const value of filter.values) {
						expect(definition?.options.map((option) => option.id)).toContain(value);
					}
				}
			}),
		);
	});

	it("keeps each value of a URL once, in the order it first appears", () => {
		fc.assert(
			fc.property(writtenParamArb, (written) => {
				const { named, filter } = decodeWritten(written);
				expect(filter?.values ?? []).toEqual([...new Set(named)]);
			}),
		);
	});

	it("gives a URL's paired operator the form that fits its value count", () => {
		fc.assert(
			fc.property(writtenParamArb, (written) => {
				const { named, filter } = decodeWritten(written);
				const pair = FILTER_OPERATOR_PAIRS.find(
					({ singular, plural }) =>
						singular === written.operatorId || plural === written.operatorId,
				);
				fc.pre(filter !== undefined && pair !== undefined);
				expect(filter.operatorId).toBe(new Set(named).size > 1 ? pair.plural : pair.singular);
			}),
		);
	});

	it("matches the same rows after decoding as the URL as written", () => {
		fc.assert(
			fc.property(writtenParamArb, fc.oneof(slugArb, fc.constant("")), (written, rowValue) => {
				const { named, filter } = decodeWritten(written);
				fc.pre(filter !== undefined);
				const operatorId = filterStateSchema.shape.operatorId.parse(filter.operatorId);
				expect(matchesOperator(operatorId, filter.values, rowValue)).toBe(
					named.includes(rowValue) === positiveOperatorIds.has(written.operatorId),
				);
			}),
		);
	});

	it("matches no row that has no value", () => {
		fc.assert(
			fc.property(fc.constantFrom(...operatorIds), fc.array(slugArb), (operatorId, selected) => {
				expect(matchesOperator(operatorId, selected, null)).toBe(false);
			}),
		);
	});
});
