// ============================================================
//  Locket - Camera Theme / Gold unlock  (Loon / Surge / QX / Shadowrocket)
//  v2  -  Bat khu vuc "Camera Theme" (DIGICAM / POINT & SHOOT / NOIR ...)
//  Tac dung:
//    1) Remote Config : moi gate "subscriber" -> "enabled" (camera_theme, camera_roll, ...)
//    2) RevenueCat    : tra ve subscriber Gold con han (script tu lam, khong can file khac)
//    3) Khong xoa / khong sua danh sach filter nao -> khong pha bo loc cua ban
//  Ghi chu: chi sua response, khong gui du lieu nao ra ngoai.
// ============================================================
(function () {
    var VER = "theme-gold-v2";
    var FORCE_GATES = true;   // bat het gate subscriber
    var FAKE_GOLD   = true;   // gia lap Gold qua RevenueCat
    var NOTIFY      = true;   // thong bao de biet script co chay

    var req = (typeof $request !== "undefined" && $request) ? $request : {};
    var url = String(req.url || "");
    var body = "";
    if (typeof $response !== "undefined" && $response && typeof $response.body === "string") {
        body = $response.body;
    } else if (typeof $response !== "undefined" && $response && $response.body) {
        body = String($response.body);
    }

    function parse(s) {
        if (!s) return null;
        if (typeof s === "object") return s;
        try { return JSON.parse(String(s)); } catch (e) { return null; }
    }
    function str(o) { return JSON.stringify(o); }
    function notify(t) {
        if (!NOTIFY) return;
        try {
            var last = ($persistentStore.read("lk_nt") || 0) * 1;
            var now = Date.now();
            if (now - last < 6 * 3600 * 1000) return;   // 6h mot lan, khong spam
            $persistentStore.write(String(now), "lk_nt");
            $notify("Locket " + VER, t);
        } catch (e) {}
    }

    // ---------- 1. Remote Config ----------
    if (/firebaseremoteconfig/i.test(url)) {
        var j = parse(body);
        if (!j || !j.entries) return $done({});
        var e = j.entries;
        var changed = 0;

        if (FORCE_GATES) {
            var gates = parse(e.feature_gates) || {};
            var gatesOv = parse(e.feature_gates_override) || {};
            var k;
            for (k in gates) {
                if (Object.prototype.hasOwnProperty.call(gates, k) &&
                    (gates[k] === "subscriber" || gates[k] === "disabled")) {
                    gates[k] = "enabled";
                    changed++;
                }
            }
            gates.camera_theme = "enabled";
            gates.camera_filter_sheet = "enabled";
            gates.camera_filters = "enabled";
            gates.camera_viewfinder_controls = "enabled";
            gates.camera_roll = "enabled";
            gates.app_icon_picker = "enabled";
            gates.locket_views = "enabled";
            gates.long_captions = "enabled";
            gates.longer_video = "enabled";
            gates.unlimited_friends = "enabled";
            gates.profile_badge = "enabled";
            gates.remove_ads = "enabled";
            gates.video = "enabled";
            gates.custom_widget_frames = "enabled";

            for (k in gatesOv) {
                if (Object.prototype.hasOwnProperty.call(gatesOv, k) &&
                    (gatesOv[k] === "subscriber" || gatesOv[k] === "disabled")) {
                    gatesOv[k] = "enabled";
                }
            }
            gatesOv.camera_theme = "enabled";
            gatesOv.camera_viewfinder_controls = "enabled";

            e.feature_gates = str(gates);
            e.feature_gates_override = str(gatesOv);
        }

        // cache remote config = 0 de app lay ngay (khong dung ban cu trong may)
        e.camera_filter_fetch_cache_max_age_seconds = "0";
        e.remote_config_cache_max_age_seconds = "0";

        notify("Remote Config OK - gate camera_theme=enabled (" + changed + " gate mo)");
        return $done({ body: str(j) });
    }

    // ---------- 2. RevenueCat : Gold ----------
    if (FAKE_GOLD && /revenuecat\.com/i.test(url)) {
        // paywall / offerings : de nguyen, khong lam hong man hinh Gold
        if (/\/offerings(\/|\?|$)/i.test(url) || /\/product_entitlement_mapping(\/|\?|$)/i.test(url)) {
            return $done({});
        }
        var r = parse(body) || {};
        var FAR = "9999-01-09T10:10:14Z";
        var PAST = "2005-01-09T10:10:14Z";

        function sub(pid) {
            return {
                auto_resume_date: null,
                billing_issues_detected_at: null,
                display_name: pid,
                expires_date: FAR,
                grace_period_expires_date: null,
                is_sandbox: true,
                management_url: "https://apps.apple.com/account/subscriptions",
                original_purchase_date: PAST,
                ownership_type: "PURCHASED",
                period_type: "normal",
                price: { amount: 0, currency: "USD" },
                product_identifier: pid,
                purchase_date: PAST,
                refunded_at: null,
                store: "app_store",
                store_transaction_id: "2000001108724193",
                unsubscribe_detected_at: null
            };
        }
        function ent(pid) {
            return {
                expires_date: FAR,
                grace_period_expires_date: null,
                product_identifier: pid,
                purchase_date: PAST
            };
        }

        var products = ["locket_1600_1y", "locket_gold_yearly", "locket_490_1m"];

        if (Array.isArray(r)) {
            // mot so endpoint tra list
            r = r;
        } else {
            r.subscriber = r.subscriber || {};
            var s = r.subscriber;
            s.subscriptions = s.subscriptions || {};
            s.entitlements = s.entitlements || {};
            s.non_subscriptions = s.non_subscriptions || {};
            s.subscriber_attributes = s.subscriber_attributes || {};
            s.original_app_user_id = s.original_app_user_id || "locket-fake-user";
            s.first_seen = s.first_seen || PAST;
            s.last_seen = s.last_seen || FAR;
            s.management_url = "https://apps.apple.com/account/subscriptions";

            for (var i = 0; i < products.length; i++) {
                s.subscriptions[products[i]] = sub(products[i]);
            }
            s.entitlements["Gold"] = ent("locket_1600_1y");
            s.entitlements["gold"] = ent("locket_1600_1y");
            s.entitlements["pro"] = ent("locket_1600_1y");
            s.entitlements["premium"] = ent("locket_1600_1y");
            r.subscriber = s;
        }

        notify("Gold OK - da gia lap subscriber (Camera Theme mo khoa)");
        return $done({ body: str(r) });
    }

    // ---------- 3. Khac: de nguyen ----------
    return $done({});
})();
