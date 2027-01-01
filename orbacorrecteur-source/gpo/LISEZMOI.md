# Interdire OrbaCorrecteur (GPO)

Valeur DWORD `Interdit` = 1 dans :

    HKEY_LOCAL_MACHINE\SOFTWARE\Policies\OrbaScape\3rdparty\extensions\koicdiblidjnmbfobneopeafngpnhedj\policy

Par GPO : Préférences > Paramètres Windows > Registre. Sous `HKEY_CURRENT_USER`, la règle ne vise que certains comptes.
`interdire-correcteur.reg` et `autoriser-correcteur.reg` (droits administrateur) servent à l'essayer sur un PC.
Redémarrer OrbaScape ou utiliser « Actualiser les règles » dans `chrome://policy`.
