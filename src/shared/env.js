// Which Pulse this is. `hosted` is the one sold on skylanex.com; otherwise it runs on your Mac.
export const HOSTED = import.meta.env.MODE === 'hosted';

/** Where the app is served from: '/' on your Mac, '/pulse/' online. */
export const BASE = import.meta.env.BASE_URL;
