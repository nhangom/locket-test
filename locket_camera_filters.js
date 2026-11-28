// ============================================================
// Locket - BAT LAI BO LOC CAMERA GOC CUA LOCKET (khong phai khung)
// Hook: firebaseremoteconfig.googleapis.com (+ realtime)
// Dung cho: Loon / Quantumult X / Surge / Shadowrocket
//
// Script nay KHONG chen them filter gia, KHONG thay danh sach filter
// cua Locket bang danh sach PNG. No chi:
//   1. Bat feature gate camera_filter_sheet (hang filter trong khung ngam)
//   2. Xoa cac config filter do script khac bom vao (id frame_/ai_/pb_/cf_...)
//      de app quay ve dung bo loc camera GOC cua no
//   3. Set cache = 0 de app fetch lai ngay, khong dung ban cu trong may
//
// => Sau khi cai: hang filter trong khung ngam hien lai bo loc that
//    (VHS / Noir / Point & Shoot / Digicam ... chay bang LUT co san
//    trong app, khong can server, khong can AI).
// ============================================================

var VER = "locket-cam-native-v1";
var RESET_INJECTED_CATALOG = true; // false = khong dong vao config da bom

(function () {
    var req = (typeof $request !== "undefined" && $request) ? $request : {};
    var headers = req.headers || {};
    var url = String(req.url || "");
    var bundleId = String(headers["x-ios-bundle-identifier"] || headers["X-Ios-Bundle-Identifier"] || "").trim();
    var ua = String(headers["User-Agent"] || headers["user-agent"] || "");

    var isLocket =
        bundleId === "com.locket.Locket" ||
        /locket/i.test(ua) ||
        /locket-4252a|642240142577|641029076083/.test(url);

    if (!isLocket) return $done({});

    var obj;
    try {
        obj = JSON.parse((typeof $response !== "undefined" && $response && $response.body) || "{}");
    } catch (e) {
        obj = {};
    }
    if (!obj || typeof obj !== "object") obj = {};
    if (!obj.entries || typeof obj.entries !== "object") obj.entries = {};
    obj.state = "UPDATE";
    if (obj.templateVersion === undefined) obj.templateVersion = "1";

    var entries = obj.entries;

    function parseObj(v) {
        if (!v) return {};
        if (typeof v === "object") return Object.assign({}, v);
        try {
            var p = JSON.parse(String(v));
            return (p && typeof p === "object") ? p : {};
        } catch (e) {
            return {};
        }
    }

    /* ---------- 1. bat gate camera_filter_sheet, giu nguyen cac gate khac ---------- */
    var gates = parseObj(entries["feature_gates"]);
    var gatesOverride = parseObj(entries["feature_gates_override"]);
    Object.keys(gates).forEach(function (k) {
        if (gates[k] === "subscriber") gates[k] = "enabled"; // mo khoa Gold-gated
    });
    Object.keys(gatesOverride).forEach(function (k) {
        if (gatesOverride[k] === "subscriber" || gatesOverride[k] === "disabled") gatesOverride[k] = "enabled";
    });
    gates["camera_filter_sheet"] = "enabled";
    gates["camera_theme"] = "enabled";
    gatesOverride["cameraFilterSheet"] = "enabled";
    gatesOverride["cameraViewfinderControls"] = "enabled";
    entries["feature_gates"] = JSON.stringify(gates);
    entries["feature_gates_override"] = JSON.stringify(gatesOverride);

    /* ---------- 2. go catalog do script khac bom vao ---------- */
    if (RESET_INJECTED_CATALOG) {
        var INJECTED_RE = /"(frame_|ai_|pb_|cf_|vn_|tr_|drv_|lux_|mt_|stk_)/;
        ["camera_filter_config", "celebrity_camera_filter_config", "shop_filter_config"].forEach(function (key) {
            if (!(key in entries)) return;
            var raw = entries[key];
            if (INJECTED_RE.test(String(raw))) {
                delete entries[key]; // tra ve mac dinh cua Locket = bo loc goc
            }
        });
    }

    /* ---------- 3. tat cache remote config cua filter ---------- */
    entries["camera_filter_fetch_cache_max_age_seconds"] = "0";
    entries["camera_filter_sheet_enabled"] = "true";

    var body = JSON.stringify(obj);
    return $done({
        body: body,
        headers: { "Content-Type": "application/json; charset=utf-8" }
    });
})();
