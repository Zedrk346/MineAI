/**
 * Connecteur Google Agenda pour MonIA v2.1.2
 *
 * Utilisation :
 * 1. Coller ce code dans script.google.com > nouveau projet > Code.gs (remplacer tout)
 * 2. Déployer > Nouveau déploiement > Type : Application Web (roue dentée)
 *    - Exécuter en tant que : Moi
 *    - Qui a accès : Tout le monde
 * 3. Autoriser l'accès à Google Agenda, puis copier l'URL .../exec
 * 4. Dans MonIA > Personnaliser > URL du webhook : coller cette URL,
 *    cliquer « Tester le connecteur », cocher « Proposer l'envoi au connecteur »
 *    puis « Enregistrer ».
 *
 * Ne partage pas l'URL du webhook : toute personne qui la connaît peut créer
 * un événement dans ton Agenda.
 */

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const msg = String(data.message || '').trim();

    if (data.test) {
      return repondre({ ok: true, reply: 'Connecté à ton Agenda : le test est bien arrivé ✅' });
    }

    const ev = parserEvenement(msg, data);
    const evt = CalendarApp.getDefaultCalendar().createEvent(ev.titre, ev.debut, ev.fin, {
      description: ev.description,
      location: ev.lieu
    });
    return repondre({
      ok: true,
      reply: 'C’est noté dans ton Agenda : « ' + evt.getTitle() + ' » le ' +
        Utilities.formatDate(ev.debut, Session.getScriptTimeZone(), 'dd/MM à HH:mm') + '.',
      id: evt.getId(),
      lien: evt.getEventUrl ? evt.getEventUrl() : ''
    });
  } catch (err) {
    return repondre({ ok: false, reply: 'Je n’ai pas pu créer l’événement : ' + err.message });
  }
}

function doGet(e) {
  return repondre({ ok: true, reply: 'Connecteur Agenda MonIA actif ✅' });
}

function repondre(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function parserEvenement(msg, data) {
  const m = String(msg || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const debut = new Date();
  debut.setSeconds(0, 0);

  // --- Date ---
  let dateTrouvee = false;
  if (/aujourd'hui|aujourdhui/.test(m)) {
    dateTrouvee = true;
  } else if (/apres-demain|apres demain/.test(m)) {
    debut.setDate(debut.getDate() + 2);
    dateTrouvee = true;
  } else if (/demain/.test(m)) {
    debut.setDate(debut.getDate() + 1);
    dateTrouvee = true;
  } else {
    const jours = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    const jm = m.match(/\b(dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi)\b/);
    const dm = m.match(/\b(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?\b/);
    if (jm) {
      let delta = (jours.indexOf(jm[1]) - debut.getDay() + 7) % 7;
      if (delta === 0) delta = 7;
      debut.setDate(debut.getDate() + delta);
      dateTrouvee = true;
    } else if (dm) {
      const j = +dm[1], mo = +dm[2] - 1;
      const an = dm[3] ? (+dm[3] < 100 ? 2000 + +dm[3] : +dm[3]) : debut.getFullYear();
      debut.setFullYear(an, mo, j);
      dateTrouvee = true;
    }
  }

  // --- Heure ---
  const hm = m.match(/\b(\d{1,2})\s*[h:]\s*(\d{2})?\b/);
  if (hm) {
    debut.setHours(+hm[1], hm[2] ? +hm[2] : 0, 0, 0);
  } else if (dateTrouvee) {
    debut.setHours(9, 0, 0, 0);
  } else {
    debut.setHours(debut.getHours() + 1, 0, 0, 0);
  }

  // --- Fin : « de 10h à 11h » ou « pendant 2h » (sinon +1 h) ---
  const fin = new Date(debut.getTime());
  const plage = m.match(/\bde\s+\d{1,2}\s*[h:]\s*\d{0,2}\s*(?:a|jusqu'a)\s+(\d{1,2})\s*[h:]\s*(\d{2})?\b/);
  const duree = m.match(/\b(?:pendant|duree)\s+(\d{1,2})\s*(h|heure|min)\b/);
  if (plage) {
    fin.setHours(+plage[1], plage[2] ? +plage[2] : 0, 0, 0);
    if (fin <= debut) fin.setDate(fin.getDate() + 1);
  } else if (duree) {
    if (duree[2] === 'min') fin.setMinutes(fin.getMinutes() + +duree[1]);
    else fin.setHours(fin.getHours() + +duree[1]);
  } else {
    fin.setHours(fin.getHours() + 1);
  }

  // --- Titre : retirer les mots de commande, la date et l'heure ---
  let titre = String(msg || '')
    .replace(/\b(ajoute|ajouter|creer|cree|programme|programmer|planifie|planifier|rappelle|rappeler|mets|met|prends|fixe|rdv|rendez-vous|evenement|agenda|calendrier|demain|aujourd'hui|apres-demain|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|prochain|prochaine|pendant|duree|heures?)\b/gi, ' ')
    .replace(/\b\d{1,2}\s*[h:]\s*\d{0,2}\b/g, ' ')
    .replace(/\b\d{1,2}[\/\-]\d{1,2}(?:[\/\-]\d{2,4})?\b/g, ' ')
    .replace(/\b(de|du|des|un|une|le|la|les|a|jusqu'a)\b/gi, ' ')
    .replace(/[’',.!?;:]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (titre.length < 3) titre = 'Rendez-vous avec ' + (data.source || 'MonIA');
  else titre = titre.charAt(0).toUpperCase() + titre.slice(1);

  return {
    titre: data.title || titre,
    debut: data.start ? new Date(data.start) : debut,
    fin: data.end ? new Date(data.end) : fin,
    description: data.description || ('Demande : ' + msg),
    lieu: data.location || ''
  };
}
