<script lang="ts">
  import type { Messages } from "../lib/i18n";
  import type { GroupSortMode, ViewMode } from "../lib/songs";

  interface Props {
    searchQuery: string;
    selectedYear: string;
    selectedMonth: string;
    selectedDay: string;
    showOnlyFavorites: boolean;
    showOnlyMembers: boolean;
    viewMode: ViewMode;
    sortMode: GroupSortMode;
    availableYears: string[];
    availableMonths: string[];
    availableDays: string[];
    isMemberUnlocked: boolean;
    filteredCount: number;
    totalCount: number;
    groupCount: number;
    hasActiveFilters: boolean;
    headerEl?: HTMLElement;
    messages: Messages;
    onRandomPlay: () => void;
    onClearFilters: () => void;
    onShareFilters: () => void;
  }

  let {
    searchQuery = $bindable(""),
    selectedYear = $bindable(""),
    selectedMonth = $bindable(""),
    selectedDay = $bindable(""),
    showOnlyFavorites = $bindable(false),
    showOnlyMembers = $bindable(false),
    viewMode = $bindable<ViewMode>("date"),
    sortMode = $bindable<GroupSortMode>("count"),
    availableYears,
    availableMonths,
    availableDays,
    isMemberUnlocked,
    filteredCount,
    totalCount,
    groupCount,
    hasActiveFilters,
    headerEl = $bindable(),
    messages,
    onRandomPlay,
    onClearFilters,
    onShareFilters,
  }: Props = $props();

  let mobileFiltersOpen = $state(false);

  const activeFilterCount = $derived(
    (selectedYear ? 1 : 0) +
      (selectedMonth ? 1 : 0) +
      (selectedDay ? 1 : 0) +
      (showOnlyFavorites ? 1 : 0) +
      (showOnlyMembers ? 1 : 0) +
      (viewMode !== "date" ? 1 : 0),
  );

  const handleYearChange = () => {
    selectedMonth = "";
    selectedDay = "";
  };

  const handleMonthChange = () => {
    selectedDay = "";
  };

  const handleRandomClick = () => {
    mobileFiltersOpen = false;
    onRandomPlay();
  };

  const handleClearClick = () => {
    mobileFiltersOpen = false;
    onClearFilters();
  };

  const viewOptions = $derived<Array<{ value: ViewMode; label: string }>>([
    { value: "date", label: messages.viewDate },
    { value: "song", label: messages.viewSong },
    { value: "artist", label: messages.viewArtist },
  ]);

  const sortOptions = $derived<Array<{ value: GroupSortMode; label: string }>>([
    { value: "count", label: messages.sortCount },
    { value: "recent", label: messages.sortRecent },
    { value: "name", label: messages.sortName },
  ]);
</script>

<div
  bind:this={headerEl}
  class="sticky top-0 z-20 max-md:py-2 md:pt-3 md:pb-3 -mx-4 px-4 bg-white/85 backdrop-blur-md border-b border-blue-100 shadow-md transition-all duration-300"
>
  <div class="max-w-2xl mx-auto md:space-y-2.5">
    <!-- 頂部搜尋列（手機預設收合為單行：搜尋框 + 篩選展開鈕） -->
    <div class="flex max-md:items-center md:flex-wrap gap-2 md:gap-3 md:items-end">
      <div class="flex-1 min-w-0 md:min-w-[180px]">
        <label
          for="search"
          class="sr-only md:not-sr-only md:block text-[11px] font-black text-blue-800 uppercase mb-1 ml-1 tracking-widest"
          >{messages.searchLabel}</label
        >
        <input
          id="search"
          bind:value={searchQuery}
          type="search"
          placeholder={messages.searchPlaceholder}
          class="w-full rounded-lg border-2 border-blue-100 max-md:py-1.5 max-md:px-2.5 md:p-2 text-sm focus:border-blue-600 outline-none bg-white/70 text-slate-900 placeholder:text-blue-400 transition-all font-medium"
        />
      </div>

      <!-- 手機版進階篩選展開切換按鈕 -->
      <button
        type="button"
        onclick={() => (mobileFiltersOpen = !mobileFiltersOpen)}
        aria-expanded={mobileFiltersOpen}
        aria-controls="mobile-filter-panel"
        aria-label={mobileFiltersOpen
          ? messages.mobileFiltersCollapseAria
          : messages.mobileFiltersExpandAria}
        class="md:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 text-xs font-black transition-all flex-shrink-0 cursor-pointer {mobileFiltersOpen ||
        activeFilterCount > 0
          ? 'border-blue-500 bg-blue-50 text-blue-800'
          : 'border-blue-100 bg-white/70 text-blue-800 hover:border-blue-400'}"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-3.5 h-3.5 flex-shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2.2"
          aria-hidden="true"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
          />
        </svg>
        <span>{messages.mobileFiltersToggle}</span>
        {#if activeFilterCount > 0}
          <span
            class="inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-blue-700 text-white text-[10px] font-black"
          >
            {activeFilterCount}
          </span>
        {/if}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-3.5 h-3.5 transition-transform duration-200 {mobileFiltersOpen
            ? 'rotate-180'
            : ''}"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2.5"
          aria-hidden="true"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      <!-- 桌面版：年月日與操作按鈕與搜尋並排於第一區塊 -->
      <div class="hidden md:flex flex-1 w-auto gap-2">
        <div class="flex-1 sm:w-24 relative">
          <label
            for="year-filter-desktop"
            class="block text-[11px] font-black text-blue-800 uppercase mb-1 ml-1 tracking-widest"
            >{messages.yearLabel}</label
          >
          <div class="relative">
            <select
              id="year-filter-desktop"
              bind:value={selectedYear}
              onchange={handleYearChange}
              class="w-full rounded-lg border-2 border-blue-100 p-2 pr-8 text-sm outline-none focus:border-blue-600 bg-white/60 text-slate-900 font-bold cursor-pointer appearance-none transition-colors"
            >
              <option value="">{messages.yearAll}</option>
              {#each availableYears as year}
                <option value={year}>{year}</option>
              {/each}
            </select>
            <div
              class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2.5 text-blue-600"
              aria-hidden="true"
            >
              <svg class="h-4 w-4 fill-current" viewBox="0 0 20 20"
                ><path
                  d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                /></svg
              >
            </div>
          </div>
        </div>

        <div class="flex-1 sm:w-20 relative">
          <label
            for="month-filter-desktop"
            class="block text-[11px] font-black text-blue-800 uppercase mb-1 ml-1 tracking-widest"
            >{messages.monthLabel}</label
          >
          <div class="relative">
            <select
              id="month-filter-desktop"
              bind:value={selectedMonth}
              onchange={handleMonthChange}
              class="w-full rounded-lg border-2 border-blue-100 p-2 pr-8 text-sm outline-none focus:border-blue-600 bg-white/60 text-slate-900 font-bold cursor-pointer appearance-none transition-colors"
            >
              <option value="">{messages.monthAll}</option>
              {#each availableMonths as month}
                <option value={month}>{month}</option>
              {/each}
            </select>
            <div
              class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2.5 text-blue-600"
              aria-hidden="true"
            >
              <svg class="h-4 w-4 fill-current" viewBox="0 0 20 20"
                ><path
                  d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                /></svg
              >
            </div>
          </div>
        </div>

        <div class="flex-1 sm:w-20 relative">
          <label
            for="day-filter-desktop"
            class="block text-[11px] font-black text-blue-800 uppercase mb-1 ml-1 tracking-widest"
            >{messages.dayLabel}</label
          >
          <div class="relative">
            <select
              id="day-filter-desktop"
              bind:value={selectedDay}
              class="w-full rounded-lg border-2 border-blue-100 p-2 pr-8 text-sm outline-none focus:border-blue-600 bg-white/60 text-slate-900 font-bold cursor-pointer appearance-none transition-colors"
            >
              <option value="">{messages.dayAll}</option>
              {#each availableDays as day}
                <option value={day}>{day}</option>
              {/each}
            </select>
            <div
              class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2.5 text-blue-600"
              aria-hidden="true"
            >
              <svg class="h-4 w-4 fill-current" viewBox="0 0 20 20"
                ><path
                  d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                /></svg
              >
            </div>
          </div>
        </div>
      </div>

      <div class="hidden md:flex flex-wrap items-center gap-2">
        <button
          type="button"
          onclick={onRandomPlay}
          class="px-4 py-2.5 bg-white/60 border-2 border-blue-100 hover:border-blue-400 hover:bg-blue-50/40 text-blue-800 text-xs font-black rounded-lg transition-all active:scale-95 flex items-center justify-center gap-1.5 uppercase tracking-wider cursor-pointer"
          title={messages.randomPlayTitle}
          aria-label={messages.randomPlayTitle}
        >
          {messages.randomPlay}
        </button>

        <button
          type="button"
          onclick={() => (showOnlyFavorites = !showOnlyFavorites)}
          aria-pressed={showOnlyFavorites}
          class="px-4 py-2.5 border-2 transition-all active:scale-95 flex items-center justify-center gap-1.5 text-xs font-black rounded-lg cursor-pointer {showOnlyFavorites
            ? 'border-red-200 bg-red-50/80 text-red-600 hover:bg-red-100/50'
            : 'border-blue-100 bg-white/60 text-blue-800 hover:bg-blue-50/40 hover:border-blue-400'}"
        >
          <span>{showOnlyFavorites ? messages.showAll : messages.favoritesOnly}</span>
        </button>

        {#if isMemberUnlocked}
          <button
            type="button"
            onclick={() => (showOnlyMembers = !showOnlyMembers)}
            aria-pressed={showOnlyMembers}
            class="px-4 py-2.5 border-2 transition-all active:scale-95 flex items-center justify-center gap-1.5 text-xs font-black rounded-lg cursor-pointer {showOnlyMembers
              ? 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100'
              : 'border-blue-100 bg-white/60 text-blue-800 hover:bg-blue-50/40 hover:border-blue-400'}"
          >
            <span>{showOnlyMembers ? messages.showAll : messages.membersOnly}</span>
          </button>
        {/if}

        <button
          type="button"
          onclick={onClearFilters}
          class="px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-black rounded-lg transition-all shadow-md active:scale-95 uppercase tracking-wider cursor-pointer"
        >
          {messages.resetFilters}
        </button>
      </div>
    </div>

    <!-- 手機版展開面板 + 檢視模式切換與即時符合計數 -->
    <div
      id="mobile-filter-panel"
      class="{mobileFiltersOpen ? 'block mt-2.5 space-y-2.5' : 'hidden'} md:block"
    >
      <!-- 手機版日期與操作按鈕 -->
      <div class="md:hidden space-y-2.5">
        <div class="flex w-full gap-2">
          <div class="flex-1 relative">
            <label
              for="year-filter-mobile"
              class="block text-[10px] font-black text-blue-800 uppercase mb-0.5 ml-1 tracking-widest"
              >{messages.yearLabel}</label
            >
            <div class="relative">
              <select
                id="year-filter-mobile"
                bind:value={selectedYear}
                onchange={handleYearChange}
                class="w-full rounded-lg border-2 border-blue-100 py-1.5 px-2 pr-7 text-xs outline-none focus:border-blue-600 bg-white/70 text-slate-900 font-bold cursor-pointer appearance-none"
              >
                <option value="">{messages.yearAll}</option>
                {#each availableYears as year}
                  <option value={year}>{year}</option>
                {/each}
              </select>
              <div
                class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 text-blue-600"
                aria-hidden="true"
              >
                <svg class="h-3.5 w-3.5 fill-current" viewBox="0 0 20 20"
                  ><path
                    d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                  /></svg
                >
              </div>
            </div>
          </div>

          <div class="flex-1 relative">
            <label
              for="month-filter-mobile"
              class="block text-[10px] font-black text-blue-800 uppercase mb-0.5 ml-1 tracking-widest"
              >{messages.monthLabel}</label
            >
            <div class="relative">
              <select
                id="month-filter-mobile"
                bind:value={selectedMonth}
                onchange={handleMonthChange}
                class="w-full rounded-lg border-2 border-blue-100 py-1.5 px-2 pr-7 text-xs outline-none focus:border-blue-600 bg-white/70 text-slate-900 font-bold cursor-pointer appearance-none"
              >
                <option value="">{messages.monthAll}</option>
                {#each availableMonths as month}
                  <option value={month}>{month}</option>
                {/each}
              </select>
              <div
                class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 text-blue-600"
                aria-hidden="true"
              >
                <svg class="h-3.5 w-3.5 fill-current" viewBox="0 0 20 20"
                  ><path
                    d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                  /></svg
                >
              </div>
            </div>
          </div>

          <div class="flex-1 relative">
            <label
              for="day-filter-mobile"
              class="block text-[10px] font-black text-blue-800 uppercase mb-0.5 ml-1 tracking-widest"
              >{messages.dayLabel}</label
            >
            <div class="relative">
              <select
                id="day-filter-mobile"
                bind:value={selectedDay}
                class="w-full rounded-lg border-2 border-blue-100 py-1.5 px-2 pr-7 text-xs outline-none focus:border-blue-600 bg-white/70 text-slate-900 font-bold cursor-pointer appearance-none"
              >
                <option value="">{messages.dayAll}</option>
                {#each availableDays as day}
                  <option value={day}>{day}</option>
                {/each}
              </select>
              <div
                class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 text-blue-600"
                aria-hidden="true"
              >
                <svg class="h-3.5 w-3.5 fill-current" viewBox="0 0 20 20"
                  ><path
                    d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                  /></svg
                >
              </div>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onclick={handleRandomClick}
            class="flex-1 px-3 py-2 bg-white/70 border-2 border-blue-100 hover:border-blue-400 text-blue-800 text-xs font-black rounded-lg transition-all active:scale-95 flex items-center justify-center cursor-pointer"
            title={messages.randomPlayTitle}
            aria-label={messages.randomPlayTitle}
          >
            {messages.randomPlay}
          </button>

          <button
            type="button"
            onclick={() => (showOnlyFavorites = !showOnlyFavorites)}
            aria-pressed={showOnlyFavorites}
            class="flex-1 px-3 py-2 border-2 transition-all active:scale-95 flex items-center justify-center text-xs font-black rounded-lg cursor-pointer {showOnlyFavorites
              ? 'border-red-200 bg-red-50/80 text-red-600'
              : 'border-blue-100 bg-white/70 text-blue-800'}"
          >
            <span>{showOnlyFavorites ? messages.showAll : messages.favoritesOnly}</span>
          </button>

          {#if isMemberUnlocked}
            <button
              type="button"
              onclick={() => (showOnlyMembers = !showOnlyMembers)}
              aria-pressed={showOnlyMembers}
              class="flex-1 px-3 py-2 border-2 transition-all active:scale-95 flex items-center justify-center text-xs font-black rounded-lg cursor-pointer {showOnlyMembers
                ? 'border-amber-300 bg-amber-50 text-amber-700'
                : 'border-blue-100 bg-white/70 text-blue-800'}"
            >
              <span>{showOnlyMembers ? messages.showAll : messages.membersOnly}</span>
            </button>
          {/if}

          <button
            type="button"
            onclick={handleClearClick}
            class="flex-1 px-3 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-black rounded-lg transition-all shadow-sm active:scale-95 cursor-pointer"
          >
            {messages.resetFilters}
          </button>
        </div>
      </div>

      <!-- 檢視模式切換、排序與即時符合計數 -->
      <div
        class="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-blue-100/80"
      >
        <div class="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label={messages.viewModeLabel}
            class="inline-flex rounded-lg bg-blue-50/90 p-0.5 border border-blue-100"
          >
            {#each viewOptions as option}
              <button
                type="button"
                onclick={() => (viewMode = option.value)}
                aria-pressed={viewMode === option.value}
                class="px-2.5 py-1 text-xs font-black rounded-md transition-all cursor-pointer {viewMode ===
                option.value
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-blue-800 hover:bg-white/70'}"
              >
                {option.label}
              </button>
            {/each}
          </div>

          {#if viewMode !== "date"}
            <div
              role="group"
              aria-label={messages.sortModeLabel}
              class="inline-flex rounded-lg bg-slate-100/90 p-0.5 border border-slate-200"
            >
              {#each sortOptions as option}
                <button
                  type="button"
                  onclick={() => (sortMode = option.value)}
                  aria-pressed={sortMode === option.value}
                  class="px-2 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer {sortMode ===
                  option.value
                    ? 'bg-white text-blue-800 shadow-xs'
                    : 'text-slate-600 hover:text-blue-700'}"
                >
                  {option.label}
                </button>
              {/each}
            </div>
          {/if}
        </div>

        <div class="flex items-center gap-2 ml-auto text-xs">
          <span class="font-bold text-blue-800/80">
            {messages.formatMatchCount(
              filteredCount,
              totalCount,
              groupCount,
              viewMode,
            )}
          </span>

          {#if hasActiveFilters}
            <button
              type="button"
              onclick={onShareFilters}
              title={messages.shareFiltersTitle}
              class="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-black transition-colors cursor-pointer"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="w-3.5 h-3.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2.2"
                aria-hidden="true"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
                />
              </svg>
              <span>{messages.shareFilters}</span>
            </button>
          {/if}
        </div>
      </div>
    </div>
  </div>
</div>
