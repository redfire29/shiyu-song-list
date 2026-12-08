import Papa from "papaparse";
import type { Locale } from "./i18n";

export interface RawSongInput {
  Date: string;
  Title: string;
  Artist: string;
  Link: string;
  isMemberOnly: boolean;
}

export interface DateParts {
  year: string;
  month: string;
  day: string;
}

export interface VideoInfo {
  id: string | null;
  time: number;
}

export interface Song extends RawSongInput {
  timestamp: number;
  dateParts: DateParts | null;
  videoId: string | null;
  startTime: number;
  searchKey: string;
  songGroupKey: string;
  artistGroupKey: string;
}

export type ViewMode = "date" | "song" | "artist";
export type GroupSortMode = "count" | "recent" | "name";

export interface DateGroup {
  date: string;
  songs: Song[];
}

export interface SongTitleGroup {
  key: string;
  title: string;
  artist: string;
  count: number;
  latestTimestamp: number;
  latestDate: string;
  songs: Song[];
}

export interface ArtistGroup {
  key: string;
  artist: string;
  count: number;
  uniqueSongsCount: number;
  latestTimestamp: number;
  latestDate: string;
  songs: Song[];
}

export const CHANNEL_URL = "https://www.youtube.com/@shiyumarurun";
export const CHANNEL_SUBSCRIBE_URL =
  "https://www.youtube.com/@shiyumarurun?sub_confirmation=1";

export const SHEET_CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vRPNWnxfDY4g6QEACTULQzC1HHv8kmvUDvOX2lLHFQ9Zqo6_7QEkJe0hWc7WNUWZmBbVFASKM_L0iB2/pub?gid=1069936388&single=true&output=csv";

export const GAS_URL =
  "https://script.google.com/macros/s/AKfycbx-jr8pDu7g3OfM1u0_S-MLp_BslRl54Y0nruB8MMgdrsFFLZ2waqiLsEUGEFJSb6aw/exec";

const FAVORITES_STORAGE_KEY = "shiyu_favorites";
const SONGS_CACHE_KEY = "shiyu_songs_cache_v1";

interface CachedSongsPayload {
  updatedAt: number;
  rows: Array<{
    d: string;
    t: string;
    a: string;
    l: string;
  }>;
}

/**
 * 搜尋與分組用的日文／全半形正規化：
 * 1. NFKC 正規化並轉小寫（讓 1 搜到 １、A 搜到 Ａ）
 * 2. 全形片假名（ァ-ヶ）轉為平假名（ぁ-ゖ）
 * 3. 壓縮多餘空白
 */
export function normalizeSearchText(input: string): string {
  if (!input) return "";
  const nfkc = input.normalize("NFKC").toLowerCase();
  let converted = "";
  for (let i = 0; i < nfkc.length; i += 1) {
    const code = nfkc.charCodeAt(i);
    // 全形片假名範圍 U+30A1 (ァ) ~ U+30F6 (ヶ) 對應平假名減 0x60
    if (code >= 0x30a1 && code <= 0x30f6) {
      converted += String.fromCharCode(code - 0x60);
    } else {
      converted += nfkc[i];
    }
  }
  return converted.replace(/\s+/g, " ").trim();
}

/**
 * 將空白分隔的搜尋字串拆為正規化關鍵字陣列。
 */
export function tokenizeSearchQuery(query: string): string[] {
  const normalized = normalizeSearchText(query);
  if (!normalized) return [];
  return normalized.split(" ").filter(Boolean);
}

/**
 * 檢查歌曲是否符合所有搜尋關鍵字（AND 條件）。
 */
export function matchesSearchTokens(song: Song, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  for (const token of tokens) {
    if (!song.searchKey.includes(token)) return false;
  }
  return true;
}

/**
 * 將各種日期格式（ISO 字串、YYYY-M-D、YYYY/M/D）正規化為補零的 YYYY/MM/DD。
 */
export function normalizeDateString(rawDate: string): string {
  const trimmed = (rawDate ?? "").trim();
  if (!trimmed) return "";

  if (trimmed.includes("T")) {
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      const yyyy = parsed.getFullYear();
      const mm = String(parsed.getMonth() + 1).padStart(2, "0");
      const dd = String(parsed.getDate()).padStart(2, "0");
      return `${yyyy}/${mm}/${dd}`;
    }
  }

  const match = trimmed.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/);
  if (match) {
    const yyyy = match[1];
    const mm = match[2].padStart(2, "0");
    const dd = match[3].padStart(2, "0");
    return `${yyyy}/${mm}/${dd}`;
  }

  return trimmed;
}

/**
 * 解析 yyyy/mm/dd 或 yyyy-mm-dd 日期字串。
 */
export function parseDateParts(dateStr: string): DateParts | null {
  if (!dateStr) return null;
  const parts = dateStr.trim().replace(/\//g, "-").split("-");
  if (parts.length < 3) return null;
  const [year, month, day] = parts;
  if (!year || !month || !day) return null;
  return {
    year: year.trim(),
    month: month.trim().padStart(2, "0"),
    day: day.trim().padStart(2, "0"),
  };
}

/**
 * 將日期字串轉為 UTC 毫秒時間戳，無效日期回傳 0（避免跨瀏覽器時區差異與 NaN）。
 */
export function getDateTimestamp(dateStr: string): number {
  if (!dateStr) return 0;
  const parts = parseDateParts(dateStr);
  if (parts) {
    const y = Number(parts.year);
    const m = Number(parts.month);
    const d = Number(parts.day);
    if (!Number.isNaN(y) && !Number.isNaN(m) && !Number.isNaN(d)) {
      return Date.UTC(y, m - 1, d);
    }
  }
  const timestamp = new Date(dateStr.trim().replace(/\//g, "-")).getTime();
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function parseTimeParam(raw: string | null): number {
  if (!raw) return 0;
  const hmsMatch = raw.match(/(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/);
  if (hmsMatch && (hmsMatch[1] || hmsMatch[2] || hmsMatch[3])) {
    return (
      (parseInt(hmsMatch[1], 10) || 0) * 3600 +
      (parseInt(hmsMatch[2], 10) || 0) * 60 +
      (parseInt(hmsMatch[3], 10) || 0)
    );
  }
  return parseInt(raw, 10) || 0;
}

/**
 * 從 YouTube 連結中解析影片 ID 與起始時間（秒）。
 * 支援 watch?v=、youtu.be/、embed/、live/、shorts/ 以及 t / start 參數。
 */
export function extractVideoId(url: string): VideoInfo {
  if (!url) return { id: null, time: 0 };

  const cleaned = url.trim().replace(/&amp;/g, "&");
  const regExp =
    /^.*(?:youtu\.be\/|v\/|u\/\w\/|embed\/|live\/|shorts\/|watch\?v=|\&v=)([^#\&\?\/]*).*/;
  const match = cleaned.match(regExp);
  const id = match && match[1].length === 11 ? match[1] : null;

  let time = 0;
  try {
    const urlObj = new URL(cleaned);
    const t = urlObj.searchParams.get("t") ?? urlObj.searchParams.get("start");
    time = parseTimeParam(t);
  } catch {
    // 若網址格式不合法則退回預設起始秒數 0
  }

  return { id, time };
}

/**
 * 將原始歌曲資料建立為預先計算索引欄位的 Song 物件。
 */
export function buildSong(raw: RawSongInput): Song {
  const normalizedDate = normalizeDateString(raw.Date);
  const title = (raw.Title ?? "").trim();
  const artist = (raw.Artist ?? "").trim();
  const link = (raw.Link ?? "").trim();
  const { id: videoId, time: startTime } = extractVideoId(link);

  const normalizedTitle = normalizeSearchText(title);
  const normalizedArtist = normalizeSearchText(artist);

  return {
    Date: normalizedDate,
    Title: title,
    Artist: artist,
    Link: link,
    isMemberOnly: Boolean(raw.isMemberOnly),
    timestamp: getDateTimestamp(normalizedDate),
    dateParts: parseDateParts(normalizedDate),
    videoId,
    startTime,
    searchKey: `${normalizedTitle} ${normalizedArtist}`.trim(),
    songGroupKey: normalizedTitle || title,
    artistGroupKey: normalizedArtist,
  };
}

/**
 * 從 localStorage 讀取公開歌單快取（永不包含會員限定歌曲）。
 */
export function loadCachedPublicSongs(): Song[] | null {
  try {
    const raw = localStorage.getItem(SONGS_CACHE_KEY);
    if (!raw) return null;
    const payload = JSON.parse(raw) as Partial<CachedSongsPayload>;
    if (!Array.isArray(payload.rows) || payload.rows.length === 0) return null;

    return payload.rows.map((r) =>
      buildSong({
        Date: r.d ?? "",
        Title: r.t ?? "",
        Artist: r.a ?? "",
        Link: r.l ?? "",
        isMemberOnly: false,
      }),
    );
  } catch {
    return null;
  }
}

/**
 * 將公開歌單寫入 localStorage 快取（自動過濾會員限定歌曲）。
 */
export function saveCachedPublicSongs(songs: Song[]): void {
  try {
    const publicOnly = songs.filter((s) => !s.isMemberOnly);
    const payload: CachedSongsPayload = {
      updatedAt: Date.now(),
      rows: publicOnly.map((s) => ({
        d: s.Date,
        t: s.Title,
        a: s.Artist,
        l: s.Link,
      })),
    };
    localStorage.setItem(SONGS_CACHE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.error("歌單快取儲存失敗:", err);
  }
}

async function fetchPublicSongsFromSheet(): Promise<Song[]> {
  const response = await fetch(`${SHEET_CSV_URL}&t=${Date.now()}`);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const csvData = await response.text();
  const parsed = Papa.parse<Record<string, string>>(csvData, {
    header: true,
    skipEmptyLines: true,
  });

  return parsed.data
    .filter((row) => row.Title || row.Link)
    .map((row) =>
      buildSong({
        Date: row.Date ?? "",
        Title: row.Title ?? "",
        Artist: row.Artist ?? "",
        Link: row.Link ?? "",
        isMemberOnly: false,
      }),
    );
}

async function fetchMemberSongsFromGas(
  pwd: string,
): Promise<{ songs: Song[]; unlocked: boolean }> {
  try {
    const gasResponse = await fetch(
      `${GAS_URL}?pwd=${encodeURIComponent(pwd)}`,
    );
    if (!gasResponse.ok) {
      return { songs: [], unlocked: false };
    }
    const gasText = await gasResponse.text();
    if (
      !gasText.includes("Access Denied") &&
      gasText.trim().startsWith("[")
    ) {
      const memberData = JSON.parse(gasText) as Array<Record<string, string>>;
      const memberSongs = memberData.map((row) =>
        buildSong({
          Date: row.Date ?? "",
          Title: row.Title ?? "",
          Artist: row.Artist ?? "",
          Link: row.Link ?? "",
          isMemberOnly: true,
        }),
      );
      return { songs: memberSongs, unlocked: true };
    }
  } catch (err) {
    console.error("メンバー限定リストの読み込みに失敗しました:", err);
  }
  return { songs: [], unlocked: false };
}

/**
 * 並行從 Google Sheets CSV（及選填的會員 GAS API）抓取歌單資料。
 */
export async function fetchAllSongs(pwd?: string | null): Promise<{
  publicSongs: Song[];
  memberSongs: Song[];
  songs: Song[];
  isMemberUnlocked: boolean;
}> {
  const [publicSongs, memberResult] = await Promise.all([
    fetchPublicSongsFromSheet(),
    pwd ? fetchMemberSongsFromGas(pwd) : Promise.resolve({ songs: [], unlocked: false }),
  ]);

  return {
    publicSongs,
    memberSongs: memberResult.songs,
    songs: [...publicSongs, ...memberResult.songs],
    isMemberUnlocked: memberResult.unlocked,
  };
}

/**
 * 依日期將已排序的歌曲清單進行 O(N) 分組。
 */
export function groupSongsByDate(songs: Song[]): DateGroup[] {
  const groups: DateGroup[] = [];
  for (const song of songs) {
    const lastGroup = groups[groups.length - 1];
    if (!lastGroup || lastGroup.date !== song.Date) {
      groups.push({ date: song.Date, songs: [song] });
    } else {
      lastGroup.songs.push(song);
    }
  }
  return groups;
}

function compareGroupSort(
  aCount: number,
  bCount: number,
  aTimestamp: number,
  bTimestamp: number,
  aName: string,
  bName: string,
  sortMode: GroupSortMode,
): number {
  if (sortMode === "count") {
    if (bCount !== aCount) return bCount - aCount;
    if (bTimestamp !== aTimestamp) return bTimestamp - aTimestamp;
    return aName.localeCompare(bName, "ja");
  }
  if (sortMode === "recent") {
    if (bTimestamp !== aTimestamp) return bTimestamp - aTimestamp;
    if (bCount !== aCount) return bCount - aCount;
    return aName.localeCompare(bName, "ja");
  }
  return aName.localeCompare(bName, "ja");
}

/**
 * 依正規化曲名彙整群組，並依指定模式排序。
 */
export function groupSongsByTitle(
  songs: Song[],
  sortMode: GroupSortMode,
): SongTitleGroup[] {
  const map = new Map<string, SongTitleGroup>();

  for (const song of songs) {
    const key = song.songGroupKey || song.Title;
    let group = map.get(key);
    if (!group) {
      group = {
        key,
        title: song.Title,
        artist: song.Artist,
        count: 0,
        latestTimestamp: song.timestamp,
        latestDate: song.Date,
        songs: [],
      };
      map.set(key, group);
    }
    group.songs.push(song);
    group.count += 1;
    if (!group.artist && song.Artist) {
      group.artist = song.Artist;
    }
    if (song.timestamp > group.latestTimestamp) {
      group.latestTimestamp = song.timestamp;
      group.latestDate = song.Date;
      group.title = song.Title;
    }
  }

  const groups = Array.from(map.values());
  for (const g of groups) {
    g.songs.sort((a, b) => b.timestamp - a.timestamp);
  }

  groups.sort((a, b) =>
    compareGroupSort(
      a.count,
      b.count,
      a.latestTimestamp,
      b.latestTimestamp,
      a.title,
      b.title,
      sortMode,
    ),
  );

  return groups;
}

/**
 * 依正規化原唱彙整群組，統計總演唱次數與不重複曲數。
 */
export function groupSongsByArtist(
  songs: Song[],
  sortMode: GroupSortMode,
  unknownArtistLabel: string,
): ArtistGroup[] {
  const map = new Map<
    string,
    {
      group: ArtistGroup;
      uniqueKeys: Set<string>;
    }
  >();

  for (const song of songs) {
    const key = song.artistGroupKey || "__unknown__";
    const displayArtist = song.Artist || unknownArtistLabel;
    let entry = map.get(key);
    if (!entry) {
      entry = {
        group: {
          key,
          artist: displayArtist,
          count: 0,
          uniqueSongsCount: 0,
          latestTimestamp: song.timestamp,
          latestDate: song.Date,
          songs: [],
        },
        uniqueKeys: new Set<string>(),
      };
      map.set(key, entry);
    }
    entry.group.songs.push(song);
    entry.group.count += 1;
    entry.uniqueKeys.add(song.songGroupKey || song.Title);
    if (song.timestamp > entry.group.latestTimestamp) {
      entry.group.latestTimestamp = song.timestamp;
      entry.group.latestDate = song.Date;
    }
  }

  const groups: ArtistGroup[] = [];
  for (const { group, uniqueKeys } of map.values()) {
    group.uniqueSongsCount = uniqueKeys.size;
    group.songs.sort((a, b) => b.timestamp - a.timestamp);
    groups.push(group);
  }

  groups.sort((a, b) => {
    // 未知原唱永遠放在最後
    if (a.key === "__unknown__" && b.key !== "__unknown__") return 1;
    if (b.key === "__unknown__" && a.key !== "__unknown__") return -1;
    return compareGroupSort(
      a.count,
      b.count,
      a.latestTimestamp,
      b.latestTimestamp,
      a.artist,
      b.artist,
      sortMode,
    );
  });

  return groups;
}

export interface ShareUrlOptions {
  baseUrl: string;
  song?: Song | null;
  searchQuery?: string;
  selectedYear?: string;
  selectedMonth?: string;
  selectedDay?: string;
  viewMode?: ViewMode;
  sortMode?: GroupSortMode;
  showOnlyFavorites?: boolean;
  locale?: Locale;
}

/**
 * 產生乾淨的分享網址，永遠不包含 pwd 參數。
 */
export function buildShareUrl(options: ShareUrlOptions): string {
  const url = new URL(options.baseUrl);
  const params = new URLSearchParams();

  if (options.song) {
    if (options.song.videoId) {
      params.set("v", options.song.videoId);
      params.set("t", String(options.song.startTime));
    } else if (options.song.Title) {
      params.set("song", options.song.Title);
    }
  } else {
    if (options.searchQuery?.trim()) params.set("q", options.searchQuery.trim());
    if (options.selectedYear) params.set("y", options.selectedYear);
    if (options.selectedMonth) params.set("m", options.selectedMonth);
    if (options.selectedDay) params.set("d", options.selectedDay);
    if (options.viewMode && options.viewMode !== "date") {
      params.set("view", options.viewMode);
    }
    if (
      options.viewMode &&
      options.viewMode !== "date" &&
      options.sortMode &&
      options.sortMode !== "count"
    ) {
      params.set("sort", options.sortMode);
    }
    if (options.showOnlyFavorites) params.set("fav", "1");
  }

  if (options.locale) {
    params.set("lang", options.locale);
  }

  url.search = params.toString();
  return url.toString();
}

/**
 * 根據分享參數（v + t 或 song）在歌單中尋找對應歌曲。
 */
export function findSongByShareParams(
  songs: Song[],
  params: URLSearchParams,
): Song | null {
  const v = params.get("v");
  const tRaw = params.get("t");

  if (v) {
    const t = tRaw !== null ? parseInt(tRaw, 10) : NaN;
    if (!Number.isNaN(t)) {
      const exactMatch = songs.find(
        (s) => s.videoId === v && s.startTime === t,
      );
      if (exactMatch) return exactMatch;
    }
    const videoMatch = songs.find((s) => s.videoId === v);
    if (videoMatch) return videoMatch;
  }

  const songParam = params.get("song");
  if (songParam) {
    const targetKey = normalizeSearchText(songParam);
    const titleMatch = songs.find(
      (s) => s.Title === songParam || s.songGroupKey === targetKey,
    );
    if (titleMatch) return titleMatch;
  }

  return null;
}

/**
 * 從 localStorage 讀取收藏連結清單。
 */
export function loadFavorites(): string[] {
  try {
    const saved = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

/**
 * 將收藏連結清單寫入 localStorage。
 */
export function saveFavorites(links: string[]): void {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(links));
  } catch (err) {
    console.error("お気に入りの保存に失敗しました:", err);
  }
}
