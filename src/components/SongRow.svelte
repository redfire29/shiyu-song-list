<script lang="ts">
  import type { Messages } from "../lib/i18n";
  import type { Song } from "../lib/songs";

  interface Props {
    song: Song;
    indexLabel: string;
    isPlaying: boolean;
    isActuallyPlaying?: boolean;
    isFavorite: boolean;
    showDate?: boolean;
    messages: Messages;
    onPlay: (song: Song) => void;
    onToggleFavorite: (song: Song) => void;
    onShare?: (song: Song) => void;
  }

  let {
    song,
    indexLabel,
    isPlaying,
    isActuallyPlaying = false,
    isFavorite,
    showDate = false,
    messages,
    onPlay,
    onToggleFavorite,
    onShare,
  }: Props = $props();
</script>

<li
  data-song-link={song.Link}
  class="group flex items-center pr-2.5 transition-all duration-300 rounded-xl shadow-sm {isPlaying
    ? 'playing-active-card bg-blue-50/70 border-2 border-blue-500 shadow-md'
    : 'bg-white border border-blue-200 hover:border-blue-400 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.995]'}"
>
  <button
    type="button"
    onclick={() => onPlay(song)}
    aria-label={messages.playSongAria(song.Title, song.Artist)}
    class="flex flex-1 items-center min-w-0 px-4 py-3.5 text-left cursor-pointer rounded-l-xl focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600"
  >
    <!-- 序號或播放中音頻條 -->
    <div
      class="text-xs font-mono text-slate-400 w-8 font-bold flex items-center justify-start flex-shrink-0"
      aria-hidden="true"
    >
      {#if isPlaying}
        <div class="flex items-end gap-[2px] h-[18px] w-4 pr-1">
          <div
            class="w-[3px] bg-blue-600 rounded-full {isActuallyPlaying
              ? 'eq-bar-1'
              : 'h-2'}"
          ></div>
          <div
            class="w-[3px] bg-blue-600 rounded-full {isActuallyPlaying
              ? 'eq-bar-2'
              : 'h-3.5'}"
          ></div>
          <div
            class="w-[3px] bg-blue-600 rounded-full {isActuallyPlaying
              ? 'eq-bar-3'
              : 'h-2.5'}"
          ></div>
        </div>
      {:else}
        {indexLabel}
      {/if}
    </div>

    <div class="flex-1 min-w-0 ml-2">
      <div class="flex flex-col">
        <div class="flex items-center gap-2">
          <h3
            class="text-base font-black truncate transition-colors {isPlaying
              ? 'text-blue-800'
              : 'text-slate-900 group-hover:text-blue-600'}"
          >
            {song.Title}
          </h3>
          {#if song.isMemberOnly}
            <span
              class="px-1.5 py-0.5 bg-amber-100 text-amber-700 border border-amber-300 text-[10px] font-black rounded shadow-sm flex-shrink-0 tracking-wider uppercase"
              >{messages.memberBadge}</span
            >
          {/if}
        </div>
        <div class="flex items-center gap-2 mt-0.5 min-w-0">
          {#if showDate && song.Date}
            <span
              class="text-[11px] font-mono font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded flex-shrink-0"
              >{song.Date}</span
            >
          {/if}
          {#if song.Artist}
            <span
              class="text-xs font-bold text-blue-700 truncate tracking-tight"
              >{song.Artist}</span
            >
          {/if}
        </div>
      </div>
    </div>
  </button>

  <!-- 操作按鈕群：收藏、複製分享連結（僅公開曲目）、YouTube 外部連結 -->
  <div class="flex items-center gap-0.5 sm:gap-1 ml-1 flex-shrink-0">
    <button
      type="button"
      onclick={() => onToggleFavorite(song)}
      aria-pressed={isFavorite}
      aria-label={isFavorite
        ? messages.removeFavorite(song.Title)
        : messages.addFavorite(song.Title)}
      title={isFavorite
        ? messages.removeFavoriteTitle
        : messages.addFavoriteTitle}
      class="p-2 transition-all hover:scale-110 cursor-pointer text-slate-400 hover:text-red-500 rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600"
    >
      {#if isFavorite}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-5 h-5 sm:w-6 sm:h-6 text-red-500 fill-current"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
          />
        </svg>
      {:else}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-5 h-5 sm:w-6 sm:h-6 fill-none stroke-current"
          stroke-width="2"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
          />
        </svg>
      {/if}
    </button>

    {#if !song.isMemberOnly && onShare}
      <button
        type="button"
        onclick={() => onShare(song)}
        aria-label={messages.shareSongAria(song.Title)}
        title={messages.shareSongTitle}
        class="p-2 text-slate-400 hover:text-blue-600 transition-all hover:scale-110 cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
          />
        </svg>
      </button>
    {/if}

    <a
      href={song.Link}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={messages.openOnYoutubeAria(song.Title)}
      title={messages.openOnYoutubeTitle}
      class="p-2 text-blue-500 hover:text-red-600 transition-all hover:scale-110 rounded-lg focus-visible:outline-2 focus-visible:outline-blue-600"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="w-5 h-5 sm:w-6 sm:h-6"
        fill="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"
        />
      </svg>
    </a>
  </div>
</li>

<style>
  @keyframes equalize-1 {
    0%,
    100% {
      height: 4px;
    }
    50% {
      height: 16px;
    }
  }
  @keyframes equalize-2 {
    0%,
    100% {
      height: 16px;
    }
    50% {
      height: 6px;
    }
  }
  @keyframes equalize-3 {
    0%,
    100% {
      height: 8px;
    }
    50% {
      height: 18px;
    }
  }

  .eq-bar-1 {
    animation: equalize-1 0.8s ease-in-out infinite;
  }
  .eq-bar-2 {
    animation: equalize-2 0.8s ease-in-out infinite 0.15s;
  }
  .eq-bar-3 {
    animation: equalize-3 0.8s ease-in-out infinite 0.3s;
  }

  @media (prefers-reduced-motion: reduce) {
    .eq-bar-1,
    .eq-bar-2,
    .eq-bar-3 {
      animation: none;
      height: 12px;
    }
  }
</style>
