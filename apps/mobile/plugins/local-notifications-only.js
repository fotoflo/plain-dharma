const { withEntitlementsPlist } = require("expo/config-plugins");

/**
 * expo-notifications always asks Apple for remote push. The daily reading is
 * scheduled on the phone, so drop that entitlement: with it, every signing
 * profile would need the Push Notifications capability.
 *
 * List it BEFORE expo-notifications in app.json: the last mod added runs first.
 */
module.exports = (config) =>
  withEntitlementsPlist(config, (c) => {
    delete c.modResults["aps-environment"];
    return c;
  });
