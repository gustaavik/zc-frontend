import { m } from '#lib/paraglide/messages.js';
import type { UserRef } from '#lib/types.ts';

export type Sanction = {
	kind: 'warning' | 'suspension' | 'restored' | 'content_removed' | 'renamed';
	reason: string;
	note: string;
	until: string | null;
	by: UserRef | null;
	created_at: string;
};
export type History = {
	revoked: boolean;
	until: string | null;
	sanctions: Sanction[];
	reports: { subject_type: string; reason: string; status: string; created_at: string }[];
};

export const reasons = ['name', 'harassment', 'spam', 'illegal', 'other'] as const;

export const reasonLabel = (r: string) =>
	({
		name: m.mod_reason_name(),
		harassment: m.mod_reason_harassment(),
		spam: m.mod_reason_spam(),
		illegal: m.mod_reason_illegal(),
		other: m.mod_reason_other()
	})[r] ?? '';

export const kindLabel = (k: Sanction['kind']) =>
	({
		warning: m.mod_kind_warning(),
		suspension: m.access_revoked(),
		restored: m.mod_kind_restored(),
		content_removed: m.mod_kind_content_removed(),
		renamed: m.mod_kind_renamed()
	})[k];

export const statusLabel = (s: string) =>
	({ open: m.mod_report_open(), resolved: m.mod_report_resolved(), dismissed: m.mod_report_dismissed() })[s] ?? s;
