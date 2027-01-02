#!/bin/bash
# Controle rapide (dans le conteneur) : prepare les sources puis ne compile que ce qu'OrbaScape modifie.
set -euo pipefail
. /repo/scripts/shared.sh
setup_environment
fetch_sources false false
apply_patches
apply_domsub
helium_substitution
helium_apply_translations
helium_version
helium_resources
python3 /repo/_orbascape/linux/appliquer.py /repo
write_gn_args
gn_gen
SOURCES=(ui/color/ref_color_mixer.cc ui/views/layout/layout_provider.cc ui/views/controls/focus_ring.cc
    ui/views/controls/menu/menu_item_view.cc chrome/browser/ui/color/chrome_color_mixers.cc
    components/search_engines/template_url_prepopulate_data.cc chrome/browser/spellchecker/spellcheck_factory.cc
    chrome/browser/themes/theme_service.cc chrome/browser/extensions/component_loader.cc
    chrome/browser/extensions/external_provider_impl.cc chrome/browser/extensions/component_extensions_allowlist/allowlist.cc
    chrome/browser/extensions/chrome_component_extension_resource_manager.cc chrome/common/chrome_paths_linux.cc)
cd "$_src_dir"
export SISO_PATH="$_src_dir/third_party/siso/cipd/siso"
cibles=()
for f in "${SOURCES[@]}"; do cibles+=("../../$f^"); done
# -k 0 : continuer apres une erreur pour les voir toutes d'un coup.
"$_src_dir/third_party/depot_tools/autoninja.py" -C out/Default -k 0 \
    third_party/orbaprof:orbaprof third_party/orbapass:orbapass third_party/orbacorrecteur:orbacorrecteur \
    ui/webui/resources components/helium_onboarding:build "${cibles[@]}"
