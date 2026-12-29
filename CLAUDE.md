# Rules for every run in this repo
- Instagram reel captions for @kawaaii_mall (Ali, 28 December 2026; wins over "5-8 hashtags" in a scheduled task or skill):
  - First line = the comment-reply hook, as strong as always. The reel, its script and its hook do not change because of this.
  - Within the next 3 lines, one natural Hinglish sentence with ONE search phrase that is true for the reel: mall game, cute game, hindi comedy reels, or today's topic (nail salon, hospital ...). Not a list of keywords.
  - At most 5 hashtags, never more (Instagram announced a limit of 5 in December 2025): #kawaiimall, #hindireels, #cutegame, and 1-2 about today's topic. Change the topic tags every day.
  - @mentions, the follow + comment rule and the AI label stay. No vidIQ and no extra Composio calls for this. Say in the summary which phrase was used.
- This file is a note for the people and jobs that work here. It is not a game update: never announce it in a reel or story.

## PUBLISH WITH COMPOSIO, NOT VIDIQ (Ali, 28 December 2026; replaces the vidIQ steps b and c under "STEP 3 - Host and publish" of the scheduled reel task)
The MP4 is already public on our own site, so no vidIQ upload is needed. Instagram has no "schedule" here: prepare it early, then publish at 4:00 PM IST yourself (wait in the foreground, never end the turn before).
1. ALWAYS name account `instagram_pical-alular`. First INSTAGRAM_GET_USER_INFO with ig_user_id "me": username must be `kawaaii_mall`. The default Instagram account is now gizmo__cart: a call without an account would post on the wrong page.
2. List the newest reels (INSTAGRAM_GET_IG_USER_MEDIA, limit 5). If today's reel is already there, stop: never post twice.
3. About 15:45 IST, once https://kawaiimallcity.com/reels/<YYYY-MM-DD>.mp4 loads: INSTAGRAM_POST_IG_USER_MEDIA with ig_user_id "29856704183964995", media_type REELS, video_url = that address, caption (Hinglish, no URLs, rules below), share_to_feed true, is_ai_generated true (always). Check INSTAGRAM_GET_POST_STATUS about once a minute until FINISHED. On ERROR make a new container once.
4. At 16:00 IST: INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH with ig_user_id, creation_id, max_wait_seconds 120.
5. After an error or unclear answer list the reels again first. Only if today's reel is NOT there: try once more, then use the old vidIQ step of the task ONCE as the backup. If Instagram reports a block, spam or action limit: stop, use no backup, tell Ali.
6. Read back with INSTAGRAM_GET_IG_MEDIA (permalink, caption, is_ai_generated). Tell Ali: posted with Composio or with the vidIQ backup, the link, AI label on or not.

## REEL COVER (Ali, 29 December 2026: a designed cover on every reel, set automatically)
- Make a real cover for the daily reel yourself, besides the ChatGPT cover prompt (keep sending that): 1080x1920 JPG under 900 KB, the best game still of the hook store (sign readable), one big Hinglish hook title of at most 5 words, at most one small badge. Same rules as the prompt: nothing about coins or the race, no other text.
- The profile grid cuts it to 3:4: all text and the store sign inside x 60-1020, y 240-1680. Crop y 240-1680 and LOOK at it, also about 180 px wide. Fix it if anything is cut or unreadable.
- Commit it with the MP4 as reels/<YYYY-MM-DD>-cover.jpg (same clean-up as the MP4s) and confirm https://kawaiimallcity.com/reels/<YYYY-MM-DD>-cover.jpg loads (200, image/jpeg).
- In INSTAGRAM_POST_IG_USER_MEDIA add cover_url = that address. If the container gives ERROR, make the one new container WITHOUT cover_url. A cover problem never delays the 4 PM post. Never delete or repost a reel for its cover.
- Tell Ali whether the cover was used.
