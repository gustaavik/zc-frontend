import type { Me } from '#lib/types.ts';

declare global {
	namespace App {
		interface Locals {
			/** null when logged out, undefined when the API couldn't tell. */
			user: Me | null | undefined;
		}
		interface Error {
			code?: string;
		}
	}
}

export {};
