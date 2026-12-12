/* global describe, it */
// Round-trips the packets changed in 1.26.70 through the patched schema.
// Needs the dependencies installed (npm install) because it compiles the real ProtoDef schema.
const assert = require('assert')
const { createProtocol } = require('../src/transforms/serializer')

describe('Minecraft Bedrock 1.26.70 schema patch', function () {
  this.timeout(120000)
  const proto = createProtocol('1.26.70')
  const roundtrip = (name, params) => {
    const buf = proto.createPacketBuffer('mcpe_packet', { name, params })
    const out = proto.parsePacketBuffer('mcpe_packet', buf).data
    assert.strictEqual(out.name, name)
    return out.params
  }

  it('network_settings carries the SCTP recovery profile', () => {
    const p = roundtrip('network_settings', {
      compression_threshold: 1, compression_algorithm: 'deflate', client_throttle: false,
      client_throttle_threshold: 0, client_throttle_scalar: 0, sctp_recovery_profile: 2
    })
    assert.strictEqual(p.sctp_recovery_profile, 2)
  })

  it('text translation carries the queue flag', () => {
    const p = roundtrip('text', {
      needs_translation: true, category: 'parameters', type: 'translation',
      message: 'm', parameters: ['a'], queue: true, xuid: '', platform_chat_id: '', has_filtered_message: false
    })
    assert.strictEqual(p.queue, true)
  })

  it('resource_pack_stack carries editor pack types', () => {
    const p = roundtrip('resource_pack_stack', {
      must_accept: false, resource_packs: [], game_version: '*', experiments: [],
      experiments_previously_used: false, editor_pack_types: 3
    })
    assert.strictEqual(p.editor_pack_types, 3)
  })
})
