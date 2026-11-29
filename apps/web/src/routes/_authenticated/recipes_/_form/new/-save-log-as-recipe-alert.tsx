import { ClientOnly } from "@tanstack/react-router";
import { Info } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@9bar/toolkit/components";
import { DateTime } from "../../../../../components";
import type { Log } from "../../../../../utils/data";

interface SaveLogAsRecipeAlertProps {
	log: Log;
}

export const SaveLogAsRecipeAlert = ({ log }: SaveLogAsRecipeAlertProps) => (
	<Alert variant="info">
		<Info />
		<AlertTitle>
			<ClientOnly fallback="New recipe from your shot">
				New recipe from your <DateTime value={log.shotAt} /> shot
			</ClientOnly>
		</AlertTitle>
		<AlertDescription>Give it a name and adjust anything you want to change.</AlertDescription>
	</Alert>
);
