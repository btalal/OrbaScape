'use strict';
const t = n => chrome.i18n.getMessage(n);
document.documentElement.dir = t('@@bidi_dir');
document.documentElement.lang = chrome.i18n.getUILanguage();
document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
const $ = id => document.getElementById(id);

(async () => {
    const [onglet] = await chrome.tabs.query({ active: true, currentWindow: true });
    let hote = '';
    try { hote = new URL(onglet.url).hostname; } catch { /* page interne : pas de site */ }
    const afficher = async () => {
        const r = await chrome.storage.local.get({ actif: true, exclus: [], dictionnaire: [] });
        const regle = await chrome.storage.managed.get({ Interdit: false }).catch(() => ({}));
        if (regle.Interdit) r.actif = false;
        $('interdit').hidden = !regle.Interdit;
        $('actif').disabled = !!regle.Interdit;
        $('actif').setAttribute('aria-checked', r.actif);
        $('site').setAttribute('aria-checked', !!hote && r.actif && !r.exclus.includes(hote));
        $('site').disabled = !hote || !r.actif;
        $('hote').textContent = hote;
        $('mots').textContent = '(' + r.dictionnaire.length + ')';
        $('vider').disabled = !r.dictionnaire.length;
    };
    $('actif').onclick = async () => {
        const { actif } = await chrome.storage.local.get({ actif: true });
        await chrome.storage.local.set({ actif: !actif });
        afficher();
    };
    $('site').onclick = async () => {
        const { exclus } = await chrome.storage.local.get({ exclus: [] });
        await chrome.storage.local.set({ exclus: exclus.includes(hote) ? exclus.filter(h => h !== hote) : [...exclus, hote] });
        afficher();
    };
    $('vider').onclick = async () => {
        if (!confirm(t('confirmerVider'))) return;
        await chrome.storage.local.set({ dictionnaire: [] });
        afficher();
    };
    afficher();
})();
