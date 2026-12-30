# Fabrique les fichiers de politiques (Windows .reg, Linux .json) a partir de la liste ci-dessous.
import json, pathlib
ICI = pathlib.Path(__file__).parent
SITES = ["[*.]education.gouv.fr", "[*.]index-education.net"]
BASE = {
    # Securite des echanges
    "HttpsOnlyMode": "force_balanced_enabled", "SSLVersionMin": "tls1.2", "DnsOverHttpsMode": "off",
    # Pas de collecte
    "MetricsReportingEnabled": False, "UrlKeyedAnonymizedDataCollectionEnabled": False,
    "SearchSuggestEnabled": False, "SpellCheckServiceEnabled": False, "NetworkPredictionOptions": 2,
    "SyncDisabled": True, "BrowserSignin": 0, "BackgroundModeEnabled": False,
    # Donnees personnelles
    "PasswordManagerEnabled": False, "AutofillAddressEnabled": False, "AutofillCreditCardEnabled": False,
    "BlockThirdPartyCookies": True, "CookiesAllowedForUrls": SITES,
    # Permissions
    "DefaultGeolocationSetting": 2, "DefaultNotificationsSetting": 2,
    "DefaultPopupsSetting": 2, "PopupsAllowedForUrls": SITES,
    "ExtensionInstallBlocklist": ["*"],
    # Seule exception : Pix Companion, obligatoire pour la certification Pix.
    "ExtensionInstallAllowlist": ["pgpjajcmfbfdmcgjlbiengidaknopaok"],
}
# A ajouter sur les postes partages : tout est efface a la fermeture.
PARTAGE = {"ClearBrowsingDataOnExitList": ["browsing_history", "download_history", "cookies_and_other_site_data",
    "cached_images_and_files", "password_signin", "autofill", "site_settings", "hosted_app_data"]}

# Postes des eleves : sites bloques par categorie (liste indicative, a adapter par l'etablissement).
BLOCAGE = {
    "IA generatives": ["chatgpt.com", "chat.openai.com", "claude.ai", "gemini.google.com", "copilot.microsoft.com",
        "perplexity.ai", "chat.mistral.ai", "chat.deepseek.com", "grok.com", "poe.com", "character.ai", "meta.ai"],
    "Reseaux sociaux et messageries": ["facebook.com", "messenger.com", "instagram.com", "threads.net", "tiktok.com",
        "snapchat.com", "x.com", "twitter.com", "reddit.com", "discord.com", "web.telegram.org", "web.whatsapp.com",
        "pinterest.com", "bsky.app", "tumblr.com"],
    "Jeux": ["roblox.com", "minecraft.net", "epicgames.com", "fortnite.com", "steampowered.com", "steamcommunity.com",
        "poki.com", "crazygames.com", "friv.com", "y8.com", "miniclip.com", "jeux.fr", "jeuxvideo.com"],
    "Streaming video et musique": ["netflix.com", "primevideo.com", "disneyplus.com", "twitch.tv", "kick.com",
        "crunchyroll.com", "max.com", "paramountplus.com", "canalplus.com", "molotov.tv", "dailymotion.com",
        "spotify.com", "deezer.com", "soundcloud.com"],
    "Paris et jeux d'argent": ["betclic.fr", "winamax.fr", "unibet.fr", "pmu.fr", "parionssport.fdj.fr", "stake.com"],
    "Contournement du filtrage": ["croxyproxy.com", "proxysite.com", "kproxy.com", "hide.me", "vpnbook.com"],
}
ELEVES = {"URLBlocklist": [site for liste in BLOCAGE.values() for site in liste], "ForceYouTubeRestrict": 1}

def reg(valeurs):
    cle = r"HKEY_LOCAL_MACHINE\SOFTWARE\Policies\OrbaScape"
    simples, listes = [], []
    for n, v in valeurs.items():
        if isinstance(v, list):
            listes += ["", f"[{cle}\\{n}]"] + [f'"{i}"="{x}"' for i, x in enumerate(v, 1)]
        elif isinstance(v, str):
            simples.append(f'"{n}"="{v}"')
        else:
            simples.append(f'"{n}"=dword:{int(v):08x}')
    return "\r\n".join(["Windows Registry Editor Version 5.00", "", f"[{cle}]"] + simples + listes) + "\r\n"

for nom, v in (("academique", BASE), ("poste-partage", PARTAGE), ("blocage-eleves", ELEVES)):
    (ICI / f"{nom}.json").write_text(json.dumps(v, indent=2), encoding="utf-8")
    (ICI / f"{nom}.reg").write_bytes(reg(v).encode("utf-16"))
