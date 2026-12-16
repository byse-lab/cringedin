import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  acceptConnection as acceptConnectionAction,
  addComment as addCommentAction,
  addEducation as addEducationAction,
  addExperience as addExperienceAction,
  addSkill as addSkillAction,
  applyToOpening,
  declineConnection as declineConnectionAction,
  markAllNotificationsRead as markAllNotificationsReadAction,
  markNotificationRead as markNotificationReadAction,
  markThreadRead as markThreadReadAction,
  publishPost,
  removeConnection as removeConnectionAction,
  removeEducation as removeEducationAction,
  removeExperience as removeExperienceAction,
  removePost as removePostAction,
  removeSkill as removeSkillAction,
  requestConnection as requestConnectionAction,
  revisePost,
  sendMessage as sendMessageAction,
  signIn as signInAction,
  signOut as signOutAction,
  signUp as signUpAction,
  toggleReaction as toggleReactionAction,
  updateEducation as updateEducationAction,
  updateExperience as updateExperienceAction,
  updateProfile as updateProfileAction,
} from "./domain/actions";
import { sanitizeState } from "./domain/rules";
import { userById } from "./domain/select";
import { STORAGE_KEY, seedState } from "./data/seed";
import type { Education, Experience, Post, ProfilePatch, ReactionKind, State } from "./types";

type StoreApi = {
  state: State;
  me: ReturnType<typeof userById> | null;
  signIn: (email: string, password: string) => void;
  signUp: (input: { name: string; email: string; password: string; headline?: string }) => void;
  signOut: () => void;
  publish: (draft: unknown) => Post;
  revise: (postId: string, draft: unknown) => Post;
  removePost: (postId: string) => void;
  comment: (postId: string, body: string) => void;
  toggleReaction: (postId: string, kind: ReactionKind) => void;
  requestConnection: (userId: string) => void;
  acceptConnection: (connectionId: string) => void;
  declineConnection: (connectionId: string) => void;
  removeConnection: (connectionId: string) => void;
  sendMessage: (userId: string, body: string) => string;
  markThreadRead: (threadId: string) => void;
  apply: (postId: string, note: string) => void;
  updateProfile: (patch: ProfilePatch) => void;
  addExperience: (input: Omit<Experience, "id">) => void;
  updateExperience: (id: string, input: Omit<Experience, "id">) => void;
  removeExperience: (id: string) => void;
  addEducation: (input: Omit<Education, "id">) => void;
  updateEducation: (id: string, input: Omit<Education, "id">) => void;
  removeEducation: (id: string) => void;
  addSkill: (skill: string) => void;
  removeSkill: (skill: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  restoreSample: () => void;
};

const StoreContext = createContext<StoreApi | null>(null);

function loadInitial(): State {
  const seed = seedState();
  if (typeof localStorage === "undefined") return seed;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed;
    return sanitizeState(JSON.parse(raw) as unknown, seed);
  } catch {
    return seed;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(loadInitial);
  const stateRef = useRef(state);
  stateRef.current = state;

  function commit(next: State) {
    stateRef.current = next;
    setState(next);
  }

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const api = useMemo<StoreApi>(() => {
    return {
      state,
      me: userById(state, state.sessionUserId) ?? null,
      signIn(email, password) {
        commit(signInAction(stateRef.current, email, password));
      },
      signUp(input) {
        commit(signUpAction(stateRef.current, input));
      },
      signOut() {
        commit(signOutAction(stateRef.current));
      },
      publish(draft) {
        const result = publishPost(stateRef.current, draft);
        commit(result.state);
        return result.post;
      },
      revise(postId, draft) {
        const result = revisePost(stateRef.current, postId, draft);
        commit(result.state);
        return result.post;
      },
      removePost(postId) {
        commit(removePostAction(stateRef.current, postId));
      },
      comment(postId, body) {
        commit(addCommentAction(stateRef.current, postId, body));
      },
      toggleReaction(postId, kind) {
        commit(toggleReactionAction(stateRef.current, postId, kind));
      },
      requestConnection(userId) {
        commit(requestConnectionAction(stateRef.current, userId));
      },
      acceptConnection(connectionId) {
        commit(acceptConnectionAction(stateRef.current, connectionId));
      },
      declineConnection(connectionId) {
        commit(declineConnectionAction(stateRef.current, connectionId));
      },
      removeConnection(connectionId) {
        commit(removeConnectionAction(stateRef.current, connectionId));
      },
      sendMessage(userId, body) {
        const result = sendMessageAction(stateRef.current, userId, body);
        commit(result.state);
        return result.threadId;
      },
      markThreadRead(threadId) {
        commit(markThreadReadAction(stateRef.current, threadId));
      },
      apply(postId, note) {
        commit(applyToOpening(stateRef.current, postId, note));
      },
      updateProfile(patch) {
        commit(updateProfileAction(stateRef.current, patch));
      },
      addExperience(input) {
        commit(addExperienceAction(stateRef.current, input));
      },
      updateExperience(id, input) {
        commit(updateExperienceAction(stateRef.current, id, input));
      },
      removeExperience(id) {
        commit(removeExperienceAction(stateRef.current, id));
      },
      addEducation(input) {
        commit(addEducationAction(stateRef.current, input));
      },
      updateEducation(id, input) {
        commit(updateEducationAction(stateRef.current, id, input));
      },
      removeEducation(id) {
        commit(removeEducationAction(stateRef.current, id));
      },
      addSkill(skill) {
        commit(addSkillAction(stateRef.current, skill));
      },
      removeSkill(skill) {
        commit(removeSkillAction(stateRef.current, skill));
      },
      markNotificationRead(id) {
        commit(markNotificationReadAction(stateRef.current, id));
      },
      markAllNotificationsRead() {
        commit(markAllNotificationsReadAction(stateRef.current));
      },
      restoreSample() {
        commit(seedState());
      },
    };
    // commit closes over setState and the ref. state is listed so `me` stays current.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return <StoreContext.Provider value={api}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreApi {
  const value = useContext(StoreContext);
  if (!value) throw new Error("Store missing");
  return value;
}
