export type Tokens = {
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
  requests: number
}

declare module 'claude-code' {
  interface PluginState {
    'token-sayaci': { session: Tokens; turn: Tokens; isRunning: boolean; isHidden: boolean }
  }
}
