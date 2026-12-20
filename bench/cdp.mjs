/** Minimal Chrome DevTools Protocol client. No dependencies (Node >= 22). */
export class CDP {
  constructor(socket) {
    this.socket = socket;
    this.nextId = 1;
    this.pending = new Map();
    this.events = [];
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const entry = this.pending.get(message.id);
        if (!entry) return;
        this.pending.delete(message.id);
        if (message.error) entry.reject(new Error(`${message.error.code}: ${message.error.message}`));
        else entry.resolve(message.result);
      } else {
        this.events.push(message);
      }
    });
  }

  static async connect(webSocketDebuggerUrl) {
    const socket = new WebSocket(webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true });
      socket.addEventListener('error', reject, { once: true });
    });
    return new CDP(socket);
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description ?? 'Runtime.evaluate failed');
    }
    return result.result.value;
  }

  async waitFor(expression, { timeout = 20000, interval = 200 } = {}) {
    const started = Date.now();
    while (Date.now() - started < timeout) {
      try {
        if (await this.evaluate(expression)) return true;
      } catch {
        // Page may be mid-navigation or crashed; keep polling until timeout.
      }
      await sleep(interval);
    }
    return false;
  }

  async key(key, code, keyCode) {
    await this.send('Input.dispatchKeyEvent', {
      type: 'keyDown', key, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode,
    });
    await this.send('Input.dispatchKeyEvent', {
      type: 'keyUp', key, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode,
    });
  }

  close() { this.socket.close(); }
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const CDP_PORT = process.env.CDP_PORT ?? '9222';

export async function newTarget(url = 'about:blank') {
  const response = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?${encodeURIComponent(url)}`, {
    method: 'PUT',
  });
  return response.json();
}

export async function closeTarget(id) {
  await fetch(`http://127.0.0.1:${CDP_PORT}/json/close/${id}`);
}
