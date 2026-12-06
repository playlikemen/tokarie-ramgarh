"use client";

import { useSyncExternalStore } from "react";

interface WishlistSnapshot {
  signedIn: boolean;
  hydrated: boolean;
  ids: ReadonlySet<string>;
}

let currentState: WishlistSnapshot = {
  signedIn: false,
  hydrated: false,
  ids: new Set<string>(),
};

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

export function hydrateWishlistStore(signedIn: boolean, ids: string[]): void {
  currentState = {
    signedIn,
    hydrated: true,
    ids: new Set(ids),
  };
  emit();
}

export function setWishlistedLocal(productId: string, wishlisted: boolean): void {
  const nextIds = new Set(currentState.ids);
  if (wishlisted) {
    nextIds.add(productId);
  } else {
    nextIds.delete(productId);
  }
  currentState = {
    ...currentState,
    ids: nextIds,
  };
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): WishlistSnapshot {
  return currentState;
}

const SERVER_SNAPSHOT: WishlistSnapshot = {
  signedIn: false,
  hydrated: false,
  ids: new Set<string>(),
};

function getServerSnapshot(): WishlistSnapshot {
  return SERVER_SNAPSHOT;
}

export function useWishlistState() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
