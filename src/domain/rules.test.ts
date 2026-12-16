import { describe, expect, it } from "vitest";
import { DEMO_PASSWORD, seedState } from "../data/seed";
import {
  addComment,
  applyToOpening,
  publishPost,
  revisePost,
  sendMessage,
  signIn,
  signUp,
  toggleReaction,
  updateProfile,
} from "./actions";
import { isWellFormedPost, sanitizeState } from "./rules";

const opening = {
  type: "opening" as const,
  role: "Mill clerk",
  company: "Northmill Paper",
  location: "Portland, Oregon",
  workplace: "on-site" as const,
  employment: "full-time" as const,
  description: "You keep the shipping desk, the order pile, and the phone. The work is the office, not the floor.",
};

const seeking = {
  type: "seeking" as const,
  role: "Estimator",
  location: "Portland, or remote",
  description: "I price small commercial jobs and I want a desk that already has work. Available this month.",
};

function asMara() {
  return signIn(seedState(), "mara@northmill.example", DEMO_PASSWORD);
}

describe("the board only accepts two kinds of posts", () => {
  it("accepts a job opening and a looking-for-work note", () => {
    const hired = publishPost(asMara(), opening);
    expect(hired.post.type).toBe("opening");
    expect(hired.state.posts[0]).toEqual(hired.post);

    const signedUp = signUp(seedState(), {
      name: "Ada Moss",
      email: "ada@moss.example",
      password: "notice1",
      headline: "Estimator",
    });
    const looked = publishPost(signedUp, seeking);
    expect(looked.post.type).toBe("seeking");
    expect(looked.state.posts.every((post) => post.type === "opening" || post.type === "seeking")).toBe(true);
  });

  it.each(["status", "update", "article", "post", "share", "text", "", "Opening", "job"])(
    "rejects a %s post",
    (type) => {
      const state = asMara();
      const before = state.posts;
      expect(() => publishPost(state, { type, body: "Thrilled to announce a new chapter." })).toThrow(/job opening/);
      expect(state.posts).toBe(before);
    },
  );

  it("rejects extra fields that would turn a post into a status", () => {
    const state = asMara();
    expect(() => publishPost(state, { ...opening, announcement: "I am thrilled" })).toThrow(/not part of a post/);
    expect(() => publishPost(state, { ...seeking, company: "Myself" })).toThrow(/not part of a post/);
    expect(() => publishPost(state, { type: "opening", role: "Clerk" })).toThrow();
  });

  it("does not let a profile change, comment, reaction, message, or application become a post", () => {
    let state = asMara();
    const count = state.posts.length;
    state = updateProfile(state, { about: "Thrilled to announce that I am humbled and grateful.", openTo: "hiring" });
    state = addComment(state, "p_seek_leo", "No cartography seat at the mill.");
    state = toggleReaction(state, "p_seek_leo", "noted");
    const sent = sendMessage(state, "u_jonah", "The posting is still the press seat.");
    state = sent.state;
    expect(() => applyToOpening(state, "p_seek_leo", "I would like to announce myself.")).toThrow(/job opening/);
    expect(state.posts).toHaveLength(count);
    expect(state.comments.some((comment) => comment.body === "No cartography seat at the mill.")).toBe(true);
    expect(sent.state.messages.at(-1)?.body).toBe("The posting is still the press seat.");
  });

  it("keeps comments short and attached to a real post", () => {
    const state = asMara();
    expect(() => addComment(state, "missing", "Hello")).toThrow(/not on the board/);
    expect(() => addComment(state, "p_press", "")).toThrow(/comment/i);
    expect(() => addComment(state, "p_press", "a".repeat(161))).toThrow(/160/);
    const next = addComment(state, "p_press", "a".repeat(160));
    expect(next.comments.at(-1)?.body).toHaveLength(160);
    expect(next.posts).toHaveLength(state.posts.length);
  });

  it("does not let a revise change the kind of post", () => {
    const state = asMara();
    expect(() => revisePost(state, "p_press", seeking)).toThrow(/does not change/);
    const revised = revisePost(state, "p_press", { ...opening, role: "Finishing press operator" });
    expect(revised.post.type).toBe("opening");
    expect(revised.post.id).toBe("p_press");
  });

  it("refuses a message that is not between connected people or an application", () => {
    const state = asMara();
    expect(() => sendMessage(state, "u_helen", "A public announcement, posted as a message.")).toThrow(/Connect first/);
    const sent = sendMessage(state, "u_jonah", "Still the floor seat.");
    expect(sent.state.posts).toHaveLength(state.posts.length);
    expect(sent.state.messages.at(-1)?.body).toBe("Still the floor seat.");
  });

  it("drops a forged status post when saved state is loaded", () => {
    const dirty = seedState();
    (dirty.posts as unknown[]).push({
      type: "status",
      id: "p_status",
      authorId: "u_mara",
      body: "I am thrilled to announce my journey.",
      createdAt: "2026-12-16T00:00:00.000Z",
    });
    dirty.comments.push({
      id: "c_bad",
      postId: "p_status",
      authorId: "u_mara",
      body: "This comment should not survive without a real post.",
      createdAt: "2026-12-16T00:00:00.000Z",
    });
    const clean = sanitizeState(dirty, seedState());
    expect(clean.posts.some((post) => post.id === "p_status")).toBe(false);
    expect(clean.comments.some((comment) => comment.id === "c_bad")).toBe(false);
    expect(clean.posts.every((post) => post.type === "opening" || post.type === "seeking")).toBe(true);
  });
});

describe("sample data", () => {
  it("is only openings and looking-for-work notes, with short comments", () => {
    const state = seedState();
    expect(state.posts.length).toBeGreaterThan(0);
    for (const post of state.posts) {
      expect(isWellFormedPost(post)).toBe(true);
      expect(state.users.some((user) => user.id === post.authorId)).toBe(true);
    }
    for (const comment of state.comments) {
      expect(comment.body.length).toBeLessThanOrEqual(160);
      expect(state.posts.some((post) => post.id === comment.postId)).toBe(true);
    }
    for (const application of state.applications) {
      const post = state.posts.find((item) => item.id === application.postId);
      expect(post?.type).toBe("opening");
    }
    expect(sanitizeState(state, state).posts).toHaveLength(state.posts.length);
  });
});
