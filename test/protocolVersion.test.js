/* global describe, it */

const assert = require('assert')
const Options = require('../src/options')

describe('Minecraft Bedrock 1.26.70 compatibility shim', () => {
  it('advertises protocol 2259 for Minecraft 1.26.70', () => {
    assert.strictEqual(Options.Versions['1.26.70'], 2259)
  })

  it('uses the available 1.26.60 schema as an explicitly experimental fallback', () => {
    assert.strictEqual(Options.schemaVersion('1.26.70'), '1.26.60')
  })

  it('keeps the default client/server version on 1.26.70', () => {
    assert.strictEqual(Options.CURRENT_VERSION, '1.26.70')
    const options = { version: '1.26.70' }
    Options.validateOptions(options)
    assert.strictEqual(options.protocolVersion, 2259)
  })
})
