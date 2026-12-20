import type { Me } from '#lib/types.ts';

declare global {
	namespace App {
		interface Locals {
			user: Me | null;
		}
		interface Error {
			code?: string;
		}
	}
}

export {};
