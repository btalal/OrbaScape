'use strict';
// Relais : la page demande, le moteur (document hors écran) répond.
let pret;
const ouvrir = () => pret ||= (async () => {
    if (!await chrome.offscreen.hasDocument()) {
        await chrome.offscreen.createDocument({ url: 'moteur.html', reasons: ['WORKERS'], justification: 'Moteur de grammaire local' });
    }
})().catch(e => { pret = null; throw e; });

chrome.runtime.onMessage.addListener((m, envoyeur, repondre) => {
    if (m.vers !== 'fond') return false;
    chrome.storage.managed.get({ Interdit: false }).catch(() => ({}))
        .then(async regle => {
            if (regle.Interdit) return { erreur: 'interdit' };
            await ouvrir();
            return chrome.runtime.sendMessage({ vers: 'moteur', texte: m.texte, mot: m.mot });
        })
        .then(repondre, e => repondre({ erreur: String(e) }));
    return true;
});
