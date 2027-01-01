// Français : Grammalecte (worker dédié, inchangé). Anglais : Harper (WebAssembly). Tout reste sur le PC.
import { LocalLinter, Dialect } from './harper/index.js';
import { binary } from './harper/binary.js';
import { langue } from './langue.js';

const worker = new Worker('gce_worker.js');
const attente = [];
worker.onmessage = e => {
    const { sActionDone, result, bEnd, bError } = e.data;
    if (bEnd && attente[0]?.action === sActionDone) attente.shift().finir(bError ? { erreur: result.sMessage } : result);
};
const demander = (sCommand, oParam) => new Promise(finir => {
    attente.push({ action: sCommand, finir });
    worker.postMessage({ sCommand, oParam, oInfo: {} });
});

let francais, anglais;
const chargerFrancais = () => francais ||= demander('init',
    { sExtensionPath: chrome.runtime.getURL(''), dOptions: null, sContext: 'Firefox' });
const chargerAnglais = () => anglais ||= (async () => {
    const linter = new LocalLinter({ binary, dialect: Dialect.British });
    await linter.setup();
    return linter;
})();

async function analyserFrancais(p) {
    await chargerFrancais();
    const r = await demander('parseAndSpellcheck1', { sText: p, sCountry: 'FR', bDebug: false, bContext: false });
    return [
        ...r.aGrammErr.map(x => ({ debut: x.nStart, fin: x.nEnd, type: 'grammaire', message: x.sMessage, propositions: x.aSuggestions })),
        ...r.aSpellErr.map(x => ({ debut: x.nStart, fin: x.nEnd, type: 'orthographe', message: '', propositions: [] }))
    ];
}

async function analyserAnglais(p) {
    const linter = await chargerAnglais();
    return (await linter.lint(p, { language: 'plaintext' })).map(x => ({
        debut: x.span().start, fin: x.span().end,
        type: x.lint_kind() === 'Spelling' ? 'orthographe' : 'grammaire',
        message: x.message(), propositions: x.suggestions().map(s => s.get_replacement_text())
    }));
}

async function analyser(texte) {
    const rendu = [];
    let decalage = 0, autreLangue = false;
    for (const p of texte.split('\n')) {
        const l = langue(p);
        autreLangue ||= !!p.trim() && l !== 'fr' && l !== 'en';
        const erreurs = !p.trim() ? [] : l === 'fr' ? await analyserFrancais(p) : l === 'en' ? await analyserAnglais(p) : [];
        for (const e of erreurs) {
            rendu.push({ ...e, langue: l, debut: e.debut + decalage, fin: e.fin + decalage });
        }
        decalage += p.length + 1;
    }
    return { erreurs: rendu, autreLangue };
}

async function proposer(mot) {
    await chargerFrancais();
    const r = await demander('getSpellSuggestions', { sWord: mot });
    return r.aSugg || [];
}

// Une analyse à la fois : le worker répond dans l'ordre des demandes.
let file = Promise.resolve();
chrome.runtime.onMessage.addListener((m, envoyeur, repondre) => {
    if (m.vers !== 'moteur') return false;
    const travail = () => m.mot ? proposer(m.mot) : analyser(m.texte);
    file = file.then(travail).then(repondre, e => repondre({ erreur: String(e) }));
    return true;
});
