import fs from "node:fs";
import path from "node:path";

const DATA = "/data";
const optionsPath = path.join(DATA, "options.json");
const configPath = path.join(DATA, "bridge.config.json");
const exposedPath = path.join(DATA, "exposed-entities.json");

const options = JSON.parse(fs.readFileSync(optionsPath, "utf8"));
const entityRenames = new Map([
  ["fan.office_heater", "switch.heater"],
]);
const migrateEntityId = (entityId) => entityRenames.get(String(entityId)) || String(entityId);
const required = ["photon_app_id", "room_name", "remote_password"];
for (const name of required) {
  if (!String(options[name] || "").trim()) {
    throw new Error(`Add-on option ${name} must be configured.`);
  }
}

const supervisorToken = process.env.SUPERVISOR_TOKEN;
if (!supervisorToken) {
  throw new Error("Home Assistant did not supply SUPERVISOR_TOKEN.");
}

const config = {
  photonAppId: String(options.photon_app_id).trim(),
  photonRegion: String(options.photon_region || "eu").trim(),
  photonSdkPath: "vendor/photon.min.js",
  roomName: String(options.room_name).trim(),
  remotePassword: String(options.remote_password),
  accessProfiles: {
    remote: {
      password: String(options.remote_password),
      entities: "all",
      excludeEntities: Array.isArray(options.study_only_entities)
        ? options.study_only_entities.map(id => migrateEntityId(String(id).trim()))
        : [],
    },
    study: {
      password: String(options.study_password || options.remote_password),
      entities: Array.isArray(options.study_entities)
        ? options.study_entities.map(migrateEntityId)
        : [],
    },
  },
  haWebSocketUrl: "ws://supervisor/core/websocket",
  haToken: supervisorToken,
  adminHost: "0.0.0.0",
  adminPort: 8765,
  exposedEntitiesFile: exposedPath,
  debug: options.debug === true,
};

fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });

if (!fs.existsSync(exposedPath)) {
  fs.copyFileSync(path.join(process.cwd(), "exposed-entities.example.json"), exposedPath);
} else {
  const exposed = JSON.parse(fs.readFileSync(exposedPath, "utf8"));
  if (Array.isArray(exposed.entities)) {
    const migrated = new Map();
    for (const item of exposed.entities) {
      const entityId = migrateEntityId(item.entityId);
      migrated.set(entityId, { ...item, entityId });
    }
    const entities = [...migrated.values()];
    if (JSON.stringify(entities) !== JSON.stringify(exposed.entities)) {
      fs.writeFileSync(exposedPath, `${JSON.stringify({ ...exposed, entities }, null, 2)}\n`, { mode: 0o600 });
    }
  }
}

process.env.PHOTON_HA_CONFIG = configPath;
await import("./photon-bridge.mjs");
