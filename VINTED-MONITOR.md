# Système de gestion du bot Vinted Monitor

Le bot **Vinted Monitor** surveille les annonces Vinted (marques, mots-clés, prix, filtres) et envoie une alerte **Discord** dès qu’un article correspondant à tes critères apparaît. Il fonctionne en local (Windows, PowerShell 5.1 + Chrome) et peut être déployé sur un serveur afin de continuer à fonctionner même si aucun appareil n’est allumé.

> **Important :** Vinted peut limiter ou bloquer l’accès automatisé. Ce bot ne fait que lire le catalogue public, à intervalle doux (60 s par défaut) et sans acheter ni envoyer de message. Utilise-le à tes risques et respecte les CGU de Vinted.

## 1. Emplacement

Les fichiers du bot se trouvent dans le dossier `D:\vinted-monitor` (ou celui où tu l’as installé) :

- `vinted-monitor.ps1` : boucle principale, filtres, déduplication.
- `lib/CdpClient.ps1` : client Chrome DevTools Protocol (accès au catalogue Vinted).
- `lib/Notifier.ps1` : envoi Discord / console / log / toast Windows.
- `config.json` : critères et webhook Discord.
- `ui/VintedMonitorUI.ps1` : interface graphique (panneau de contrôle).
- `server/` : kit de déploiement pour héberger le bot 24h/24 sur une VM (Oracle Cloud Always Free).

## 2. Configuration

Dans `config.json`, tu peux :

- définir le `discordWebhook` (URL du webhook Discord) ;
- ajuster l’intervalle (`intervalSeconds`), les recherches (`searches`) avec noms, requêtes, mots-clés, prix, filtres ;
- activer/désactiver des marques, tailles, états.

Vérifie la configuration avec :

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\test-discord.ps1
```

## 3. Lancer le bot

```powershell
# Surveillance en continu
powershell -NoProfile -ExecutionPolicy Bypass -File .\vinted-monitor.ps1

# Une seule vérification (utile pour le Planificateur de tâches)
powershell -NoProfile -ExecutionPolicy Bypass -File .\vinted-monitor.ps1 -Once

# Si Vinted affiche un défi Cloudflare, ouvre Chrome visiblement
powershell -NoProfile -ExecutionPolicy Bypass -File .\vinted-monitor.ps1 -Visible
```

Le bot crée une tâche planifiée **`VintedMonitor`** qui démarre à chaque ouverture de session, en arrière-plan, sans fenêtre.

## 4. Continuer à fonctionner sans appareil allumé

Le dossier `server/` contient le kit de déploiement pour héberger le même bot **24h/24 sur une VM Oracle Cloud Always Free (gratuite)** avec service systemd. Voir `server/README-SERVEUR.md`.

Ainsi, le bot continue de faire ses recherches même si le PC local est éteint ou en veille.
