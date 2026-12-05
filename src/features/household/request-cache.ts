type Snapshot<T> = {
  value?: T;
  error?: unknown;
};

type Entry<T> = {
  snapshot: Snapshot<T>;
  expiresAt: number;
  pending?: Promise<T>;
};

const EMPTY: Snapshot<never> = {};
const RETRY_DELAY = 10_000;

export class RequestCache<T> {
  private entries = new Map<string, Entry<T>>();
  private listeners = new Set<() => void>();

  constructor(private discardOnError: (error: unknown) => boolean = () => false) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  get(key: string | null): Snapshot<T> {
    return (key && this.entries.get(key)?.snapshot) || EMPTY;
  }

  load(key: string, read: () => Promise<T>, maxAge: number, force = false): Promise<T> {
    const entry = this.entries.get(key);
    if (entry?.pending) return entry.pending;
    if (!force && entry && entry.expiresAt > Date.now()) {
      if (entry.snapshot.error !== undefined) return Promise.reject(entry.snapshot.error);
      return Promise.resolve(entry.snapshot.value as T);
    }

    const request: Entry<T> = { snapshot: { value: entry?.snapshot.value }, expiresAt: 0 };
    request.pending = Promise.resolve().then(read).then(
      (value) => {
        if (this.entries.get(key) === request) this.set(key, value, maxAge);
        return value;
      },
      (error: unknown) => {
        if (this.entries.get(key) === request) {
          const value = this.discardOnError(error) ? undefined : request.snapshot.value;
          this.entries.set(key, { snapshot: { value, error }, expiresAt: Date.now() + RETRY_DELAY });
          this.notify();
        }
        throw error;
      },
    );
    this.entries.set(key, request);
    if (entry?.snapshot.error !== undefined) this.notify();
    return request.pending;
  }

  set(key: string, value: T, maxAge: number) {
    this.entries.set(key, { snapshot: { value }, expiresAt: Date.now() + maxAge });
    this.notify();
  }

  expire(key: string) {
    const entry = this.entries.get(key);
    if (entry) this.entries.set(key, { snapshot: entry.snapshot, expiresAt: 0 });
  }

  invalidate(key: string) {
    if (this.entries.delete(key)) this.notify();
  }

  clear() {
    if (this.entries.size === 0) return;
    this.entries.clear();
    this.notify();
  }

  private notify() {
    this.listeners.forEach((listener) => listener());
  }
}
