export interface AwsSsmTarget {
    host: string
    port?: number|null
    region?: string|null
    profile?: string|null
}

// Where Homebrew (Apple Silicon and Intel) installs aws and session-manager-plugin.
// A Tabby launched from Finder or the Dock inherits only launchd's short PATH, so
// without these neither aws nor the plugin it spawns would be found.
export const AWS_SSM_EXTRA_PATHS = ['/opt/homebrew/bin', '/usr/local/bin']

export function buildAwsSsmArgs (target: AwsSsmTarget): string[] {
    const instance = target.host.trim()
    if (!instance) {
        throw new Error('AWS SSM needs an instance ID in the host field')
    }
    if (/\s/.test(instance)) {
        throw new Error('The instance ID must not contain spaces')
    }
    const args = [
        'ssm', 'start-session',
        '--target', instance,
        '--document-name', 'AWS-StartSSHSession',
        '--parameters', `portNumber=${target.port ?? 22}`,
    ]
    const region = target.region?.trim()
    if (region) {
        args.push('--region', region)
    }
    const profile = target.profile?.trim()
    if (profile) {
        args.push('--profile', profile)
    }
    return args
}

// Returns the program and its arguments. On macOS and Linux the command is run
// through /usr/bin/env so the Homebrew directories can be appended to PATH (after
// the user's own entries, which keep priority); the
// arguments are passed as an array and never reach a shell.
export function buildAwsSsmCommand (target: AwsSsmTarget, platform: string, currentPath?: string|null): { command: string, args: string[] } {
    const awsArgs = buildAwsSsmArgs(target)
    if (platform === 'win32') {
        return { command: 'aws', args: awsArgs }
    }
    const parts = (currentPath ?? '').split(':').filter(x => x)
    const path = [...parts, ...AWS_SSM_EXTRA_PATHS.filter(x => !parts.includes(x))].join(':')
    return { command: '/usr/bin/env', args: [`PATH=${path}`, 'aws', ...awsArgs] }
}
