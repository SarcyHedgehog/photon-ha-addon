import assert from "node:assert/strict";
import { entityAccessFor, profileAllows } from "../photon_ha/entity-access.mjs";

const socket = "switch.example_socket";
const remote = entityAccessFor({ entities: "all", excludeEntities: [socket] });
const study = entityAccessFor({ entities: [socket] });
assert.equal(profileAllows(remote, socket), false);
assert.equal(profileAllows(remote, "light.existing"), true);
assert.equal(profileAllows(study, socket), true);
assert.equal(profileAllows(study, "light.existing"), false);
assert.equal(profileAllows(entityAccessFor({ entities: "all" }), socket), true);
assert.equal(profileAllows(entityAccessFor({ entities: [socket], excludeEntities: [socket] }), socket), false);
assert.equal(profileAllows(undefined, socket), false);
