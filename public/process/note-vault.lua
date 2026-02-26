-- Obsidian Clone — AO Note Vault Process
-- Handles all note storage and retrieval for the app.
-- Deploy with: aos <wallet> --name ObsidianVault

local json = require("json")

-- ── State ─────────────────────────────────────────────────────────────────────
Notes   = Notes   or {}   -- { [id] = { id, title, content, path, folder, tags, createdAt, updatedAt } }
Folders = Folders or {}   -- { [id] = { id, name, path, parentPath, isExpanded } }
Owner   = Owner   or ao.id

-- ── Helpers ───────────────────────────────────────────────────────────────────
local function reply(msg, data)
  ao.send({ Target = msg.From, Data = json.encode(data) })
end

local function replyErr(msg, err)
  ao.send({ Target = msg.From, Data = json.encode({ success = false, error = err }) })
end

local function isOwner(msg)
  return msg.From == Owner
end

-- Extract tags from content (#word)
local function extractTags(content)
  local tags = {}
  local seen = {}
  for tag in content:gmatch("#([%a][%w_%-]*)") do
    if not seen[tag] then
      seen[tag] = true
      table.insert(tags, tag)
    end
  end
  return tags
end

-- ── Handlers ──────────────────────────────────────────────────────────────────

-- GET ALL NOTES (dryrun safe)
Handlers.add(
  "GetNotes",
  Handlers.utils.hasMatchingTag("Action", "GetNotes"),
  function(msg)
    local noteList = {}
    for _, note in pairs(Notes) do
      table.insert(noteList, note)
    end
    -- Sort by updatedAt descending
    table.sort(noteList, function(a, b)
      return (a.updatedAt or 0) > (b.updatedAt or 0)
    end)
    reply(msg, { success = true, notes = noteList })
  end
)

-- GET SINGLE NOTE (dryrun safe)
Handlers.add(
  "GetNote",
  Handlers.utils.hasMatchingTag("Action", "GetNote"),
  function(msg)
    local id = msg.Tags.NoteId or msg.Data
    if not id or not Notes[id] then
      replyErr(msg, "Note not found: " .. tostring(id))
      return
    end
    reply(msg, { success = true, note = Notes[id] })
  end
)

-- CREATE NOTE
Handlers.add(
  "CreateNote",
  Handlers.utils.hasMatchingTag("Action", "CreateNote"),
  function(msg)
    if not isOwner(msg) then
      replyErr(msg, "Unauthorized")
      return
    end
    local ok, note = pcall(json.decode, msg.Data)
    if not ok or not note or not note.id then
      replyErr(msg, "Invalid note data")
      return
    end
    note.tags = extractTags(note.content or "")
    note.createdAt = note.createdAt or msg.Timestamp
    note.updatedAt = msg.Timestamp
    Notes[note.id] = note
    reply(msg, { success = true, noteId = note.id })
  end
)

-- UPDATE NOTE
Handlers.add(
  "UpdateNote",
  Handlers.utils.hasMatchingTag("Action", "UpdateNote"),
  function(msg)
    if not isOwner(msg) then
      replyErr(msg, "Unauthorized")
      return
    end
    local ok, update = pcall(json.decode, msg.Data)
    if not ok or not update or not update.id then
      replyErr(msg, "Invalid update data")
      return
    end
    local note = Notes[update.id]
    if not note then
      replyErr(msg, "Note not found: " .. tostring(update.id))
      return
    end
    -- Merge fields
    for k, v in pairs(update) do
      note[k] = v
    end
    -- Re-extract tags if content changed
    if update.content then
      note.tags = extractTags(update.content)
    end
    note.updatedAt = msg.Timestamp
    Notes[update.id] = note
    reply(msg, { success = true, noteId = note.id })
  end
)

-- DELETE NOTE
Handlers.add(
  "DeleteNote",
  Handlers.utils.hasMatchingTag("Action", "DeleteNote"),
  function(msg)
    if not isOwner(msg) then
      replyErr(msg, "Unauthorized")
      return
    end
    local id = msg.Tags.NoteId or msg.Data
    if not Notes[id] then
      replyErr(msg, "Note not found")
      return
    end
    Notes[id] = nil
    reply(msg, { success = true })
  end
)

-- SEARCH NOTES (dryrun safe — no state mutation)
Handlers.add(
  "SearchNotes",
  Handlers.utils.hasMatchingTag("Action", "SearchNotes"),
  function(msg)
    local query = (msg.Tags.Query or msg.Data or ""):lower()
    local results = {}
    for _, note in pairs(Notes) do
      local titleMatch  = note.title   and note.title:lower():find(query, 1, true)
      local contentMatch = note.content and note.content:lower():find(query, 1, true)
      if titleMatch or contentMatch then
        table.insert(results, {
          noteId  = note.id,
          title   = note.title,
          path    = note.path,
          snippet = note.content and note.content:sub(1, 200) or ""
        })
      end
    end
    reply(msg, { success = true, results = results, query = query })
  end
)

-- GET FOLDERS
Handlers.add(
  "GetFolders",
  Handlers.utils.hasMatchingTag("Action", "GetFolders"),
  function(msg)
    local folderList = {}
    for _, f in pairs(Folders) do
      table.insert(folderList, f)
    end
    reply(msg, { success = true, folders = folderList })
  end
)

-- SAVE FOLDERS (bulk replace)
Handlers.add(
  "SaveFolders",
  Handlers.utils.hasMatchingTag("Action", "SaveFolders"),
  function(msg)
    if not isOwner(msg) then
      replyErr(msg, "Unauthorized")
      return
    end
    local ok, folders = pcall(json.decode, msg.Data)
    if not ok then
      replyErr(msg, "Invalid folder data")
      return
    end
    Folders = folders
    reply(msg, { success = true })
  end
)

-- SEED NOTES (bulk import, owner only — used on first deploy)
Handlers.add(
  "SeedNotes",
  Handlers.utils.hasMatchingTag("Action", "SeedNotes"),
  function(msg)
    if not isOwner(msg) then
      replyErr(msg, "Unauthorized")
      return
    end
    local ok, notes = pcall(json.decode, msg.Data)
    if not ok then
      replyErr(msg, "Invalid seed data")
      return
    end
    local count = 0
    for _, note in ipairs(notes) do
      if note.id then
        note.tags = extractTags(note.content or "")
        Notes[note.id] = note
        count = count + 1
      end
    end
    reply(msg, { success = true, seeded = count })
  end
)

-- INFO (dryrun safe)
Handlers.add(
  "Info",
  Handlers.utils.hasMatchingTag("Action", "Info"),
  function(msg)
    local noteCount = 0
    for _ in pairs(Notes) do noteCount = noteCount + 1 end
    local folderCount = 0
    for _ in pairs(Folders) do folderCount = folderCount + 1 end
    reply(msg, {
      success     = true,
      name        = "ObsidianVault",
      version     = "1.0.0",
      owner       = Owner,
      noteCount   = noteCount,
      folderCount = folderCount,
    })
  end
)

print("ObsidianVault process loaded — owner: " .. Owner)
