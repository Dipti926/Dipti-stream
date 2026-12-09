const BASE_URL = "https://example.com"; // Replace with your website URL
const DEFAULT_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36",
    "Referer": BASE_URL + "/"
};

async function fetchWithTimeout(url, options, timeoutMs) {
    timeoutMs = timeoutMs || 8000;
    var timer;
    var timeoutPromise = new Promise(function (_, reject) {
        timer = setTimeout(function () {
            reject(new Error("Timeout"));
        }, timeoutMs);
    });
    try {
        var res = await Promise.race([fetch(url, options), timeoutPromise]);
        clearTimeout(timer);
        return res;
    } catch (err) {
        clearTimeout(timer);
        throw err;
    }
}

async function getStreams(tmdbId, mediaType, season, episode, extraArgs) {
    try {
        var callArgs = (typeof globalThis !== "undefined" && globalThis.__CALL_ARGS__) || {};
        extraArgs = Object.assign({}, callArgs, extraArgs || {});

        var isMovie = mediaType === "movie";
        var title = extraArgs.title || extraArgs.name || "";
        var year = extraArgs.year || (extraArgs.releaseDate ? extraArgs.releaseDate.substring(0, 4) : "");

        if (!title) return [];

        var searchUrl = BASE_URL + "/?s=" + encodeURIComponent(title);
        var res = await fetchWithTimeout(searchUrl, { headers: DEFAULT_HEADERS }, 8000);
        if (!res.ok) return [];

        var html = await res.text();
        var streams = [];

        var matches = html.match(/https?:\/\/[^"'\s<>]+?\.(?:mp4|m3u8)(?:\?[^"'\s<>]*)?/gi) || [];

        for (var i = 0; i < matches.length; i++) {
            var streamUrl = matches[i];
            var isHls = streamUrl.indexOf(".m3u8") !== -1;
            var quality = streamUrl.indexOf("1080") !== -1 ? "1080p" : (streamUrl.indexOf("720") !== -1 ? "720p" : "Auto");

            streams.push({
                name: "My Custom Site • (" + quality + ")",
                title: isMovie
                    ? title + " (" + year + ") - My Custom Site [" + quality + "]"
                    : title + " S" + String(season).padStart(2, "0") + "E" + String(episode).padStart(2, "0") + " [" + quality + "]",
                url: streamUrl,
                quality: quality,
                type: isHls ? "m3u8" : "mp4",
                provider: "myplugin",
                language: "en",
                headers: DEFAULT_HEADERS,
                subtitles: []
            });
        }

        return streams;
    } catch (e) {
        return [];
    }
}
