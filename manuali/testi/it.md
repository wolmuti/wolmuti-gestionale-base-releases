---
lang: it
titolo: Wolmuti Gestionale Base
sottotitolo: Manuale d'uso
descrizione: Il gestionale gratuito per micro e piccole imprese italiane: clienti, magazzino, preventivi, DDT, fatture elettroniche, scadenze e copie di sicurezza.
versione: Versione
data: Gennaio 2027
indice: Indice
file: Manuale-Wolmuti-Gestionale-Base
---
# Introduzione

! Versione BETA | È una versione di prova gratuita e può contenere errori. Fai copie di sicurezza regolari e controlla i documenti prima di inviarli. Il programma è fornito senza garanzie, nei limiti previsti dalla legge (capitolo 17).

**Wolmuti Gestionale Base** serve ad artigiani, negozi, professionisti e piccole aziende con partita IVA italiana. Funziona su Windows, macOS e Linux, in italiano, inglese, francese, portoghese e spagnolo. Per lavorare non servono abbonamenti né Internet.

## Che cosa puoi fare

- Tenere l'elenco di **clienti e fornitori**, con il controllo di partita IVA e codice fiscale.
- Gestire **articoli e magazzino**: prezzi, IVA, giacenze e scorta minima.
- Creare **preventivi, DDT, fatture e note di credito**, passando dall'uno all'altro senza riscrivere.
- Preparare il file XML della **fattura elettronica** (FatturaPA).
- Stampare i documenti o salvarli in PDF con il tuo logo.
- Controllare **incassi e pagamenti** e le relative scadenze.
- Lavorare in **più persone**, ognuna con il proprio accesso, anche da più computer in rete.
- Fare **copie di sicurezza** ed esportare tutti i dati.

## Dove sono i tuoi dati

Clienti, articoli e fatture restano sul tuo computer, in un solo archivio (`gestionale.db`). Su Windows si trova in `C:\ProgramData\Gestionale Base`, se non scegli un'altra cartella. Se lavori in rete, i dati stanno sul computer che fa da server.

> Se usavi «Gestionale Base» | È lo stesso programma con un nome nuovo. Quando aggiorni, i dati restano dove sono. Al primo avvio devi accettare le nuove condizioni d'uso.

> Le schermate di questo manuale | Mostrano un'azienda inventata, «Arredi Esempio Srl», con clienti e importi inventati.

# Installazione

Scarica il file adatto al tuo computer da wolmuti.com. Ogni file c'è anche in formato .zip, con istruzioni e licenze.

| Sistema | File | Come si installa
| Windows 10 e 11 | `windows_x64-setup.exe`. Per i PC con processore ARM: `windows_arm64-setup.exe` | Fai doppio clic, scegli la lingua, leggi le condizioni e segui i passaggi.
| macOS (Apple Silicon e Intel) | `macos_universal.dmg` | Apri il file e trascina il programma in Applicazioni.
| Ubuntu, Debian, Mint | `.deb` | Doppio clic, oppure `sudo apt install ./nome-del-file.deb`
| Fedora, openSUSE | `.rpm` | Doppio clic, oppure `sudo dnf install ./nome-del-file.rpm`
| Altre versioni di Linux | `.AppImage` | Rendi eseguibile il file dalle sue proprietà, poi aprilo.

! Avvisi al primo avvio | Il programma non è ancora firmato digitalmente. Su Windows, se compare «Windows ha protetto il PC», premi «Ulteriori informazioni» e poi «Esegui comunque». Su macOS, se il programma non si apre, vai in Impostazioni di Sistema › Privacy e sicurezza e premi «Apri comunque». Scarica il programma solo da wolmuti.com.

## Aggiornare

Quando esce una nuova versione compare un avviso in alto: premi {aggiorna_ora}. Puoi anche controllare da {impostazioni} › {informazioni} con {cerca_e_installa_aggiornamenti}. Prima di aggiornare, il programma salva una copia dei dati nella cartella delle copie di sicurezza.

! Se lavori in rete | Aggiorna insieme il server e tutte le postazioni. Versioni diverse possono non funzionare bene tra loro.

## Disinstallare

Disinstallando il programma i dati restano sul computer. Su Windows puoi scegliere di eliminarli: il programma ti chiede conferma due volte, perché non si recuperano.

# Primo avvio

La prima volta il programma ti guida in tre passaggi. In alto a destra puoi scegliere la lingua.

## Condizioni d'uso

Leggi le condizioni e spunta le due caselle obbligatorie: l'accettazione e l'approvazione delle clausole indicate. La terza casella è facoltativa e attiva le statistiche d'uso (capitolo 15). Premi {accetto_e_continuo}. Se non sei d'accordo premi {non_accetto_chiudi}.

[[licenza|piccola]] Le condizioni d'uso al primo avvio

## Come vuoi usare il programma

| Scelta | Quando serve
| {uso_su_un_solo_computer} | Lavori da una sola postazione. È la scelta più comune.
| {server_per_piu_postazioni} | Questo computer conserva i dati e li condivide con gli altri dell'ufficio. Deve restare acceso mentre gli altri lavorano.
| {postazione_collegata_a_un_server} | I dati sono su un altro computer dell'ufficio, già impostato come server. Ti serve il suo indirizzo.

Puoi lasciare la cartella dei dati proposta o sceglierne un'altra con {sfoglia}.

[[modalita|piccola]] La scelta del modo d'uso

## Crea l'amministratore

L'amministratore gestisce i dati dell'azienda, gli utenti e le copie di sicurezza. Scegli il nome utente, scrivi nome e cognome e una password di almeno 8 caratteri, poi premi {crea_e_accedi}.

[[amministratore|piccola]] La creazione dell'amministratore

! Conserva la password | Le password non si possono leggere né recuperare. Un amministratore può reimpostare quella degli altri utenti, ma almeno un amministratore deve ricordare la propria.

# Accesso e pagina iniziale

Scrivi nome utente e password e premi {accedi}. Dopo 5 tentativi sbagliati l'accesso si blocca per 15 minuti.

[[accesso|piccola]] La schermata di accesso

## Il menu

A sinistra trovi le funzioni di lavoro: {inizio}, {clienti}, {fornitori}, {articoli}, {movimenti}, {preventivi}, {ddt}, {fatture}, {note_di_credito} e {scadenzario}. Sotto ci sono {registro}, {guida_e_video}, {impostazioni} e {assistenza}. In fondo c'è il tuo nome con il pulsante {esci}.

La barra in basso mostra la versione, il collegamento per segnalare un problema, gli aggiornamenti e la lingua.

## La pagina Inizio

- Il **fatturato** dell'anno e del mese, senza IVA.
- Quanto c'è **da incassare** e, in rosso, gli **incassi scaduti** da sollecitare.
- Quanto c'è **da pagare ai fornitori** e quanti preventivi sono aperti.
- Il grafico del fatturato mese per mese.
- Gli articoli **sotto scorta**, da riordinare.

[[inizio]] La pagina Inizio

# Dati dell'azienda, logo e colore

Prima di creare documenti apri {impostazioni} e compila {dati_aziendali}. Questi dati compaiono sui documenti stampati e nella fattura elettronica.

1. Scrivi la ragione sociale oppure, per una ditta individuale, nome e cognome.
2. Scrivi partita IVA e codice fiscale. Se sono sbagliati il campo diventa rosso.
3. Scegli il regime fiscale. Con il forfettario (RF19) le nuove righe nascono senza IVA, con natura N2.2, e la stampa riporta la dicitura di legge. Se sei tra 85.000 e 100.000 € di ricavi e devi applicare l'IVA, attiva {forfettario_con_iva}.
4. Completa indirizzo, REA, contatti, PEC, IBAN e banca. L'IBAN compare sulle fatture pagate con bonifico.
5. Nelle note a piè di pagina puoi scrivere le condizioni di vendita.
6. Premi {salva_impostazioni}.

[[impostazioni]] I dati aziendali

## Logo e colore

In {logo_e_colori} premi {scegli_logo} e seleziona un'immagine PNG, JPG, SVG o WebP. Poi scegli il colore dei documenti stampati. Il logo compare anche in cima al menu. Alla fine premi {salva_impostazioni}.

[[logo-utenti]] Logo, colore dei documenti e utenti

# Clienti e fornitori

{clienti} e {fornitori} funzionano allo stesso modo. In alto puoi cercare per nome, partita IVA o comune. Con {esporta_csv} apri l'elenco in Excel o LibreOffice.

[[clienti]] L'elenco dei clienti

## Aggiungere un cliente

1. Premi {nuovo_cliente}.
2. Per un'azienda scrivi la ragione sociale. Per un privato scrivi nome, cognome e codice fiscale.
3. Completa partita IVA, indirizzo, CAP, comune e sigla della provincia.
4. Per la fattura elettronica scrivi il codice destinatario SDI (7 caratteri) oppure la PEC. Se non li hai, lascia vuoto: il programma usa 0000000.
5. Scegli il pagamento predefinito e i giorni per il pagamento. Servono a calcolare la scadenza delle fatture.
6. Premi {salva}.

[[cliente]] La scheda di un cliente

> Cliente e fornitore insieme | Se un'azienda è tutt'e due, nel campo {tipo} scegli {cliente_e_fornitore_2}: comparirà in entrambi gli elenchi. Per i clienti esteri cambia la nazione: i controlli italiani non si applicano.

Per modificare una scheda fai clic sulla sua riga. Un cliente o fornitore con documenti collegati non si può eliminare.

# Articoli e magazzino

{articoli} contiene prodotti e servizi con prezzo, IVA e giacenza. La giacenza è verde se basta, rossa se l'articolo va riordinato.

[[articoli]] L'elenco degli articoli

Premi {nuovo_articolo} e compila:

- **codice**, che deve essere unico, **descrizione** e **unità di misura** (PZ, KG, H…);
- **prezzo di vendita** senza IVA e, se vuoi, costo d'acquisto;
- **aliquota IVA**. Con IVA 0% indica anche la natura, per esempio N2.2 per i forfettari;
- **tipo**: prodotto, se vuoi seguirne la giacenza, oppure servizio;
- **scorta minima** e **giacenza iniziale**, solo per i prodotti;
- **fornitore abituale**.

[[articolo]] La scheda di un articolo

## Movimenti di magazzino

DDT e fatture scaricano il magazzino da soli. In {movimenti} registri tutto il resto.

| Operazione | Esempio | Effetto
| Carico | Merce arrivata o resa | Aumenta la giacenza
| Scarico | Uso interno, merce rotta o persa | Diminuisce la giacenza
| Rettifica inventario | Conteggio di fine anno | Scrivi la quantità contata: il programma calcola la differenza

Scegli articolo, operazione, quantità, data e causale, poi premi {registra_movimento}. I movimenti creati da un documento cambiano solo modificando o eliminando il documento.

[[movimenti]] I movimenti di magazzino

## Importare dalle fatture ricevute

Se un fornitore ti manda la fattura elettronica non devi riscrivere gli articoli. In {articoli} premi {importa_da_fatture}.

1. Premi {scegli_le_fatture} e seleziona i file, anche molti insieme. Vanno bene i file .xml e quelli firmati .xml.p7m.
2. Apri ogni fattura con {vedi_righe}. Per ogni riga il programma propone un nuovo articolo oppure quello che hai già. Spese, sconti e note sono su {non_importare}.
3. Se serve cambia l'articolo, il codice o la quantità. Per esempio, per 2 confezioni da 100 pezzi scrivi 200: il costo si ricalcola.
4. Scegli se caricare le quantità in magazzino e se aggiornare i costi. Per i nuovi articoli puoi indicare un ricarico per il prezzo di vendita.
5. Premi il pulsante per importare le fatture.

[[importa]] Le righe di una fattura ricevuta, prima di importarle

- Il prezzo in fattura va nel **costo d'acquisto**, sconti di riga compresi. I prezzi di vendita che hai già non cambiano.
- La stessa fattura non si importa due volte, neanche da un'altra postazione.
- Il programma ricorda gli articoli che scegli e li propone alla fattura successiva dello stesso fornitore.
- Con {annulla_importazione} togli i carichi di una fattura. Articoli e costi restano.
- Le note di credito non si importano: se hai reso la merce registra uno scarico in {movimenti}.

! Controlla prima di importare | Se hai già caricato a mano la merce di una fattura, togli la spunta da {carica_quantita}. Il programma legge i file firmati ma non verifica la firma.

# Preventivi, DDT, fatture e note di credito

Ogni tipo di documento ha il suo elenco. Puoi scegliere l'anno, cercare per cliente o numero ed esportare in CSV.

[[fatture]] L'elenco delle fatture, con pagamento e stato della fattura elettronica

## Creare un documento

1. Apri l'elenco e premi il pulsante per crearne uno nuovo.
2. Scegli il cliente. Pagamento e scadenza arrivano dalla sua scheda.
3. Controlla la data. Il numero si assegna da solo quando salvi.
4. Scrivi l'oggetto o la causale. Nelle fatture compare anche nel file XML.
5. Premi {aggiungi_riga}. Scegli un articolo, oppure lascia «libero» e scrivi la descrizione.
6. Indica quantità, sconto e IVA. I totali si aggiornano da soli.
7. Premi {salva}.

[[preventivo]] Un preventivo

## Da un documento all'altro

- Da un preventivo: {crea_ddt} oppure {crea_fattura}.
- Da un DDT: {crea_fattura}.
- Da una fattura: {crea_nota_di_credito}, già collegata alla fattura di origine.

Il magazzino si scarica una volta sola: con il DDT, se c'è, altrimenti con la fattura. La nota di credito ricarica la merce.

## I campi di ogni documento

| Documento | Campi in più
| Preventivo | Stato: aperto, inviato, accettato, rifiutato, evaso
| DDT | Causale del trasporto, numero di colli, aspetto dei beni, porto
| Fattura | Pagamento, scadenza, stato dell'invio allo SDI, imposta di bollo
| Nota di credito | Numero e data della fattura a cui si riferisce

> Numerazione | Ogni anno la numerazione riparte da 1. Fatture e note di credito usano la stessa numerazione. Il programma non permette due numeri uguali.

> Lingua dei documenti | I documenti stampati e la fattura elettronica restano sempre in italiano, anche se usi il programma in un'altra lingua.

# Fattura elettronica

Il programma prepara il file XML nel formato FatturaPA (FPR12) dell'Agenzia delle Entrate. **Non lo invia da solo**: lo carichi tu.

[[fattura]] Una fattura con i pulsanti per stampare e creare il file XML

1. Apri la fattura salvata e premi {genera_xml_fatturapa}.
2. Se manca un dato obbligatorio il programma ti dice quale. Correggilo e riprova.
3. Scegli dove salvare il file. Il nome è già quello giusto, per esempio `IT04123456784_00001.xml`.
4. Carica il file sul portale «Fatture e Corrispettivi» dell'Agenzia delle Entrate, oppure mandalo al tuo intermediario o commercialista.
5. Nella fattura aggiorna {stato_invio_sdi}: Inviata, poi Consegnata oppure Scartata.

! Fatture già inviate | Una fattura inviata o consegnata non si può eliminare: per correggerla crea una nota di credito. Se lo SDI la scarta, correggi i dati, crea di nuovo il file e ricaricalo.

## Casi particolari

- **Regime forfettario:** righe senza IVA, natura N2.2 e dicitura di legge in stampa. Dal 2027, oltre 85.000 € di ricavi l'IVA può essere dovuta: chiedi al commercialista e, se serve, attiva {forfettario_con_iva} in {impostazioni}.
- **Imposta di bollo di 2 €:** spunta la casella in fondo alla fattura. Il programma la consiglia quando le operazioni senza IVA superano 77,47 €.
- **Clienti esteri:** il programma usa il codice destinatario XXXXXXX.
- **Privati:** codice fiscale al posto della partita IVA e codice destinatario 0000000.
- **Novità IVA 2027:** per i documenti dal 1° gennaio 2027 il programma cita gli articoli del nuovo Testo unico IVA. Il regime RF21 si può usare dall'11 gennaio 2027.

> Controlla sempre con il commercialista | Il programma ti aiuta a compilare, ma la correttezza e l'invio dei documenti restano una tua responsabilità.

# Stampa e PDF

In un documento salvato premi {stampa_pdf}. Vedi l'anteprima con il tuo logo, le righe, il riepilogo dell'IVA e i dati per il pagamento. Premi {stampa_o_salva_pdf}, poi scegli la stampante oppure «Salva come PDF».

[[stampa]] Una fattura stampata

> Copia di cortesia | Il PDF di una fattura è solo una copia per il cliente. L'originale è il file XML trasmesso allo SDI.

# Scadenzario

Raccoglie ciò che devi incassare e ciò che devi pagare. In alto vedi i totali e il saldo previsto.

- Le scadenze delle fatture emesse si creano da sole.
- Puoi aggiungere fatture dei fornitori, F24, affitti e altro: compila il riquadro e premi {aggiungi}.
- Quando il denaro arriva o parte premi {segna_saldato}. Con {riapri} annulli.
- Le scadenze passate e non pagate sono segnate in rosso.

[[scadenzario]] Lo scadenzario

# Utenti e permessi

È meglio che ogni persona abbia il proprio utente.

| Ruolo | Che cosa può fare
| Amministratore | Tutto: dati aziendali, utenti, rete, copie di sicurezza e lavoro quotidiano
| Operatore | Clienti, fornitori, magazzino, documenti e scadenze. In {il_mio_account} cambia la propria password, la lingua e il tema

In {impostazioni} › {utenti} premi {nuovo_utente}, compila i campi e premi {salva_utente}. Con {modifica} cambi il ruolo, reimposti la password o disattivi l'utente senza eliminarlo.

Ognuno può cambiare la propria password in {cambia_la_tua_password}. Dopo il cambio, gli altri computer collegati con quell'utente devono accedere di nuovo.

# Lavorare in rete

Un computer fa da **server** e conserva i dati. Gli altri sono **postazioni** e si collegano a lui. Puoi mescolare Windows, macOS e Linux.

## Preparare il server

1. Al primo avvio scegli {server_per_piu_postazioni}. Se usi già il programma, vai in {impostazioni} › {rete} e premi {trasforma_questo_pc_in_server}.
2. Lascia la porta 8765, se non hai esigenze particolari.
3. Se Windows chiede di consentire l'accesso alla rete, rispondi Consenti per le reti private.
4. In {impostazioni} › {rete} leggi l'indirizzo del server, per esempio `192.168.1.20:8765`.

## Collegare una postazione

1. Installa il programma sull'altro computer.
2. Al primo avvio scegli {postazione_collegata_a_un_server} e scrivi l'indirizzo del server.
3. Accedi con un utente creato sul server.

[[rete]] Le impostazioni di rete

! Usa solo la rete del tuo ufficio | In questa versione i dati fra server e postazioni non sono cifrati. Non usare Wi-Fi pubblici e non rendere il server raggiungibile da Internet.

Il server deve restare acceso mentre gli altri lavorano. Le copie di sicurezza si fanno sul server.

# Copie di sicurezza ed esportazione

[[backup]] Le copie di sicurezza e le informazioni

## Copia automatica

Ogni giorno, alla prima apertura, il programma salva una copia dei dati e conserva le ultime 15. Per vederle premi {apri_cartella_backup_automatici}.

## Copia su un altro disco

In {impostazioni} › {backup} premi {crea_backup_ora} e scegli dove salvarla, per esempio una chiavetta USB.

! Fallo almeno una volta a settimana | Le copie automatiche stanno sullo stesso computer. Se il disco si rompe perdi anche quelle.

## Ripristinare

Premi {ripristina_da_backup} e scegli il file. Il ripristino **sostituisce tutti i dati attuali**. È anche il modo per passare a un computer nuovo.

## Esportare tutto

{esporta_tutti_i_dati} salva clienti, articoli, documenti e scadenze in un file JSON, un formato aperto che altri programmi possono leggere.

## Spostare i dati

Con {sposta_i_dati_in_un_altra} scegli un'altra cartella o un altro disco. I file di prima restano come copia.

# Statistiche e privacy

Il programma è gratuito. Per sapere quante volte viene installato, e su quali sistemi, invia a wolmuti informazioni anonime.

| Che cosa | Installazioni e aggiornamenti | Statistiche d'uso giornaliere
| Quando | Una volta per ogni installazione o aggiornamento | Al massimo una volta al giorno
| Che cosa contengono | Versione, sistema operativo, processore, lingua e paese impostato sul computer | Un codice casuale, versione, sistema operativo, modo d'uso e paese impostato sul computer
| All'inizio | Attive, si possono disattivare | Spente: partono solo se le attivi tu

L'indirizzo IP non viene registrato. Clienti, fornitori, articoli e fatture non vengono mai inviati. Cambi le scelte in {impostazioni} › {statistiche}. Se disattivi le statistiche giornaliere, il programma chiede anche di cancellare i dati già inviati.

[[lingua-statistiche]] Aspetto, lingua e statistiche

L'informativa privacy completa è su wolmuti.com e in {impostazioni} › {informazioni}.

# Registro, guida e assistenza

## Registro

{registro} mostra le operazioni e gli errori del programma. Resta sul tuo computer.

[[registro]] Il registro

## Guida e video

{guida_e_video} contiene una guida rapida che funziona senza Internet e i collegamenti ai video e a questo manuale.

[[guida]] La guida rapida

## Chiedere aiuto

1. Apri {assistenza} e scegli se segnalare un problema, dare un'opinione o proporre un'idea.
2. Se vuoi una risposta lascia nome ed email. Sono facoltativi.
3. Scrivi che cosa stavi facendo, che cosa è successo e che cosa ti aspettavi.
4. Se serve, spunta la casella per allegare il registro degli errori.
5. Premi {vedi_che_cosa_invio} per leggere tutto ciò che parte.
6. Premi {invia_a_wolmuti}.

Senza Internet usa {salva_su_file} e mandaci il file più tardi a support@wolmuti.com.

[[assistenza]] La pagina di assistenza

# Aspetto, lingua e condizioni

## Tema e lingua

In {impostazioni} › {aspetto_e_lingua} scegli il tema chiaro, scuro o uguale a quello del computer, e una delle cinque lingue. La scelta vale solo per quel computer.

[[tema-scuro]] Il tema scuro

## Informazioni

{informazioni} mostra la versione, le novità, le condizioni d'uso e i componenti di altri con le loro licenze.

## Le condizioni in breve

- Il programma è di Fly System di Toto Alex (wolmuti) e si usa gratuitamente.
- È una versione BETA, fornita senza garanzie. Restano salvi i casi in cui la legge non permette di escludere la responsabilità.
- Sei tu a rispondere della correttezza dei documenti, del loro invio e delle copie dei tuoi dati.
- Si applica la legge italiana.

Vale il testo completo, che trovi al primo avvio e in {impostazioni} › {informazioni}.

# Domande frequenti

### Ho dimenticato la password.
Un amministratore può reimpostarla da {impostazioni} › {utenti} › {modifica}. Se era l'unico amministratore scrivi a support@wolmuti.com.

### L'accesso è bloccato.
Dopo troppi tentativi sbagliati aspetta 15 minuti e riprova.

### Il campo della partita IVA è rosso.
Il numero non è valido: controlla le 11 cifre. Per un cliente estero scegli prima la nazione.

### Ho sbagliato una fattura già inviata.
Apri la fattura, premi {crea_nota_di_credito} e poi crea la fattura corretta.

### Lo SDI ha scartato la fattura.
Leggi il motivo nella ricevuta. Spesso è sbagliato il codice destinatario, la partita IVA o l'indirizzo. Correggi, crea di nuovo il file XML e ricaricalo.

### La giacenza di un articolo è sbagliata.
In {movimenti} registra una rettifica inventario con la quantità che hai contato.

### Una postazione non si collega al server.
Controlla che il server sia acceso con il programma aperto, che l'indirizzo sia giusto e che il firewall consenta il programma sulle reti private.

### Cambio computer: come porto i dati?
Sul vecchio computer crea una copia su una chiavetta. Sul nuovo installa il programma, completa il primo avvio e premi {ripristina_da_backup}.
