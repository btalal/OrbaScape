# Réglages académiques (projet, 29/12/2026)

Politiques Chromium pour Helium / OrbaScape. **Rien n'est appliqué ni essayé** : à vérifier dans `helium://policy` sur un poste d'essai.

## Référentiels

- [Doctrine technique du numérique pour l'éducation](https://doctrine-technique-numerique.forge.apps.education.fr/) (version de septembre 2026) : cadre de sécurité (RGPD, RGS, référentiels ANSSI et CNIL) et référentiel d'interopérabilité (HTTPS, SAML 2.0, ÉduConnect, GAR, LTI, xAPI, SCORM ; CAS en fin de vie). **Elle ne fixe pas de réglages de navigateur** : les choix ci-dessous sont les miens.
- ANSSI : un guide de déploiement de Google Chrome existe (2014), ancien, non relu ici.

## Fichiers

| Fichier | Usage |
|---|---|
| `academique.reg` / `.json` | tous les postes (Windows / Linux) |
| `poste-partage.reg` / `.json` | en plus, sur les postes partagés : effacement à la fermeture |
| `blocage-eleves.reg` / `.json` | en plus, sur les postes des élèves : IA, réseaux sociaux, jeux, streaming, paris, contournement ; YouTube en mode restreint modéré |
| `generer.py` | refabrique ces fichiers après modification |

Windows : `HKLM\SOFTWARE\Policies\Helium` (clé lue dans les correctifs de Helium), import en administrateur. Linux : dossier des politiques gérées, chemin non vérifié.

## Choix

| Réglage | Pourquoi |
|---|---|
| HTTPS d'abord (mode équilibré), TLS 1.2 minimum | échanges chiffrés sans bloquer l'intranet |
| DNS chiffré coupé | le DNS et le filtrage du lycée restent appliqués |
| Statistiques, suggestions, correcteur en ligne, préchargement, synchronisation coupés | aucune donnée envoyée (RGPD) |
| Mots de passe et formulaires non enregistrés | postes partagés |
| Cookies tiers bloqués, sauf sites scolaires | les ressources ouvertes depuis l'ENT (GAR, LTI) peuvent en avoir besoin |
| Position et notifications refusées, fenêtres surgissantes bloquées sauf sites scolaires | vie privée, Pronote |
| Extensions interdites à l’installation | sauf Pix Companion (certification Pix) |

## À confirmer

- La liste des sites scolaires (à compléter par l’établissement) et les éditeurs de ressources utilisés.
- Filtrage pour les mineurs (SafeSearch, mode restreint YouTube) : normalement fait par le réseau, non ajouté.
- Kerberos (`AuthServerAllowlist`) : nom du domaine du lycée nécessaire.
- Portail d'accueil et favoris imposés : adresses à fournir.
- Hors politiques : liste anti-hameçonnage, suppression de l'appel à Google au démarrage, accessibilité.
