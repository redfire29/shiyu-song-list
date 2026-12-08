<script lang="ts">
  import { onMount, untrack } from "svelte";
  import type { Messages } from "../lib/i18n";
  import { CHANNEL_SUBSCRIBE_URL, type Song } from "../lib/songs";
  import {
    YTPlayerState,
    loadYouTubeIframeAPI,
    type YTPlayer,
  } from "../lib/youtube";

  interface Props {
    videoId: string;
    startTime: number;
    playNonce: number;
    song: Song | null;
    isMinimized: boolean;
    playerHeight?: number;
    messages: Messages;
    onClose: () => void;
    onPlayStateChange?: (playing: boolean) => void;
  }

  let {
    videoId,
    startTime,
    playNonce,
    song,
    isMinimized = $bindable(false),
    playerHeight = $bindable(0),
    messages,
    onClose,
    onPlayStateChange,
  }: Props = $props();

  let asideEl = $state<HTMLElement | undefined>(undefined);
  let playerHostEl = $state<HTMLDivElement | undefined>(undefined);
  let useFallbackIframe = $state(false);

  let player: YTPlayer | null = null;
  let playerReady = false;
  let loadedVideoId = "";
  let lastHandledKey = "";
  let pendingCommand: { videoId: string; startTime: number } | null = null;

  const updateHeight = () => {
    if (asideEl) {
      playerHeight = asideEl.offsetHeight;
    }
  };

  onMount(() => {
    let destroyed = false;

    const resizeObserver = new ResizeObserver(updateHeight);
    if (asideEl) {
      resizeObserver.observe(asideEl);
      updateHeight();
    }

    const initVideoId = untrack(() => videoId);
    const initStartTime = untrack(() => startTime);
    const initNonce = untrack(() => playNonce);
    lastHandledKey = `${initVideoId}-${initStartTime}-${initNonce}`;

    loadYouTubeIframeAPI()
      .then((YT) => {
        if (destroyed || !playerHostEl) return;

        // 建立獨立子節點讓 YT.Player 替換，避免干擾 Svelte 管理的節點
        const mountNode = document.createElement("div");
        mountNode.className = "w-full h-full";
        playerHostEl.innerHTML = "";
        playerHostEl.appendChild(mountNode);

        loadedVideoId = initVideoId;
        onPlayStateChange?.(true);

        player = new YT.Player(mountNode, {
          width: "100%",
          height: "100%",
          videoId: initVideoId,
          playerVars: {
            autoplay: 1,
            start: initStartTime,
            rel: 0,
            playsinline: 1,
          },
          events: {
            onReady: (event) => {
              if (destroyed) return;
              playerReady = true;
              if (pendingCommand) {
                const cmd = pendingCommand;
                pendingCommand = null;
                if (cmd.videoId === loadedVideoId) {
                  event.target.seekTo(cmd.startTime, true);
                  event.target.playVideo();
                } else {
                  loadedVideoId = cmd.videoId;
                  event.target.loadVideoById({
                    videoId: cmd.videoId,
                    startSeconds: cmd.startTime,
                  });
                }
                onPlayStateChange?.(true);
              }
            },
            onStateChange: (event) => {
              if (destroyed) return;
              const state = event.data;
              if (
                state === YTPlayerState.PLAYING ||
                state === YTPlayerState.BUFFERING
              ) {
                onPlayStateChange?.(true);
              } else if (
                state === YTPlayerState.PAUSED ||
                state === YTPlayerState.ENDED
              ) {
                onPlayStateChange?.(false);
              }
            },
            onError: () => {
              if (destroyed) return;
              onPlayStateChange?.(false);
            },
          },
        });
      })
      .catch(() => {
        if (destroyed) return;
        useFallbackIframe = true;
        onPlayStateChange?.(true);
      });

    return () => {
      destroyed = true;
      resizeObserver.disconnect();
      playerHeight = 0;
      onPlayStateChange?.(false);
      if (player) {
        try {
          player.destroy();
        } catch {
          // 忽略銷毀錯誤
        }
        player = null;
      }
    };
  });

  $effect(() => {
    const key = `${videoId}-${startTime}-${playNonce}`;
    if (key === lastHandledKey) return;
    lastHandledKey = key;

    if (useFallbackIframe) {
      onPlayStateChange?.(true);
      return;
    }

    if (!player || !playerReady) {
      pendingCommand = { videoId, startTime };
      return;
    }

    if (videoId === loadedVideoId) {
      player.seekTo(startTime, true);
      player.playVideo();
    } else {
      loadedVideoId = videoId;
      player.loadVideoById({
        videoId,
        startSeconds: startTime,
      });
    }
    onPlayStateChange?.(true);
  });

  const watchHref = $derived(
    song?.Link ||
      `https://www.youtube.com/watch?v=${videoId}${startTime > 0 ? `&t=${startTime}s` : ""}`,
  );
</script>

<aside
  bind:this={asideEl}
  aria-label={messages.playerRegionAria}
  class="fixed z-50 transition-all duration-300 ease-out bg-white/95 backdrop-blur-md shadow-[0_20px_50px_rgba(0,0,0,0.18)] border-2 border-blue-100 overflow-hidden max-sm:left-0 max-sm:right-0 max-sm:bottom-0 max-sm:w-full max-sm:rounded-t-2xl max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 sm:bottom-6 sm:right-6 sm:rounded-2xl sm:w-[480px] {isMinimized
    ? 'sm:w-[320px]'
    : ''}"
>
  <!-- 標題列 -->
  <div class="flex items-center justify-between max-sm:px-3 max-sm:py-2 sm:px-4 sm:py-3 bg-blue-800 text-white">
    <button
      type="button"
      onclick={() => (isMinimized = !isMinimized)}
      aria-expanded={!isMinimized}
      aria-label={isMinimized
        ? messages.playerExpandAria
        : messages.playerMinimizeAria}
      class="flex items-center gap-2 overflow-hidden flex-1 min-w-0 mr-3 text-left cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-white rounded"
    >
      <span
        class="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse flex-shrink-0"
        aria-hidden="true"
      ></span>
      <span class="text-xs font-black tracking-wide truncate">
        {song
          ? song.Artist
            ? `${song.Title} - ${song.Artist}`
            : song.Title
          : messages.playerDefaultTitle}
      </span>
    </button>

    <div class="flex items-center gap-3 flex-shrink-0">
      {#if isMinimized}
        <a
          href={watchHref}
          target="_blank"
          rel="noopener noreferrer"
          title={messages.playerWatchOnYoutube}
          aria-label={messages.playerWatchOnYoutube}
          class="text-blue-200 hover:text-red-300 transition-colors rounded focus-visible:outline-2 focus-visible:outline-white"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="w-4.5 h-4.5"
            fill="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"
            />
          </svg>
        </a>
      {/if}

      <button
        type="button"
        onclick={() => (isMinimized = !isMinimized)}
        class="text-blue-200 hover:text-white transition-colors cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-white"
        title={isMinimized
          ? messages.playerExpandTitle
          : messages.playerMinimizeTitle}
        aria-label={isMinimized
          ? messages.playerExpandAria
          : messages.playerMinimizeAria}
      >
        {#if isMinimized}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="w-4.5 h-4.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2.5"
              d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5v-4m0 4h-4m4 0l-5-5"
            />
          </svg>
        {:else}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="w-4.5 h-4.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2.5"
              d="M18 12H6"
            />
          </svg>
        {/if}
      </button>

      <button
        type="button"
        onclick={onClose}
        class="text-blue-200 hover:text-red-400 transition-colors cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-white"
        title={messages.playerCloseTitle}
        aria-label={messages.playerCloseAria}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-4.5 h-4.5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2.5"
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
    </div>
  </div>

  <!-- 影片容器（最小化時保持掛載並設為零高度，維持背景播放不中斷） -->
  <div
    class="bg-black shadow-inner transition-all duration-200 {isMinimized
      ? 'h-0 overflow-hidden'
      : 'max-sm:h-[150px] max-sm:flex max-sm:items-center max-sm:justify-center sm:aspect-video'}"
  >
    {#if useFallbackIframe}
      {#key `${videoId}-${startTime}-${playNonce}`}
        <iframe
          title={song ? `${song.Title} - YouTube player` : "YouTube player"}
          class="max-sm:w-[267px] max-sm:max-w-full max-sm:h-[150px] sm:w-full sm:h-full border-0"
          src={`https://www.youtube.com/embed/${videoId}?autoplay=1&start=${startTime}&rel=0`}
          referrerpolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
        ></iframe>
      {/key}
    {:else}
      <div
        bind:this={playerHostEl}
        class="max-sm:w-[267px] max-sm:max-w-full max-sm:h-[150px] sm:w-full sm:h-full"
      ></div>
    {/if}
  </div>

  <!-- 導流行動列：鼓勵前往原影片按讚留言與訂閱頻道 -->
  {#if !isMinimized}
    <div
      class="flex items-center gap-2 max-sm:gap-1.5 px-3 py-2.5 max-sm:px-2.5 max-sm:py-1.5 bg-blue-50/90 border-t border-blue-100"
    >
      <a
        href={watchHref}
        target="_blank"
        rel="noopener noreferrer"
        class="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 max-sm:px-2.5 max-sm:py-1.5 rounded-lg bg-white hover:bg-blue-50 text-blue-800 border border-blue-200 hover:border-blue-400 text-xs max-sm:text-[11px] font-black transition-all shadow-xs active:scale-95 focus-visible:outline-2 focus-visible:outline-blue-600"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-4 h-4 text-red-600 flex-shrink-0"
          fill="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"
          />
        </svg>
        <span class="truncate">{messages.playerWatchOnYoutube}</span>
      </a>

      <a
        href={CHANNEL_SUBSCRIBE_URL}
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 max-sm:px-2.5 max-sm:py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs max-sm:text-[11px] font-black transition-all shadow-sm active:scale-95 flex-shrink-0 focus-visible:outline-2 focus-visible:outline-red-600"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="w-3.5 h-3.5 flex-shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2.5"
          aria-hidden="true"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
        <span>{messages.playerSubscribeChannel}</span>
      </a>
    </div>
  {/if}
</aside>
