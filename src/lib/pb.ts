import PocketBase from 'pocketbase';

// In production (served from pb_public/) and Vite dev proxy, '/' reaches PocketBase directly.
const baseUrl = import.meta.env.VITE_PB_URL || '/';

export const pb = new PocketBase(baseUrl);
pb.autoCancellation(false);
