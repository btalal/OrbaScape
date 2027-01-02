# OrbaScape : identite et theme Orba appliques a l'arbre Chromium apres les patchs de Helium.
# Licence GPL-3.0. Chaque modification doit trouver son ancre : sinon la preparation echoue tout de suite.
import base64
import hashlib
import json
import re
import shutil
from pathlib import Path

ICI = Path(__file__).resolve().parent
BRANDING = ICI / 'branding'
EXT = ICI / 'orbaprof'


def edit(tree, rel, old, new, regex=False, count=0):
    path = tree / rel
    text = path.read_text(encoding='utf-8')
    if regex:
        text, n = re.subn(old, new, text, count=count)
    else:
        n = text.count(old)
        text = text.replace(old, new, count or -1)
    if not n:
        raise RuntimeError(f'OrbaScape : ancre introuvable dans {rel} : {old!r}')
    path.write_text(text, encoding='utf-8', newline='\n')


# ---------------------------------------------------------------- logo
def logo(helium_repo):
    """Remplace les images de Helium avant leur copie dans l'arbre."""
    dest = helium_repo / 'resources' / 'branding'
    for f in BRANDING.iterdir():
        if f.is_file():
            shutil.copyfile(f, dest / f.name)
    shutil.copyfile(BRANDING / 'app_icon' / 'raw.png', dest / 'app_icon' / 'raw.png')


def icones(tree):
    """Icones validees (dessin simplifie jusqu'a 64 px) apres la generation automatique."""
    base = tree / 'chrome/app/theme'
    for t in (16, 24, 48, 64, 128, 256):
        shutil.copyfile(BRANDING / 'icones' / f'orbascape-{t}.png', base / f'chromium/product_logo_{t}.png')
    for dossier, petit, grand in (('default_100_percent', 16, 32), ('default_200_percent', 32, 64)):
        shutil.copyfile(BRANDING / 'icones' / f'orbascape-{petit}.png', base / dossier / 'chromium/product_logo_16.png')
        shutil.copyfile(BRANDING / 'icones' / f'orbascape-{grand}.png', base / dossier / 'chromium/product_logo_32.png')
    shutil.copyfile(BRANDING / 'icones' / 'orbascape.ico', base / 'chromium/win/chromium.ico')


# ---------------------------------------------------------------- nom
def sans_entete(path, avant):
    """La substitution ajoute une declaration XML ; certains outils (accueil de Helium) la refusent."""
    if not avant.lstrip().startswith('<?xml'):
        texte = re.sub(r'^<\?xml[^>]*\?>\s*', '', path.read_text(encoding='utf-8'))
        path.write_text(texte, encoding='utf-8', newline='\n')


def nom(tree):
    import name_substitution as ns
    import name_substitution_utils as util
    util.add_grit_to_path(tree)
    # "Helium services" designe les serveurs de Helium : on garde leur vrai nom.
    util.REPLACEMENT_REGEXES = [(re.compile(r'\bHelium\b(?![ -]services)'), 'OrbaScape')]
    fp_maps = []
    for path in ns.get_substitutable_files(tree, ['grd', 'grdp']):
        avant = path.read_text(encoding='utf-8')
        if 'Helium' not in avant:
            continue
        r = ns.substitute_grit_file((path, tree, False, False))
        if r:
            fp_maps.append(r)
            sans_entete(path, avant)
    fp = util.merge_fp_maps(fp_maps)
    if not fp:
        raise RuntimeError('OrbaScape : aucun texte "Helium" trouve dans les fichiers grd')
    for path in ns.get_substitutable_files(tree, ['xtb']):
        ns.substitute_xtb_file((path, tree, fp, False, False))

    edit(tree, 'chrome/app/theme/chromium/BRANDING', 'Helium', 'OrbaScape')
    modes = 'chrome/install_static/chromium_install_modes.h'
    for old, new in (('L"imput"', 'L"OrbaTech"'), ('L"Helium"', 'L"OrbaScape"'), ('"helium"', '"orbascape"'),
                     ('L"HeliumHTM"', 'L"OrbaScapeHTM"'), ('L"HeliumPDF"', 'L"OrbaScapePDF"'),
                     ('L"Helium HTML Document"', 'L"OrbaScape HTML Document"'),
                     ('L"Helium PDF Document"', 'L"OrbaScape PDF Document"'),
                     ('{FB68A146-637A-48C2-A0C4-1565DE45FEBD}', '{7C1E5B0A-2D4F-4E8B-9B61-3A0F6C2D8E41}'),
                     ('0xE9852F6C', '0x4B7D19C3')):
        edit(tree, modes, old, new)
    for rel in ('chrome/installer/setup/installer_crash_reporter_client.cc',
                'components/policy/tools/generate_policy_source.py',
                'components/policy/tools/template_writers/writer_configuration.py'):
        edit(tree, rel, r'(Policies\\+)Helium', r'\1OrbaScape', regex=True)


# ---------------------------------------------------------------- couleurs
RAMPES = {
    'neutre': {0: '000000', 4: '02061a', 6: '03091e', 10: '071336', 20: '16244a', 30: '2c3a60', 50: '5f6c90',
               70: '9ba6c4', 80: 'bfc7de', 90: 'e1e6f5', 95: 'f0f3fc', 100: 'ffffff'},
    'primaire': {0: '000000', 10: '00174d', 20: '00287a', 30: '003fb0', 40: '0062d6', 50: '0078ff', 60: '2e9bff',
                 70: '00c4f0', 80: '00e5ff', 90: 'c2f6ff', 95: 'e4fbff', 100: 'ffffff'},
    'violet': {0: '000000', 10: '1d0057', 20: '31008a', 30: '4b3dff', 40: '6b3fd6', 50: '8a4bf0', 60: 'a64dff',
               80: 'cba0ff', 90: 'ecdcff', 100: 'ffffff'},
    'alerte': {0: '000000', 10: '3f0018', 30: '8c0f42', 40: 'c2185b', 60: 'ff5c93', 80: 'ff9cbb', 90: 'ffd9e3',
               100: 'ffffff'},
}
FAMILLES = {'Primary': 'primaire', 'Secondary': 'neutre', 'Tertiary': 'violet', 'Neutral': 'neutre',
            'NeutralVariant': 'neutre', 'Error': 'alerte'}


def teinte(rampe, ton):
    pts = sorted(RAMPES[rampe].items())
    for (a, ca), (b, cb) in zip(pts, pts[1:]):
        if a <= ton <= b:
            f = (ton - a) / (b - a)
            return [round(int(ca[i:i + 2], 16) * (1 - f) + int(cb[i:i + 2], 16) * f) for i in (0, 2, 4)]
    raise ValueError(ton)


def couleurs(tree):
    def remplace(m):
        r, g, b = teinte(FAMILLES[m.group(1)], int(m.group(2)))
        return f'mixer[kColorRef{m.group(1)}{m.group(2)}] = {{SkColorSetRGB(0x{r:02X}, 0x{g:02X}, 0x{b:02X})}};'

    edit(tree, 'ui/color/ref_color_mixer.cc',
         r'mixer\[kColorRef(Primary|Secondary|Tertiary|NeutralVariant|Neutral|Error)(\d+)\] = \{SkColorSetRGB\([^)]*\)\};',
         remplace, regex=True)
    # Theme colore (et non gris) et sombre par defaut.
    edit(tree, 'chrome/browser/themes/theme_service.cc',
         r'profile_->GetPrefs\(\)->SetBoolean\(prefs::kGrayscaleThemeEnabled,\s*true\);', '', regex=True)
    edit(tree, 'chrome/browser/themes/theme_service.cc',
         r'(prefs::kBrowserColorScheme,\s*std::to_underlying\(ThemeService::BrowserColorScheme::)kSystem',
         r'\1kDark', regex=True)
    # Menus : fond nuit, ligne choisie en verre, texte lavande. Ajoute en dernier pour l'emporter.
    mix = 'chrome/browser/ui/color/chrome_color_mixers.cc'
    edit(tree, mix, '#include "ui/color/color_provider_utils.h"\n',
         '#include "ui/color/color_id.h"\n#include "ui/color/color_mixer.h"\n'
         '#include "ui/color/color_provider.h"\n#include "ui/color/color_provider_utils.h"\n'
         '#include "ui/color/color_recipe.h"\n')
    edit(tree, mix, '''  if (key.app_controller) {
    key.app_controller->AddColorMixers(provider, key);
  }
''', '''  if (key.app_controller) {
    key.app_controller->AddColorMixers(provider, key);
  }

  // OrbaScape : theme Orba des menus.
  if (key.color_mode == ui::ColorProviderKey::ColorMode::kDark) {
    ui::ColorMixer& orba = provider->AddMixer();
    orba[ui::kColorMenuBackground] = {SkColorSetRGB(0x05, 0x0C, 0x26)};
    orba[ui::kColorMenuItemBackgroundSelected] = {
        SkColorSetARGB(0x33, 0xFF, 0xFF, 0xFF)};
    orba[ui::kColorMenuItemForegroundSelected] = {
        SkColorSetRGB(0xE6, 0xD4, 0xFF)};
  }
''')


# ---------------------------------------------------------------- formes, gras et halo natifs
def natif(tree):
    lp = 'ui/views/layout/layout_provider.cc'
    # Avant les rayons de Helium, pour l'emporter.
    edit(tree, lp, '  if (const auto helium_radius = GetHeliumCornerRadius(id)) {', '''  // OrbaScape : coins arrondis des menus et des fenetres.
  if (id == ShapeContextTokens::kMenuRadius) {
    return 18;
  }
  if (id == ShapeContextTokens::kDialogRadius) {
    return 24;
  }
  if (const auto helium_radius = GetHeliumCornerRadius(id)) {''')

    item = 'ui/views/controls/menu/menu_item_view.cc'
    edit(tree, item, 'const int title_width = gfx::GetStringWidth(title_, font_list);',
         'const int title_width = gfx::GetStringWidth(\n      title_, font_list.DeriveWithWeight(gfx::Font::Weight::BOLD));')
    edit(tree, item, 'canvas->DrawStringRectWithFlags(title(), font_list, colors.fg_color,',
         'canvas->DrawStringRectWithFlags(\n      title(),\n      ShouldPaintAsSelected(mode)\n'
         '          ? font_list.DeriveWithWeight(gfx::Font::Weight::BOLD)\n          : font_list,\n      colors.fg_color,')

    ring = 'ui/views/controls/focus_ring.cc'
    edit(tree, ring, '''  paint.setColor(GetPaintColor(this, !invalid_));
  paint.setStrokeWidth(halo_thickness_);
  canvas->sk_canvas()->drawRRect(ring_rect, paint);''', '''  // OrbaScape : halo diffus de 20 anneaux exterieurs (theme Orba).
  const SkColor base = (invalid_ || color_id_.has_value())
                           ? GetPaintColor(this, !invalid_)
                           : SkColorSetRGB(0x00, 0xE5, 0xFF);
  constexpr float kStep = 6.0f / 20;
  paint.setStrokeWidth(kStep + 0.6f);
  for (int k = 1; k <= 20; ++k) {
    const float f = 1.0f - (k - 1.0f) / 20;
    paint.setColor(SkColorSetA(base, static_cast<U8CPU>(255 * 0.42f * f * f)));
    SkRRect halo = ring_rect;
    halo.outset(kStep * k - kStep / 2, kStep * k - kStep / 2);
    canvas->sk_canvas()->drawRRect(halo, paint);
  }''')
    edit(tree, ring, '''  SetBoundsRect(focus_bounds);''', '''  focus_bounds.Outset(6);  // place du halo OrbaScape
  SetBoundsRect(focus_bounds);''', count=1)


# ---------------------------------------------------------------- pages internes (reglages, historique...)
FOND = '''
/* OrbaScape : fond officiel Orba sur les pages internes. */
@media (prefers-color-scheme: dark) {
  html {
    background: linear-gradient(#03092066, #030920b3),
        url(//resources/images/orba_bg.webp) center / cover fixed #03091e !important;
  }
  body { background: transparent !important; }
}
'''
BOUTON = '''
/* OrbaScape : zoom, halo diffus, texte lavande en gras. */
:host(*) {
  transition: transform 170ms, box-shadow 170ms;
}

:host(:hover:not([disabled])),
:host(:focus-visible) {
  box-shadow: 0 0 1px 1px #00e5ff66, 0 0 3px 2px #00e5ff47, 0 0 6px 3px #00e5ff30,
      0 0 9px 5px #00e5ff1c, 0 0 12px 7px #00e5ff0d;
  color: #e6d4ff;
  font-weight: 700;
  transform: scale(1.06);
}
'''
LIGNE = '''
/* OrbaScape : cartes et lignes en verre. */
@media (prefers-color-scheme: dark) {
  .card {
    background: #ffffff12;
    border-radius: 16px;
    box-shadow: none;
  }

  .cr-row[actionable]:hover,
  .list-item:hover,
  .dropdown-item:hover {
    background: #ffffff26;
    color: #e6d4ff;
    font-weight: 700;
  }
}
'''


def pages(tree):
    def ajoute(rel, css):
        path = tree / rel
        if not path.is_file():
            raise RuntimeError(f'OrbaScape : fichier absent : {rel}')
        with path.open('a', encoding='utf-8', newline='\n') as f:
            f.write(css)

    base = 'ui/webui/resources/cr_elements/'
    ajoute(base + 'cr_shared_vars.css', FOND)
    ajoute(base + 'cr_button/cr_button.css', BOUTON)
    ajoute(base + 'cr_icon_button/cr_icon_button.css', BOUTON.replace('  font-weight: 700;\n', ''))
    ajoute(base + 'cr_shared_style.css', LIGNE)
    ajoute(base + 'cr_shared_style_lit.css', LIGNE)
    shutil.copyfile(EXT / 'orba_bg.webp', tree / 'ui/webui/resources/images/orba_bg.webp')
    edit(tree, 'ui/webui/resources/images/BUILD.gn', '    "add.svg",\n', '    "add.svg",\n    "orba_bg.webp",\n', count=1)


# ---------------------------------------------------------------- OrbaProf integre
def cle():
    return (ICI / 'orbaprof.key.pub').read_text(encoding='ascii').strip()


def identifiant(publique=None):
    h = hashlib.sha256(base64.b64decode(publique or cle())).hexdigest()[:32]
    return ''.join(chr(ord('a') + int(c, 16)) for c in h)


def orbaprof(tree):
    dest = tree / 'third_party/orbaprof'
    shutil.copytree(EXT, dest, dirs_exist_ok=True)
    (dest / 'README.md').unlink(missing_ok=True)
    manifest = json.loads((dest / 'manifest.json').read_text(encoding='utf-8'))
    manifest['key'] = cle()
    manifest['chrome_url_overrides'] = {'newtab': 'newtab.html'}
    (dest / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
    # Memes regles de construction que uBlock, deja embarque par Helium.
    for f in ('BUILD.gn', 'generate_file_list.py'):
        text = (tree / 'third_party/ublock' / f).read_text(encoding='utf-8')
        (dest / f).write_text(text.replace('ublock', 'orbaprof'), encoding='utf-8', newline='\n')

    edit(tree, 'tools/gritsettings/resource_ids.spec', r'("<\(SHARED_INTERMEDIATE_DIR\)/third_party/ublock/ublock_resources\.grd": \{)',
         '"<(SHARED_INTERMEDIATE_DIR)/third_party/orbaprof/orbaprof_resources.grd": {\n'
         '    "META": {"sizes": {"includes": [1000],}},\n    "includes": [2855],\n  },\n  \\1', regex=True)
    ext = 'chrome/browser/extensions/'
    edit(tree, ext + 'BUILD.gn', '    "//third_party/ublock",\n', '    "//third_party/orbaprof",\n    "//third_party/ublock",\n')
    paks = 'chrome/chrome_paks.gni'
    edit(tree, paks, '      "$root_gen_dir/third_party/ublock/resources/ublock_resources.pak",\n',
         '      "$root_gen_dir/third_party/orbaprof/resources/orbaprof_resources.pak",\n'
         '      "$root_gen_dir/third_party/ublock/resources/ublock_resources.pak",\n')
    edit(tree, paks, '      "//third_party/ublock",\n', '      "//third_party/orbaprof",\n      "//third_party/ublock",\n')
    man = ext + 'chrome_component_extension_resource_manager.cc'
    edit(tree, man, '#include "third_party/ublock/resources/grit/ublock_resources_map.h"\n',
         '#include "third_party/orbaprof/resources/grit/orbaprof_resources_map.h"\n'
         '#include "third_party/ublock/resources/grit/ublock_resources_map.h"\n')
    edit(tree, man, '  AddComponentResourceEntries(kUblockResources);\n',
         '  AddComponentResourceEntries(kUblockResources);\n  AddComponentResourceEntries(kOrbaprofResources);\n')
    loader = ext + 'component_loader.cc'
    edit(tree, loader, '#include "third_party/ublock/resources/grit/ublock_resources.h"\n',
         '#include "third_party/orbaprof/resources/grit/orbaprof_resources.h"\n'
         '#include "third_party/ublock/resources/grit/ublock_resources.h"\n')
    edit(tree, loader, '    AddUBlock();\n',
         '    AddUBlock();\n    Add(IDR_ORBAPROF_MANIFEST_JSON,\n        base::FilePath(FILE_PATH_LITERAL("orbaprof")));\n')
    allow = ext + 'component_extensions_allowlist/allowlist.cc'
    edit(tree, allow, '#include "third_party/ublock/resources/grit/ublock_resources.h"\n',
         '#include "third_party/orbaprof/resources/grit/orbaprof_resources.h"\n'
         '#include "third_party/ublock/resources/grit/ublock_resources.h"\n')
    edit(tree, allow, '      helium::kUBlockOriginComponentId,\n',
         f'      helium::kUBlockOriginComponentId,\n      "{identifiant()}",  // OrbaProf\n')
    edit(tree, allow, '    case IDR_UBLOCK_MANIFEST_JSON:\n',
         '    case IDR_UBLOCK_MANIFEST_JSON:\n    case IDR_ORBAPROF_MANIFEST_JSON:\n')


# ---------------------------------------------------------------- OrbaPass-Browser integre
def integree(tree, nom_court, numero, libelle):
    """Extension integree dont les textes sont traduits (_locales) et la cle deja dans le manifeste."""
    maj = nom_court.upper()
    symbole = 'k' + nom_court.capitalize() + 'Resources'
    dest = tree / 'third_party' / nom_court
    shutil.copytree(ICI / nom_court, dest, dirs_exist_ok=True)
    ident = identifiant(json.loads((dest / 'manifest.json').read_text(encoding='utf-8'))['key'])
    for f in ('BUILD.gn', 'generate_file_list.py'):
        text = (tree / 'third_party/ublock' / f).read_text(encoding='utf-8')
        (dest / f).write_text(text.replace('ublock', nom_court), encoding='utf-8', newline='\n')

    def modifier(rel, ancre, texte, **options):
        for cle, valeur in (('{nom_court}', nom_court), ('{symbole}', symbole), ('{maj}', maj),
                            ('{numero}', str(numero)), ('{libelle}', libelle), ('{ident}', ident)):
            texte = texte.replace(cle, valeur)
        edit(tree, rel, ancre, texte, **options)

    modifier('tools/gritsettings/resource_ids.spec', r'("<\(SHARED_INTERMEDIATE_DIR\)/third_party/ublock/ublock_resources\.grd": \{)',
         '"<(SHARED_INTERMEDIATE_DIR)/third_party/{nom_court}/{nom_court}_resources.grd": {\n'
         '    "META": {"sizes": {"includes": [1000],}},\n    "includes": [{numero}],\n  },\n  \\1', regex=True)
    ext = 'chrome/browser/extensions/'
    modifier(ext + 'BUILD.gn', '    "//third_party/ublock",\n', '    "//third_party/{nom_court}",\n    "//third_party/ublock",\n')
    paks = 'chrome/chrome_paks.gni'
    modifier(paks, '      "$root_gen_dir/third_party/ublock/resources/ublock_resources.pak",\n',
         '      "$root_gen_dir/third_party/{nom_court}/resources/{nom_court}_resources.pak",\n'
         '      "$root_gen_dir/third_party/ublock/resources/ublock_resources.pak",\n')
    modifier(paks, '      "//third_party/ublock",\n', '      "//third_party/{nom_court}",\n      "//third_party/ublock",\n')
    man = ext + 'chrome_component_extension_resource_manager.cc'
    modifier(man, '#include "third_party/ublock/resources/grit/ublock_resources_map.h"\n',
         '#include "third_party/{nom_court}/resources/grit/{nom_court}_resources_map.h"\n'
         '#include "third_party/ublock/resources/grit/ublock_resources_map.h"\n')
    modifier(man, '  AddComponentResourceEntries(kUblockResources);\n',
         '  AddComponentResourceEntries(kUblockResources);\n  AddComponentResourceEntries({symbole});\n')
    loader = ext + 'component_loader.cc'
    modifier(loader, '#include "third_party/ublock/resources/grit/ublock_resources.h"\n',
         '#include "third_party/{nom_court}/resources/grit/{nom_court}_resources.h"\n'
         '#include "third_party/ublock/resources/grit/ublock_resources.h"\n')
    # Ses textes sont traduits (_locales) : meme traitement que uBlock.
    modifier(loader, '    AddUBlock();\n', """    AddUBlock();
    Add(IDR_{maj}_MANIFEST_JSON,
        base::FilePath(FILE_PATH_LITERAL("{nom_court}")));
    {
      ComponentExtensionInfo& info = component_extensions_.back();
      std::string error;
      if (!extension_l10n_util::LocalizeExtension(
              info.root_directory, &info.manifest,
              extension_l10n_util::GzippedMessagesPermission::
                  kAllowForTrustedSource,
              &error, true)) {
        LOG(ERROR) << "Failed to localize {libelle}: " << error;
      }
    }
""")
    allow = ext + 'component_extensions_allowlist/allowlist.cc'
    modifier(allow, '#include "third_party/ublock/resources/grit/ublock_resources.h"\n',
         '#include "third_party/{nom_court}/resources/grit/{nom_court}_resources.h"\n'
         '#include "third_party/ublock/resources/grit/ublock_resources.h"\n')
    modifier(allow, '      helium::kUBlockOriginComponentId,\n',
         '      helium::kUBlockOriginComponentId,\n      "{ident}",  // {libelle}\n')
    modifier(allow, '    case IDR_UBLOCK_MANIFEST_JSON:\n',
         '    case IDR_UBLOCK_MANIFEST_JSON:\n    case IDR_{maj}_MANIFEST_JSON:\n')


def orbapass(tree):
    """Extension d'OrbaPass (derivee de KeePassXC-Browser, GPL-3.0) : inactive tant que l'application est absente."""
    integree(tree, 'orbapass', 2857, 'OrbaPass-Browser')


def orbacorrecteur(tree):
    """Correcteur local (Grammalecte et Harper) ; la regle Interdit permet de le couper."""
    integree(tree, 'orbacorrecteur', 2858, 'OrbaCorrecteur')


# ---------------------------------------------------------------- dictionnaires
def dictionnaires(tree):
    """Quatre langues par defaut pour le correcteur de Chromium : francais, anglais, espagnol, italien."""
    rel = 'chrome/browser/spellchecker/spellcheck_factory.cc'
    edit(tree, rel, '#include "build/build_config.h"\n', '#include "base/values.h"\n#include "build/build_config.h"\n')
    edit(tree, rel, r'user_prefs->RegisterListPref\(spellcheck::prefs::kSpellCheckDictionaries\);',
         'user_prefs->RegisterListPref(\n      spellcheck::prefs::kSpellCheckDictionaries,\n'
         '      base::ListValue().Append("fr").Append("en-US").Append("es-ES").Append("it-IT"));', regex=True)


# ---------------------------------------------------------------- Pix Companion (certification Pix)
PIX = 'pgpjajcmfbfdmcgjlbiengidaknopaok'


def pix(tree):
    """Installee depuis le Chrome Web Store (extension officielle, non redistribuee) et mise a jour par lui."""
    rel = 'chrome/browser/extensions/external_provider_impl.cc'
    ancre = '  std::unique_ptr<ExternalProviderImpl> drive_migration_provider('
    edit(tree, rel, '#include "base/values.h"\n',
         '#include "base/values.h"\n#include "extensions/common/extension_urls.h"\n', count=1)
    edit(tree, rel, ancre, '''  // OrbaScape : Pix Companion present par defaut.
  class OrbaPixLoader : public ExternalLoader {
   public:
    void StartLoading() override {
      base::DictValue entry;
      entry.Set(ExternalProviderImpl::kExternalUpdateUrl,
                extension_urls::GetWebstoreUpdateUrl().spec());
      base::DictValue prefs;
      prefs.Set("%s", std::move(entry));
      LoadFinished(std::move(prefs));
    }

   private:
    ~OrbaPixLoader() override = default;
  };
  auto orba_pix_provider = std::make_unique<ExternalProviderImpl>(
      service, base::MakeRefCounted<OrbaPixLoader>(), profile,
      ManifestLocation::kInternal, ManifestLocation::kInternal,
      Extension::FROM_WEBSTORE | Extension::WAS_INSTALLED_BY_DEFAULT);
  orba_pix_provider->set_auto_acknowledge(true);
  provider_list->push_back(std::move(orba_pix_provider));

''' % PIX + ancre, count=1)


# ---------------------------------------------------------------- moteur de recherche
def recherche(tree):
    """Startpage par defaut (Helium : DuckDuckGo). Les suggestions restent coupees, comme dans Helium."""
    edit(tree, 'components/search_engines/template_url_prepopulate_data.cc',
         r'duckduckgo\.id(,\s*/\*use_first_as_fallback=\*/true)', r'startpage.id\1', regex=True)


# ---------------------------------------------------------------- ecran du premier demarrage
NOM = '''<script lang="ts">
    import sombre from "../assets/orbascape-nom-sombre.png";
    import clair from "../assets/orbascape-nom-clair.png";
    let { height = "48px" }: { height?: string } = $props();
</script>

<picture>
    <source media="(prefers-color-scheme: light)" srcset={clair} />
    <img src={sombre} alt="OrbaScape" style:height />
</picture>
'''
ICONE = '''<script lang="ts">
    import icone from "../assets/orbascape.png";
    let { height = "32px" }: { height?: string } = $props();
</script>

<img src={icone} alt="" style:height />
'''


# Premier demarrage : seul OrbaPass est propose, deja integre (rien a installer depuis le Web Store).
GESTIONNAIRE = '''<script lang="ts">
    import { s } from "../lib/strings";
    import { currentPage } from "../lib/onboarding-flow";
    import PageHeader from "../components/PageHeader.svelte";
    import IconLockStar from "../icons/tabler/IconLockStar.svelte";
    import icone from "../assets/orbapass.png";

    const textes: Record<string, [string, string]> = {
        fr: ["OrbaPass est déjà intégré à OrbaScape.",
             "Vos mots de passe restent dans un coffre chiffré sur ce PC, sans compte ni serveur. Ouvrez l'application OrbaPass, puis cliquez sur « Se connecter » dans l'extension."],
        en: ["OrbaPass is already built into OrbaScape.",
             "Your passwords stay in an encrypted vault on this computer, with no account and no server. Open the OrbaPass app, then click “Connect” in the extension."],
        es: ["OrbaPass ya está integrado en OrbaScape.",
             "Sus contraseñas se guardan en una caja fuerte cifrada en este equipo, sin cuenta ni servidor. Abra la aplicación OrbaPass y pulse «Conectar» en la extensión."],
        it: ["OrbaPass è già integrato in OrbaScape.",
             "Le password restano in una cassaforte cifrata su questo computer, senza account né server. Apra l'applicazione OrbaPass, poi prema «Connetti» nell'estensione."],
        ar: ["OrbaPass مدمج مسبقًا في OrbaScape.",
             "تبقى كلمات مرورك في خزنة مشفرة على هذا الحاسوب، دون حساب أو خادم. افتح تطبيق OrbaPass ثم اضغط «اتصال» في الإضافة."],
    };
    const [sousTitre, description] = textes[navigator.language.slice(0, 2)] ?? textes.en;
    const visible = $derived($currentPage === "PasswordManager");
</script>

<div id="password-manager-page" class="onboarding-page" class:visible>
    <div id="password-manager-page-container" class="scrollable-page">
        <PageHeader title={s.password.title} subtitle={sousTitre} Icon={IconLockStar} />

        <div class="page-content">
            <div class="orbapass" dir="auto">
                <img src={icone} alt="" width="42" height="42" />
                <div>
                    <h4>OrbaPass</h4>
                    <p>{description}</p>
                </div>
            </div>
        </div>
    </div>
</div>

<style>
    .page-content {
        display: flex;
        justify-content: center;
        width: 100%;
    }

    .orbapass {
        display: flex;
        gap: 16px;
        align-items: flex-start;
        text-align: start;
        max-width: 560px;
        padding: 20px;
        border-radius: 16px;
        background-color: var(--helium-elevated-5);
    }
</style>
'''


def accueil(tree):
    """L'ecran de Helium dessine son logo lui-meme : la substitution des noms ne le touche pas."""
    racine = tree / 'components/helium_onboarding'
    assets = racine / 'src/assets'
    assets.mkdir(parents=True, exist_ok=True)
    for f in (BRANDING / 'accueil').iterdir():
        shutil.copyfile(f, assets / f.name)
    shutil.copyfile(BRANDING / 'icones' / 'orbascape-128.png', assets / 'orbascape.png')
    shutil.copyfile(BRANDING / 'icones' / 'orbascape-32.png', racine / 'public/favicon.png')
    for nom_fichier, contenu in (('OrbaScapeNom.svelte', NOM), ('OrbaScapeIcone.svelte', ICONE)):
        (racine / 'src/components' / nom_fichier).write_text(contenu, encoding='utf-8', newline='\n')
    for page, composant, ancien, nouveau, fois in (
            ('Welcome', 'OrbaScapeNom', '<HeliumLogo height=', '<OrbaScapeNom height=', 2),
            ('Finish', 'OrbaScapeNom', '<HeliumLogo height=', '<OrbaScapeNom height=', 1),
            ('HeliumServices', 'OrbaScapeIcone', 'Icon={HeliumLogo}', 'Icon={OrbaScapeIcone}', 1)):
        rel = f'components/helium_onboarding/src/pages/{page}.svelte'
        edit(tree, rel, '<script lang="ts">\n',
             f'<script lang="ts">\n    import {composant} from "../components/{composant}.svelte";\n', count=1)
        edit(tree, rel, ancien, nouveau)
        if (tree / rel).read_text(encoding='utf-8').count(nouveau) != fois:
            raise RuntimeError(f'OrbaScape : logo inattendu dans {rel}')
    page = racine / 'src/pages/PasswordManager.svelte'
    if 'PasswordManagerOption' not in page.read_text(encoding='utf-8'):
        raise RuntimeError('OrbaScape : page des gestionnaires de mots de passe inattendue')
    page.write_text(GESTIONNAIRE, encoding='utf-8', newline='\n')
    shutil.copyfile(ICI / 'orbapass' / 'icons' / 'orba_96.png', assets / 'orbapass.png')
    edit(tree, 'components/helium_onboarding/index.html', '<title>Helium Setup</title>',
         '<title>OrbaScape Setup</title>')


def apply(tree, helium_repo, copy_resources):
    tree = Path(tree)
    logo(helium_repo)
    copy_resources()
    icones(tree)
    nom(tree)
    couleurs(tree)
    natif(tree)
    pages(tree)
    orbaprof(tree)
    orbapass(tree)
    orbacorrecteur(tree)
    dictionnaires(tree)
    pix(tree)
    recherche(tree)
    accueil(tree)
    print(f'OrbaScape : identite et theme appliques (OrbaProf {identifiant()})')
