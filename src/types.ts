export type OpenTo = "hiring" | "looking" | "quiet";

export type Workplace = "on-site" | "hybrid" | "remote";

export type Employment = "full-time" | "part-time" | "contract";

export type ReactionKind = "noted" | "useful";

export type Experience = {
  id: string;
  title: string;
  company: string;
  start: string;
  end: string;
  description: string;
};

export type Education = {
  id: string;
  school: string;
  credential: string;
  year: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  password: string;
  headline: string;
  about: string;
  location: string;
  openTo: OpenTo;
  experience: Experience[];
  education: Education[];
  skills: string[];
  joinedAt: string;
};

export type OpeningPost = {
  type: "opening";
  id: string;
  authorId: string;
  role: string;
  company: string;
  location: string;
  workplace: Workplace;
  employment: Employment;
  description: string;
  createdAt: string;
};

export type SeekingPost = {
  type: "seeking";
  id: string;
  authorId: string;
  role: string;
  location: string;
  description: string;
  createdAt: string;
};

export type Post = OpeningPost | SeekingPost;

export type Comment = {
  id: string;
  postId: string;
  authorId: string;
  body: string;
  createdAt: string;
};

export type Reaction = {
  id: string;
  postId: string;
  userId: string;
  kind: ReactionKind;
  createdAt: string;
};

export type Connection = {
  id: string;
  fromId: string;
  toId: string;
  status: "pending" | "accepted";
  createdAt: string;
};

export type Thread = {
  id: string;
  participantIds: [string, string];
  createdAt: string;
  readAt: Record<string, string>;
};

export type Message = {
  id: string;
  threadId: string;
  fromId: string;
  body: string;
  createdAt: string;
};

export type Application = {
  id: string;
  postId: string;
  applicantId: string;
  note: string;
  createdAt: string;
};

export type Notification = {
  id: string;
  userId: string;
  text: string;
  href: string;
  read: boolean;
  createdAt: string;
};

export type State = {
  version: 1;
  users: User[];
  posts: Post[];
  comments: Comment[];
  reactions: Reaction[];
  connections: Connection[];
  threads: Thread[];
  messages: Message[];
  applications: Application[];
  notifications: Notification[];
  sessionUserId: string | null;
};

export type ProfilePatch = {
  name?: string;
  headline?: string;
  about?: string;
  location?: string;
  openTo?: OpenTo;
};
