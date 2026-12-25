/* METADATA
{
  "name": "account_book_core",
  "display_name": {
    "en": "Account Book Core"
  },
  "description": {
    "en": "Query, create, update, delete, and summarize account-book entries directly."
  },
  "enabled_by_default": true,
  "category": "Data",
  "tools": [
    {
      "name": "list_entries",
      "description": {
        "en": "List all entries and return the summary."
      },
      "parameters": []
    },
    {
      "name": "get_entry",
      "description": {
        "en": "Get a single entry by id."
      },
      "parameters": [
        {
          "name": "id",
          "description": {
            "en": "Entry id."
          },
          "type": "string",
          "required": true
        }
      ]
    },
    {
      "name": "create_entry",
      "description": {
        "en": "Create a new entry."
      },
      "parameters": [
        { "name": "type", "description": { "en": "Entry type, such as income or expense." }, "type": "string", "required": false },
        { "name": "title", "description": { "en": "Entry title." }, "type": "string", "required": true },
        { "name": "amount", "description": { "en": "Amount." }, "type": "number", "required": true },
        { "name": "category", "description": { "en": "Category." }, "type": "string", "required": false },
        { "name": "date", "description": { "en": "Date, preferably as an ISO string." }, "type": "string", "required": false },
        { "name": "note", "description": { "en": "Note." }, "type": "string", "required": false }
      ]
    },
    {
      "name": "update_entry",
      "description": {
        "en": "Update an existing entry."
      },
      "parameters": [
        { "name": "id", "description": { "en": "Entry id to update." }, "type": "string", "required": true },
        { "name": "type", "description": { "en": "New entry type." }, "type": "string", "required": false },
        { "name": "title", "description": { "en": "New entry title." }, "type": "string", "required": false },
        { "name": "amount", "description": { "en": "New amount." }, "type": "number", "required": false },
        { "name": "category", "description": { "en": "New category." }, "type": "string", "required": false },
        { "name": "date", "description": { "en": "New date." }, "type": "string", "required": false },
        { "name": "note", "description": { "en": "New note." }, "type": "string", "required": false }
      ]
    },
    {
      "name": "delete_entry",
      "description": {
        "en": "Delete an entry."
      },
      "parameters": [
        {
          "name": "id",
          "description": {
            "en": "Entry id."
          },
          "type": "string",
          "required": true
        }
      ]
    },
    {
      "name": "get_summary",
      "description": {
        "en": "Get the current summary."
      },
      "parameters": []
    }
  ]
}
*/

import {
  ACCOUNT_BOOK_DATA_FILE,
  buildEntry,
  loadEntries,
  sanitizeEntry,
  saveEntries,
  summarizeEntries,
  updateEntry,
} from "../shared/account_book_storage.js";

function requireId(raw: unknown): string {
  const id = String(raw || "").trim();
  if (!id) {
    throw new Error("Entry id is required.");
  }
  return id;
}

async function listEntries() {
  const entries = await loadEntries();
  return {
    success: true,
    entries,
    summary: summarizeEntries(entries),
    dataFile: ACCOUNT_BOOK_DATA_FILE,
  };
}

async function getEntry(params?: { id?: string }) {
  const id = requireId(params?.id);
  const entries = await loadEntries();
  const entry = entries.find((item) => item.id === id) || null;
  if (!entry) {
    return {
      success: false,
      message: `Entry not found: ${id}`,
      entry: null,
      dataFile: ACCOUNT_BOOK_DATA_FILE,
    };
  }
  return {
    success: true,
    entry,
    dataFile: ACCOUNT_BOOK_DATA_FILE,
  };
}

async function createEntry(params?: Record<string, unknown>) {
  const entries = await loadEntries();
  const entry = buildEntry(params || {});
  entries.unshift(entry);
  await saveEntries(entries);
  const nextEntries = await loadEntries();
  return {
    success: true,
    entry,
    entries: nextEntries,
    summary: summarizeEntries(nextEntries),
    dataFile: ACCOUNT_BOOK_DATA_FILE,
  };
}

async function updateEntryTool(params?: Record<string, unknown>) {
  const id = requireId(params?.id);
  const entries = await loadEntries();
  const index = entries.findIndex((item) => item.id === id);
  if (index < 0) {
    return {
      success: false,
      message: `Entry not found: ${id}`,
      dataFile: ACCOUNT_BOOK_DATA_FILE,
    };
  }
  const nextEntry = updateEntry(entries[index], params || {});
  const sanitized = sanitizeEntry(nextEntry);
  if (!sanitized) {
    throw new Error("Updated entry is invalid.");
  }
  entries[index] = sanitized;
  await saveEntries(entries);
  const nextEntries = await loadEntries();
  return {
    success: true,
    entry: nextEntries.find((item) => item.id === id) || sanitized,
    entries: nextEntries,
    summary: summarizeEntries(nextEntries),
    dataFile: ACCOUNT_BOOK_DATA_FILE,
  };
}

async function deleteEntry(params?: { id?: string }) {
  const id = requireId(params?.id);
  const entries = await loadEntries();
  const nextEntries = entries.filter((item) => item.id !== id);
  if (nextEntries.length === entries.length) {
    return {
      success: false,
      message: `Entry not found: ${id}`,
      dataFile: ACCOUNT_BOOK_DATA_FILE,
    };
  }
  await saveEntries(nextEntries);
  return {
    success: true,
    deletedId: id,
    entries: nextEntries,
    summary: summarizeEntries(nextEntries),
    dataFile: ACCOUNT_BOOK_DATA_FILE,
  };
}

async function getSummary() {
  const entries = await loadEntries();
  return {
    success: true,
    summary: summarizeEntries(entries),
    dataFile: ACCOUNT_BOOK_DATA_FILE,
  };
}

exports.list_entries = listEntries;
exports.get_entry = getEntry;
exports.create_entry = createEntry;
exports.update_entry = updateEntryTool;
exports.delete_entry = deleteEntry;
exports.get_summary = getSummary;
