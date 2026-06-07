import fs from 'fs';
import path from 'path';
import os from 'os';

const DATA_DIR = path.join(os.homedir(), '.devlog');
const DATA_FILE = path.join(DATA_DIR, 'entries.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function load() {
  ensureDataDir();
  if (!fs.existsSync(DATA_FILE)) return { entries: [] };
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return { entries: [] };
  }
}

function save(data) {
  ensureDataDir();
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

export function getAllEntries() {
  return load().entries;
}

export function addEntry(entry) {
  const data = load();
  data.entries.unshift(entry);
  save(data);
}

export function deleteEntry(id) {
  const data = load();
  const before = data.entries.length;
  data.entries = data.entries.filter(e => e.id !== id);
  if (data.entries.length === before) return false;
  save(data);
  return true;
}

export function getDataPath() {
  return DATA_FILE;
}
