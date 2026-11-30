import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildAwsSsmArgs, buildAwsSsmCommand } from '../src/session/awsSsm.ts'

test('builds the start-session arguments with the default port', () => {
    assert.deepEqual(buildAwsSsmArgs({ host: 'i-0123456789abcdef0' }), [
        'ssm', 'start-session', '--target', 'i-0123456789abcdef0',
        '--document-name', 'AWS-StartSSHSession', '--parameters', 'portNumber=22',
    ])
})

test('uses a custom port and adds region and profile only when set', () => {
    assert.deepEqual(buildAwsSsmArgs({ host: ' i-1 ', port: 2222, region: ' ap-northeast-1 ', profile: 'prod' }), [
        'ssm', 'start-session', '--target', 'i-1',
        '--document-name', 'AWS-StartSSHSession', '--parameters', 'portNumber=2222',
        '--region', 'ap-northeast-1', '--profile', 'prod',
    ])
    assert.equal(buildAwsSsmArgs({ host: 'i-1', region: '  ', profile: null }).includes('--region'), false)
})

test('rejects an empty host and a host with spaces', () => {
    assert.throws(() => buildAwsSsmArgs({ host: '  ' }), /instance ID/)
    assert.throws(() => buildAwsSsmArgs({ host: 'i-1 --profile x' }), /spaces/)
})

test('appends the Homebrew directories to PATH on macOS without duplicating them', () => {
    const { command, args } = buildAwsSsmCommand({ host: 'i-1' }, 'darwin', '/usr/bin:/bin:/opt/homebrew/bin')
    assert.equal(command, '/usr/bin/env')
    assert.equal(args[0], 'PATH=/usr/bin:/bin:/opt/homebrew/bin:/usr/local/bin')
    assert.deepEqual(args.slice(1, 4), ['aws', 'ssm', 'start-session'])
})

test('still works when PATH is empty', () => {
    const { args } = buildAwsSsmCommand({ host: 'i-1' }, 'linux', undefined)
    assert.equal(args[0], 'PATH=/opt/homebrew/bin:/usr/local/bin')
})

test('runs aws directly on Windows', () => {
    const { command, args } = buildAwsSsmCommand({ host: 'i-1' }, 'win32', 'C:\\Windows')
    assert.equal(command, 'aws')
    assert.equal(args[0], 'ssm')
})
