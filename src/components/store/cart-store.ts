"use client";

import { useSyncExternalStore } from "react";

interface CartStoreSnapshot {
  count: number;
  hydrated: boolean;
}

let state: CartStoreSnapshot = {
  count: 0,
  hydrated: false,
};

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

export function hydrateCartCount(count: number): void {
  state = { count: Math.max(0, count), hydrated: true };
  emit();
}

export function setCartCount(count: number): void {
  state = { count: Math.max(0, count), hydrated: true };
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): CartStoreSnapshot {
  return state;
}

const SERVER_SNAPSHOT: CartStoreSnapshot = {
  count: 0,
  hydrated: false,
};

function getServerSnapshot(): CartStoreSnapshot {
  return SERVER_SNAPSHOT;
}

export function useCartCount(): CartStoreSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
