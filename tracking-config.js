/**
 * 陳湋澔高爾夫教學｜Google Ads & GA4 追蹤設定（單一設定檔）
 * ------------------------------------------------------------
 * 請將以下範例 ID 替換為你 Google Ads 與 GA4 帳戶中的真實 ID：
 * 1. ga4MeasurementId: GA4 評估 ID（格式：G-XXXXXXXXXX）
 * 2. adsConversionId: Google Ads 轉換 ID（格式：AW-XXXXXXXXXX）
 * 3. adsLeadConversionLabel: Google Ads 主要轉換動作「lead_submit」的轉換標籤
 * 4. formEndpoint: 選填。若串接 Formspree / Web3Forms / Google Apps Script，
 *    填入 POST 接收網址即可將表單名單同步寄送到信箱或 Google 試算表。
 */
window.WEIHAO_TRACKING_CONFIG = {
  gtmContainerId: "GTM-PCF6NZ6P",
  ga4MeasurementId: "G-MH47N2GP6G",
  adsConversionId: "",        // 例："AW-1234567890"（選填）
  adsLeadConversionLabel: "", // 例："AbCdEfGhIjKlMnOpQr"
  formEndpoint: ""            // 例："https://formspree.io/f/xxxxxxxx"
};

(function initWeihaoTracking() {
  var cfg = window.WEIHAO_TRACKING_CONFIG || {};
  var gtmId = (cfg.gtmContainerId || "").trim();
  var ga4Id = (cfg.ga4MeasurementId || "").trim();
  var adsId = (cfg.adsConversionId || "").trim();
  var primaryTagId = adsId || ga4Id;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () {
    window.dataLayer.push(arguments);
  };

  // 若已設定 GA4 / Ads ID，載入 gtag.js 並進行設定（避免重複載入）
  if (primaryTagId) {
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(primaryTagId);
    document.head.appendChild(script);

    window.gtag("js", new Date());
    if (ga4Id) {
      window.gtag("config", ga4Id, { send_page_view: true });
    }
    if (adsId) {
      window.gtag("config", adsId);
    }
  }

  // 保留 UTM 與 gclid（嚴格遵守簡報 p.132 / p.136：不保存或傳送個資至網址與報表）
  var UTM_KEY = "weihao_golf_utm";
  function captureAttribution() {
    try {
      var params = new URLSearchParams(window.location.search);
      var keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid"];
      var found = {};
      var hasAny = false;
      for (var i = 0; i < keys.length; i++) {
        var val = params.get(keys[i]);
        if (val) {
          found[keys[i]] = val;
          hasAny = true;
        }
      }
      if (hasAny) {
        sessionStorage.setItem(UTM_KEY, JSON.stringify(found));
        return found;
      }
      var stored = sessionStorage.getItem(UTM_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch (e) {
      return {};
    }
  }

  var debugEvents = [];
  function renderDebugPanel() {
    var params = new URLSearchParams(window.location.search);
    if (params.get("debug_tracking") !== "1") return;
    var panel = document.getElementById("weihao-tracking-debug");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "weihao-tracking-debug";
      panel.style.cssText =
        "position:fixed;bottom:16px;left:16px;z-index:9999;max-width:380px;max-height:260px;overflow:auto;" +
        "background:#111827;color:#F9FAFB;border:1px solid rgba(255,255,255,0.2);border-radius:14px;" +
        "padding:12px 14px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;box-shadow:0 12px 30px rgba(0,0,0,0.4);";
      document.body.appendChild(panel);
    }
    var loadedIds = [gtmId, adsId, ga4Id].filter(Boolean);
    var tagStatus = loadedIds.length ? "已載入 (" + loadedIds.join(" / ") + ")" : "待填入 GA4 / Ads ID（本地模擬模式）";
    var rows = debugEvents.map(function (ev, idx) {
      return "<div style='padding:4px 0;border-top:1px solid rgba(255,255,255,0.1);'>" +
        "<span style='color:#34D399;font-weight:700;'>#" + (idx + 1) + " " + ev.name + "</span> " +
        "<span style='color:#9CA3AF;'>" + ev.time + "</span><br/>" +
        "<span style='color:#D1D5DB;'>" + JSON.stringify(ev.payload) + "</span></div>";
    }).join("");
    panel.innerHTML =
      "<div style='font-weight:700;color:#FBBF24;margin-bottom:4px;'>[追蹤驗證偵錯面板 ?debug_tracking=1]</div>" +
      "<div style='color:#9CA3AF;margin-bottom:6px;'>Google 代碼狀態：" + tagStatus + "</div>" +
      (rows || "<div style='color:#9CA3AF;'>尚未觸發任何轉換或互動事件（只開網頁不應觸發 lead_submit）</div>");
  }

  window.weihaoTrack = function (eventName, payload) {
    var attr = captureAttribution();
    var cleanPayload = Object.assign({}, payload || {}, attr);
    // 確保敏感個資不進入分析欄位
    delete cleanPayload.name;
    delete cleanPayload.phone;
    delete cleanPayload.email;
    delete cleanPayload.line_id;

    debugEvents.push({
      name: eventName,
      time: new Date().toLocaleTimeString("zh-TW", { hour12: false }),
      payload: cleanPayload
    });

    if (typeof window.gtag === "function" && primaryTagId) {
      window.gtag("event", eventName, cleanPayload);
    }
    if (gtmId && Array.isArray(window.dataLayer)) {
      window.dataLayer.push(Object.assign({ event: eventName }, cleanPayload));
    }
    renderDebugPanel();
  };

  window.weihaoFireLeadConversion = function (transactionId, extraMeta) {
    var meta = Object.assign({
      event_category: "lead",
      event_label: "taichung_golf_assessment",
      transaction_id: transactionId
    }, extraMeta || {});

    // 1. GA4 主要事件：lead_submit
    window.weihaoTrack("lead_submit", meta);

    // 2. Google Ads 主要轉換動作（含 transaction_id 去重）
    if (adsId && cfg.adsLeadConversionLabel && typeof window.gtag === "function") {
      var sendTo = adsId + "/" + cfg.adsLeadConversionLabel.trim();
      window.gtag("event", "conversion", {
        send_to: sendTo,
        transaction_id: transactionId
      });
      debugEvents.push({
        name: "ads_conversion (" + sendTo + ")",
        time: new Date().toLocaleTimeString("zh-TW", { hour12: false }),
        payload: { transaction_id: transactionId }
      });
      renderDebugPanel();
    }
  };

  captureAttribution();
  document.addEventListener("DOMContentLoaded", renderDebugPanel);
})();
