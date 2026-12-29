// One live connection per person. On this Mac there is only one person; online, each
// account gets its own, within a limit, and it is closed once their page is gone.

export function createSessionPool({ createSession, max = 1, idleMs = null }) {
  const people = new Map();

  function personOf(id) {
    let person = people.get(id);
    if (person) return person;
    const session = createSession();
    person = { session, listening: false, watchers: 0, timer: null };
    session.on('status', ({ state }) => {
      if (state === 'ended' || state === 'error') person.listening = false;
    });
    people.set(id, person);
    return person;
  }

  const listening = () => [...people.values()].filter((p) => p.listening).length;

  /** With no page open for a while, their LIVE is closed and forgotten. */
  function expire(id, person) {
    clearTimeout(person.timer);
    if (idleMs === null || person.watchers > 0) return;
    person.timer = setTimeout(() => {
      people.delete(id);
      person.session.stop().catch((error) => console.error('Pulse: could not stop an idle LIVE', error));
    }, idleMs);
    person.timer.unref?.();
  }

  return {
    status: (id) => personOf(id).session.status(),
    on: (id, name, listener) => personOf(id).session.on(name, listener),
    /** False when too many others are listening to a LIVE already. */
    start(id, username) {
      const person = personOf(id);
      if (!person.listening && listening() >= max) return false;
      person.listening = true;
      person.session.start(username); // progress arrives as 'status' events
      expire(id, person);
      return true;
    },
    async stop(id) {
      const person = personOf(id);
      person.listening = false;
      await person.session.stop();
      expire(id, person);
    },
    /** A page is open for this person until the returned function is called. */
    watch(id) {
      const person = personOf(id);
      person.watchers += 1;
      clearTimeout(person.timer);
      return () => {
        person.watchers -= 1;
        expire(id, person);
      };
    },
    async stopAll() {
      for (const person of people.values()) clearTimeout(person.timer);
      await Promise.all([...people.values()].map((p) => p.session.stop()));
      people.clear();
    },
  };
}
