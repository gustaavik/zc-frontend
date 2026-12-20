import { m } from '#lib/paraglide/messages.js';
import type { ReactionKind } from '#lib/types.ts';

export const reactions: { kind: ReactionKind; glyph: string; label: () => string }[] = [
	{ kind: 'like', glyph: '👍', label: m.react_like },
	{ kind: 'love', glyph: '❤️', label: m.react_love },
	{ kind: 'haha', glyph: '😄', label: m.react_haha },
	{ kind: 'wow', glyph: '😮', label: m.react_wow },
	{ kind: 'sad', glyph: '😢', label: m.react_sad },
	{ kind: 'angry', glyph: '😠', label: m.react_angry }
];

export const glyph = (k: ReactionKind) => reactions.find((r) => r.kind === k)!.glyph;
