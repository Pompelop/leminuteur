#!/usr/bin/env python3
"""Génère les pages « par durée » et « par usage », le hub /minuteurs/ et le sitemap.

Usage :  python3 scripts/build-pages.py
Le décor du minuteur (menu, cadran, boutons) est copié depuis la page d'accueil (index.html) :
après une modification du menu, relancer ce script remet toutes les pages à jour.
"""
import base64, html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://leminuteur.fr"
TODAY = "2026-12-04"
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pages_content import DURATIONS, USAGES as ALL_USAGES, SEQS  # noqa: E402

USAGES = [u for u in ALL_USAGES if not u.get("cd")]        # minuteurs par usage
COUNTDOWNS = [u for u in ALL_USAGES if u.get("cd")]        # comptes à rebours jusqu'à une date


def esc(s):
    return html.escape(s, quote=True)


def seq_url(key):
    cfg = SEQS[key]
    raw = json.dumps(cfg, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    return "/#seq=" + base64.urlsafe_b64encode(raw).decode().rstrip("=")


def render_html_content(s):
    """Dans les textes, {seq:clé} devient le lien vers une séquence du mode avancé."""
    return re.sub(r"\{seq:([a-z0-9-]+)\}", lambda m: seq_url(m.group(1)), s)


home = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
body_start = home.index("<body data-style=\"ring\">")
info_start = home.index('<section class="info" id="contenu">')
SHELL = home[body_start + len("<body data-style=\"ring\">"):info_start]
FOOT = home[home.index('<footer class="foot">'):]


def clean_links(s, depth):
    """Liens internes en adresses propres, depuis la racine."""
    pre = "../" * depth
    s = s.replace('href="suivi/index.html"', 'href="/suivi/"')
    s = re.sub(r'href="((?:a-propos|confidentialite|mentions-legales|contact)/)index\.html"', r'href="/\1"', s)
    s = s.replace('<a href="">Minuteur</a>', '<a href="/">Minuteur</a>')
    return s


SHELL = clean_links(SHELL, 0)
FOOT = clean_links(FOOT, 0)


def head(title, desc, path, depth, ld):
    pre = "../" * depth
    url = SITE + path
    return f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#0e1013">
<meta property="og:type" content="website">
<meta property="og:locale" content="fr_FR">
<meta property="og:site_name" content="Minuteur">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/assets/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Minuteur en ligne : un cadran sombre et sobre">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}">
<link rel="apple-touch-icon" href="{pre}assets/apple-touch-icon.png">
<link rel="manifest" href="{pre}site.webmanifest">
<link id="favicon" rel="icon" type="image/svg+xml" href="{pre}assets/favicon.svg">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="96x96" href="/assets/icon-96.png">
<link rel="stylesheet" href="{pre}assets/pages.css">
<link rel="stylesheet" href="{pre}assets/app.css">
<script type="application/ld+json">
{json.dumps(ld, ensure_ascii=False, indent=2)}
</script>
<script src="{pre}assets/app.js" defer></script>
<script src="{pre}assets/todo.js" defer></script>
</head>
"""


def crumbs_ld(items):
    out = []
    for i, (name, path) in enumerate(items, 1):
        e = {"@type": "ListItem", "position": i, "name": name}
        if path:
            e["item"] = SITE + path
        out.append(e)
    return {"@type": "BreadcrumbList", "itemListElement": out}


def faq_ld(faq):
    return {"@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": re.sub(r"<[^>]+>", "", render_html_content(a))}}
        for q, a in faq]}


def app_ld(name, path, desc):
    return {"@type": "WebApplication", "name": name, "url": SITE + path, "description": desc,
            "applicationCategory": "UtilitiesApplication", "operatingSystem": "Tous les systèmes, dans un navigateur web",
            "browserRequirements": "JavaScript requis", "inLanguage": "fr", "isAccessibleForFree": True,
            "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR"},
            "isPartOf": {"@id": SITE + "/#website"}}


def chips(items, current=None):
    return "\n".join(
        f'      <a href="{p}">{esc(n)}</a>' for n, p in items if p != current)


def dur_path(d):
    return f"/minuteurs/{d['slug']}/"


def usage_path(u):
    return f"/{u['slug']}/"


def tags_html(tags):
    return "\n".join(f"      <li>{esc(t)}</li>" for t in tags)


def related_html(current):
    dur = [(d["name"], dur_path(d)) for d in DURATIONS]
    usg = [(u["short"], usage_path(u)) for u in USAGES]
    cdl = [(u["short"], usage_path(u)) for u in COUNTDOWNS]
    return f"""    <h2>Autres durées</h2>
    <p class="durees">
{chips(dur, current)}
    </p>
    <p>Une autre durée ? Tapez-la dans le champ du minuteur, en minutes (avec une virgule pour les secondes), puis appuyez sur Entrée.</p>

    <h2>Minuteurs pour chaque usage</h2>
    <p class="durees">
{chips(usg, current)}
    </p>

    <h2>Comptes à rebours jusqu'à une date</h2>
    <p class="durees">
{chips(cdl, current)}
    </p>
"""


def build_page(path, depth, title, desc, h1, body_attrs, content, crumbs, ld_extra, faq, tags, current):
    tags = list(tags) + [x for x in ("minuteur mode sombre", "minuteur sobre, simple et classique") if x not in tags]
    fs = os.path.join(ROOT, path.strip("/"), "index.html")
    os.makedirs(os.path.dirname(fs), exist_ok=True)
    ld = {"@context": "https://schema.org", "@graph": [crumbs_ld(crumbs)] + ld_extra + ([faq_ld(faq)] if faq else [])}
    crumb_html = " › ".join(
        (f'<a href="{p}">{esc(n)}</a>' if p else esc(n)) for n, p in crumbs)
    faq_html = ""
    if faq:
        faq_html = "    <h2>Questions fréquentes</h2>\n" + "\n".join(
            f"    <h3>{esc(q)}</h3>\n    <p>{render_html_content(a)}</p>" for q, a in faq) + "\n"
    out = head(title, desc, path, depth, ld)
    out += f'<body data-style="ring"{(" " + body_attrs) if body_attrs else ""}>' + fix_assets(SHELL, depth)
    out += f"""<section class="info" id="contenu">
  <div class="wrap">
    <nav class="crumbs" aria-label="Fil d'Ariane">{crumb_html}</nav>
    <h1>{esc(h1)}</h1>
{render_html_content(content)}
{faq_html}
{related_html(current)}
    <h2>Recherches associées</h2>
    <ul class="tags">
{tags_html(tags)}
    </ul>
  </div>
</section>
"""
    out += FOOT
    open(fs, "w", encoding="utf-8").write(out)


def fix_assets(s, depth):
    return s


def lis(items):
    return "    <ul>\n" + "\n".join(f"      <li>{x}</li>" for x in items) + "\n    </ul>"


# ---------- pages par durée ----------
def dur_tags(d):
    n, m = d["name"], d.get("short", d["name"])
    t = [f"minuteur {n}", f"minuteur {n} en ligne", f"timer {n}", f"compte à rebours {n}",
         f"minuteur {n} plein écran", f"minuteur {n} gratuit", f"chrono {n}"]
    if m != n:
        t += [f"minuteur {m}"]
    t += d.get("tags", [])
    t += ["minuteur en ligne"]
    seen, out = set(), []
    for x in t:
        if x not in seen:
            seen.add(x)
            out.append(x)
    return out


def conv(val):
    mm, _, ss = val.partition(",")
    sec = int(mm or 0) * 60 + (int(ss) if ss else 0)
    def f(x, nd=0):
        t = f"{x:,.{nd}f}".replace(",", " ").replace(".", ",")
        return t.rstrip("0").rstrip(",") if nd else t
    out = [] if (sec < 60) else [f"En secondes : <strong>{f(sec)} s</strong>"]
    if sec >= 3600:
        out.append(f"En minutes : <strong>{f(sec / 60, 2)} min</strong>")
    if sec < 60:
        out.append(f"En secondes : <strong>{f(sec)} s</strong>")
    out.append(f"En millisecondes : <strong>{f(sec * 1000)} ms</strong>")
    out.append(f"En heures : <strong>{f(sec / 3600, 3)} h</strong>" + (f", soit {f(sec / 36, 1)} % d'une heure" if sec < 3600 else ""))
    return out


for d in DURATIONS:
    n = d["name"]
    howto = (f"Cette page ouvre le minuteur déjà réglé sur {n} : appuyez sur Démarrer (ou sur la barre d'espace). "
             f"Pour une autre durée, tapez-la dans le champ puis appuyez sur Entrée ; les secondes s'écrivent après une virgule.")
    content = f"""    <p>{d['lead']}</p>
    <p>{howto}</p>

    <h2>À quoi sert un minuteur de {n} ?</h2>
{lis(d['uses'])}

    <h2>{d['tip'][0]}</h2>
    <p>{d['tip'][1]}</p>

    <h2>Équivalences d'un minuteur de {n}</h2>
{lis(conv(d['val']))}"""
    faq = [(f"Comment régler un minuteur de {n} ?",
            f"Il est déjà réglé : la page affiche {d['clock']}. Il suffit d'appuyer sur Démarrer. Pour changer la durée, tapez-la dans le champ « min » et validez avec Entrée.")] + d["faq"]
    title = d.get("title") or f"Minuteur {n} en ligne gratuit, sans inscription"
    desc = d["desc"]
    build_page(dur_path(d), 2, title, desc, d.get("h1") or f"Minuteur {n} en ligne",
               f'data-default-min="{d["val"]}"', content,
               [("Minuteur", "/"), ("Minuteurs par durée", "/minuteurs/"), (n, None)],
               [], faq, dur_tags(d), dur_path(d))

# ---------- pages par usage ----------
for u in ALL_USAGES:
    attrs = u.get("attrs", "")
    path = usage_path(u)
    ld_extra = [app_ld(u["h1"], path, u["desc"])] if u.get("app") else []
    build_page(path, 1, u["title"], u["desc"], u["h1"], attrs, u["content"],
               ([("Minuteur", "/"), ("Compte à rebours", "/compte-a-rebours/"), (u["short"], None)] if u.get("cd") and not u.get("hub") else [("Minuteur", "/"), (u["short"], None)]),
               ld_extra, u["faq"], u["tags"], path)

# ---------- hub /minuteurs/ ----------
hub_path = "/minuteurs/"
groups = [("Secondes", lambda d: d["grp"] == "s"), ("Minutes", lambda d: d["grp"] == "m"), ("Heures", lambda d: d["grp"] == "h")]
hub_title = "Minuteurs en ligne par durée : 30 secondes, 5, 10, 25 minutes, 1 heure"
hub_desc = ("Tous les minuteurs par durée, de 10 secondes à 2 heures : 1, 5, 10, 15, 20, 25, 30, 45 minutes, 1 heure… "
            "Gratuits, en plein écran.")
hub_ld = {"@context": "https://schema.org", "@graph": [
    crumbs_ld([("Minuteur", "/"), ("Minuteurs par durée", None)]),
    {"@type": "CollectionPage", "name": "Minuteurs en ligne par durée", "url": SITE + hub_path,
     "hasPart": [{"@type": "WebPage", "name": f"Minuteur {d['name']}", "url": SITE + dur_path(d)} for d in DURATIONS]}]}
hub_hd = head(hub_title, hub_desc, hub_path, 1, hub_ld)
hub_hd = hub_hd.replace('<link rel="stylesheet" href="../assets/app.css">\n', "").replace(
    '<script src="../assets/app.js" defer></script>', '<script src="../assets/theme.js"></script>').replace(
    '<link id="favicon" rel="icon"', '<link rel="icon"')
sections = ""
for label, pred in groups:
    li = "\n".join(
        f'  <li><a href="{dur_path(d)}">Minuteur {esc(d["name"])}</a> : {esc(d["blurb"])}</li>' for d in DURATIONS if pred(d))
    sections += f"<h2>{label}</h2>\n<ul>\n{li}\n</ul>\n"
cd_li = "\n".join(f'  <li><a href="{usage_path(u)}">{esc(u["short"])}</a> : {esc(u["blurb"])}</li>' for u in COUNTDOWNS)
usage_li = "\n".join(f'  <li><a href="{usage_path(u)}">{esc(u["short"])}</a> : {esc(u["blurb"])}</li>' for u in USAGES)
hub = hub_hd + f"""<body class="page">
<header class="top"><a class="home" href="/">← Retour au minuteur</a></header>
<main class="doc">
<h1>Minuteurs en ligne par durée</h1>
<p class="meta">Dernière mise à jour : 4 décembre 2026</p>
<p>Chaque page ouvre le minuteur déjà réglé sur la durée choisie. Il suffit d'appuyer sur Démarrer : gratuit, avec un plein écran lisible de loin.</p>
{sections}
<h2>Minuteurs par usage</h2>
<ul>
{usage_li}
</ul>
<h2>Comptes à rebours jusqu'à une date</h2>
<ul>
{cd_li}
</ul>
<p>Une durée qui n'est pas dans la liste ? Ouvrez le <a href="/">minuteur</a> et tapez-la dans le champ, en minutes. Pour ajouter des secondes, utilisez une virgule : <strong>2,30</strong> donne 2 minutes et 30 secondes.</p>
</main>
""" + FOOT
open(os.path.join(ROOT, "minuteurs", "index.html"), "w", encoding="utf-8").write(hub)

# ---------- bloc « durées » et « usages » de la page d'accueil ----------
home_blocks = ("    <!-- DUREES:DEBUT -->\n    <h2>Minuteurs par durée</h2>\n    <p>Une durée toute prête ? Chaque page ouvre le minuteur déjà réglé :</p>\n"
               "    <p class=\"durees\">\n" + chips([(d["name"], dur_path(d)) for d in DURATIONS]) + "\n    </p>\n"
               "    <p><a href=\"/minuteurs/\">Voir toutes les durées</a></p>\n\n"
               "    <h2>Un minuteur pour chaque usage</h2>\n    <p>Pomodoro, cuisine, révisions, sport, thé… des pages pensées pour chaque situation :</p>\n"
               "    <p class=\"durees\">\n" + chips([(u["short"], usage_path(u)) for u in USAGES]) + "\n    </p>\n"
               "\n    <h2>Compte à rebours jusqu'à une date</h2>\n    <p>Noël, Nouvel An, vacances, anniversaire… le temps restant, en jours, heures et secondes :</p>\n"
               "    <p class=\"durees\">\n" + chips([(u["short"], usage_path(u)) for u in COUNTDOWNS]) + "\n    </p>\n"
               "    <!-- DUREES:FIN -->")
home2 = re.sub(r"    <!-- DUREES:DEBUT -->.*?<!-- DUREES:FIN -->", lambda m: home_blocks, home, flags=re.S)
open(os.path.join(ROOT, "index.html"), "w", encoding="utf-8").write(home2)

# ---------- page d'intégration /embed/ (iframe, OBS) : sans index, sans menu ----------
def build_embed():
    fs = os.path.join(ROOT, "embed", "index.html")
    os.makedirs(os.path.dirname(fs), exist_ok=True)
    out = """<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Minuteur intégré</title>
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="%s/integrer/">
<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
<link rel="stylesheet" href="/assets/pages.css">
<link rel="stylesheet" href="/assets/app.css">
<script src="/assets/app.js" defer></script>
</head>
""" % SITE
    out += '<body data-style="ring" class="embed">' + SHELL + "</body>\n</html>\n"
    open(fs, "w", encoding="utf-8").write(out)


build_embed()

# ---------- sitemap ----------
static = [("/", "2026-12-04"), ("/horloge/", "2026-12-04"), ("/minuteurs/", TODAY), ("/suivi/", TODAY), ("/pause-concentration/", TODAY), ("/a-propos/", "2026-11-25"),
          ("/confidentialite/", "2026-11-25"), ("/mentions-legales/", "2026-11-25"), ("/contact/", "2026-11-25"), ("/integrer/", TODAY)]
urls = static + [(usage_path(u), TODAY) for u in ALL_USAGES] + [(dur_path(d), TODAY) for d in DURATIONS]
sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
for p, lm in urls:
    sm += f"  <url>\n    <loc>{SITE}{p}</loc>\n    <lastmod>{lm}</lastmod>\n  </url>\n"
sm += "</urlset>\n"
open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8").write(sm)
try:
    os.remove(os.path.join(ROOT, "sitemap-durees.xml"))
except OSError:
    pass
open(os.path.join(ROOT, "robots.txt"), "w", encoding="utf-8").write(
    "User-agent: *\nAllow: /\n\nSitemap: https://leminuteur.fr/sitemap.xml\n")
print(len(DURATIONS), "durées,", len(USAGES), "usages,", len(COUNTDOWNS), "comptes à rebours,", len(urls), "adresses dans le sitemap")
