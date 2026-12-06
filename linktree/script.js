/* =========================================================
   TáBarato — /linktree
   Cada botão leva ao SEU grupo (href de cada <a data-group>) e força a
   abertura do app do WhatsApp mesmo no navegador embutido do Instagram,
   TikTok e Facebook.
   - Android embutido: link intent:// com package=com.whatsapp.
   - iOS embutido: tenta o esquema whatsapp://chat?code=<convite>; se a
     página continuar na tela após ~1,6 s, cai no link https normal.
   - Fora de navegador embutido: link normal (o sistema já abre o app).
   ========================================================= */

function detectEnv() {
  const ua = navigator.userAgent || "";
  return {
    inApp: /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|TikTok|BytedanceWebview|musical_ly|LinkedInApp|Twitter/i.test(ua),
    isAndroid: /Android/i.test(ua),
    isIOS: /iPhone|iPad|iPod/i.test(ua),
  };
}

function inviteCode(url) {
  const m = url.match(/chat\.whatsapp\.com\/([A-Za-z0-9]+)/);
  return m ? m[1] : null;
}

function androidIntent(url) {
  const semProtocolo = url.replace(/^https?:\/\//, "");
  return "intent://" + semProtocolo + "#Intent;scheme=https;package=com.whatsapp;S.browser_fallback_url=" + encodeURIComponent(url) + ";end";
}

function iosScheme(url) {
  const code = inviteCode(url);
  return code ? "whatsapp://chat?code=" + code : null;
}

document.addEventListener("DOMContentLoaded", () => {
  const env = detectEnv();

  document.querySelectorAll("[data-group]").forEach((a) => {
    const url = a.getAttribute("href");

    if (env.inApp && env.isAndroid) {
      a.href = androidIntent(url);
      a.removeAttribute("target");
    } else if (env.inApp && env.isIOS) {
      const scheme = iosScheme(url);
      if (scheme) {
        a.addEventListener("click", (e) => {
          e.preventDefault();
          window.location.href = scheme;
          setTimeout(() => {
            if (document.visibilityState === "visible") window.location.href = url;
          }, 1600);
        });
      }
    }
  });

  if (env.inApp) showHint();
  const y = document.querySelector("[data-year]");
  if (y) y.textContent = new Date().getFullYear();
});

function showHint() {
  try { if (sessionStorage.getItem("tb_inapp_hint_dismissed")) return; } catch (e) {}
  const bar = document.getElementById("hint");
  if (!bar) return;
  bar.classList.add("show");
  const btn = bar.querySelector("button");
  if (btn) btn.addEventListener("click", () => {
    bar.classList.remove("show");
    try { sessionStorage.setItem("tb_inapp_hint_dismissed", "1"); } catch (e) {}
  });
}

/* =========================================================
   Origem dos leads (Disparai): cada clique no botão de um grupo é avisado
   ao servidor do Disparai com a origem (?o=tiktok|instagram|youtube na URL
   da bio; o Instagram já manda utm_source=ig sozinho) e o código do
   convite. Quando a pessoa entra no grupo, o Disparai liga a entrada ao
   clique e diz de qual rede ela veio. Não muda nada pra quem clica.
   ========================================================= */
(function () {
  var API = "https://disparai.tail935269.ts.net/c";
  var p = new URLSearchParams(location.search);
  var origem = p.get("o") || p.get("utm_source") || "";
  document.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest("[data-group]");
    if (!a) return;
    var m = (a.getAttribute("href") || "").match(/chat\.whatsapp\.com\/([A-Za-z0-9]+)/);
    var body = JSON.stringify({ o: origem, g: m ? m[1] : "" });
    try { if (!navigator.sendBeacon(API, body)) throw 0; }
    catch (e) { try { fetch(API, { method: "POST", body: body, keepalive: true, mode: "no-cors" }); } catch (e2) {} }
  }, true);
})();
