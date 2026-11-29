import { useHydratedDateTime } from "../../utils/hooks";

interface DateTimeProps {
	value: string;
}

export const DateTime = ({ value }: DateTimeProps) => (
	<time dateTime={value}>{useHydratedDateTime(value)}</time>
);
