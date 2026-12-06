// Faux document minimal pour tester la vue sans navigateur : ce que la vue utilise, rien de plus.
export interface FakeEventInit {
  key?: string;
  metaKey?: boolean;
  ctrlKey?: boolean;
}

export class FakeEvent {
  type: string;
  key: string | undefined;
  metaKey: boolean;
  ctrlKey: boolean;
  defaultPrevented = false;
  propagationStopped = false;
  returnValue: unknown = undefined;

  constructor(type: string, init: FakeEventInit = {}) {
    this.type = type;
    this.key = init.key;
    this.metaKey = init.metaKey ?? false;
    this.ctrlKey = init.ctrlKey ?? false;
  }

  preventDefault(): void {
    this.defaultPrevented = true;
  }

  stopPropagation(): void {
    this.propagationStopped = true;
  }
}

type Listener = (event: FakeEvent) => void;

export class FakeText {
  data: string;
  parent: FakeElement | undefined;
  constructor(data: string) {
    this.data = data;
  }
}

export class FakeElement {
  readonly tagName: string;
  readonly doc: FakeDocument;
  /** Espace de noms demandé à la création (éléments SVG) ; `undefined` pour un élément HTML. */
  namespace: string | undefined;
  attrs = new Map<string, string>();
  children: Array<FakeElement | FakeText> = [];
  parent: FakeElement | undefined;
  className = "";
  id = "";
  hidden = false;
  disabled = false;
  readOnly = false;
  value = "";
  listeners = new Map<string, Listener[]>();

  constructor(doc: FakeDocument, tagName: string) {
    this.doc = doc;
    this.tagName = tagName;
  }

  set innerHTML(_value: string) {
    throw new Error("innerHTML interdit : la page n'écrit jamais de HTML");
  }

  get textContent(): string {
    return this.children.map((child) => (child instanceof FakeText ? child.data : child.textContent)).join("");
  }

  set textContent(value: string) {
    this.replaceChildren(value);
  }

  setAttribute(name: string, value: string): void {
    if (name === "class") this.className = value;
    this.attrs.set(name, value);
  }

  getAttribute(name: string): string | null {
    return this.attrs.get(name) ?? null;
  }

  removeAttribute(name: string): void {
    this.attrs.delete(name);
  }

  replaceChildren(...items: Array<FakeElement | string>): void {
    this.children = [];
    this.append(...items);
  }

  append(...items: Array<FakeElement | string>): void {
    for (const item of items) {
      const node = typeof item === "string" ? new FakeText(item) : item;
      node.parent = this;
      this.children.push(node);
    }
  }

  appendChild(node: FakeElement): FakeElement {
    this.append(node);
    return node;
  }

  addEventListener(type: string, listener: Listener): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }

  /** Déclenche l'événement sur cet élément puis le fait remonter, comme un navigateur. */
  dispatch(type: string, init: FakeEventInit = {}): FakeEvent {
    const event = new FakeEvent(type, init);
    let current: FakeElement | undefined = this;
    while (current !== undefined && !event.propagationStopped) {
      for (const listener of current.listeners.get(type) ?? []) listener(event);
      current = current.parent;
    }
    return event;
  }

  click(): FakeEvent {
    return this.dispatch("click");
  }

  focus(): void {
    this.doc.activeElement = this;
  }

  contains(node: FakeElement | null): boolean {
    for (let current: FakeElement | undefined = node ?? undefined; current !== undefined; current = current.parent) {
      if (current === this) return true;
    }
    return false;
  }

  get classes(): string[] {
    return this.className.split(/\s+/).filter((c) => c !== "");
  }

  all(predicate: (element: FakeElement) => boolean): FakeElement[] {
    const found: FakeElement[] = [];
    const walk = (element: FakeElement): void => {
      if (predicate(element)) found.push(element);
      for (const child of element.children) if (child instanceof FakeElement) walk(child);
    };
    walk(this);
    return found;
  }

  find(predicate: (element: FakeElement) => boolean): FakeElement | undefined {
    return this.all(predicate)[0];
  }
}

export class FakeDocument {
  activeElement: FakeElement | null = null;

  createElement(tag: string): FakeElement {
    return new FakeElement(this, tag);
  }

  createElementNS(namespace: string, tag: string): FakeElement {
    const element = new FakeElement(this, tag);
    element.namespace = namespace;
    return element;
  }

  getElementById(id: string): FakeElement | null {
    return this.root?.find((e) => e.id === id) ?? null;
  }

  root: FakeElement | undefined;

  createTextNode(data: string): FakeText {
    return new FakeText(data);
  }
}

export class FakeWindow {
  listeners = new Map<string, Listener[]>();
  navigator: { platform: string };

  constructor(platform = "Linux x86_64") {
    this.navigator = { platform };
  }

  addEventListener(type: string, listener: Listener): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }

  dispatch(type: string): FakeEvent {
    const event = new FakeEvent(type);
    for (const listener of this.listeners.get(type) ?? []) listener(event);
    return event;
  }
}
