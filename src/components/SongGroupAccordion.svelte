<script lang="ts">
  import type { Messages } from "../lib/i18n";
  import type { Song } from "../lib/songs";
  import SongRow from "./SongRow.svelte";

  interface Props {
    groupKey: string;
    title: string;
    subtitle: string;
    countLabel: string;
    latestDate: string;
    songs: Song[];
    expanded: boolean;
    showQuickPlay?: boolean;
    currentPlayingLink: string;
    isActuallyPlaying: boolean;
    favoriteSet: Set<string>;
    messages: Messages;
    onToggle: (key: string) => void;
    onPlay: (song: Song) => void;
    onToggleFavorite: (song: Song) => void;
    onShare: (song: Song) => void;
  }

  let {
    groupKey,
    title,
    subtitle,
    countLabel,
    latestDate,
    songs,
    expanded,
    showQuickPlay = false,
    currentPlayingLink,
    isActuallyPlaying,
    favoriteSet,
    messages,
    onToggle,
    onPlay,
    onToggleFavorite,
    onShare,
  }: Props = $props();

  const containsActiveSong = $derived(
    songs.some((s) => s.Link === currentPlayingLink),
  );
</script>

<section
  class="bg-white rounded-2xl border shadow-sm overflow-hidden transition-colors {containsActiveSong
    ? 'border-blue-400 ring-2 ring-blue-100'
    : 'border-blue-200'}"
>
  <div class="flex items-center gap-2 px-4 py-3.5">
    <button
      type="button"
      onclick={() => onToggle(groupKey)}
      aria-expanded={expanded}
      aria-label={expanded
        ? messages.collapseGroupAria(title)
        : messages.expandGroupAria(title)}
      class="flex flex-1 items-center justify-between gap-3 min-w-0 text-left cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600"
    >
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2 min-w-0">
          <h2 class="text-base font-black text-slate-900 truncate">
            {title}
          </h2>
          <span
            class="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[11px] font-black flex-shrink-0"
          >
            {countLabel}
          </span>
        </div>
        <div class="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
          {#if subtitle}
            <span class="font-bold text-blue-700 truncate">{subtitle}</span>
          {/if}
          {#if latestDate}
            <span class="font-mono text-[11px] text-slate-400 flex-shrink-0">
              {latestDate}
            </span>
          {/if}
        </div>
      </div>

      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="w-5 h-5 text-blue-600 flex-shrink-0 transition-transform duration-200 {expanded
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

    {#if showQuickPlay && songs[0]}
      <button
        type="button"
        onclick={() => onPlay(songs[0])}
        title={messages.playLatestTitle}
        aria-label={messages.playLatestAria(title)}
        class="p-2 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 transition-colors cursor-pointer flex-shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-4 h-4 fill-current"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M8 5v14l11-7z" />
        </svg>
      </button>
    {/if}
  </div>

  {#if expanded}
    <div class="px-3 pb-3 pt-1 bg-blue-50/40 border-t border-blue-100">
      <ul class="space-y-2">
        {#each songs as song, index (`${song.Date}-${song.Link}-${index}`)}
          <SongRow
            {song}
            indexLabel={String(index + 1).padStart(2, "0")}
            isPlaying={currentPlayingLink === song.Link}
            {isActuallyPlaying}
            isFavorite={favoriteSet.has(song.Link)}
            showDate={true}
            {messages}
            {onPlay}
            {onToggleFavorite}
            {onShare}
          />
        {/each}
      </ul>
    </div>
  {/if}
</section>
