import "pino";

declare module "pino" {
	interface LogFnFields {
		readonly err?: unknown;
		readonly errorName?: string;
	}
}
