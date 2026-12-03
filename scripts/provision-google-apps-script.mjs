const DISPATCHER_URL = "https://xugmijuwrntoquoxywaa.supabase.co/functions/v1/falcon-world-dispatcher";

const APPS_SCRIPT_CODE = `
const DISPATCHER_URL = "${DISPATCHER_URL}";
const FOLDER_NAME = "Falcon World";
const BRIDGE_DOC_NAME = "03_LIVE_STATE_AND_CHAT_BRIDGE";

function ensureTrigger() {
  const existing = ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === "tickFalconWorld");
  if (!existing) {
    ScriptApp.newTrigger("tickFalconWorld").timeBased().everyMinutes(1).create();
  }
}

function tickFalconWorld() {
  const folders = DriveApp.getFoldersByName(FOLDER_NAME);
  const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(FOLDER_NAME);
  const props = PropertiesService.getScriptProperties();

  // 1. Отправка новых команд Джимми из папки Falcon World в единый диспетчер Supabase
  const files = folder.getFiles();
  while (files.hasNext()) {
    const f = files.next();
    const name = f.getName();
    if (!name.startsWith("JIMMY_CMD_") && !name.startsWith("JIMMY_BRICK_")) continue;
    const key = "sent:" + f.getId() + ":" + f.getLastUpdated().getTime();
    if (props.getProperty(key)) continue;

    const text = f.getMimeType() === MimeType.GOOGLE_DOCS
      ? DocumentApp.openById(f.getId()).getBody().getText()
      : f.getBlob().getDataAsString();

    const r = UrlFetchApp.fetch(DISPATCHER_URL, {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify({ room: "falcon-world-drive", actor: "jimmy", text: text.substring(0, 15000) }),
      muteHttpExceptions: true
    });
    if (r.getResponseCode() < 300) props.setProperty(key, new Date().toISOString());
  }

  // 2. Запись свежей ленты Supabase обратно в 03_LIVE_STATE_AND_CHAT_BRIDGE (полный R/W)
  const feedResp = UrlFetchApp.fetch(DISPATCHER_URL + "?limit=30", { muteHttpExceptions: true });
  if (feedResp.getResponseCode() < 300) {
    const docs = folder.getFilesByName(BRIDGE_DOC_NAME);
    const doc = docs.hasNext()
      ? DocumentApp.openById(docs.next().getId())
      : DocumentApp.create(BRIDGE_DOC_NAME);
    if (!docs.hasNext()) DriveApp.getFileById(doc.getId()).moveTo(folder);
    doc.getBody().setText("SYNCED_AT: " + new Date().toISOString() + "\\n\\n" + feedResp.getContentText());
    doc.saveAndClose();
  }
}
`;

async function getAccessToken() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REFRESH_TOKEN) return null;
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      refresh_token: GOOGLE_REFRESH_TOKEN,
      grant_type: "refresh_token",
    }),
  });
  if (!r.ok) return null;
  const j = await r.json();
  return j.access_token || null;
}

async function main() {
  const token = await getAccessToken();
  if (!token) {
    console.log("Google OAuth secrets not in GitHub env — handled by Supabase Vault / Mistral connector.");
    return;
  }

  const q = encodeURIComponent("name = 'FALCON_WORLD_AUTO_SCRIPT' and mimeType = 'application/vnd.google-apps.script' and trashed = false");
  const search = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const found = search.ok ? (await search.json()).files?.[0] : null;
  if (found?.id) {
    console.log("Apps Script project already exists on Drive.");
    return;
  }

  const createResp = await fetch("https://script.googleapis.com/v1/projects", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ title: "FALCON_WORLD_AUTO_SCRIPT" }),
  });

  if (!createResp.ok) {
    console.log(`Apps Script API scope not active (${createResp.status}); direct Drive v3 R/W bridge handles sync.`);
    return;
  }

  const project = await createResp.json();
  const manifest = JSON.stringify({
    timeZone: "Europe/Vienna",
    exceptionLogging: "STACKDRIVER",
    runtimeVersion: "V8",
  });

  await fetch(`https://script.googleapis.com/v1/projects/${project.scriptId}/content`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      files: [
        { name: "appsscript", type: "JSON", source: manifest },
        { name: "Code", type: "SERVER_JS", source: APPS_SCRIPT_CODE },
      ],
    }),
  });
  console.log("FALCON_WORLD_AUTO_SCRIPT automatically created and populated via API.");
}

main();
