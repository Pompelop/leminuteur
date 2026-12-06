/* Liaison ordinateur ↔ téléphone, sans serveur propre : de petits messages transitent par un « canal »
   public ntfy.sh, dont le nom est un code aléatoire de 128 bits qui n'est connu que des deux appareils. */
(function (root) {
  "use strict";
  function host() { return String(root.MINUTEUR_NTFY || "https://ntfy.sh").replace(/\/+$/, ""); }

  function newTopic() {
    var a = new Uint8Array(16), s = "";
    (root.crypto || root.msCrypto).getRandomValues(a);
    for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
    return "mnt-" + btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function valid(t) { return /^mnt-[A-Za-z0-9_-]{22}$/.test(String(t || "")); }

  /* Envoi : sendBeacon part même quand la page est en train d'être quittée. */
  function send(topic, obj, onerr) {
    if (!valid(topic)) return;
    var url = host() + "/" + topic, body = JSON.stringify(obj);
    if (!onerr) { try { if (navigator.sendBeacon && navigator.sendBeacon(url, body)) return; } catch (e) {} }
    try {
      fetch(url, { method: "POST", body: body, keepalive: true }).then(function (r) { if (!r.ok && onerr) onerr(r.status); }, function () { if (onerr) onerr(0); });
    } catch (e) { if (onerr) onerr(0); }
  }

  /* Réception : flux SSE, reconnecté automatiquement en cas de coupure. */
  function listen(topic, onmsg, onnet) {
    if (!valid(topic) || !root.EventSource) return { close: function () {} };
    var es = null, stopped = false, lastTime = 0, lastId = "", timer = 0;
    function connect() {
      if (stopped) return;
      var url = host() + "/" + topic + "/sse" + (lastTime ? "?since=" + lastTime : "");
      try { es = new EventSource(url); } catch (e) { timer = setTimeout(connect, 5000); return; }
      es.onopen = function () { if (onnet) onnet(true); };
      es.onmessage = function (ev) {
        try {
          var d = JSON.parse(ev.data);
          if (d.event && d.event !== "message") return;
          if (d.id && d.id === lastId) return;
          lastId = d.id || lastId; if (d.time) lastTime = d.time;
          onmsg(JSON.parse(d.message));
        } catch (e) {}
      };
      es.onerror = function () {
        if (onnet) onnet(false);
        try { es.close(); } catch (e) {}
        if (!stopped) timer = setTimeout(connect, 3000);
      };
    }
    connect();
    return { close: function () { stopped = true; clearTimeout(timer); try { if (es) es.close(); } catch (e) {} } };
  }

  root.MinuteurLink = { newTopic: newTopic, valid: valid, send: send, listen: listen };
})(window);
