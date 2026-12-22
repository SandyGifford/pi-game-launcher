import { getEnvironmentValue } from "@repo/shared-node";
import { app } from "./app.ts";

const port = getEnvironmentValue("PORT", "number");

/* const server =  */ app.listen(port, () => {
	console.log(`Server listening on port ${port}`);
});
