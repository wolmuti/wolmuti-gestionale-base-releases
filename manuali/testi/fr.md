---
lang: fr
titolo: Wolmuti Gestionale Base
sottotitolo: Manuel d'utilisation
descrizione: Le logiciel de gestion gratuit pour les petites entreprises italiennes : clients, stock, devis, bons de livraison, factures électroniques, échéances et sauvegardes.
versione: Version
data: Janvier 2027
indice: Sommaire
file: Manuel-Wolmuti-Gestionale-Base
---
# Introduction

! Version BÊTA | C'est une version d'essai gratuite, qui peut contenir des erreurs. Fais des sauvegardes régulières et vérifie les documents avant de les envoyer. Le programme est fourni sans garantie, dans les limites de la loi (chapitre 17).

**Wolmuti Gestionale Base** s'adresse aux artisans, commerces, indépendants et petites entreprises qui ont un numéro de TVA italien. Il fonctionne sous Windows, macOS et Linux, en italien, anglais, français, portugais et espagnol. Pour travailler, il ne faut ni abonnement ni Internet.

## Ce que tu peux faire

- Tenir la liste des **clients et fournisseurs**, avec contrôle du numéro de TVA et du code fiscal italiens.
- Gérer les **articles et le stock** : prix, TVA, quantités et stock minimum.
- Créer des **devis, bons de livraison, factures et avoirs**, en passant de l'un à l'autre sans rien réécrire.
- Préparer le fichier XML de la **facture électronique** italienne (FatturaPA).
- Imprimer les documents ou les enregistrer en PDF avec ton logo.
- Suivre les **encaissements et paiements** et leurs échéances.
- Travailler à **plusieurs**, chacun avec son accès, même depuis plusieurs ordinateurs en réseau.
- Faire des **sauvegardes** et exporter toutes les données.

## Où sont tes données

Clients, articles et factures restent sur ton ordinateur, dans un seul fichier (`gestionale.db`). Sous Windows, il se trouve dans `C:\ProgramData\Gestionale Base`, sauf si tu choisis un autre dossier. En réseau, les données sont sur l'ordinateur qui sert de serveur.

> Si tu utilisais « Basic Business Manager » | C'est le même programme avec un nouveau nom. Lors de la mise à jour, les données restent où elles sont. À la première ouverture, tu dois accepter les nouvelles conditions d'utilisation.

> Les écrans de ce manuel | Ils montrent une entreprise inventée, « Arredi Esempio Srl », avec des clients et des montants inventés.

# Installation

Télécharge le fichier adapté à ton ordinateur sur wolmuti.com. Chaque fichier existe aussi en .zip, avec instructions et licences.

| Système | Fichier | Comment l'installer
| Windows 10 et 11 | `windows_x64-setup.exe`. Pour les PC avec processeur ARM : `windows_arm64-setup.exe` | Double-clique, choisis la langue, lis les conditions et suis les étapes.
| macOS (Apple Silicon et Intel) | `macos_universal.dmg` | Ouvre le fichier et fais glisser le programme dans Applications.
| Ubuntu, Debian, Mint | `.deb` | Double-clique, ou lance `sudo apt install ./nom-du-fichier.deb`
| Fedora, openSUSE | `.rpm` | Double-clique, ou lance `sudo dnf install ./nom-du-fichier.rpm`
| Autres versions de Linux | `.AppImage` | Rends le fichier exécutable dans ses propriétés, puis ouvre-le.

! Avertissements à la première ouverture | Le programme n'est pas encore signé numériquement. Sous Windows, si « Windows a protégé votre ordinateur » s'affiche, clique sur « Informations complémentaires », puis sur « Exécuter quand même ». Sous macOS, si le programme ne s'ouvre pas, va dans Réglages Système › Confidentialité et sécurité et clique sur « Ouvrir quand même ». Télécharge le programme uniquement sur wolmuti.com.

## Mettre à jour

Quand une nouvelle version sort, un avis s'affiche en haut : clique sur {aggiorna_ora}. Tu peux aussi vérifier depuis {impostazioni} › {informazioni} avec {cerca_e_installa_aggiornamenti}. Avant la mise à jour, le programme enregistre une copie des données dans le dossier des sauvegardes.

! Si tu travailles en réseau | Mets à jour le serveur et tous les postes en même temps. Des versions différentes peuvent mal fonctionner ensemble.

## Désinstaller

Si tu désinstalles le programme, les données restent sur l'ordinateur. Sous Windows, tu peux choisir de les supprimer : le programme demande deux confirmations, car elles sont irrécupérables.

# Première ouverture

La première fois, le programme te guide en trois étapes. Tu peux choisir la langue en haut à droite.

## Conditions d'utilisation

Lis les conditions et coche les deux cases obligatoires : l'acceptation et l'approbation des clauses indiquées. La troisième case est facultative et active les statistiques d'utilisation (chapitre 15). Clique sur {accetto_e_continuo}. Si tu n'es pas d'accord, clique sur {non_accetto_chiudi}.

[[licenza|piccola]] Les conditions d'utilisation à la première ouverture

## Comment tu veux utiliser le programme

| Choix | Quand l'utiliser
| {uso_su_un_solo_computer} | Tu travailles sur un seul poste. C'est le choix le plus courant.
| {server_per_piu_postazioni} | Cet ordinateur conserve les données et les partage avec les autres du bureau. Il doit rester allumé pendant que les autres travaillent.
| {postazione_collegata_a_un_server} | Les données sont sur un autre ordinateur du bureau, déjà configuré comme serveur. Il te faut son adresse.

Tu peux garder le dossier des données proposé ou en choisir un autre avec {sfoglia}.

[[modalita|piccola]] Le choix du mode d'utilisation

## Créer l'administrateur

L'administrateur gère les données de l'entreprise, les utilisateurs et les sauvegardes. Choisis le nom d'utilisateur, saisis le prénom et le nom et un mot de passe d'au moins 8 caractères, puis clique sur {crea_e_accedi}.

[[amministratore|piccola]] La création de l'administrateur

! Garde bien le mot de passe | Les mots de passe ne peuvent être ni lus ni récupérés. Un administrateur peut réinitialiser celui des autres utilisateurs, mais au moins un administrateur doit se souvenir du sien.

# Connexion et page d'accueil

Saisis ton nom d'utilisateur et ton mot de passe, puis clique sur {accedi}. Après 5 tentatives erronées, la connexion est bloquée pendant 15 minutes.

[[accesso|piccola]] L'écran de connexion

## Le menu

À gauche se trouvent les fonctions de travail : {inizio}, {clienti}, {fornitori}, {articoli}, {movimenti}, {preventivi}, {ddt}, {fatture}, {note_di_credito} et {scadenzario}. En dessous, il y a {registro}, {guida_e_video}, {impostazioni} et {assistenza}. Tout en bas figure ton nom avec le bouton {esci}.

La barre du bas affiche la version, le lien pour signaler un problème, les mises à jour et la langue.

## La page d'accueil

- Le **chiffre d'affaires** de l'année et du mois, hors TVA.
- Ce qu'il reste **à encaisser** et, en rouge, les **encaissements en retard** à relancer.
- Ce que tu dois **payer aux fournisseurs** et le nombre de devis ouverts.
- Le graphique du chiffre d'affaires mois par mois.
- Les articles **sous le stock minimum**, à recommander.

[[inizio]] La page d'accueil

# Données de l'entreprise, logo et couleur

Avant de créer des documents, ouvre {impostazioni} et remplis {dati_aziendali}. Ces données figurent sur les documents imprimés et dans la facture électronique.

1. Saisis la raison sociale ou, pour une entreprise individuelle, le prénom et le nom.
2. Saisis le numéro de TVA et le code fiscal. S'ils sont faux, le champ devient rouge.
3. Choisis le régime fiscal. Avec le régime forfaitaire (RF19), les nouvelles lignes sont créées sans TVA, avec la nature N2.2, et la mention légale figure à l'impression. Si tes recettes sont entre 85 000 et 100 000 € et que tu dois appliquer la TVA, active {forfettario_con_iva}.
4. Complète l'adresse, l'inscription REA, les contacts, la PEC (e-mail certifié), l'IBAN et la banque. L'IBAN figure sur les factures payées par virement.
5. Dans les notes de bas de page, tu peux écrire tes conditions de vente.
6. Clique sur {salva_impostazioni}.

[[impostazioni]] Les données de l'entreprise

## Logo et couleur

Dans {logo_e_colori}, clique sur {scegli_logo} et sélectionne une image PNG, JPG, SVG ou WebP. Choisis ensuite la couleur des documents imprimés. Le logo s'affiche aussi en haut du menu. À la fin, clique sur {salva_impostazioni}.

[[logo-utenti]] Logo, couleur des documents et utilisateurs

# Clients et fournisseurs

{clienti} et {fornitori} fonctionnent de la même façon. En haut, tu peux rechercher par nom, numéro de TVA ou commune. Avec {esporta_csv}, tu ouvres la liste dans Excel ou LibreOffice.

[[clienti]] La liste des clients

## Ajouter un client

1. Clique sur {nuovo_cliente}.
2. Pour une entreprise, saisis la raison sociale. Pour un particulier, saisis le prénom, le nom et le code fiscal.
3. Complète le numéro de TVA, l'adresse, le code postal, la commune et le sigle de la province.
4. Pour la facture électronique, saisis le code destinataire SDI (7 caractères) ou la PEC. Le SDI est le système d'échange de l'administration fiscale italienne. Si tu ne les as pas, laisse vide : le programme utilise 0000000.
5. Choisis le paiement par défaut et les jours pour le paiement. Ils servent à calculer l'échéance des factures.
6. Clique sur {salva}.

[[cliente]] La fiche d'un client

> À la fois client et fournisseur | Si une entreprise est les deux, choisis {cliente_e_fornitore_2} dans le champ {tipo} : elle apparaîtra dans les deux listes. Pour les clients étrangers, change le pays : les contrôles italiens ne s'appliquent pas.

Pour modifier une fiche, clique sur sa ligne. Un client ou un fournisseur lié à des documents ne peut pas être supprimé.

# Articles et stock

{articoli} contient les produits et services avec prix, TVA et stock. Le stock est vert s'il suffit, rouge si l'article est à recommander.

[[articoli]] La liste des articles

Clique sur {nuovo_articolo} et remplis :

- le **code**, qui doit être unique, la **description** et l'**unité de mesure** (PZ pour les pièces, KG, H pour les heures…) ;
- le **prix de vente** hors TVA et, si tu veux, le coût d'achat ;
- le **taux de TVA**. Avec une TVA à 0 %, indique aussi la nature, par exemple N2.2 pour le régime forfaitaire ;
- le **type** : produit, si tu veux suivre son stock, ou service ;
- le **stock minimum** et le **stock initial**, pour les produits seulement ;
- le **fournisseur habituel**.

[[articolo]] La fiche d'un article

## Mouvements de stock

Les bons de livraison et les factures diminuent le stock automatiquement. Dans {movimenti}, tu enregistres tout le reste.

| Opération | Exemple | Effet
| Entrée | Marchandise reçue ou retournée | Augmente le stock
| Sortie | Usage interne, marchandise cassée ou perdue | Diminue le stock
| Correction d'inventaire | Comptage de fin d'année | Saisis la quantité comptée : le programme calcule la différence

Choisis l'article, l'opération, la quantité, la date et le motif, puis clique sur {registra_movimento}. Les mouvements créés par un document ne changent que si tu modifies ou supprimes le document.

[[movimenti]] Les mouvements de stock

## Importer depuis les factures reçues

Si un fournisseur t'envoie une facture électronique, tu n'as pas à retaper les articles. Dans {articoli}, appuie sur {importa_da_fatture}.

1. Appuie sur {scegli_le_fatture} et sélectionne les fichiers, même plusieurs à la fois. Les fichiers .xml et les fichiers signés .xml.p7m conviennent.
2. Ouvre chaque facture avec {vedi_righe}. Pour chaque ligne, le programme propose un nouvel article ou celui que tu as déjà. Frais, remises et notes sont sur {non_importare}.
3. Si besoin, change l'article, le code ou la quantité. Par exemple, pour 2 boîtes de 100 pièces écris 200 : le coût est recalculé.
4. Choisis s'il faut ajouter les quantités au stock et mettre à jour les coûts. Pour les nouveaux articles, tu peux indiquer une marge pour le prix de vente.
5. Appuie sur le bouton pour importer les factures.

[[importa]] Les lignes d'une facture reçue, avant de les importer

- Le prix de la facture va dans le **coût d'achat**, remises de ligne comprises. Les prix de vente que tu as déjà ne changent pas.
- La même facture ne s'importe pas deux fois, même depuis un autre poste.
- Le programme retient les articles que tu choisis et les propose pour la facture suivante du même fournisseur.
- Avec {annulla_importazione}, tu retires du stock les entrées d'une facture. Les articles et les coûts restent.
- Les avoirs ne s'importent pas : si tu as rendu la marchandise, enregistre une sortie dans {movimenti}.

! Vérifie avant d'importer | Si tu as déjà ajouté à la main la marchandise d'une facture, décoche {carica_quantita}. Le programme lit les fichiers signés mais ne vérifie pas la signature.

# Devis, bons de livraison, factures et avoirs

Chaque type de document a sa liste. Tu peux choisir l'année, rechercher par client ou numéro et exporter en CSV.

[[fatture]] La liste des factures, avec le paiement et l'état de la facture électronique

## Créer un document

1. Ouvre la liste et clique sur le bouton pour en créer un nouveau.
2. Choisis le client. Le paiement et l'échéance viennent de sa fiche.
3. Vérifie la date. Le numéro est attribué à l'enregistrement.
4. Saisis l'objet. Sur les factures, il figure aussi dans le fichier XML.
5. Clique sur {aggiungi_riga}. Choisis un article, ou laisse « libre » et saisis la description.
6. Indique la quantité, la remise et la TVA. Les totaux se mettent à jour automatiquement.
7. Clique sur {salva}.

[[preventivo]] Un devis

## D'un document à l'autre

- Depuis un devis : {crea_ddt} ou {crea_fattura}.
- Depuis un bon de livraison : {crea_fattura}.
- Depuis une facture : {crea_nota_di_credito}, déjà lié à la facture d'origine.

Le stock n'est diminué qu'une seule fois : par le bon de livraison s'il existe, sinon par la facture. L'avoir remet la marchandise en stock.

## Les champs de chaque document

| Document | Champs en plus
| Devis | État : ouvert, envoyé, accepté, refusé, traité
| Bon de livraison | Motif du transport, nombre de colis, aspect des biens, port
| Facture | Paiement, échéance, état de l'envoi au SDI, timbre fiscal
| Avoir | Numéro et date de la facture concernée

> Numérotation | Chaque année, la numérotation repart de 1. Les factures et les avoirs partagent la même numérotation. Le programme n'accepte pas deux numéros identiques.

> Langue des documents | Les documents imprimés et la facture électronique restent toujours en italien, même si tu utilises le programme dans une autre langue.

# Facture électronique

Le programme prépare le fichier XML au format FatturaPA (FPR12) de l'administration fiscale italienne (Agenzia delle Entrate). **Il ne l'envoie pas tout seul** : c'est toi qui le déposes.

[[fattura]] Une facture avec les boutons pour l'imprimer et créer le fichier XML

1. Ouvre la facture enregistrée et clique sur {genera_xml_fatturapa}.
2. S'il manque une donnée obligatoire, le programme t'indique laquelle. Corrige-la et réessaie.
3. Choisis où enregistrer le fichier. Le nom est déjà le bon, par exemple `IT04123456784_00001.xml`.
4. Dépose le fichier sur le portail « Fatture e Corrispettivi » de l'administration fiscale italienne, ou transmets-le à ton intermédiaire ou à ton comptable.
5. Dans la facture, mets à jour {stato_invio_sdi} : Envoyée, puis Remise ou Rejetée.

! Factures déjà envoyées | Une facture envoyée ou remise ne peut pas être supprimée : pour la corriger, crée un avoir. Si le SDI la rejette, corrige les données, recrée le fichier et dépose-le de nouveau.

## Cas particuliers

- **Régime forfaitaire :** lignes sans TVA, nature N2.2 et mention légale à l'impression. Dès 2027, au-delà de 85 000 € de recettes, la TVA peut être due : demande à ton comptable et, si besoin, active {forfettario_con_iva} dans {impostazioni}.
- **Timbre fiscal de 2 € :** coche la case en bas de la facture. Le programme le conseille quand les opérations sans TVA dépassent 77,47 €.
- **Clients étrangers :** le programme utilise le code destinataire XXXXXXX.
- **Particuliers :** code fiscal à la place du numéro de TVA et code destinataire 0000000.
- **Nouveautés TVA 2027 :** pour les documents datés à partir du 1er janvier 2027, le programme cite les articles du nouveau code italien de la TVA. Le régime RF21 peut être utilisé à partir du 11 janvier 2027.

> Vérifie toujours avec ton comptable | Le programme t'aide à remplir les documents, mais tu restes responsable de leur exactitude et de leur envoi.

# Impression et PDF

Dans un document enregistré, clique sur {stampa_pdf}. L'aperçu montre ton logo, les lignes, le récapitulatif de la TVA et les données de paiement. Clique sur {stampa_o_salva_pdf}, puis choisis l'imprimante ou « Enregistrer au format PDF ».

[[stampa]] Une facture imprimée

> Copie de courtoisie | Le PDF d'une facture n'est qu'une copie pour le client. L'original est le fichier XML transmis au SDI.

# Échéancier

Il rassemble ce que tu dois encaisser et ce que tu dois payer. En haut s'affichent les totaux et le solde prévu.

- Les échéances des factures émises se créent automatiquement.
- Tu peux ajouter des factures de fournisseurs, des impôts, des loyers et autres : remplis le cadre et clique sur {aggiungi}.
- Quand l'argent entre ou sort, clique sur {segna_saldato}. Avec {riapri}, tu annules.
- Les échéances passées et non payées sont signalées en rouge.

[[scadenzario]] L'échéancier

# Utilisateurs et autorisations

Il vaut mieux que chaque personne ait son propre utilisateur.

| Rôle | Ce qu'il peut faire
| Administrateur | Tout : données de l'entreprise, utilisateurs, réseau, sauvegardes et travail quotidien
| Opérateur | Clients, fournisseurs, stock, documents et échéances. Dans {il_mio_account}, il change son mot de passe, la langue et le thème

Dans {impostazioni} › {utenti}, clique sur {nuovo_utente}, remplis les champs et clique sur {salva_utente}. Avec {modifica}, tu changes le rôle, réinitialises le mot de passe ou désactives l'utilisateur sans le supprimer.

Chacun peut changer son mot de passe dans {cambia_la_tua_password}. Après le changement, les autres ordinateurs connectés avec cet utilisateur doivent se reconnecter.

# Travailler en réseau

Un ordinateur sert de **serveur** et conserve les données. Les autres sont des **postes** qui s'y connectent. Tu peux mélanger Windows, macOS et Linux.

## Préparer le serveur

1. À la première ouverture, choisis {server_per_piu_postazioni}. Si tu utilises déjà le programme, va dans {impostazioni} › {rete} et clique sur {trasforma_questo_pc_in_server}.
2. Laisse le port 8765, sauf besoin particulier.
3. Si Windows demande d'autoriser l'accès au réseau, autorise-le pour les réseaux privés.
4. Dans {impostazioni} › {rete}, lis l'adresse du serveur, par exemple `192.168.1.20:8765`.

## Connecter un poste

1. Installe le programme sur l'autre ordinateur.
2. À la première ouverture, choisis {postazione_collegata_a_un_server} et saisis l'adresse du serveur.
3. Connecte-toi avec un utilisateur créé sur le serveur.

[[rete]] Les paramètres du réseau

! Utilise uniquement le réseau de ton bureau | Dans cette version, les données entre le serveur et les postes ne sont pas chiffrées. N'utilise pas de Wi-Fi public et ne rends pas le serveur accessible depuis Internet.

Le serveur doit rester allumé pendant que les autres travaillent. Les sauvegardes se font sur le serveur.

# Sauvegardes et exportation

[[backup]] Les sauvegardes et les informations sur le programme

## Sauvegarde automatique

Chaque jour, à la première ouverture, le programme enregistre une copie des données et garde les 15 dernières. Pour les voir, clique sur {apri_cartella_backup_automatici}.

## Sauvegarde sur un autre disque

Dans {impostazioni} › {backup}, clique sur {crea_backup_ora} et choisis où l'enregistrer, par exemple sur une clé USB.

! Fais-le au moins une fois par semaine | Les sauvegardes automatiques sont sur le même ordinateur. Si le disque tombe en panne, tu les perds aussi.

## Restaurer

Clique sur {ripristina_da_backup} et choisis le fichier. La restauration **remplace toutes les données actuelles**. C'est aussi la façon de passer à un nouvel ordinateur.

## Tout exporter

{esporta_tutti_i_dati} enregistre clients, articles, documents et échéances dans un fichier JSON, un format ouvert que d'autres programmes peuvent lire.

## Déplacer les données

Avec {sposta_i_dati_in_un_altra}, tu choisis un autre dossier ou un autre disque. Les anciens fichiers restent comme copie.

# Statistiques et confidentialité

Le programme est gratuit. Pour savoir combien de fois il est installé, et sur quels systèmes, il envoie à wolmuti des informations anonymes.

| Quoi | Installations et mises à jour | Statistiques d'utilisation quotidiennes
| Quand | Une fois par installation ou mise à jour | Au maximum une fois par jour
| Ce qu'elles contiennent | Version, système d'exploitation, processeur, langue et pays réglé sur l'ordinateur | Un code aléatoire, version, système d'exploitation, mode d'utilisation et pays réglé sur l'ordinateur
| Au départ | Actives, tu peux les désactiver | Désactivées : elles ne partent que si tu les actives

L'adresse IP n'est pas enregistrée. Les clients, fournisseurs, articles et factures ne sont jamais envoyés. Tu changes tes choix dans {impostazioni} › {statistiche}. Si tu désactives les statistiques quotidiennes, le programme demande aussi la suppression des données déjà envoyées.

[[lingua-statistiche]] Apparence, langue et statistiques

La politique de confidentialité complète est sur wolmuti.com et dans {impostazioni} › {informazioni}.

# Journal, guide et assistance

## Journal

{registro} montre les opérations et les erreurs du programme. Il reste sur ton ordinateur. Les messages sont en italien.

[[registro]] Le journal

## Guide et vidéos

{guida_e_video} contient un guide rapide qui fonctionne sans Internet et les liens vers les vidéos et vers ce manuel.

[[guida]] Le guide rapide

## Demander de l'aide

1. Ouvre {assistenza} et choisis si tu veux signaler un problème, donner un avis ou proposer une idée.
2. Si tu veux une réponse, laisse ton nom et ton e-mail. Ils sont facultatifs.
3. Écris ce que tu faisais, ce qui s'est passé et ce que tu attendais.
4. Si c'est utile, coche la case pour joindre le journal des erreurs.
5. Clique sur {vedi_che_cosa_invio} pour lire tout ce qui sera envoyé.
6. Clique sur {invia_a_wolmuti}.

Sans Internet, utilise {salva_su_file} et envoie-nous le fichier plus tard à support@wolmuti.com.

[[assistenza]] La page d'assistance

# Apparence, langue et conditions

## Thème et langue

Dans {impostazioni} › {aspetto_e_lingua}, choisis le thème clair, sombre ou identique à celui de l'ordinateur, et l'une des cinq langues. Le choix ne vaut que pour cet ordinateur.

[[tema-scuro]] Le thème sombre

## À propos

{informazioni} montre la version, les nouveautés, les conditions d'utilisation et les composants tiers avec leurs licences.

## Les conditions en bref

- Le programme appartient à Fly System di Toto Alex (wolmuti) et s'utilise gratuitement.
- C'est une version BÊTA, fournie sans garantie. Cela ne s'applique pas aux cas où la loi interdit d'exclure la responsabilité.
- Tu es responsable de l'exactitude des documents, de leur envoi et des sauvegardes de tes données.
- La loi italienne s'applique.

C'est le texte complet qui fait foi. Tu le trouves à la première ouverture et dans {impostazioni} › {informazioni}.

# Questions fréquentes

### J'ai oublié mon mot de passe.
Un administrateur peut le réinitialiser depuis {impostazioni} › {utenti} › {modifica}. S'il n'y avait pas d'autre administrateur, écris à support@wolmuti.com.

### La connexion est bloquée.
Après trop de tentatives erronées, attends 15 minutes et réessaie.

### Le champ du numéro de TVA est rouge.
Le numéro n'est pas valide : vérifie les 11 chiffres. Pour un client étranger, choisis d'abord le pays.

### J'ai fait une erreur dans une facture déjà envoyée.
Ouvre la facture, clique sur {crea_nota_di_credito}, puis crée la facture correcte.

### Le SDI a rejeté la facture.
Lis le motif dans le reçu. Souvent, c'est le code destinataire, le numéro de TVA ou l'adresse qui est faux. Corrige, recrée le fichier XML et dépose-le de nouveau.

### Le stock d'un article est faux.
Dans {movimenti}, enregistre une correction d'inventaire avec la quantité que tu as comptée.

### Un poste ne se connecte pas au serveur.
Vérifie que le serveur est allumé avec le programme ouvert, que l'adresse est correcte et que le pare-feu autorise le programme sur les réseaux privés.

### Je change d'ordinateur : comment transférer mes données ?
Sur l'ancien ordinateur, fais une sauvegarde sur une clé USB. Sur le nouveau, installe le programme, termine la première ouverture et clique sur {ripristina_da_backup}.
