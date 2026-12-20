const crypto = require('crypto');
const Store = require('../models/Store');

// Letters and digits that can't be mistaken for each other (no 0/O, 1/I/L).
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const LENGTH = 6;

function randomCode() {
  const bytes = crypto.randomBytes(LENGTH);
  let code = '';
  for (let i = 0; i < LENGTH; i++) code += ALPHABET[bytes[i] % ALPHABET.length];
  return code;
}

/** Normalises what someone typed or scanned: "glb 7k4" -> "GLB7K4". */
function normaliseCode(input) {
  return String(input || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12);
}

function isValidCode(code) {
  return code.length === LENGTH && [...code].every((c) => ALPHABET.includes(c));
}

/** Gives a store a new, unique code and saves it. */
async function assignNewCode(store) {
  for (let attempt = 0; attempt < 8; attempt++) {const crypto = require('crypto');
const Store = require('../models/Store');

// Letters and digits that can't be mistaken for each other (no 0/O, 1/I/L).
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const LENGTH = 6;

function randomCode() {
  const bytes = crypto.randomBytes(LENGTH);
  let code = '';
  for (let i = 0; i < LENGTH; i++) code += ALPHABET[bytes[i] % ALPHABET.length];
  return code;
}

/** Normalises what someone typed or scanned: "glb 7k4" -> "GLB7K4". */
function normaliseCode(input) {
  return String(input || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12);
}

function isValidCode(code) {
  return code.length === LENGTH && [...code].every((c) => ALPHABET.includes(c));
}

/** Gives a store a new, unique code and saves it. */
async function assignNewCode(store) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = randomCode();
    const taken = await Store.exists({ joinCode: code });
    if (taken) continue;
    store.joinCode = code;
    await store.save();
    return code;
  }
  throw new Error('Could not generate a unique shop code');
}

/** Returns the store's code, creating one if this store was made before codes existed. */
async function ensureShopCode(storeId) {
  if (!storeId) return null;
  const store = await Store.findById(storeId);
  if (!store) return null;
  if (store.joinCode) return store.joinCode;
  return assignNewCode(store);
}

module.exports = { ALPHABET, LENGTH, randomCode, normaliseCode, isValidCode, assignNewCode, ensureShopCode };
    const code = randomCode();
    const taken = await Store.exists({ joinCode: code });
    if (taken) continue;
    store.joinCode = code;
    await store.save();
    return code;
  }
  throw new Error('Could not generate a unique shop code');
}

/** Returns the store's code, creating one if this store was made before codes existed. */
async function ensureShopCode(storeId) {
  if (!storeId) return null;
  const store = await Store.findById(storeId);
  if (!store) return null;
  if (store.joinCode) return store.joinCode;
  return assignNewCode(store);
}

module.exports = { ALPHABET, LENGTH, randomCode, normaliseCode, isValidCode, assignNewCode, ensureShopCode };