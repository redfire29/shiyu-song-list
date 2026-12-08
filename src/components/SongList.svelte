<script lang="ts">
  import { onMount, tick } from "svelte";
  import FilterBar from "./FilterBar.svelte";
  import FloatingPlayer from "./FloatingPlayer.svelte";
  import SongGroupAccordion from "./SongGroupAccordion.svelte";
  import SongRow from "./SongRow.svelte";
  import {
    MESSAGES,
    detectInitialLocale,
    saveLocale,
    type Locale,
  } from "../lib/i18n";
  import {
    CHANNEL_URL,
    buildShareUrl,
    fetchAllSongs,
    findSongByShareParams,
    groupSongsByArtist,
    groupSongsByDate,
    groupSongsByTitle,
    loadCachedPublicSongs,
    loadFavorites,
    matchesSearchTokens,
    saveCachedPublicSongs,
    saveFavorites,
    tokenizeSearchQuery,
    type GroupSortMode,
    type Song,
    type ViewMode,
  } from "../lib/songs";

  const BATCH_SIZE = 20;

  let locale = $state<Locale>("ja");
  const messages = $derived(MESSAGES[locale]);

  let songs = $state<Song[]>([]);
  let pending = $state(true);
  let loadError = $state<string | null>(null);

  let searchQuery = $state("");
  let debouncedSearchQuery = $state("");
  let selectedYear = $state("");
  let selectedMonth = $state("");
  let selectedDay = $state("");
  let showOnlyFavorites = $state(false);
  let showOnlyMembers = $state(false);
  let viewMode = $state<ViewMode>("date");
  let sortMode = $state<GroupSortMode>("count");

  let favoriteSongs = $state<string[]>([]);
  let isMemberUnlocked = $state(false);

  let selectedVideoId = $state("");
  let selectedStartTime = $state(0);
  let playNonce = $state(0);
  let isPlayerVisible = $state(false);
  let isMinimized = $state(false);
  let isActuallyPlaying = $state(false);
  let currentPlayingLink = $state("");
  let currentPlayingSong = $state<Song | null>(null);
  let playerHeight = $state(0);

  let headerHeight = $state(110);
  let headerEl = $state<HTMLElement | undefined>(undefined);
  let sentinelEl = $state<HTMLElement | undefined>(undefined);

  let visibleGroupLimit = $state(BATCH_SIZE);
  let expandedGroups = $state<Set<string>>(new Set());
  let showBackToTop = $state(false);
  let isNarrowViewport = $state(false);
  let toastMessage = $state<string | null>(null);
  let urlSyncReady = $state(false);
  let shareHandled = $state(false);
  let initialShareParams = $state<URLSearchParams | null>(null);

  let toastTimer: number | undefined;

  const favoriteSet = $derived(new Set(favoriteSongs));

  const showToast = (msg: string) => {
    toastMessage = msg;
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastMessage = null;
    }, 2600);
  };

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // 繼續嘗試退回方法
    }

    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  };

  const updateHeaderHeight = () => {
    if (headerEl) {
      headerHeight = headerEl.offsetHeight;
    }
  };

  // 搜尋輸入防抖 120ms，降低大量鍵入時的計算頻率
  $effect(() => {
    const raw = searchQuery;
    if (!raw.trim()) {
      debouncedSearchQuery = "";
      return;
    }
    const timer = window.setTimeout(() => {
      debouncedSearchQuery = raw;
    }, 120);
    return () => window.clearTimeout(timer);
  });

  // 同步 <html lang="...">
  $effect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = locale;
    }
  });

  $effect(() => {
    if (!pending) {
      tick().then(updateHeaderHeight);
    }
  });

  // 篩選條件或檢視切換時，重置分批顯示上限
  $effect(() => {
    void debouncedSearchQuery;
    void selectedYear;
    void selectedMonth;
    void selectedDay;
    void showOnlyFavorites;
    void showOnlyMembers;
    void viewMode;
    void sortMode;
    visibleGroupLimit = BATCH_SIZE;
  });

  // 同步篩選條件、當前播放單曲與語系至瀏覽器網址（保留既有 pwd 參數）
  $effect(() => {
    if (!urlSyncReady || typeof window === "undefined") return;

    const currentUrl = new URL(window.location.href);
    const existingPwd = currentUrl.searchParams.get("pwd");
    const params = new URLSearchParams();

    if (existingPwd) params.set("pwd", existingPwd);
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (selectedYear) params.set("y", selectedYear);
    if (selectedMonth) params.set("m", selectedMonth);
    if (selectedDay) params.set("d", selectedDay);
    if (viewMode !== "date") params.set("view", viewMode);
    if (viewMode !== "date" && sortMode !== "count")
      params.set("sort", sortMode);
    if (showOnlyFavorites) params.set("fav", "1");

    if (!shareHandled && initialShareParams) {
      const initV = initialShareParams.get("v");
      const initT = initialShareParams.get("t");
      const initSong = initialShareParams.get("song");
      if (initV) {
        params.set("v", initV);
        if (initT !== null) params.set("t", initT);
      } else if (initSong) {
        params.set("song", initSong);
      }
    } else if (
      isPlayerVisible &&
      currentPlayingSong &&
      !currentPlayingSong.isMemberOnly
    ) {
      if (currentPlayingSong.videoId) {
        params.set("v", currentPlayingSong.videoId);
        params.set("t", String(currentPlayingSong.startTime));
      } else if (currentPlayingSong.Title) {
        params.set("song", currentPlayingSong.Title);
      }
    }

    params.set("lang", locale);

    const search = params.toString();
    const nextUrl = `${currentUrl.pathname}${search ? `?${search}` : ""}`;
    window.history.replaceState(null, "", nextUrl);
  });

  const applyShareDeepLinkIfNeeded = async (
    loadedSongs: Song[],
    isFinalLoad: boolean,
  ) => {
    if (shareHandled || typeof window === "undefined") {
      return;
    }
    if (!initialShareParams) {
      if (isFinalLoad) shareHandled = true;
      return;
    }
    if (loadedSongs.length === 0) {
      if (isFinalLoad) {
        shareHandled = true;
        initialShareParams = null;
      }
      return;
    }

    const matched = findSongByShareParams(loadedSongs, initialShareParams);
    if (!matched) {
      if (isFinalLoad) {
        shareHandled = true;
        initialShareParams = null;
      }
      return;
    }

    shareHandled = true;
    initialShareParams = null;
    playVideo(matched);
    await revealSongAndScroll(matched);
  };

  const loadData = async () => {
    const cached = loadCachedPublicSongs();
    if (cached && cached.length > 0 && songs.length === 0) {
      songs = cached;
      pending = false;
      await applyShareDeepLinkIfNeeded(cached, false);
    } else if (songs.length === 0) {
      pending = true;
    }
    loadError = null;

    try {
      const pwd =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search).get("pwd")
          : null;

      const result = await fetchAllSongs(pwd);
      songs = result.songs;
      isMemberUnlocked = result.isMemberUnlocked;
      saveCachedPublicSongs(result.publicSongs);
      await applyShareDeepLinkIfNeeded(result.songs, true);
    } catch (err) {
      console.error("データの取得に失敗しました:", err);
      if (songs.length === 0) {
        loadError = messages.loadErrorText;
      }
    } finally {
      pending = false;
    }
  };

  onMount(() => {
    locale = detectInitialLocale();
    favoriteSongs = loadFavorites();

    // 從 URL 還原既有篩選參數與待定位的分享連結參數
    const params = new URLSearchParams(window.location.search);
    if (params.has("v") || params.has("song")) {
      const shareOnly = new URLSearchParams();
      const vParam = params.get("v");
      const tParam = params.get("t");
      const songParam = params.get("song");
      if (vParam) shareOnly.set("v", vParam);
      if (tParam !== null) shareOnly.set("t", tParam);
      if (songParam) shareOnly.set("song", songParam);
      initialShareParams = shareOnly;
    } else {
      shareHandled = true;
    }
    const q = params.get("q");
    if (q) {
      searchQuery = q;
      debouncedSearchQuery = q;
    }
    selectedYear = params.get("y") ?? "";
    selectedMonth = params.get("m") ?? "";
    selectedDay = params.get("d") ?? "";
    showOnlyFavorites = params.get("fav") === "1";

    const vParam = params.get("view");
    if (vParam === "date" || vParam === "song" || vParam === "artist") {
      viewMode = vParam;
    }
    const sParam = params.get("sort");
    if (sParam === "count" || sParam === "recent" || sParam === "name") {
      sortMode = sParam;
    }

    urlSyncReady = true;
    loadData();

    const handleScroll = () => {
      showBackToTop = window.scrollY > 400;
    };
    const handleResize = () => {
      updateHeaderHeight();
      isNarrowViewport = window.innerWidth < 640;
    };

    handleScroll();
    handleResize();

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);

    const resizeObserver = new ResizeObserver(updateHeaderHeight);
    if (headerEl) resizeObserver.observe(headerEl);

    const timer1 = window.setTimeout(updateHeaderHeight, 100);
    const timer2 = window.setTimeout(updateHeaderHeight, 300);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      resizeObserver.disconnect();
      window.clearTimeout(timer1);
      window.clearTimeout(timer2);
      if (toastTimer) window.clearTimeout(toastTimer);
    };
  });

  // 底部哨兵監聽：支援捲動分批載入
  $effect(() => {
    if (!sentinelEl) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          visibleGroupLimit += BATCH_SIZE;
        }
      },
      { rootMargin: "320px 0px" },
    );
    observer.observe(sentinelEl);
    return () => observer.disconnect();
  });

  const availableYears = $derived.by(() => {
    if (!songs.length) return [] as string[];
    const years = new Set<string>();
    for (const s of songs) {
      if (s.dateParts) years.add(s.dateParts.year);
    }
    return [...years].sort((a, b) => Number(b) - Number(a));
  });

  const availableMonths = $derived.by(() => {
    const months = new Set<string>();
    for (const s of songs) {
      const d = s.dateParts;
      if (!d) continue;
      if (selectedYear && d.year !== selectedYear) continue;
      months.add(d.month);
    }
    return [...months].sort((a, b) => Number(a) - Number(b));
  });

  const availableDays = $derived.by(() => {
    const days = new Set<string>();
    for (const s of songs) {
      const d = s.dateParts;
      if (!d) continue;
      if (selectedYear && d.year !== selectedYear) continue;
      if (selectedMonth && d.month !== selectedMonth) continue;
      days.add(d.day);
    }
    return [...days].sort((a, b) => Number(a) - Number(b));
  });

  const searchTokens = $derived(tokenizeSearchQuery(debouncedSearchQuery));

  const filteredSongs = $derived.by(() => {
    let result = songs;

    if (showOnlyFavorites) {
      result = result.filter((s) => favoriteSet.has(s.Link));
    }

    if (showOnlyMembers) {
      result = result.filter((s) => s.isMemberOnly);
    }

    if (searchTokens.length > 0) {
      result = result.filter((s) => matchesSearchTokens(s, searchTokens));
    }

    if (selectedYear) {
      result = result.filter((s) => s.dateParts?.year === selectedYear);
    }

    if (selectedMonth) {
      result = result.filter((s) => s.dateParts?.month === selectedMonth);
    }

    if (selectedDay) {
      result = result.filter((s) => s.dateParts?.day === selectedDay);
    }

    return [...result].sort((a, b) => b.timestamp - a.timestamp);
  });

  const dateGroups = $derived(
    viewMode === "date" ? groupSongsByDate(filteredSongs) : [],
  );

  const songGroups = $derived(
    viewMode === "song" ? groupSongsByTitle(filteredSongs, sortMode) : [],
  );

  const artistGroups = $derived(
    viewMode === "artist"
      ? groupSongsByArtist(filteredSongs, sortMode, messages.unknownArtist)
      : [],
  );

  const totalGroupCount = $derived(
    viewMode === "date"
      ? dateGroups.length
      : viewMode === "song"
        ? songGroups.length
        : artistGroups.length,
  );

  const visibleDateGroups = $derived(dateGroups.slice(0, visibleGroupLimit));
  const visibleSongGroups = $derived(songGroups.slice(0, visibleGroupLimit));
  const visibleArtistGroups = $derived(
    artistGroups.slice(0, visibleGroupLimit),
  );
  const hasMoreGroups = $derived(totalGroupCount > visibleGroupLimit);

  const hasActiveFilters = $derived(
    Boolean(
      searchQuery.trim() ||
        selectedYear ||
        selectedMonth ||
        selectedDay ||
        showOnlyFavorites ||
        showOnlyMembers ||
        viewMode !== "date",
    ),
  );

  const toggleLocale = () => {
    const next: Locale = locale === "ja" ? "zh-TW" : "ja";
    locale = next;
    saveLocale(next);
  };

  const toggleGroupExpand = (key: string) => {
    const next = new Set(expandedGroups);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    expandedGroups = next;
  };

  const toggleFavorite = (song: Song) => {
    const link = song.Link;
    if (favoriteSet.has(link)) {
      favoriteSongs = favoriteSongs.filter((l) => l !== link);
    } else {
      favoriteSongs = [...favoriteSongs, link];
    }
    saveFavorites(favoriteSongs);
  };

  const playVideo = (song: Song) => {
    const link = song.Link;

    // 會員限定影片無法使用 iframe 嵌入，直接開啟新分頁
    if (song.isMemberOnly) {
      isPlayerVisible = false;
      isActuallyPlaying = false;
      selectedVideoId = "";
      currentPlayingLink = link;
      currentPlayingSong = song;
      if (link) {
        window.open(link, "_blank", "noopener,noreferrer");
      }
      return;
    }

    const id = song.videoId;
    const time = song.startTime;
    currentPlayingLink = link;
    currentPlayingSong = song;

    if (id) {
      selectedVideoId = id;
      selectedStartTime = time;
      playNonce += 1;
      isPlayerVisible = true;
      isMinimized = false;
    } else if (link) {
      window.open(link, "_blank", "noopener,noreferrer");
    }
  };

  const closePlayer = () => {
    isPlayerVisible = false;
    isActuallyPlaying = false;
    selectedVideoId = "";
    currentPlayingLink = "";
    currentPlayingSong = null;
  };

  const revealSongAndScroll = async (targetSong: Song) => {
    if (viewMode === "date") {
      const idx = dateGroups.findIndex((g) => g.date === targetSong.Date);
      if (idx >= visibleGroupLimit) {
        visibleGroupLimit = idx + 1;
      }
    } else if (viewMode === "song") {
      const idx = songGroups.findIndex((g) =>
        g.songs.some((s) => s.Link === targetSong.Link),
      );
      if (idx !== -1) {
        if (idx >= visibleGroupLimit) visibleGroupLimit = idx + 1;
        const next = new Set(expandedGroups);
        next.add(songGroups[idx].key);
        expandedGroups = next;
      }
    } else {
      const idx = artistGroups.findIndex((g) =>
        g.songs.some((s) => s.Link === targetSong.Link),
      );
      if (idx !== -1) {
        if (idx >= visibleGroupLimit) visibleGroupLimit = idx + 1;
        const next = new Set(expandedGroups);
        next.add(artistGroups[idx].key);
        expandedGroups = next;
      }
    }

    await tick();
    const escapedLink =
      typeof CSS !== "undefined" && CSS.escape
        ? CSS.escape(targetSong.Link)
        : targetSong.Link.replace(/"/g, '\\"');
    const targetEl =
      document.querySelector(`[data-song-link="${escapedLink}"]`) ??
      document.querySelector(".playing-active-card");
    if (targetEl) {
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      targetEl.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "center",
      });
    }
  };

  const playRandomSong = async () => {
    if (filteredSongs.length === 0) return;
    const randomIndex = Math.floor(Math.random() * filteredSongs.length);
    const randomSong = filteredSongs[randomIndex];
    playVideo(randomSong);
    await revealSongAndScroll(randomSong);
  };

  const shareSingleSong = async (song: Song) => {
    if (typeof window === "undefined") return;
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    const url = buildShareUrl({ baseUrl, song, locale });
    const ok = await copyTextToClipboard(url);
    showToast(ok ? messages.shareCopiedToast : messages.shareCopyFailedToast);
  };

  const shareCurrentFilters = async () => {
    if (typeof window === "undefined") return;
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    const url = buildShareUrl({
      baseUrl,
      searchQuery,
      selectedYear,
      selectedMonth,
      selectedDay,
      viewMode,
      sortMode,
      showOnlyFavorites,
      locale,
    });
    const ok = await copyTextToClipboard(url);
    showToast(ok ? messages.shareCopiedToast : messages.shareCopyFailedToast);
  };

  const clearFilters = () => {
    searchQuery = "";
    debouncedSearchQuery = "";
    selectedYear = "";
    selectedMonth = "";
    selectedDay = "";
    showOnlyFavorites = false;
    showOnlyMembers = false;
  };

  const scrollToTop = () => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  const footerExtraPadding = $derived(
    isPlayerVisible && playerHeight > 0 ? playerHeight + 24 : 40,
  );

  const backToTopBottom = $derived(
    isPlayerVisible && playerHeight > 0
      ? isNarrowViewport
        ? playerHeight + 12
        : playerHeight + 36
      : 24,
  );
</script>

<div
  class="min-h-screen bg-blue-50/80 text-slate-900 py-6 px-4 sm:px-6 font-sans"
>
  <div class="max-w-2xl mx-auto">
    <!-- 網站頁首 -->
    <header class="relative text-center mb-6 pt-1">
      <button
        type="button"
        onclick={toggleLocale}
        aria-label={messages.switchLanguageLabel}
        title={messages.switchLanguageLabel}
        class="absolute top-0 right-0 px-2.5 py-1 rounded-full bg-white/80 hover:bg-white text-blue-800 border border-blue-200 hover:border-blue-400 text-[11px] font-black shadow-xs transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
      >
        {messages.switchLanguageButtonText}
      </button>

      <h1 class="text-4xl font-black text-blue-800 tracking-tighter">
        しゆ。Song List
      </h1>
      <a
        href={CHANNEL_URL}
        target="_blank"
        rel="noopener noreferrer"
        class="inline-block text-blue-800 hover:text-red-600 transition-colors my-2 rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600"
        aria-label={messages.youtubeChannelLabel}
        title={messages.youtubeChannelLabel}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-10 h-10"
          fill="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"
          />
        </svg>
      </a>
    </header>

    <!-- 固定搜尋・篩選列 -->
    <FilterBar
      bind:searchQuery
      bind:selectedYear
      bind:selectedMonth
      bind:selectedDay
      bind:showOnlyFavorites
      bind:showOnlyMembers
      bind:viewMode
      bind:sortMode
      bind:headerEl
      {availableYears}
      {availableMonths}
      {availableDays}
      {isMemberUnlocked}
      filteredCount={filteredSongs.length}
      totalCount={songs.length}
      groupCount={totalGroupCount}
      {hasActiveFilters}
      {messages}
      onRandomPlay={playRandomSong}
      onClearFilters={clearFilters}
      onShareFilters={shareCurrentFilters}
    />

    <!-- 主要內容 -->
    <main class="mt-8">
      {#if pending}
        <!-- 載入中骨架畫面 -->
        <div
          class="space-y-3"
          aria-busy="true"
          aria-label={messages.loadingAria}
        >
          {#each Array(6) as _}
            <div
              class="flex items-center bg-white/60 border border-blue-50/50 px-4 py-4 rounded-xl shadow-sm animate-pulse"
            >
              <div class="w-8 h-4 bg-slate-200 rounded"></div>
              <div class="flex-1 ml-2 space-y-2">
                <div class="w-2/3 h-5 bg-slate-200 rounded"></div>
                <div class="w-1/4 h-3 bg-slate-200 rounded"></div>
              </div>
              <div class="flex gap-2 ml-4">
                <div class="w-7 h-7 bg-slate-200 rounded-full"></div>
                <div class="w-7 h-7 bg-slate-200 rounded-full"></div>
              </div>
            </div>
          {/each}
        </div>
      {:else if loadError}
        <!-- 載入失敗畫面 -->
        <div
          role="alert"
          class="text-center py-16 px-6 bg-white rounded-2xl border-2 border-red-200 shadow-sm mt-4 space-y-4"
        >
          <p class="text-red-700 text-sm font-bold">{loadError}</p>
          <button
            type="button"
            onclick={loadData}
            class="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-black rounded-lg transition-all shadow-md active:scale-95 uppercase tracking-widest cursor-pointer"
          >
            {messages.retryButton}
          </button>
        </div>
      {:else if filteredSongs.length === 0}
        <!-- 無符合曲目 -->
        <div
          class="text-center py-20 text-blue-800 text-sm font-black bg-white rounded-2xl border-4 border-dashed border-blue-200 mt-4"
        >
          {messages.emptyResult}
        </div>
      {:else if viewMode === "date"}
        <!-- 依日期分組清單 -->
        <div class="space-y-6">
          {#each visibleDateGroups as group (group.date)}
            <section aria-label={group.date}>
              <div
                class="sticky z-10 bg-blue-50/95 max-sm:py-2 sm:py-3 border-b-2 border-blue-100 mb-3"
                style="top: {headerHeight}px;"
              >
                <div class="flex items-center gap-3">
                  <h2
                    class="bg-blue-800 text-white px-3 py-1 rounded text-xs font-black tracking-widest shadow-md"
                  >
                    {group.date}
                  </h2>
                  <span
                    class="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[11px] font-black"
                  >
                    {messages.formatSongCountBadge(group.songs.length)}
                  </span>
                  <div
                    class="flex-1 h-[2px] bg-blue-200"
                    aria-hidden="true"
                  ></div>
                </div>
              </div>

              <ul class="space-y-3">
                {#each group.songs as song, index (`${song.Date}-${song.Link}-${index}`)}
                  <SongRow
                    {song}
                    indexLabel={String(index + 1).padStart(2, "0")}
                    isPlaying={currentPlayingLink === song.Link}
                    {isActuallyPlaying}
                    isFavorite={favoriteSet.has(song.Link)}
                    {messages}
                    onPlay={playVideo}
                    onToggleFavorite={toggleFavorite}
                    onShare={shareSingleSong}
                  />
                {/each}
              </ul>
            </section>
          {/each}
        </div>
      {:else if viewMode === "song"}
        <!-- 依曲名彙整 -->
        <div class="space-y-3">
          {#each visibleSongGroups as group (group.key)}
            <SongGroupAccordion
              groupKey={group.key}
              title={group.title}
              subtitle={group.artist || messages.unknownArtist}
              countLabel={messages.formatPerformanceCountBadge(group.count)}
              latestDate={group.latestDate}
              songs={group.songs}
              expanded={expandedGroups.has(group.key)}
              showQuickPlay={true}
              {currentPlayingLink}
              {isActuallyPlaying}
              {favoriteSet}
              {messages}
              onToggle={toggleGroupExpand}
              onPlay={playVideo}
              onToggleFavorite={toggleFavorite}
              onShare={shareSingleSong}
            />
          {/each}
        </div>
      {:else}
        <!-- 依原唱彙整 -->
        <div class="space-y-3">
          {#each visibleArtistGroups as group (group.key)}
            <SongGroupAccordion
              groupKey={group.key}
              title={group.artist}
              subtitle={messages.formatArtistUniqueCount(
                group.uniqueSongsCount,
                group.count,
              )}
              countLabel={messages.formatPerformanceCountBadge(group.count)}
              latestDate={group.latestDate}
              songs={group.songs}
              expanded={expandedGroups.has(group.key)}
              showQuickPlay={false}
              {currentPlayingLink}
              {isActuallyPlaying}
              {favoriteSet}
              {messages}
              onToggle={toggleGroupExpand}
              onPlay={playVideo}
              onToggleFavorite={toggleFavorite}
              onShare={shareSingleSong}
            />
          {/each}
        </div>
      {/if}

      {#if hasMoreGroups}
        <div bind:this={sentinelEl} class="h-8" aria-hidden="true"></div>
      {/if}
    </main>

    <!-- 頁尾（依播放器高度保留足夠空間避免手機版遮擋） -->
    <footer
      class="mt-14 border-t-4 border-blue-200 pt-8 text-center transition-all"
      style="padding-bottom: {footerExtraPadding}px;"
    >
      <span
        class="text-blue-800 text-xs font-black tracking-[0.18em] uppercase bg-blue-100 px-4 py-2 rounded-full"
      >
        {messages.formatFooterTotal(filteredSongs.length)}
      </span>
    </footer>
  </div>
</div>

<!-- 回到頂部浮動按鈕 -->
{#if showBackToTop}
  <button
    type="button"
    onclick={scrollToTop}
    aria-label={messages.backToTopAria}
    title={messages.backToTopTitle}
    style="bottom: {backToTopBottom}px;"
    class="fixed right-3 sm:right-6 z-40 p-2.5 sm:p-3 rounded-full bg-blue-700/90 hover:bg-blue-800 text-white shadow-lg border-2 border-white/80 transition-all active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
  >
    <svg
      xmlns="http://www.w3.org/2000/svg"
      class="w-5 h-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      stroke-width="2.5"
      aria-hidden="true"
    >
      <path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7" />
    </svg>
  </button>
{/if}

<!-- 複製分享連結 Toast -->
{#if toastMessage}
  <div
    role="status"
    aria-live="polite"
    class="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900/90 text-white text-xs font-bold shadow-lg backdrop-blur-sm pointer-events-none"
  >
    {toastMessage}
  </div>
{/if}

<!-- YouTube 浮動試聽播放器 -->
{#if isPlayerVisible && selectedVideoId}
  <FloatingPlayer
    videoId={selectedVideoId}
    startTime={selectedStartTime}
    {playNonce}
    song={currentPlayingSong}
    bind:isMinimized
    bind:playerHeight
    {messages}
    onClose={closePlayer}
    onPlayStateChange={(playing) => (isActuallyPlaying = playing)}
  />
{/if}
