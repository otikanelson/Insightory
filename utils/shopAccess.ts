import axios from 'axios';
import { API_BASE } from '../config/api';

// Shop codes: 6 characters from letters and digits that can't be mistaken for each other.
export const CODE_LENGTH = 6;
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export type TeamMember = { id: string; name: string; role: 'admin' | 'staff'; pending: boolean };
export type Shop = { storeName: string; shopCode: string; team: TeamMember[] };
export type JoinRequest = { id: string; name: string; requestedAt: string };

/** "glb 7k4" -> "GLB7K4" */
export function cleanCode(input: string) {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH);
}

export function isCompleteCode(code: string) {
  return code.length === CODE_LENGTH && [...code].every((c) => CODE_CHARS.includes(c));
}

/** "GLB7K4" -> "GLB 7K4", easier to read out loud. */
export function formatCode(code: string) {
  return code.length > 3 ? `${code.slice(0, 3)} ${code.slice(3)}` : code;
}

/** What the owner's QR code contains. */
export function shopQrValue(code: string) {
  return `ROTARA:SHOP:${code}`;
}

/** Reads a scanned QR code. Ignores anything that isn't a Rotara shop code (e.g. a product barcode). */
export function codeFromScan(data: string): string | null {
  const m = /^ROTARA:SHOP:([A-Z0-9]{6})$/i.exec(data.trim());
  if (!m) return null;
  const code = m[1].toUpperCase();
  return isCompleteCode(code) ? code : null;
}

export function ownerOf(shop: Shop | null) {
  return shop?.team.find((m) => m.role === 'admin') ?? null;
}

/** A sentence to show when a request fails. */
export function describeError(e: any, fallback: string) {
  if (!e?.response) return 'Couldn’t reach Rotara. Check your internet connection and try again.';
  return e.response.data?.error || fallback;
}

// ---- Anyone with the code ----

export async function findShop(code: string): Promise<Shop> {
  const res = await axios.get(`${API_BASE}/auth/shops/${encodeURIComponent(code)}`, { timeout: 20000 });
  return res.data.data;
}

export async function askToJoin(code: string, name: string, pin: string): Promise<{ id: string; name: string; storeName: string }> {
  const res = await axios.post(`${API_BASE}/auth/shops/${encodeURIComponent(code)}/join`, { name, pin }, { timeout: 30000 });
  return res.data.data;
}

// ---- Owner only (needs to be signed in) ----

export async function getMyShopCode(): Promise<string> {
  const res = await axios.get(`${API_BASE}/auth/shop/code`, { timeout: 20000 });
  return res.data.data.shopCode;
}

export async function resetMyShopCode(): Promise<string> {
  const res = await axios.post(`${API_BASE}/auth/shop/code/reset`, {}, { timeout: 20000 });
  return res.data.data.shopCode;
}

export async function getJoinRequests(): Promise<JoinRequest[]> {
  const res = await axios.get(`${API_BASE}/auth/shop/pending`, { timeout: 20000 });
  return res.data.data;
}

export async function approveJoinRequest(id: string) {
  await axios.post(`${API_BASE}/auth/shop/pending/${id}/approve`, {}, { timeout: 20000 });
}

export async function declineJoinRequest(id: string) {
  await axios.delete(`${API_BASE}/auth/shop/pending/${id}`, { timeout: 20000 });
}