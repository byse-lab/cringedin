import type {
  Comment,
  Connection,
  Employment,
  Message,
  Notification,
  OpenTo,
  OpeningPost,
  Post,
  Reaction,
  SeekingPost,
  State,
  Thread,
  User,
  Workplace,
} from "../types";

export class RuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RuleError";
  }
}

export const LIMITS = {
  role: 80,
  company: 80,
  location: 80,
  description: 700,
  comment: 160,
  message: 1000,
  note: 400,
  about: 700,
  headline: 140,
  name: 80,
  skill: 40,
  expDescription: 400,
  school: 80,
  credential: 80,
  year: 12,
  when: 20,
} as const;

const OPENING_KEYS = ["type", "role", "company", "location", "workplace", "employment", "description"];
const SEEKING_KEYS = ["type", "role", "location", "description"];
const WORKPLACES: readonly Workplace[] = ["on-site", "hybrid", "remote"];
const EMPLOYMENTS: readonly Employment[] = ["full-time", "part-time", "contract"];

export function requireText(value: unknown, label: string, min: number, max: number): string {
  if (typeof value !== "string") throw new RuleError(`${label} needs text.`);
  const text = value.trim();
  if (text.length < min) throw new RuleError(`${label} needs at least ${min} characters.`);
  if (text.length > max) throw new RuleError(`${label} must be ${max} characters or fewer.`);
  return text;
}

export function optionalText(value: unknown, label: string, max: number): string {
  if (typeof value !== "string") throw new RuleError(`${label} needs text.`);
  const text = value.trim();
  if (text.length > max) throw new RuleError(`${label} must be ${max} characters or fewer.`);
  return text;
}

function requireEnum<T extends string>(value: unknown, allowed: readonly T[], label: string): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    throw new RuleError(`${label} is not a choice on this form.`);
  }
  return value as T;
}

export function buildPost(draft: unknown, authorId: string, id: string, createdAt: string): Post {
  if (!draft || typeof draft !== "object" || Array.isArray(draft)) {
    throw new RuleError("Only a job opening or a looking-for-work note can be posted.");
  }
  const raw = draft as Record<string, unknown>;
  if (raw.type !== "opening" && raw.type !== "seeking") {
    throw new RuleError("Only a job opening or a looking-for-work note can be posted.");
  }
  const allowed = new Set(raw.type === "opening" ? OPENING_KEYS : SEEKING_KEYS);
  for (const key of Object.keys(raw)) {
    if (!allowed.has(key)) throw new RuleError("That field is not part of a post.");
  }
  if (!authorId || !id || !createdAt) throw new RuleError("A post needs an author.");

  const role = requireText(raw.role, "Role", 2, LIMITS.role);
  const location = requireText(raw.location, "Location", 2, LIMITS.location);
  const description = requireText(raw.description, "Description", 20, LIMITS.description);

  if (raw.type === "seeking") {
    const post: SeekingPost = { type: "seeking", id, authorId, role, location, description, createdAt };
    return post;
  }

  const company = requireText(raw.company, "Company", 2, LIMITS.company);
  const workplace = requireEnum(raw.workplace, WORKPLACES, "Workplace");
  const employment = requireEnum(raw.employment, EMPLOYMENTS, "Employment");
  const post: OpeningPost = {
    type: "opening",
    id,
    authorId,
    role,
    company,
    location,
    workplace,
    employment,
    description,
    createdAt,
  };
  return post;
}

export function cleanComment(body: unknown): string {
  if (typeof body !== "string") throw new RuleError("A comment is a short note on a post.");
  const text = body.replace(/\s+/g, " ").trim();
  if (text.length < 1) throw new RuleError("Write the comment, or leave it.");
  if (text.length > LIMITS.comment) throw new RuleError("Comments stay short. 160 characters.");
  return text;
}

export function cleanMessage(body: unknown): string {
  if (typeof body !== "string") throw new RuleError("Write a message.");
  const text = body.trim();
  if (text.length < 1) throw new RuleError("Write a message.");
  if (text.length > LIMITS.message) throw new RuleError("Messages stay under 1000 characters.");
  return text;
}

export function cleanNote(body: unknown): string {
  if (typeof body !== "string") return "";
  const text = body.trim();
  if (text.length > LIMITS.note) throw new RuleError("Keep the application note under 400 characters.");
  return text;
}

export function isWellFormedPost(value: unknown): value is Post {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const post = value as Post;
  if (post.type !== "opening" && post.type !== "seeking") return false;
  if (typeof post.id !== "string" || typeof post.authorId !== "string" || typeof post.createdAt !== "string") {
    return false;
  }
  try {
    const draft =
      post.type === "opening"
        ? {
            type: post.type,
            role: post.role,
            company: post.company,
            location: post.location,
            workplace: post.workplace,
            employment: post.employment,
            description: post.description,
          }
        : {
            type: post.type,
            role: post.role,
            location: post.location,
            description: post.description,
          };
    buildPost(draft, post.authorId, post.id, post.createdAt);
    return true;
  } catch {
    return false;
  }
}

function isUser(value: unknown): value is User {
  if (!value || typeof value !== "object") return false;
  const user = value as User;
  const openTo: readonly OpenTo[] = ["hiring", "looking", "quiet"];
  return (
    typeof user.id === "string" &&
    user.id.length > 0 &&
    typeof user.name === "string" &&
    user.name.trim().length > 0 &&
    typeof user.email === "string" &&
    typeof user.password === "string" &&
    typeof user.headline === "string" &&
    typeof user.about === "string" &&
    typeof user.location === "string" &&
    openTo.includes(user.openTo) &&
    Array.isArray(user.experience) &&
    Array.isArray(user.education) &&
    Array.isArray(user.skills)
  );
}

function isComment(value: unknown, postIds: Set<string>): value is Comment {
  if (!value || typeof value !== "object") return false;
  const comment = value as Comment;
  if (typeof comment.body !== "string") return false;
  const text = comment.body.replace(/\s+/g, " ").trim();
  return (
    typeof comment.id === "string" &&
    typeof comment.postId === "string" &&
    postIds.has(comment.postId) &&
    typeof comment.authorId === "string" &&
    typeof comment.createdAt === "string" &&
    text.length >= 1 &&
    text.length <= LIMITS.comment
  );
}

export function sanitizeState(input: unknown, fallback: State): State {
  if (!input || typeof input !== "object") return fallback;
  const raw = input as Partial<State>;
  if (raw.version !== 1 || !Array.isArray(raw.users) || !Array.isArray(raw.posts)) return fallback;

  const users = raw.users.filter(isUser);
  if (users.length === 0) return fallback;
  const userIds = new Set(users.map((user) => user.id));
  const posts = raw.posts.filter(isWellFormedPost).filter((post) => userIds.has(post.authorId));
  const postIds = new Set(posts.map((post) => post.id));
  const openingIds = new Set(posts.filter((post) => post.type === "opening").map((post) => post.id));

  const comments = (Array.isArray(raw.comments) ? raw.comments : []).filter((comment) => isComment(comment, postIds));
  const reactions = (Array.isArray(raw.reactions) ? raw.reactions : []).filter((reaction): reaction is Reaction => {
    if (!reaction || typeof reaction !== "object") return false;
    const item = reaction as Reaction;
    return (
      typeof item.id === "string" &&
      typeof item.postId === "string" &&
      postIds.has(item.postId) &&
      typeof item.userId === "string" &&
      userIds.has(item.userId) &&
      (item.kind === "noted" || item.kind === "useful") &&
      typeof item.createdAt === "string"
    );
  });
  const connections = (Array.isArray(raw.connections) ? raw.connections : []).filter((connection): connection is Connection => {
    if (!connection || typeof connection !== "object") return false;
    const item = connection as Connection;
    return (
      typeof item.id === "string" &&
      userIds.has(item.fromId) &&
      userIds.has(item.toId) &&
      item.fromId !== item.toId &&
      (item.status === "pending" || item.status === "accepted") &&
      typeof item.createdAt === "string"
    );
  });
  const threads = (Array.isArray(raw.threads) ? raw.threads : []).filter((thread): thread is Thread => {
    if (!thread || typeof thread !== "object") return false;
    const item = thread as Thread;
    return (
      typeof item.id === "string" &&
      Array.isArray(item.participantIds) &&
      item.participantIds.length === 2 &&
      userIds.has(item.participantIds[0]) &&
      userIds.has(item.participantIds[1]) &&
      typeof item.createdAt === "string" &&
      !!item.readAt &&
      typeof item.readAt === "object"
    );
  });
  const threadIds = new Set(threads.map((thread) => thread.id));
  const messages = (Array.isArray(raw.messages) ? raw.messages : []).filter((message): message is Message => {
    if (!message || typeof message !== "object") return false;
    const item = message as Message;
    return (
      typeof item.id === "string" &&
      threadIds.has(item.threadId) &&
      userIds.has(item.fromId) &&
      typeof item.body === "string" &&
      item.body.trim().length > 0 &&
      item.body.length <= LIMITS.message &&
      typeof item.createdAt === "string"
    );
  });
  const applications = (Array.isArray(raw.applications) ? raw.applications : []).filter((application) => {
    if (!application || typeof application !== "object") return false;
    const item = application as State["applications"][number];
    return (
      typeof item.id === "string" &&
      openingIds.has(item.postId) &&
      userIds.has(item.applicantId) &&
      typeof item.note === "string" &&
      item.note.length <= LIMITS.note &&
      typeof item.createdAt === "string"
    );
  });
  const notifications = (Array.isArray(raw.notifications) ? raw.notifications : []).filter((notification): notification is Notification => {
    if (!notification || typeof notification !== "object") return false;
    const item = notification as Notification;
    return (
      typeof item.id === "string" &&
      userIds.has(item.userId) &&
      typeof item.text === "string" &&
      typeof item.href === "string" &&
      typeof item.read === "boolean" &&
      typeof item.createdAt === "string"
    );
  });

  const sessionUserId =
    typeof raw.sessionUserId === "string" && userIds.has(raw.sessionUserId) ? raw.sessionUserId : null;

  return {
    version: 1,
    users,
    posts,
    comments,
    reactions,
    connections,
    threads,
    messages,
    applications,
    notifications,
    sessionUserId,
  };
}
