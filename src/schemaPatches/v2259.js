// Minecraft Bedrock 1.26.70 (protocol 2259) schema patch.
//
// minecraft-data does not ship a real 1.26.70 schema yet (its 1.26.70 entry is a copy of 1.26.60).
// This module takes the 1.26.60 ProtoDef protocol and applies the wire changes Mojang made in 1.26.70.
// Sources: Mojang/bedrock-protocol-docs v1.26.60 -> v1.26.70 (what changed) and
// CloudburstMC/Protocol codec v2259 (exact byte layout of each change).
//
// Each edit is idempotent and checks the layout it expects, so a changed upstream schema fails loudly
// instead of silently producing a wrong parser.

const OPT = (t) => ['option', t]

function get (types, name) {
  const t = types[name]
  if (!t) throw new Error(`[2259 patch] type '${name}' not found in schema`)
  return t
}

function containerFields (type, where) {
  if (!Array.isArray(type) || type[0] !== 'container') throw new Error(`[2259 patch] ${where} is not a container`)
  return type[1]
}

function has (fields, name) { return fields.some(f => f.name === name) }

function findField (fields, name, where) {
  const f = fields.find(f => f.name === name)
  if (!f) throw new Error(`[2259 patch] field '${name}' not found in ${where}`)
  return f
}

// Append a field to a top-level container type unless it is already there.
function append (types, typeName, field) {
  const fields = containerFields(get(types, typeName), typeName)
  if (!has(fields, field.name)) fields.push(field)
}

function patch (protocol) {
  const types = protocol.types

  // NetworkSettingsPacket: + SCTP recovery profile (u8: 0 Default, 1 Fast, 2 Balanced)
  append(types, 'packet_network_settings', { name: 'sctp_recovery_profile', type: 'u8' })

  // ResourcePackStackPacket: bool "include editor packs" became a u8 bitmask of editor pack types
  {
    const fields = containerFields(get(types, 'packet_resource_pack_stack'), 'packet_resource_pack_stack')
    if (!has(fields, 'editor_pack_types')) {
      const old = findField(fields, 'has_editor_packs', 'packet_resource_pack_stack')
      old.name = 'editor_pack_types'
      old.type = 'u8'
    }
  }

  // StartGamePacket -> server_config join info: + optional managedChat { enabled }
  append(types, 'ServerJoinInformation', {
    name: 'managed_chat_info',
    type: OPT(['container', [{ name: 'enabled', type: 'bool' }]])
  })

  // TextPacket: translation / popup / jukebox_popup bodies gain a trailing "queue" bool
  {
    const fields = containerFields(get(types, 'packet_text'), 'packet_text')
    const sw = fields.find(f => f.anon && Array.isArray(f.type) && f.type[0] === 'switch')
    if (!sw) throw new Error('[2259 patch] packet_text body switch not found')
    for (const kind of ['translation', 'popup', 'jukebox_popup']) {
      const body = sw.type[1].fields[kind]
      const bf = containerFields(body, `packet_text.${kind}`)
      if (!has(bf, 'queue')) bf.push({ name: 'queue', type: 'bool' })
    }
  }

  // TransferPacket: + optional TransferPlayerUIOptions, every member itself optional
  append(types, 'packet_transfer', {
    name: 'transfer_ui_options',
    type: OPT(['container', [
      { name: 'title_text', type: OPT('string') },
      { name: 'body_text', type: OPT('string') },
      { name: 'title_visible', type: OPT('bool') },
      { name: 'body_visible', type: OPT('bool') },
      { name: 'cancel_button_text', type: OPT('string') },
      { name: 'cancel_button_visible', type: OPT('bool') },
      { name: 'cancel_button_delay_seconds', type: OPT('lf32') }
    ]])
  })

  // PlaySoundPacket: + optional start delay, + optional attach options (entity runtime id)
  append(types, 'packet_play_sound', { name: 'start_delay_seconds', type: OPT('lf32') })
  append(types, 'packet_play_sound', {
    name: 'attach_options',
    type: OPT(['container', [{ name: 'entity_runtime_id', type: 'varint64' }]])
  })

  // CommandOutputPacket: each output message gains an optional raw message string
  {
    const fields = containerFields(get(types, 'packet_command_output'), 'packet_command_output')
    const out = findField(fields, 'output', 'packet_command_output')
    const msgFields = containerFields(out.type[1].type, 'packet_command_output.output[]')
    if (!has(msgFields, 'raw_message')) msgFields.push({ name: 'raw_message', type: OPT('string') })
  }

  // CommandBlockUpdatePacket / StructureBlockUpdatePacket: one trailing bool each
  append(types, 'packet_command_block_update', { name: 'last_output_is_raw_message', type: 'bool' })
  append(types, 'packet_structure_block_update', { name: 'keep_structure_void', type: 'bool' })

  // PassengerOfBlock data: + block type (i64) and pack UUID
  append(types, 'PassengerOfBlockData', { name: 'block_type', type: 'li64' })
  append(types, 'PassengerOfBlockData', { name: 'pack_id', type: 'uuid' })

  return protocol
}

module.exports = { patch }
