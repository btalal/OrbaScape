'use strict';
// Souligne les erreurs du champ actif et les corrige en un clic. Le texte n'est modifié que par
// une correction demandée ; le soulignement rouge de Chromium est coupé quand il ferait doublon.
(() => {
    let champ = null, texte = '', morceaux = [], erreurs = [], zones = [], minuterie = 0, tour = 0;
    let motsAjoutes = new Set();
    const ignorees = new Set();
    const t = n => chrome.i18n.getMessage(n);
    // Coupé partout ou sur ce site (celui de l'onglet, même dans un cadre).
    const site = location.ancestorOrigins?.length ? new URL(location.ancestorOrigins[location.ancestorOrigins.length - 1]).hostname : location.hostname;
    let permis = false, orthographeInitiale = null;
    const regler = async () => {
        const r = await chrome.storage.local.get({ actif: true, exclus: [] });
        const regle = await chrome.storage.managed.get({ Interdit: false }).catch(() => ({}));
        permis = !regle.Interdit && r.actif && !r.exclus.includes(site);
        if (permis) planifier();
        else { rendre(); erreurs = []; fermer(); dessiner(); }
    };
    // Le soulignement de Chromium retrouve son état quand on quitte le champ ou qu'on coupe le correcteur.
    const rendre = () => {
        if (champ && orthographeInitiale !== null) champ.spellcheck = orthographeInitiale;
        orthographeInitiale = null;
    };
    chrome.storage.local.get({ dictionnaire: [] }).then(r => { motsAjoutes = new Set(r.dictionnaire); });
    chrome.storage.onChanged.addListener(c => {
        if (c.actif || c.exclus || c.Interdit) regler();
        if (c.dictionnaire) { motsAjoutes = new Set(c.dictionnaire.newValue); dessiner(); }
    });

    // Calque isolé : ni le style de la page ni ses scripts ne l'atteignent.
    const hote = document.createElement('orba-correcteur');
    hote.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483647';
    const racine = hote.attachShadow({ mode: 'closed' });
    racine.innerHTML = `<style>
        .trait { position: fixed; height: 2px; border-radius: 2px; pointer-events: none; }
        .grammaire { background: #00e5ff; } .orthographe { background: #ff5c93; }
        .bulle { position: fixed; width: max-content; max-width: 340px; box-sizing: border-box; padding: 16px 14px;
            background: #050c26f2; border-radius: 26px; color: #fff; font: 500 13px/1.45 'Orba Montserrat', 'Segoe UI', sans-serif;
            text-align: start; letter-spacing: normal; }
        .message { margin: 0 8px 8px; color: #ffffffcc; }
        button { border: 0; border-radius: 999px; background: #ffffff12; color: #fff; font: 600 13px 'Orba Montserrat', 'Segoe UI', sans-serif;
            padding: 8px 15px; margin: 6px; cursor: pointer; outline: 0; transition: transform 170ms, box-shadow 170ms, background-color 170ms; }
        button:hover, button:focus-visible { background: #ffffff33; color: #e6d4ff; font-weight: 700; transform: scale(1.06); box-shadow: 0 0 0 0.5px rgba(0,229,255,0.085),0 0 0 1px rgba(0,229,255,0.077),0 0 0 1.5px rgba(0,229,255,0.069),0 0 0 2px rgba(0,229,255,0.061),0 0 0 2.5px rgba(0,229,255,0.054),0 0 0 3px rgba(0,229,255,0.048),0 0 0 3.5px rgba(0,229,255,0.042),0 0 0 4px rgba(0,229,255,0.036),0 0 0 4.5px rgba(0,229,255,0.031),0 0 0 5px rgba(0,229,255,0.026),0 0 0 5.5px rgba(0,229,255,0.021),0 0 0 6px rgba(0,229,255,0.017),0 0 0 6.5px rgba(0,229,255,0.014),0 0 0 7px rgba(0,229,255,0.010),0 0 0 7.5px rgba(0,229,255,0.008),0 0 0 8px rgba(0,229,255,0.005),0 0 0 8.5px rgba(0,229,255,0.003),0 0 0 9px rgba(0,229,255,0.002),0 0 0 9.5px rgba(0,229,255,0.001),0 0 0 10px rgba(0,229,255,0.000); }
        button.proposition { color: #00e5ff; }
        button.proposition:hover, button.proposition:focus-visible { color: #e6d4ff; }
    </style><div id="traits"></div><div id="bulle"></div>`;
    const calque = racine.querySelector('#traits'), bulle = racine.querySelector('#bulle');

    const champDe = cible => {
        if (cible instanceof HTMLTextAreaElement) return cible.readOnly || cible.disabled ? null : cible;
        if (!(cible instanceof HTMLElement) || !cible.isContentEditable) return null;
        while (cible.parentElement?.isContentEditable) cible = cible.parentElement;
        return cible;
    };

    // Texte d'un éditeur riche, avec la place de chaque nœud ; un bloc ou <br> vaut un retour à la ligne.
    function lire(element) {
        if (element instanceof HTMLTextAreaElement) return { texte: element.value, morceaux: [] };
        let t = '';
        const m = [];
        const ligne = () => { if (t && !t.endsWith('\n')) t += '\n'; };
        const parcourir = n => {
            if (n.nodeType === Node.TEXT_NODE) {
                m.push({ noeud: n, debut: t.length });
                t += n.data.replace(/[\n\t ]/g, ' ');
            } else if (n.nodeName === 'BR') {
                t += '\n';
            } else if (n.nodeType === Node.ELEMENT_NODE && !['SCRIPT', 'STYLE', 'CODE', 'PRE'].includes(n.nodeName)
                    && n.getAttribute('contenteditable') !== 'false') {
                const bloc = !getComputedStyle(n).display.startsWith('inline');
                if (bloc) ligne();
                n.childNodes.forEach(parcourir);
                if (bloc) ligne();
            }
        };
        element.childNodes.forEach(parcourir);
        return { texte: t, morceaux: m };
    }

    function plage(liste, debut, fin) {
        const r = document.createRange();
        const trouver = (position, fini) => [...liste].reverse().find(m => fini ? m.debut < position : m.debut <= position);
        const a = trouver(debut, false), b = trouver(fin, true);
        if (!a || !b) return null;
        r.setStart(a.noeud, Math.min(debut - a.debut, a.noeud.length));
        r.setEnd(b.noeud, Math.min(fin - b.debut, b.noeud.length));
        return r;
    }

    // Une zone de texte ne donne pas la position de ses mots : on la reproduit à l'identique, invisible.
    function miroir(zone) {
        const style = getComputedStyle(zone), cadre = zone.getBoundingClientRect(), d = document.createElement('div');
        for (const p of ['boxSizing', 'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontVariant', 'letterSpacing', 'wordSpacing',
            'lineHeight', 'textTransform', 'textIndent', 'textAlign', 'direction', 'tabSize', 'paddingTop', 'paddingRight',
            'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
            'whiteSpace', 'overflowWrap', 'wordBreak']) d.style[p] = style[p];
        const barre = zone.offsetWidth - zone.clientWidth - parseFloat(style.borderLeftWidth) - parseFloat(style.borderRightWidth);
        Object.assign(d.style, { position: 'fixed', visibility: 'hidden', borderStyle: 'solid', overflow: 'hidden',
            left: cadre.left + 'px', top: cadre.top + 'px', width: cadre.width - barre + 'px', height: cadre.height + 'px' });
        d.textContent = zone.value + ' ';
        racine.append(d);
        d.scrollTop = zone.scrollTop;
        d.scrollLeft = zone.scrollLeft;
        return d;
    }

    const cle = e => e.mot + '|' + e.message;
    function dessiner() {
        calque.replaceChildren();
        zones = [];
        if (!champ?.isConnected) return;
        const copie = champ instanceof HTMLTextAreaElement ? miroir(champ) : null;
        const liste = copie ? [{ noeud: copie.firstChild, debut: 0 }] : morceaux;
        const cadre = champ.getBoundingClientRect();
        for (const e of erreurs) {
            if (ignorees.has(cle(e)) || (e.type === 'orthographe' && motsAjoutes.has(e.mot))) continue;
            for (const r of plage(liste, e.debut, e.fin)?.getClientRects() || []) {
                if (r.bottom > cadre.bottom + 1 || r.top < cadre.top - 1 || r.width < 1) continue;
                const trait = document.createElement('div');
                trait.className = 'trait ' + e.type;
                Object.assign(trait.style, { left: r.left + 'px', top: r.bottom - 2 + 'px', width: r.width + 'px' });
                calque.append(trait);
                zones.push({ r, erreur: e });
            }
        }
        copie?.remove();
    }

    async function analyser() {
        const element = champ, numero = ++tour;
        if (!element || !permis) return;
        const lu = lire(element);
        const r = lu.texte.trim() && lu.texte.length <= 20000
            ? await chrome.runtime.sendMessage({ vers: 'fond', texte: lu.texte }).catch(() => null) : { erreurs: [] };
        if (numero !== tour || element !== champ || !permis || !r?.erreurs) return;
        // Pas de double soulignement : Chromium garde la main sur l'espagnol, l'italien et le reste.
        if (lu.texte.trim()) {
            orthographeInitiale ??= element.spellcheck;
            element.spellcheck = !!r.autreLangue && orthographeInitiale;
        }
        ({ texte, morceaux } = lu);
        erreurs = r.erreurs.map(e => ({ ...e, mot: texte.slice(e.debut, e.fin) }));
        dessiner();
    }

    const planifier = () => { clearTimeout(minuterie); minuterie = setTimeout(analyser, 600); };
    const fermer = () => bulle.replaceChildren();

    function remplacer(e, valeur) {
        fermer();
        champ.focus();
        if (champ instanceof HTMLTextAreaElement) {
            if (champ.value.slice(e.debut, e.fin) !== e.mot) return;
            champ.setSelectionRange(e.debut, e.fin);
        } else {
            const r = plage(morceaux, e.debut, e.fin);
            if (!r || r.toString().replace(/\u00a0/g, ' ') !== e.mot.replace(/\u00a0/g, ' ')) return;
            getSelection().removeAllRanges();
            getSelection().addRange(r);
        }
        // Comme une frappe : la mise en forme, l'annulation (Ctrl+Z) et les éditeurs du site suivent.
        document.execCommand('insertText', false, valeur);
        analyser();
    }

    async function ouvrir(zone) {
        const e = zone.erreur, cadre = document.createElement('div');
        cadre.className = 'bulle';
        cadre.dir = t('@@bidi_dir');
        orbaPolice();
        const message = document.createElement('div');
        message.className = 'message';
        message.textContent = e.message || t('motInconnu');
        message.dir = 'auto';
        cadre.append(message);
        const bouton = (libelle, action, classe = '') => {
            const b = document.createElement('button');
            b.textContent = libelle;
            b.className = classe;
            b.addEventListener('mousedown', ev => ev.preventDefault());   // le champ garde le curseur
            b.addEventListener('click', action);
            cadre.append(b);
        };
        const placer = () => {
            cadre.style.left = Math.max(8, Math.min(zone.r.left, innerWidth - cadre.offsetWidth - 8)) + 'px';
            const dessous = zone.r.bottom + 8;
            cadre.style.top = (dessous + cadre.offsetHeight > innerHeight ? Math.max(8, zone.r.top - cadre.offsetHeight - 8) : dessous) + 'px';
        };
        const remplir = propositions => {
            cadre.querySelectorAll('button').forEach(b => b.remove());
            propositions.slice(0, 5).forEach(p => bouton(p || t('supprimer'), () => remplacer(e, p), 'proposition'));
            bouton(t('ignorer'), () => { ignorees.add(cle(e)); fermer(); dessiner(); });
            if (e.type === 'orthographe') bouton(t('ajouter'), async () => {
                fermer();
                await chrome.storage.local.set({ dictionnaire: [...motsAjoutes.add(e.mot)] });
                dessiner();
            });
            placer();
        };
        bulle.replaceChildren(cadre);
        remplir(e.propositions);
        if (!e.propositions.length && e.type === 'orthographe' && e.langue === 'fr') {
            const p = await chrome.runtime.sendMessage({ vers: 'fond', mot: e.mot }).catch(() => []);
            if (cadre.isConnected && Array.isArray(p)) remplir(p);
        }
    }

    function adopter(cible) {
        const nouveau = champDe(cible);
        if (!nouveau || nouveau === champ) return;
        rendre();
        champ = nouveau;
        erreurs = [];
        fermer();
        dessiner();
        if (!hote.isConnected) document.documentElement.append(hote);
        planifier();
    }
    addEventListener('focusin', ev => adopter(ev.composedPath()[0]), true);
    addEventListener('input', ev => {
        adopter(ev.composedPath()[0]);
        if (champDe(ev.composedPath()[0]) !== champ || !champ) return;
        erreurs = [];   // les positions ne sont plus justes
        fermer();
        dessiner();
        planifier();
    }, true);
    addEventListener('click', ev => {
        if (ev.composedPath().includes(hote)) return;
        adopter(ev.composedPath()[0]);   // champ déjà actif avant l'arrivée du correcteur
        fermer();
        const zone = zones.find(z => ev.clientX >= z.r.left && ev.clientX <= z.r.right && ev.clientY >= z.r.top && ev.clientY <= z.r.bottom + 3);
        if (zone) ouvrir(zone);
    }, true);
    addEventListener('keydown', ev => { if (ev.key === 'Escape') fermer(); }, true);
    const suivre = () => requestAnimationFrame(() => { fermer(); dessiner(); });
    addEventListener('scroll', ev => { if (ev.target !== hote) suivre(); }, true);
    addEventListener('resize', suivre);
    adopter(document.activeElement);
    regler();
})();
