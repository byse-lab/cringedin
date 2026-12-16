import type { Message, Post, ReactionKind, State, Thread, User } from "../types";

export function userById(state: State, id: string | null | undefined): User | undefined {
  if (!id) return undefined;
  return state.users.find((user) => user.id === id);
}

export function sortedPosts(state: State): Post[] {
  return [...state.posts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function commentsFor(state: State, postId: string) {
  return state.comments
    .filter((comment) => comment.postId === postId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function reactionSummary(state: State, postId: string, userId: string | null): {
  noted: number;
  useful: number;
  mine: ReactionKind | null;
} {
  let noted = 0;
  let useful = 0;
  let mine: ReactionKind | null = null;
  for (const reaction of state.reactions) {
    if (reaction.postId !== postId) continue;
    if (reaction.kind === "noted") noted += 1;
    if (reaction.kind === "useful") useful += 1;
    if (userId && reaction.userId === userId) mine = reaction.kind;
  }
  return { noted, useful, mine };
}

export type Relation = "self" | "none" | "outgoing" | "incoming" | "connected";

export function relationship(state: State, meId: string | null, otherId: string): Relation {
  if (!meId) return "none";
  if (meId === otherId) return "self";
  const connection = state.connections.find(
    (item) =>
      (item.fromId === meId && item.toId === otherId) || (item.fromId === otherId && item.toId === meId),
  );
  if (!connection) return "none";
  if (connection.status === "accepted") return "connected";
  return connection.fromId === meId ? "outgoing" : "incoming";
}

export function connectionBetween(state: State, a: string, b: string) {
  return state.connections.find(
    (item) => (item.fromId === a && item.toId === b) || (item.fromId === b && item.toId === a),
  );
}

export function messagesInThread(state: State, threadId: string): Message[] {
  return state.messages
    .filter((message) => message.threadId === threadId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function latestMessage(state: State, threadId: string): Message | undefined {
  return messagesInThread(state, threadId).at(-1);
}

export function threadUnread(state: State, thread: Thread, userId: string): boolean {
  const latest = latestMessage(state, thread.id);
  if (!latest || latest.fromId === userId) return false;
  return latest.createdAt > (thread.readAt[userId] ?? "");
}

export function threadsFor(state: State, userId: string): Thread[] {
  return state.threads
    .filter((thread) => thread.participantIds.includes(userId))
    .sort((a, b) => (latestMessage(state, b.id)?.createdAt ?? b.createdAt).localeCompare(latestMessage(state, a.id)?.createdAt ?? a.createdAt));
}

export function unreadThreadCount(state: State, userId: string): number {
  return threadsFor(state, userId).filter((thread) => threadUnread(state, thread, userId)).length;
}

export function notificationsFor(state: State, userId: string) {
  return state.notifications
    .filter((notification) => notification.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function unreadNotificationCount(state: State, userId: string): number {
  return state.notifications.filter((notification) => notification.userId === userId && !notification.read).length;
}

export function applicationFor(state: State, postId: string, userId: string) {
  return state.applications.find((application) => application.postId === postId && application.applicantId === userId);
}

export function applicationsForPost(state: State, postId: string) {
  return state.applications
    .filter((application) => application.postId === postId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function otherParticipant(thread: Thread, userId: string): string {
  return thread.participantIds[0] === userId ? thread.participantIds[1] : thread.participantIds[0];
}

export function matchesQuery(haystack: string, query: string): boolean {
  return haystack.toLowerCase().includes(query.trim().toLowerCase());
}
