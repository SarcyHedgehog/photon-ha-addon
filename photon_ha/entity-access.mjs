export function entityAccessFor(profile) {
  return {
    entities: profile.entities === "all" ? null : new Set(Array.isArray(profile.entities) ? profile.entities.map(String) : []),
    excludedEntities: new Set(Array.isArray(profile.excludeEntities) ? profile.excludeEntities.map(String) : []),
  };
}

export function profileAllows(profile, entityId) {
  return Boolean(profile && !profile.excludedEntities.has(entityId) &&
    (profile.entities === null || profile.entities.has(entityId)));
}
