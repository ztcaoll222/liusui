declare module 'gacha-calendar-core' {
  export interface CalendarEntry {
    title: string
    startTs: number | null
    endTs: number | null
    raw?: string
    source?: string
    show?: string
    tz?: string
  }
  export interface CalendarGame {
    gacha: CalendarEntry[]
    gachaFail?: { kind: string, reason: string } | null
    gachaStale?: boolean
  }
  export interface Options extends RequestInit { referer?: string }
  export function createEngine(config: {
    storage: {
      get(key: string): Promise<unknown>
      set(key: string, value: unknown): Promise<void>
    }
    transport: {
      fetchRaw(input: string, opts?: Options): Promise<Response>
      fetchViaProxy(input: string, opts?: Options): Promise<string>
    }
  }): {
    listGames(): Promise<{ id: string, source?: string }[]>
    refresh(): Promise<{ games: Record<string, CalendarGame> }>
  }
}
