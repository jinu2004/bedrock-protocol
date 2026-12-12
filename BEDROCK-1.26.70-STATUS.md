# Bedrock 1.26.70 compatibility status

This fork is based on the uploaded `bedrock-protocol` 3.61.0 source.

## Implemented
- Adds Minecraft Bedrock 1.26.70 to the supported-version map with protocol 2259.
- Sets 1.26.70 as the default version for discovery fallback and server defaults.
- Maps protocol schema lookups to the existing 1.26.60 schema so the library can initialize without a missing-schema error.
- Updates client and server feature lookup to use the same schema fallback.
- Adds regression tests for version mapping and schema selection.

## 1.26.70 schema patch (added)
`src/schemaPatches/v2259.js` applies the 1.26.70 wire changes on top of the 1.26.60 schema: network_settings (+SCTP profile), resource_pack_stack (editor pack types), start_game (managed chat join info), text (queue flag on translation/popup/jukebox_popup), transfer (UI options), play_sound (start delay, attach options), command_output (raw message), command/structure block update and passenger-of-block data. Source: Mojang bedrock-protocol-docs v1.26.60 -> v1.26.70 and CloudburstMC/Protocol codec v2259.
Not covered: the new packets (Chat 361, music playback, armor visibility, virtual container 366/367), string attribute data in attribute-layer sync, and the disc-press item stack action. A server that sends those may still cause parse errors.
`src/handshake/login.js` now also uses `schemaVersion()` (it previously crashed on 1.26.70).

## Important limitation
This is an **experimental connection/negotiation shim, not complete 1.26.70 protocol support**. The archive does not include a native 1.26.70 ProtoDef schema, and the `minecraft-data` dependency's checked-in latest schema is 1.26.60. Mojang's 1.26.70 protocol changelog reports packet changes, including added and removed packets. Reusing 1.26.60 definitions can therefore fail when a changed 1.26.70 packet is exchanged.

Do not treat this fork as fully compatible until the 1.26.70 packet schema is imported, generated, and tested against a real 1.26.70 Bedrock server.

## Install locally
From your bot project:
```bash
npm install /absolute/path/to/bedrock-protocol-updated
```

Then use:
```js
const { createClient } = require('bedrock-protocol')
const client = createClient({ host: 'SERVER_IP', port: 19132, username: 'Bot', version: '1.26.70' })
client.on('error', console.error)
client.on('join', () => console.log('Joined'))
```
