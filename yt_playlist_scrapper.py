# -*- coding: utf-8 -*-
import yt_dlp
import re
import pandas as pd
import sys
from datetime import datetime, timezone, timedelta


def time_to_seconds(time_str: str) -> int:
    parts = list(map(int, time_str.split(":")))
    if len(parts) == 2:
        return parts[0] * 60 + parts[1]
    elif len(parts) == 3:
        return parts[0] * 3600 + parts[1] * 60 + parts[2]
    return 0


def get_taiwan_date(info: dict) -> tuple[str, str]:
    # 回傳 Google Sheets 一致的 YYYY/MM/DD 與檔名用的 YYYYMMDD
    tw_tz = timezone(timedelta(hours=8))
    ts = info.get("release_timestamp") or info.get("timestamp")

    if ts:
        dt_tw = datetime.fromtimestamp(ts, tz=tw_tz)
        print(f"   [時間偵測] 台灣(TW): {dt_tw.strftime('%Y/%m/%d %H:%M')}")
        return dt_tw.strftime("%Y/%m/%d"), dt_tw.strftime("%Y%m%d")

    raw_date = info.get("upload_date", "00000000")
    if len(raw_date) == 8:
        return f"{raw_date[:4]}/{raw_date[4:6]}/{raw_date[6:]}", raw_date
    return raw_date, raw_date


def parse_title_and_artist(raw_title: str) -> tuple[str, str]:
    """
    從時間軸標題自動清理前綴序號並拆出「曲名」與「原唱」。
    若找不到明確分隔符號，Artist 留空（不再誤填頻道名稱）。
    """
    text = (raw_title or "").strip()
    if not text:
        return "", ""

    # 僅移除明確的序號標記（如 "01. "、"1) "、"1） "），保留如 "１・２・３" 或 "366日"
    text = re.sub(r"^\d{1,3}[\.\)）]\s*", "", text).strip()

    # 優先順序：帶空白或全形斜線 -> 緊鄰斜線 -> 帶空白破折號
    separators = [
        " ／ ",
        " / ",
        "／",
        "/",
        " - ",
        " － ",
        " — ",
        " ― ",
    ]
    for sep in separators:
        if sep in text:
            parts = text.split(sep, 1)
            title = parts[0].strip()
            artist = parts[1].strip()
            if title:
                return title, artist

    return text, ""


def scrape_youtube_playlist(url: str) -> bool:
    # 自動清理終端機貼上時產生的反斜線轉義字元 (如 watch\?v\= -> watch?v=)
    url = (
        url.replace(r"\?", "?")
        .replace(r"\=", "=")
        .replace(r"\&", "&")
        .replace("\\", "")
        .strip()
    )

    ydl_opts = {
        "getcomments": True,
        "skip_download": True,
        "extract_flat": False,
        "max_comments": 100,
        "quiet": True,
        "extractor_args": {
            "youtube": {
                "player_client": ["android", "ios", "mweb"]
            }
        },
    }

    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        try:
            info = ydl.extract_info(url, download=False)
            video_id = info.get("id")
            formatted_date, file_date = get_taiwan_date(info)
            results = []

            # 優先讀取章節
            chapters = info.get("chapters")
            if chapters:
                for chap in chapters:
                    title, artist = parse_title_and_artist(chap.get("title", ""))
                    if not title:
                        continue
                    results.append(
                        {
                            "Date": formatted_date,
                            "Title": title,
                            "Artist": artist,
                            "Link": f"https://www.youtube.com/watch?v={video_id}&t={int(chap.get('start_time', 0))}s",
                        }
                    )

            # 若無章節則掃描說明欄與留言
            if not results:
                regex = r"(\d{1,2}:\d{2}(?::\d{2})?)\s+(.*)"
                desc = info.get("description", "")
                comments = "\n".join(
                    [c.get("text", "") for c in info.get("comments", [])]
                )
                matches = re.findall(regex, desc + "\n" + comments)
                for time_str, raw_title in matches:
                    title, artist = parse_title_and_artist(raw_title)
                    if not title:
                        continue
                    results.append(
                        {
                            "Date": formatted_date,
                            "Title": title,
                            "Artist": artist,
                            "Link": f"https://www.youtube.com/watch?v={video_id}&t={time_to_seconds(time_str)}s",
                        }
                    )

            if results:
                df = pd.DataFrame(results).drop_duplicates(subset=["Title", "Link"])
                clean_name = re.sub(r'[\\/*?:"<>|]', "", info.get("title", ""))[:15]
                filename = f"[{file_date}]_{clean_name}_{video_id}.csv"
                df.to_csv(filename, index=False, encoding="utf-8-sig")
                print(f"--- 檔案已存: {filename} ---")
                return True
            else:
                print("⚠️ 提示: 在該影片的官方章節、說明欄與前 100 則留言中未找到任何時間軸。")
                print("   若該影片無人標記時間軸，請改用 Whisper 工具聽音轉錄：")
                print(f'   -> python yt_whisper_transcriber.py "{url}"')
                return False
        except Exception as e:
            print(f"   -> 錯誤: {e}")
    return False


if __name__ == "__main__":
    # 接收參數或手動輸入
    target = sys.argv[1] if len(sys.argv) > 1 else input("網址: ")
    if target.strip():
        scrape_youtube_playlist(target.strip())
