import type {
  Application,
  Connection,
  Education,
  Experience,
  Message,
  Notification,
  Post,
  ProfilePatch,
  ReactionKind,
  State,
  Thread,
  User,
} from "../types";
import { RuleError, buildPost, cleanComment, cleanMessage, cleanNote, optionalText, requireText, LIMITS } from "./rules";

export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function mustUser(state: State): User {
  const user = state.users.find((item) => item.id === state.sessionUserId);
  if (!user) throw new RuleError("Sign in before you do that.");
  return user;
}

function updateUser(state: State, userId: string, fn: (user: User) => User): State {
  return { ...state, users: state.users.map((user) => (user.id === userId ? fn(user) : user)) };
}

function notify(state: State, userId: string, text: string, href: string): State {
  const notification: Notification = {
    id: createId("n"),
    userId,
    text,
    href,
    read: false,
    createdAt: new Date().toISOString(),
  };
  return { ...state, notifications: [notification, ...state.notifications] };
}

export function findPost(state: State, postId: string): Post {
  const post = state.posts.find((item) => item.id === postId);
  if (!post || (post.type !== "opening" && post.type !== "seeking")) {
    throw new RuleError("That post is not on the board.");
  }
  return post;
}

export function postLabel(post: Post): string {
  return post.role;
}

export function signIn(state: State, email: string, password: string): State {
  const user = state.users.find((item) => item.email.toLowerCase() === email.trim().toLowerCase());
  if (!user) throw new RuleError("No account with that email.");
  if (user.password !== password) throw new RuleError("That password does not match.");
  return { ...state, sessionUserId: user.id };
}

export function signOut(state: State): State {
  return { ...state, sessionUserId: null };
}

export function signUp(
  state: State,
  input: { name: string; email: string; password: string; headline?: string },
): State {
  const name = requireText(input.name, "Name", 2, LIMITS.name);
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new RuleError("Use an email-shaped address. This preview does not send mail.");
  }
  if (state.users.some((user) => user.email.toLowerCase() === email)) {
    throw new RuleError("That email is already an account.");
  }
  if (typeof input.password !== "string" || input.password.length < 6) {
    throw new RuleError("Use a password of at least 6 characters.");
  }
  const headline = optionalText(input.headline ?? "", "Headline", LIMITS.headline);
  const user: User = {
    id: createId("u"),
    name,
    email,
    password: input.password,
    headline,
    about: "",
    location: "",
    openTo: "quiet",
    experience: [],
    education: [],
    skills: [],
    joinedAt: new Date().toISOString(),
  };
  return { ...state, users: [...state.users, user], sessionUserId: user.id };
}

export function publishPost(state: State, draft: unknown, meta?: { id?: string; now?: string }): { state: State; post: Post } {
  const me = mustUser(state);
  const post = buildPost(draft, me.id, meta?.id ?? createId("p"), meta?.now ?? new Date().toISOString());
  return { post, state: { ...state, posts: [post, ...state.posts] } };
}

export function revisePost(state: State, postId: string, draft: unknown): { state: State; post: Post } {
  const me = mustUser(state);
  const existing = findPost(state, postId);
  if (existing.authorId !== me.id) throw new RuleError("You can revise your own post.");
  const post = buildPost(draft, me.id, existing.id, existing.createdAt);
  if (post.type !== existing.type) throw new RuleError("The kind of post does not change.");
  return {
    post,
    state: { ...state, posts: state.posts.map((item) => (item.id === postId ? post : item)) },
  };
}

export function removePost(state: State, postId: string): State {
  const me = mustUser(state);
  const existing = findPost(state, postId);
  if (existing.authorId !== me.id) throw new RuleError("You can remove your own post.");
  return {
    ...state,
    posts: state.posts.filter((post) => post.id !== postId),
    comments: state.comments.filter((comment) => comment.postId !== postId),
    reactions: state.reactions.filter((reaction) => reaction.postId !== postId),
    applications: state.applications.filter((application) => application.postId !== postId),
  };
}

export function addComment(state: State, postId: string, body: unknown): State {
  const me = mustUser(state);
  const post = findPost(state, postId);
  const text = cleanComment(body);
  const comment = {
    id: createId("c"),
    postId,
    authorId: me.id,
    body: text,
    createdAt: new Date().toISOString(),
  };
  let next: State = { ...state, comments: [...state.comments, comment] };
  if (post.authorId !== me.id) {
    next = notify(next, post.authorId, `${me.name} commented on ${postLabel(post)}.`, `/p/${post.id}`);
  }
  return next;
}

export function toggleReaction(state: State, postId: string, kind: unknown): State {
  const me = mustUser(state);
  if (kind !== "noted" && kind !== "useful") throw new RuleError("A reaction is Noted or Useful.");
  const reactionKind = kind as ReactionKind;
  const post = findPost(state, postId);
  const existing = state.reactions.find((reaction) => reaction.postId === postId && reaction.userId === me.id);
  if (existing && existing.kind === reactionKind) {
    return { ...state, reactions: state.reactions.filter((reaction) => reaction.id !== existing.id) };
  }
  const reactions = existing
    ? state.reactions.map((reaction) => (reaction.id === existing.id ? { ...reaction, kind: reactionKind } : reaction))
    : [
        ...state.reactions,
        {
          id: createId("r"),
          postId,
          userId: me.id,
          kind: reactionKind,
          createdAt: new Date().toISOString(),
        },
      ];
  let next: State = { ...state, reactions };
  if (!existing && post.authorId !== me.id) {
    const verb = reactionKind === "noted" ? "noted" : "marked useful";
    next = notify(next, post.authorId, `${me.name} ${verb} ${postLabel(post)}.`, `/p/${post.id}`);
  }
  return next;
}

function pair(state: State, a: string, b: string): Connection | undefined {
  return state.connections.find(
    (connection) =>
      (connection.fromId === a && connection.toId === b) || (connection.fromId === b && connection.toId === a),
  );
}

export function requestConnection(state: State, toId: string): State {
  const me = mustUser(state);
  if (toId === me.id) throw new RuleError("That is you.");
  if (!state.users.some((user) => user.id === toId)) throw new RuleError("No such person.");
  const existing = pair(state, me.id, toId);
  if (existing?.status === "accepted") throw new RuleError("You are already connected.");
  if (existing?.status === "pending") throw new RuleError("There is already a request between you.");
  const connection: Connection = {
    id: createId("k"),
    fromId: me.id,
    toId,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  return notify(
    { ...state, connections: [...state.connections, connection] },
    toId,
    `${me.name} asked to connect.`,
    "/network",
  );
}

export function acceptConnection(state: State, connectionId: string): State {
  const me = mustUser(state);
  const connection = state.connections.find((item) => item.id === connectionId);
  if (!connection || connection.toId !== me.id || connection.status !== "pending") {
    throw new RuleError("That request is not yours to accept.");
  }
  const next: State = {
    ...state,
    connections: state.connections.map((item) => (item.id === connectionId ? { ...item, status: "accepted" } : item)),
  };
  return notify(next, connection.fromId, `${me.name} accepted your connection.`, `/people/${me.id}`);
}

export function declineConnection(state: State, connectionId: string): State {
  const me = mustUser(state);
  const connection = state.connections.find((item) => item.id === connectionId);
  if (!connection || connection.status !== "pending") throw new RuleError("That request is already settled.");
  if (connection.toId !== me.id && connection.fromId !== me.id) {
    throw new RuleError("That request is not yours.");
  }
  return { ...state, connections: state.connections.filter((item) => item.id !== connectionId) };
}

export function removeConnection(state: State, connectionId: string): State {
  const me = mustUser(state);
  const connection = state.connections.find((item) => item.id === connectionId);
  if (!connection) throw new RuleError("That connection is already gone.");
  if (connection.fromId !== me.id && connection.toId !== me.id) throw new RuleError("That connection is not yours.");
  return { ...state, connections: state.connections.filter((item) => item.id !== connectionId) };
}

export function findThread(state: State, a: string, b: string): Thread | undefined {
  return state.threads.find(
    (thread) =>
      (thread.participantIds[0] === a && thread.participantIds[1] === b) ||
      (thread.participantIds[0] === b && thread.participantIds[1] === a),
  );
}

export function canMessage(state: State, a: string, b: string): boolean {
  if (a === b) return false;
  const connected = state.connections.some(
    (connection) =>
      connection.status === "accepted" &&
      ((connection.fromId === a && connection.toId === b) || (connection.fromId === b && connection.toId === a)),
  );
  if (connected) return true;
  return state.applications.some((application) => {
    const post = state.posts.find((item) => item.id === application.postId);
    if (!post || post.type !== "opening") return false;
    const hiring = post.authorId;
    const applicant = application.applicantId;
    return (a === hiring && b === applicant) || (b === hiring && a === applicant);
  });
}

export function sendMessage(
  state: State,
  toId: string,
  body: unknown,
): { state: State; threadId: string } {
  const me = mustUser(state);
  if (toId === me.id) throw new RuleError("You cannot message yourself.");
  if (!state.users.some((user) => user.id === toId)) throw new RuleError("No such person.");
  if (!canMessage(state, me.id, toId)) {
    throw new RuleError("Connect first, or message about an application. Messages are not posts.");
  }
  const text = cleanMessage(body);
  const now = new Date().toISOString();
  const existing = findThread(state, me.id, toId);
  let threadId: string;
  let threads: Thread[];
  if (existing) {
    threadId = existing.id;
    threads = state.threads.map((thread) =>
      thread.id === threadId ? { ...thread, readAt: { ...thread.readAt, [me.id]: now } } : thread,
    );
  } else {
    threadId = createId("t");
    threads = [
      ...state.threads,
      { id: threadId, participantIds: [me.id, toId], createdAt: now, readAt: { [me.id]: now } },
    ];
  }
  const message: Message = { id: createId("m"), threadId, fromId: me.id, body: text, createdAt: now };
  const next: State = { ...state, threads, messages: [...state.messages, message] };
  return {
    threadId,
    state: notify(next, toId, `${me.name} sent a message.`, `/messages/${threadId}`),
  };
}

export function markThreadRead(state: State, threadId: string): State {
  const me = mustUser(state);
  const thread = state.threads.find((item) => item.id === threadId);
  if (!thread || !thread.participantIds.includes(me.id)) return state;
  const latest = state.messages
    .filter((message) => message.threadId === threadId)
    .map((message) => message.createdAt)
    .sort()
    .at(-1);
  const stamp = latest ?? new Date().toISOString();
  if ((thread.readAt[me.id] ?? "") >= stamp) return state;
  return {
    ...state,
    threads: state.threads.map((item) =>
      item.id === threadId ? { ...item, readAt: { ...item.readAt, [me.id]: stamp } } : item,
    ),
  };
}

export function applyToOpening(state: State, postId: string, note: unknown): State {
  const me = mustUser(state);
  const post = findPost(state, postId);
  if (post.type !== "opening") throw new RuleError("You apply to a job opening.");
  if (post.authorId === me.id) throw new RuleError("That is your own opening.");
  if (state.applications.some((application) => application.postId === postId && application.applicantId === me.id)) {
    throw new RuleError("You already applied to this opening.");
  }
  const application: Application = {
    id: createId("a"),
    postId,
    applicantId: me.id,
    note: cleanNote(note),
    createdAt: new Date().toISOString(),
  };
  const next: State = { ...state, applications: [...state.applications, application] };
  return notify(next, post.authorId, `${me.name} applied for ${post.role}.`, `/p/${post.id}`);
}

export function updateProfile(state: State, patch: ProfilePatch): State {
  const me = mustUser(state);
  let next = { ...me };
  if (patch.name !== undefined) next = { ...next, name: requireText(patch.name, "Name", 2, LIMITS.name) };
  if (patch.headline !== undefined) next = { ...next, headline: optionalText(patch.headline, "Headline", LIMITS.headline) };
  if (patch.about !== undefined) next = { ...next, about: optionalText(patch.about, "About", LIMITS.about) };
  if (patch.location !== undefined) next = { ...next, location: optionalText(patch.location, "Location", LIMITS.location) };
  if (patch.openTo !== undefined) {
    if (patch.openTo !== "hiring" && patch.openTo !== "looking" && patch.openTo !== "quiet") {
      throw new RuleError("Say if you are hiring, looking, or neither.");
    }
    next = { ...next, openTo: patch.openTo };
  }
  return updateUser(state, me.id, () => next);
}

function cleanExperience(input: Omit<Experience, "id"> & { id?: string }): Omit<Experience, "id"> {
  return {
    title: requireText(input.title, "Title", 2, LIMITS.role),
    company: requireText(input.company, "Company", 2, LIMITS.company),
    start: requireText(input.start, "Start", 2, LIMITS.when),
    end: requireText(input.end, "End", 2, LIMITS.when),
    description: optionalText(input.description, "Description", LIMITS.expDescription),
  };
}

export function addExperience(state: State, input: Omit<Experience, "id">): State {
  const me = mustUser(state);
  const item: Experience = { id: createId("e"), ...cleanExperience(input) };
  return updateUser(state, me.id, (user) => ({ ...user, experience: [...user.experience, item] }));
}

export function updateExperience(state: State, id: string, input: Omit<Experience, "id">): State {
  const me = mustUser(state);
  if (!me.experience.some((item) => item.id === id)) throw new RuleError("That job is not on your profile.");
  const cleaned = cleanExperience(input);
  return updateUser(state, me.id, (user) => ({
    ...user,
    experience: user.experience.map((item) => (item.id === id ? { ...item, ...cleaned } : item)),
  }));
}

export function removeExperience(state: State, id: string): State {
  const me = mustUser(state);
  return updateUser(state, me.id, (user) => ({ ...user, experience: user.experience.filter((item) => item.id !== id) }));
}

function cleanEducation(input: Omit<Education, "id">): Omit<Education, "id"> {
  return {
    school: requireText(input.school, "School", 2, LIMITS.school),
    credential: requireText(input.credential, "Credential", 2, LIMITS.credential),
    year: requireText(input.year, "Year", 4, LIMITS.year),
  };
}

export function addEducation(state: State, input: Omit<Education, "id">): State {
  const me = mustUser(state);
  const item: Education = { id: createId("ed"), ...cleanEducation(input) };
  return updateUser(state, me.id, (user) => ({ ...user, education: [...user.education, item] }));
}

export function updateEducation(state: State, id: string, input: Omit<Education, "id">): State {
  const me = mustUser(state);
  if (!me.education.some((item) => item.id === id)) throw new RuleError("That school is not on your profile.");
  const cleaned = cleanEducation(input);
  return updateUser(state, me.id, (user) => ({
    ...user,
    education: user.education.map((item) => (item.id === id ? { ...item, ...cleaned } : item)),
  }));
}

export function removeEducation(state: State, id: string): State {
  const me = mustUser(state);
  return updateUser(state, me.id, (user) => ({ ...user, education: user.education.filter((item) => item.id !== id) }));
}

export function addSkill(state: State, skill: string): State {
  const me = mustUser(state);
  const text = requireText(skill, "Skill", 2, LIMITS.skill);
  if (me.skills.some((item) => item.toLowerCase() === text.toLowerCase())) return state;
  if (me.skills.length >= 20) throw new RuleError("Twenty skills is enough.");
  return updateUser(state, me.id, (user) => ({ ...user, skills: [...user.skills, text] }));
}

export function removeSkill(state: State, skill: string): State {
  const me = mustUser(state);
  return updateUser(state, me.id, (user) => ({
    ...user,
    skills: user.skills.filter((item) => item.toLowerCase() !== skill.toLowerCase()),
  }));
}

export function markNotificationRead(state: State, id: string): State {
  const me = mustUser(state);
  return {
    ...state,
    notifications: state.notifications.map((notification) =>
      notification.id === id && notification.userId === me.id ? { ...notification, read: true } : notification,
    ),
  };
}

export function markAllNotificationsRead(state: State): State {
  const me = mustUser(state);
  return {
    ...state,
    notifications: state.notifications.map((notification) =>
      notification.userId === me.id ? { ...notification, read: true } : notification,
    ),
  };
}
