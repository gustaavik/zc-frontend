export type UserRef = {
	id: string;
	handle: string;
	display_name: string;
	avatar_id: string | null;
	verified: boolean;
	supporter: boolean;
};

export type Me = UserRef & {
	email: string;
	bio: string;
	location: string;
	cover_id: string | null;
	locale: 'da' | 'en';
	is_admin: boolean;
	has_password: boolean;
	email_verified: boolean;
	providers: string[];
	unread_notifications: number;
	unread_messages: number;
	posts_visibility: Audience;
	friends_visibility: Audience;
	location_visibility: Audience;
	requests_from: 'everyone' | 'friends_of_friends' | 'nobody';
	show_supporter: boolean;
};

export type Membership = {
	prices: Record<'month' | 'year', number>;
	currency: string;
	status: string; // Stripe's; empty when not a member
	interval: 'month' | 'year' | '';
	period_end: string | null;
	cancels: boolean;
	withdrawable: boolean;
};

export type Audience = 'everyone' | 'friends' | 'only_me';

export type Friendship = 'self' | 'friends' | 'outgoing' | 'incoming' | 'none';

export type Profile = UserRef & {
	bio: string;
	location: string;
	cover_id: string | null;
	created_at: string;
	friendship: Friendship;
	friend_count: number;
	can_see_posts: boolean;
	can_see_friends: boolean;
	accepts_requests: boolean;
};

export type Media = {
	id: string;
	kind: 'image' | 'video';
	status: 'processing' | 'ready' | 'failed';
	width: number;
	height: number;
};

// A song from the music catalogue; its preview plays from /api/music/{id}/preview
export type Track = { id: string; title: string; artist: string; cover: string };

export type ReactionKind = 'like' | 'love' | 'haha' | 'wow' | 'sad' | 'angry';

export type Post = {
	id: string;
	body: string;
	created_at: string;
	edited_at: string | null;
	target_type: 'profile' | 'community' | 'event';
	target_id: string;
	author: UserRef;
	target: { slug?: string; name?: string; id?: string; title?: string; handle?: string; display_name?: string } | null;
	media: Media[];
	reactions: Partial<Record<ReactionKind, number>>;
	my_reaction: ReactionKind | null;
	comment_count: number;
	share_count: number;
	shareable: boolean;
	shared: { id: string; body: string; created_at: string; author: UserRef; media: Media[] } | null;
	listing: {
		id: string;
		title: string;
		price_minor: number;
		currency: string;
		status: Listing['status'];
		cover_id: string | null;
	} | null;
	music: (Track & { start: number }) | null; // start: seconds into the preview where the 15 s clip begins
	poll: {
		options: string[];
		votes: number[] | null; // per option; null until you've voted or it has ended
		total: number;
		my_choice: number | null; // index into options
		ends_at: string;
		closed: boolean;
	} | null;
};

export type Comment = {
	id: string;
	post_id: string;
	parent_id: string | null;
	body: string;
	created_at: string;
	author: UserRef;
	reactions: Partial<Record<ReactionKind, number>>;
	my_reaction: ReactionKind | null;
};

export type Community = {
	id: string;
	slug: string;
	name: string;
	description: string;
	visibility: 'public' | 'private';
	avatar_id: string | null;
	cover_id: string | null;
	created_at: string;
	member_count: number;
	my_role: 'owner' | 'moderator' | 'member' | 'pending' | null;
	supporters_only: boolean;
	can_join: boolean;
	invited: boolean; // joins a private one without approval
	can_invite: boolean;
};

/** Address of the supporters' community; it exists once an admin has created it. */
export const supporterCommunity = 'ezencials';

export type Event = {
	id: string;
	title: string;
	description: string;
	location: string;
	starts_at: string;
	ends_at: string | null;
	cover_id: string | null;
	host: UserRef;
	community: { slug: string; name: string } | null;
	going: number;
	interested: number;
	my_rsvp: 'going' | 'interested' | null;
	visibility: 'public' | 'invite_only';
	can_invite: boolean;
};

export type InviteCandidate = { user: UserRef; invited: boolean };

export type Listing = {
	id: string;
	title: string;
	description: string;
	price_minor: number;
	currency: 'DKK' | 'EUR';
	category: string;
	condition: 'new' | 'like_new' | 'used' | 'for_parts';
	location: string;
	status: 'active' | 'reserved' | 'sold';
	created_at: string;
	seller: UserRef;
	media: Media[];
	buyable: boolean;
	parcel_size: '' | 's' | 'm' | 'l'; // empty: local pickup only
	communities: { id: string; slug: string; name: string }[]; // only filled on the listing page
};

export type Conversation = {
	id: string;
	last_message_at: string;
	members: UserRef[];
	last_message: ({ body: string; sender_id: string; created_at: string; has_media: boolean } & Sealed) | null;
	unread: number;
};

export type Message = {
	id: string;
	conversation_id: string;
	body: string;
	created_at: string;
	sender: UserRef;
	media: Media | null;
	reactions: Reaction[];
} & Sealed;

/** A member's emoji on a message: plain emoji, or (in an encrypted conversation) sealed with the message's key. */
export type Reaction = { user_id: string; emoji?: string; ciphertext?: string };

/** An end-to-end encrypted message's ciphertext and this reader's wrapped key; null for plaintext. */
export type Sealed = { ciphertext: string | null; key: string | null };

export type Notification = {
	id: string;
	kind: string;
	subject_type: string;
	subject_id: string;
	created_at: string;
	read: boolean;
	actor: UserRef | null;
	winner: string | null; // of the poll, for poll_result
	slug: string | null; // of the community, for a community subject
};

export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'completed' | 'cancelled' | 'refunded';

export type Order = {
	id: string;
	status: OrderStatus;
	amount_minor: number;
	fee_minor: number;
	shipping_minor: number;
	currency: 'DKK' | 'EUR';
	created_at: string;
	paid_at: string | null;
	shipped_at: string | null;
	completed_at: string | null;
	auto_release_at: string | null;
	auto_refund_at: string | null;
	role: 'buyer' | 'seller';
	listing: { id: string | null; title: string; media: Media[] };
	buyer: UserRef | null;
	seller: UserRef | null;
	shipping: { carrier: Carrier; labelled: boolean; tracking_number: string; tracking_url: string } | null; // null: shipped by hand
};

export type Carrier = 'gls' | 'postnord';

/** Where parcels go to and come from. The API only saves DK, SE and NO. */
export type Address = {
	name: string;
	line1: string;
	line2: string;
	postal_code: string;
	city: string;
	country: string;
	phone: string;
};
