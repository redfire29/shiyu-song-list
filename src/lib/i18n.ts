export type Locale = "ja" | "zh-TW";

export const LOCALE_STORAGE_KEY = "shiyu_locale";

export interface Messages {
  // 頁首與語系
  youtubeChannelLabel: string;
  switchLanguageLabel: string;
  switchLanguageButtonText: string;

  // 篩選列
  searchLabel: string;
  searchPlaceholder: string;
  yearLabel: string;
  yearAll: string;
  monthLabel: string;
  monthAll: string;
  dayLabel: string;
  dayAll: string;

  // 檢視模式與群組排序
  viewModeLabel: string;
  viewDate: string;
  viewSong: string;
  viewArtist: string;
  sortModeLabel: string;
  sortCount: string;
  sortRecent: string;
  sortName: string;

  // 操作按鈕
  randomPlay: string;
  randomPlayTitle: string;
  favoritesOnly: string;
  showAll: string;
  membersOnly: string;
  resetFilters: string;
  shareFilters: string;
  shareFiltersTitle: string;
  mobileFiltersToggle: string;
  mobileFiltersExpandAria: string;
  mobileFiltersCollapseAria: string;

  // 統計計數
  formatMatchCount: (filtered: number, total: number, groups: number, viewMode: "date" | "song" | "artist") => string;
  formatSongCountBadge: (count: number) => string;
  formatPerformanceCountBadge: (count: number) => string;
  formatArtistUniqueCount: (uniqueSongs: number, totalPerformances: number) => string;

  // 歌曲列與群組手風琴
  playSongAria: (title: string, artist: string) => string;
  addFavorite: (title: string) => string;
  removeFavorite: (title: string) => string;
  addFavoriteTitle: string;
  removeFavoriteTitle: string;
  shareSongAria: (title: string) => string;
  shareSongTitle: string;
  openOnYoutubeAria: (title: string) => string;
  openOnYoutubeTitle: string;
  expandGroupAria: (label: string) => string;
  collapseGroupAria: (label: string) => string;
  playLatestTitle: string;
  playLatestAria: (title: string) => string;
  unknownArtist: string;
  memberBadge: string;

  // 播放器
  playerRegionAria: string;
  playerDefaultTitle: string;
  playerExpandAria: string;
  playerMinimizeAria: string;
  playerExpandTitle: string;
  playerMinimizeTitle: string;
  playerCloseAria: string;
  playerCloseTitle: string;
  playerWatchOnYoutube: string;
  playerSubscribeChannel: string;

  // 狀態、Toast、頁尾
  loadingAria: string;
  loadErrorText: string;
  retryButton: string;
  emptyResult: string;
  shareCopiedToast: string;
  shareCopyFailedToast: string;
  backToTopAria: string;
  backToTopTitle: string;
  formatFooterTotal: (count: number) => string;
}

export const MESSAGES: Record<Locale, Messages> = {
  ja: {
    youtubeChannelLabel: "YouTube チャンネル",
    switchLanguageLabel: "言語を繁體中文に切り替え",
    switchLanguageButtonText: "繁中",

    searchLabel: "Search / 検索",
    searchPlaceholder: "曲名・アーティスト名...",
    yearLabel: "Year / 年",
    yearAll: "Year",
    monthLabel: "Month / 月",
    monthAll: "Month",
    dayLabel: "Day / 日",
    dayAll: "Day",

    viewModeLabel: "表示切替",
    viewDate: "日付順",
    viewSong: "曲名別",
    viewArtist: "歌手別",
    sortModeLabel: "並び順",
    sortCount: "回数順",
    sortRecent: "最新順",
    sortName: "名前順",

    randomPlay: "ランダム",
    randomPlayTitle: "ランダムで1曲再生",
    favoritesOnly: "お気に入り",
    showAll: "すべて表示",
    membersOnly: "👑 メンバー",
    resetFilters: "リセット",
    shareFilters: "この条件を共有",
    shareFiltersTitle: "現在の検索・絞り込み条件の共有リンクをコピー",
    mobileFiltersToggle: "絞り込み",
    mobileFiltersExpandAria: "絞り込み・表示設定を開く",
    mobileFiltersCollapseAria: "絞り込み・表示設定を閉じる",

    formatMatchCount: (filtered, total, groups, viewMode) => {
      const unit =
        viewMode === "date"
          ? `${groups} 日`
          : viewMode === "song"
            ? `${groups} 曲種`
            : `${groups} 組`;
      return `${filtered} / ${total} 曲（${unit}）`;
    },
    formatSongCountBadge: (count) => `${count} 曲`,
    formatPerformanceCountBadge: (count) => `${count} 回`,
    formatArtistUniqueCount: (uniqueSongs, totalPerformances) =>
      `${uniqueSongs} 曲 / 計 ${totalPerformances} 回`,

    playSongAria: (title, artist) =>
      artist ? `${title}（${artist}）を再生` : `${title} を再生`,
    addFavorite: (title) => `${title} をお気に入りに追加`,
    removeFavorite: (title) => `${title} をお気に入りから削除`,
    addFavoriteTitle: "お気に入りに追加",
    removeFavoriteTitle: "お気に入りから削除",
    shareSongAria: (title) => `${title} の共有リンクをコピー`,
    shareSongTitle: "共有リンクをコピー",
    openOnYoutubeAria: (title) => `${title} をYouTubeで再生`,
    openOnYoutubeTitle: "YouTubeで再生",
    expandGroupAria: (label) => `${label} の一覧を開く`,
    collapseGroupAria: (label) => `${label} の一覧を閉じる`,
    playLatestTitle: "最新の歌唱を再生",
    playLatestAria: (title) => `${title} の最新歌唱を再生`,
    unknownArtist: "アーティスト未設定",
    memberBadge: "Member",

    playerRegionAria: "YouTube プレーヤー",
    playerDefaultTitle: "Now Playing",
    playerExpandAria: "プレーヤーを展開",
    playerMinimizeAria: "プレーヤーを最小化",
    playerExpandTitle: "元に戻す",
    playerMinimizeTitle: "最小化",
    playerCloseAria: "プレーヤーを閉じる",
    playerCloseTitle: "閉じる",
    playerWatchOnYoutube: "YouTube で視聴・応援",
    playerSubscribeChannel: "チャンネル登録",

    loadingAria: "楽曲を読み込み中",
    loadErrorText:
      "楽曲リストの読み込みに失敗しました。通信環境をご確認のうえ再度お試しください。",
    retryButton: "再読み込み",
    emptyResult: "該当する楽曲が見つかりませんでした",
    shareCopiedToast: "共有リンクをコピーしました",
    shareCopyFailedToast: "リンクのコピーに失敗しました",
    backToTopAria: "ページ上部へ戻る",
    backToTopTitle: "トップへ戻る",
    formatFooterTotal: (count) => `Total Catalog / 合計 ${count} 曲`,
  },
  "zh-TW": {
    youtubeChannelLabel: "前往 しゆ。YouTube 頻道",
    switchLanguageLabel: "切換語言為日本語",
    switchLanguageButtonText: "日本語",

    searchLabel: "Search / 搜尋",
    searchPlaceholder: "搜尋歌名・原唱歌手（支援假名・全半形）...",
    yearLabel: "Year / 年",
    yearAll: "年份",
    monthLabel: "Month / 月",
    monthAll: "月份",
    dayLabel: "Day / 日",
    dayAll: "日期",

    viewModeLabel: "檢視模式",
    viewDate: "依日期",
    viewSong: "依曲名",
    viewArtist: "依原唱",
    sortModeLabel: "排序方式",
    sortCount: "依演唱次數",
    sortRecent: "依最新日期",
    sortName: "依名稱",

    randomPlay: "隨機播放",
    randomPlayTitle: "隨機挑選一首歌試聽",
    favoritesOnly: "我的收藏",
    showAll: "顯示全部",
    membersOnly: "👑 會員限定",
    resetFilters: "重設",
    shareFilters: "分享目前篩選",
    shareFiltersTitle: "複製目前搜尋與篩選狀態的分享連結",
    mobileFiltersToggle: "篩選",
    mobileFiltersExpandAria: "展開篩選與檢視設定",
    mobileFiltersCollapseAria: "收合篩選與檢視設定",

    formatMatchCount: (filtered, total, groups, viewMode) => {
      const unit =
        viewMode === "date"
          ? `${groups} 場日期`
          : viewMode === "song"
            ? `${groups} 首曲目`
            : `${groups} 位原唱`;
      return `${filtered} / ${total} 筆（${unit}）`;
    },
    formatSongCountBadge: (count) => `${count} 首`,
    formatPerformanceCountBadge: (count) => `${count} 次`,
    formatArtistUniqueCount: (uniqueSongs, totalPerformances) =>
      `${uniqueSongs} 首 / 共 ${totalPerformances} 次`,

    playSongAria: (title, artist) =>
      artist ? `播放 ${title}（${artist}）` : `播放 ${title}`,
    addFavorite: (title) => `將 ${title} 加入收藏`,
    removeFavorite: (title) => `從收藏移除 ${title}`,
    addFavoriteTitle: "加入收藏",
    removeFavoriteTitle: "取消收藏",
    shareSongAria: (title) => `複製 ${title} 的分享連結`,
    shareSongTitle: "複製分享連結",
    openOnYoutubeAria: (title) => `在 YouTube 播放 ${title}`,
    openOnYoutubeTitle: "在 YouTube 開啟",
    expandGroupAria: (label) => `展開 ${label} 演唱紀錄`,
    collapseGroupAria: (label) => `收合 ${label} 演唱紀錄`,
    playLatestTitle: "播放最新一場版本",
    playLatestAria: (title) => `播放 ${title} 的最新場次版本`,
    unknownArtist: "未標註原唱",
    memberBadge: "會員限定",

    playerRegionAria: "YouTube 試聽播放器",
    playerDefaultTitle: "正在播放",
    playerExpandAria: "展開播放器",
    playerMinimizeAria: "最小化播放器",
    playerExpandTitle: "展開",
    playerMinimizeTitle: "最小化",
    playerCloseAria: "關閉播放器",
    playerCloseTitle: "關閉",
    playerWatchOnYoutube: "在 YouTube 觀看・按讚留言",
    playerSubscribeChannel: "訂閱 しゆ。頻道",

    loadingAria: "正在載入歌單",
    loadErrorText: "歌單載入失敗，請確認網路連線後再試一次。",
    retryButton: "重新載入",
    emptyResult: "找不到符合條件的歌曲",
    shareCopiedToast: "已複製分享連結",
    shareCopyFailedToast: "無法複製連結，請手動複製網址",
    backToTopAria: "回到頁面頂部",
    backToTopTitle: "回到頂部",
    formatFooterTotal: (count) => `Total Catalog / 共計 ${count} 筆演唱紀錄`,
  },
};

export function isValidLocale(value: string | null | undefined): value is Locale {
  return value === "ja" || value === "zh-TW";
}

/**
 * 依序從網址 lang 參數、localStorage 與瀏覽器語系決定初始語言。
 */
export function detectInitialLocale(): Locale {
  if (typeof window === "undefined") return "ja";

  try {
    const paramLang = new URLSearchParams(window.location.search).get("lang");
    if (isValidLocale(paramLang)) {
      return paramLang;
    }
  } catch {
    // 忽略 URL 解析失敗
  }

  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isValidLocale(saved)) {
      return saved;
    }
  } catch {
    // 忽略 storage 存取限制
  }

  const browserLang = navigator.language?.toLowerCase() ?? "";
  if (browserLang.startsWith("zh")) {
    return "zh-TW";
  }

  return "ja";
}

/**
 * 將使用者語系偏好儲存至 localStorage。
 */
export function saveLocale(locale: Locale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // 忽略隱私模式寫入失敗
  }
}
