import { useHydrated } from "@tanstack/react-router";
import { useDateFormatter } from "react-aria";
import { DATE_TIME_FORMAT } from "../format";

export const useDateTimeFormatter = () => {
	const formatter = useDateFormatter(DATE_TIME_FORMAT);
	return (isoDateTime: string) => formatter.format(new Date(isoDateTime));
};

export const useHydratedDateTime = (isoDateTime: string) => {
	const isHydrated = useHydrated();
	const formatDateTime = useDateTimeFormatter();
	return isHydrated ? formatDateTime(isoDateTime) : undefined;
};
