"""Controle rapide : prepare les sources puis ne compile que ce qu'OrbaScape modifie."""
import argparse

import build
from scripts import gn

def main():
    args = argparse.Namespace(tarball=True, arm=False, dev=False, sevenz_path='_use_registry', winrar_path='_use_registry')
    build.prepare_source(args)
    gn.write_args(False, False)
    gn.gen()
    SOURCES = (
        'ui/color/ref_color_mixer.cc', 'ui/views/layout/layout_provider.cc', 'ui/views/controls/focus_ring.cc',
        'ui/views/controls/menu/menu_item_view.cc', 'chrome/browser/ui/color/chrome_color_mixers.cc',
        'components/search_engines/template_url_prepopulate_data.cc',
        'chrome/browser/spellchecker/spellcheck_factory.cc',
        'chrome/browser/themes/theme_service.cc', 'chrome/browser/extensions/component_loader.cc',
        'chrome/browser/extensions/external_provider_impl.cc',
        'chrome/browser/extensions/component_extensions_allowlist/allowlist.cc',
        'chrome/browser/extensions/chrome_component_extension_resource_manager.cc',
    )
    # -k 0 : continuer apres une erreur pour les voir toutes d'un coup.
    gn.autoninja(['-k', '0', 'third_party/orbaprof:orbaprof', 'third_party/orbapass:orbapass', 'third_party/orbacorrecteur:orbacorrecteur', 'ui/webui/resources', 'chrome/install_static:install_static_util',
                  'components/helium_onboarding:build']
                 + [f'../../{s}^' for s in SOURCES])
    print('OrbaScape : controle reussi')


# Indispensable : la substitution des noms relance ce module dans ses sous-processus.
if __name__ == '__main__':
    main()
