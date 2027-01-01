// Langue d'un paragraphe, par ses mots les plus courants. En espagnol ou en italien : pas de grammaire.
const MOTS = {
    fr: 'le la les des une est et je tu il elle nous vous ils sont pas que qui dans pour avec sur au aux ce cette mais mon ma mes du suis ai as avons été',
    en: 'the is are was were and of to in that it you he she we they this with for not have has my your be will would can do does an at on but',
    es: 'el los las una es y yo tú él ella nosotros son que en por para con del al pero mi su está estoy hay muy como más fue',
    it: 'il lo gli un è e io lui lei noi voi loro sono che per con del della nel alla ma mio suo sta molto come più questo'
};
const listes = Object.entries(MOTS).map(([l, m]) => [l, new Set(m.split(' '))]);
export function langue(texte) {
    const mots = texte.toLowerCase().match(/[\p{L}]+/gu) || [];
    let [choix, score] = ['fr', 0];
    for (const [l, ensemble] of listes) {
        const n = mots.filter(m => ensemble.has(m)).length;
        if (n > score) [choix, score] = [l, n];
    }
    return choix;
}
