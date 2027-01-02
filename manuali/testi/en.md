---
lang: en
titolo: Wolmuti Gestionale Base
sottotitolo: User guide
descrizione: Free management software for small Italian businesses: customers, stock, quotes, delivery notes, electronic invoices, due dates and backups.
versione: Version
data: January 2027
indice: Contents
file: User-Guide-Wolmuti-Gestionale-Base
---
# Introduction

! BETA version | This is a free test version and may contain bugs. Make regular backups and check your documents before sending them. The program is provided without warranty, within the limits of the law (chapter 17).

**Wolmuti Gestionale Base** is for craftspeople, shops, professionals and small companies with an Italian VAT number. It runs on Windows, macOS and Linux, in Italian, English, French, Portuguese and Spanish. You need no subscription and no Internet connection to work.

## What you can do

- Keep a list of **customers and suppliers**, with checks on Italian VAT numbers and tax codes.
- Manage **items and stock**: prices, VAT, quantities and minimum stock.
- Create **quotes, delivery notes, invoices and credit notes**, moving from one to the next without retyping.
- Prepare the XML file for the Italian **electronic invoice** (FatturaPA).
- Print documents or save them as PDF with your logo.
- Keep track of **money to collect and to pay** and when it is due.
- Work with **several people**, each with their own login, even from several computers on a network.
- Make **backups** and export all your data.

## Where your data is

Customers, items and invoices stay on your computer, in a single file (`gestionale.db`). On Windows it is in `C:\ProgramData\Gestionale Base`, unless you choose another folder. On a network, the data is on the computer that acts as the server.

> If you used “Basic Business Manager” | It is the same program with a new name. When you update, your data stays where it is. The first time you open it you must accept the new terms of use.

> The screens in this guide | They show an invented company, “Arredi Esempio Srl”, with invented customers and amounts.

# Installation

Download the file for your computer from wolmuti.com. Each file is also available as a .zip, with instructions and licences.

| System | File | How to install
| Windows 10 and 11 | `windows_x64-setup.exe`. For PCs with an ARM processor: `windows_arm64-setup.exe` | Double-click it, choose the language, read the terms and follow the steps.
| macOS (Apple Silicon and Intel) | `macos_universal.dmg` | Open the file and drag the program to Applications.
| Ubuntu, Debian, Mint | `.deb` | Double-click it, or run `sudo apt install ./file-name.deb`
| Fedora, openSUSE | `.rpm` | Double-click it, or run `sudo dnf install ./file-name.rpm`
| Other Linux versions | `.AppImage` | Make the file executable in its properties, then open it.

! Warnings the first time | The program is not digitally signed yet. On Windows, if you see “Windows protected your PC”, click “More info” and then “Run anyway”. On macOS, if the program does not open, go to System Settings › Privacy & Security and click “Open Anyway”. Only download the program from wolmuti.com.

## Updating

When a new version is out, a notice appears at the top: click {aggiorna_ora}. You can also check from {impostazioni} › {informazioni} with {cerca_e_installa_aggiornamenti}. Before updating, the program saves a copy of your data in the backup folder.

! If you work on a network | Update the server and all workstations together. Different versions may not work well with each other.

## Uninstalling

If you uninstall the program, your data stays on the computer. On Windows you can choose to delete it: the program asks you to confirm twice, because it cannot be recovered.

# First start

The first time, the program guides you through three steps. You can choose the language at the top right.

## Terms of use

Read the terms and tick the two required boxes: acceptance, and approval of the listed clauses. The third box is optional and turns on usage statistics (chapter 15). Click {accetto_e_continuo}. If you do not agree, click {non_accetto_chiudi}.

[[licenza|piccola]] The terms of use at first start

## How you want to use the program

| Choice | When to use it
| {uso_su_un_solo_computer} | You work from one computer only. This is the most common choice.
| {server_per_piu_postazioni} | This computer keeps the data and shares it with the others in the office. It must stay on while the others work.
| {postazione_collegata_a_un_server} | The data is on another computer in the office, already set up as the server. You need its address.

You can keep the suggested data folder or choose another one with {sfoglia}.

[[modalita|piccola]] Choosing how to use the program

## Create the administrator

The administrator manages company details, users and backups. Choose the username, enter the full name and a password of at least 8 characters, then click {crea_e_accedi}.

[[amministratore|piccola]] Creating the administrator

! Keep the password safe | Passwords cannot be read or recovered. An administrator can reset other users' passwords, but at least one administrator must remember their own.

# Login and home page

Enter your username and password and click {accedi}. After 5 wrong attempts, login is blocked for 15 minutes.

[[accesso|piccola]] The login screen

## The menu

On the left are the work functions: {inizio}, {clienti}, {fornitori}, {articoli}, {movimenti}, {preventivi}, {ddt}, {fatture}, {note_di_credito} and {scadenzario}. Below them are {registro}, {guida_e_video}, {impostazioni} and {assistenza}. At the bottom is your name with the {esci} button.

The bar at the bottom shows the version, a link to report a problem, updates and the language.

## The home page

- **Turnover** for the year and the month, before VAT.
- How much there is **to collect** and, in red, **overdue receipts** to chase.
- How much you have **to pay suppliers** and how many quotes are open.
- A chart of turnover month by month.
- Items with **low stock**, to reorder.

[[inizio]] The home page

# Company details, logo and colour

Before creating documents, open {impostazioni} and fill in {dati_aziendali}. These details appear on printed documents and in the electronic invoice.

1. Enter the company name or, for a sole trader, first and last name.
2. Enter the VAT number and the tax code. If they are wrong, the field turns red.
3. Choose the tax regime. With the flat-rate scheme (RF19), new lines are created without VAT, with nature N2.2, and the printout carries the wording required by law. If your revenue is between €85,000 and €100,000 and you must charge VAT, turn on {forfettario_con_iva}.
4. Complete the address, REA registration, contacts, PEC (certified email), IBAN and bank. The IBAN appears on invoices paid by bank transfer.
5. You can write your terms of sale in the footer notes.
6. Click {salva_impostazioni}.

[[impostazioni]] Company details

## Logo and colour

In {logo_e_colori} click {scegli_logo} and select a PNG, JPG, SVG or WebP image. Then choose the colour of printed documents. The logo also appears at the top of the menu. When you are done, click {salva_impostazioni}.

[[logo-utenti]] Logo, document colour and users

# Customers and suppliers

{clienti} and {fornitori} work the same way. At the top you can search by name, VAT number or town. With {esporta_csv} you can open the list in Excel or LibreOffice.

[[clienti]] The customer list

## Adding a customer

1. Click {nuovo_cliente}.
2. For a company, enter the company name. For a private person, enter first name, last name and tax code.
3. Complete the VAT number, address, postcode, town and two-letter province code.
4. For the electronic invoice, enter the SDI recipient code (7 characters) or the PEC address. SDI is the Italian tax authority's exchange system. If you have neither, leave them empty: the program uses 0000000.
5. Choose the default payment and the payment days. They are used to work out when invoices are due.
6. Click {salva}.

[[cliente]] A customer's details

> Both customer and supplier | If a company is both, choose {cliente_e_fornitore_2} in the {tipo} field: it will appear in both lists. For foreign customers, change the country: the Italian checks do not apply.

To edit an entry, click its row. A customer or supplier with linked documents cannot be deleted.

# Items and stock

{articoli} contains products and services with price, VAT and stock. The stock figure is green when there is enough, red when the item needs reordering.

[[articoli]] The item list

Click {nuovo_articolo} and fill in:

- **code**, which must be unique, **description** and **unit of measure** (PZ for pieces, KG, H for hours…);
- **selling price** before VAT and, if you like, the purchase cost;
- **VAT rate**. With 0% VAT, also enter the nature, for example N2.2 for the flat-rate scheme;
- **type**: product, if you want to track its stock, or service;
- **minimum stock** and **opening stock**, for products only;
- **usual supplier**.

[[articolo]] An item's details

## Stock movements

Delivery notes and invoices reduce stock by themselves. Use {movimenti} to record everything else.

| Operation | Example | Effect
| Stock in | Goods received or returned | Increases stock
| Stock out | Internal use, broken or lost goods | Reduces stock
| Inventory adjustment | Year-end count | Enter the quantity you counted: the program works out the difference

Choose the item, operation, quantity, date and reason, then click {registra_movimento}. Movements created by a document change only when you edit or delete the document.

[[movimenti]] Stock movements

## Importing from received invoices

If a supplier sends you an e-invoice you don't have to retype the items. In {articoli} press {importa_da_fatture}.

1. Press {scegli_le_fatture} and select the files, as many as you like. Both .xml files and signed .xml.p7m files work.
2. Open each invoice with {vedi_righe}. For each line the program suggests a new item or the one you already have. Charges, discounts and notes are set to {non_importare}.
3. If needed, change the item, the code or the quantity. For example, for 2 packs of 100 pieces enter 200: the cost is recalculated.
4. Choose whether to add the quantities to stock and update the costs. For new items you can set a markup for the sale price.
5. Press the button to import the invoices.

[[importa]] The lines of a received invoice, before importing them

- The price on the invoice goes into the **purchase cost**, line discounts included. The sale prices you already have do not change.
- The same invoice cannot be imported twice, not even from another workstation.
- The program remembers the items you choose and suggests them for the same supplier's next invoice.
- With {annulla_importazione} you remove an invoice's stock entries. Items and costs stay.
- Credit notes are not imported: if you returned goods, record a stock removal in {movimenti}.

! Check before importing | If you have already added an invoice's goods by hand, untick {carica_quantita}. The program reads signed files but does not verify the signature.

# Quotes, delivery notes, invoices and credit notes

Each type of document has its own list. You can choose the year, search by customer or number and export to CSV.

[[fatture]] The invoice list, with payment and electronic invoice status

## Creating a document

1. Open the list and click the button to create a new one.
2. Choose the customer. Payment and due date come from their details.
3. Check the date. The number is assigned when you save.
4. Enter the subject or reason. On invoices it also appears in the XML file.
5. Click {aggiungi_riga}. Choose an item, or leave it free and type the description.
6. Enter quantity, discount and VAT. Totals update by themselves.
7. Click {salva}.

[[preventivo]] A quote

## From one document to the next

- From a quote: {crea_ddt} or {crea_fattura}.
- From a delivery note: {crea_fattura}.
- From an invoice: {crea_nota_di_credito}, already linked to the original invoice.

Stock is reduced only once: by the delivery note, if there is one, otherwise by the invoice. A credit note puts the goods back in stock.

## Fields for each document

| Document | Extra fields
| Quote | Status: open, sent, accepted, declined, fulfilled
| Delivery note | Reason for transport, number of packages, appearance of the goods, carriage
| Invoice | Payment, due date, SDI status, stamp duty
| Credit note | Number and date of the invoice it refers to

> Numbering | Numbering starts again from 1 each year. Invoices and credit notes share the same numbering. The program does not allow the same number twice.

> Document language | Printed documents and the electronic invoice always stay in Italian, even if you use the program in another language.

# Electronic invoice

The program prepares the XML file in the FatturaPA format (FPR12) of the Italian Revenue Agency (Agenzia delle Entrate). **It does not send it by itself**: you upload it.

[[fattura]] An invoice with the buttons to print it and create the XML file

1. Open the saved invoice and click {genera_xml_fatturapa}.
2. If a required detail is missing, the program tells you which one. Correct it and try again.
3. Choose where to save the file. The name is already the right one, for example `IT04123456784_00001.xml`.
4. Upload the file to the Revenue Agency's “Fatture e Corrispettivi” portal, or give it to your intermediary or accountant.
5. In the invoice, update {stato_invio_sdi}: Sent, then Delivered or Rejected.

! Invoices already sent | An invoice that has been sent or delivered cannot be deleted: to correct it, create a credit note. If SDI rejects it, correct the details, create the file again and upload it again.

## Special cases

- **Flat-rate scheme:** lines without VAT, nature N2.2 and the legal wording on the printout. From 2027, above €85,000 of revenue VAT may be due: ask your accountant and, if needed, turn on {forfettario_con_iva} in {impostazioni}.
- **Stamp duty of €2:** tick the box at the bottom of the invoice. The program suggests it when transactions without VAT exceed €77.47.
- **Foreign customers:** the program uses recipient code XXXXXXX.
- **Private persons:** tax code instead of the VAT number and recipient code 0000000.
- **VAT changes for 2027:** for documents dated from 1 January 2027, the program quotes the articles of the new Italian VAT code. Tax regime RF21 can be used from 11 January 2027.

> Always check with your accountant | The program helps you fill things in, but you remain responsible for the documents being correct and being sent.

# Printing and PDF

In a saved document click {stampa_pdf}. You see a preview with your logo, the lines, the VAT summary and the payment details. Click {stampa_o_salva_pdf}, then choose the printer or “Save as PDF”.

[[stampa]] A printed invoice

> Courtesy copy | The PDF of an invoice is only a copy for the customer. The original is the XML file sent to SDI.

# Due dates

This page collects what you have to receive and what you have to pay. At the top you see the totals and the expected balance.

- Due dates for issued invoices are created by themselves.
- You can add supplier invoices, taxes, rent and more: fill in the box and click {aggiungi}.
- When money comes in or goes out, click {segna_saldato}. Click {riapri} to undo.
- Past due dates that are still unpaid are marked in red.

[[scadenzario]] Due dates

# Users and permissions

It is best for each person to have their own user.

| Role | What they can do
| Administrator | Everything: company details, users, network, backups and daily work
| Operator | Customers, suppliers, stock, documents and due dates. In {il_mio_account} they change their own password, language and theme

In {impostazioni} › {utenti} click {nuovo_utente}, fill in the fields and click {salva_utente}. With {modifica} you can change the role, reset the password or disable the user without deleting them.

Everyone can change their own password in {cambia_la_tua_password}. After the change, other computers logged in with that user must log in again.

# Working on a network

One computer acts as the **server** and keeps the data. The others are **workstations** and connect to it. You can mix Windows, macOS and Linux.

## Preparing the server

1. At first start choose {server_per_piu_postazioni}. If you already use the program, go to {impostazioni} › {rete} and click {trasforma_questo_pc_in_server}.
2. Leave port 8765, unless you have special needs.
3. If Windows asks whether to allow network access, allow it for private networks.
4. In {impostazioni} › {rete} read the server address, for example `192.168.1.20:8765`.

## Connecting a workstation

1. Install the program on the other computer.
2. At first start choose {postazione_collegata_a_un_server} and enter the server address.
3. Log in with a user created on the server.

[[rete]] Network settings

! Only use your office network | In this version, data between the server and workstations is not encrypted. Do not use public Wi-Fi and do not make the server reachable from the Internet.

The server must stay on while the others work. Backups are made on the server.

# Backups and export

[[backup]] Backups and program information

## Automatic backup

Every day, the first time it is opened, the program saves a copy of the data and keeps the last 15. To see them, click {apri_cartella_backup_automatici}.

## Backup to another disk

In {impostazioni} › {backup} click {crea_backup_ora} and choose where to save it, for example a USB stick.

! Do it at least once a week | Automatic backups are on the same computer. If the disk breaks, you lose those too.

## Restoring

Click {ripristina_da_backup} and choose the file. Restoring **replaces all current data**. It is also how you move to a new computer.

## Exporting everything

{esporta_tutti_i_dati} saves customers, items, documents and due dates to a JSON file, an open format that other programs can read.

## Moving the data

With {sposta_i_dati_in_un_altra} you choose another folder or disk. The old files stay as a copy.

# Statistics and privacy

The program is free. To know how many times it is installed, and on which systems, it sends anonymous information to wolmuti.

| What | Installations and updates | Daily usage statistics
| When | Once for each installation or update | At most once a day
| What they contain | Version, operating system, processor, language and the country set on the computer | A random code, version, operating system, how the program is used and the country set on the computer
| At the start | On, you can turn them off | Off: they start only if you turn them on

The IP address is not recorded. Customers, suppliers, items and invoices are never sent. You can change your choices in {impostazioni} › {statistiche}. If you turn off daily statistics, the program also asks for the data already sent to be deleted.

[[lingua-statistiche]] Appearance, language and statistics

The full privacy policy is on wolmuti.com and in {impostazioni} › {informazioni}.

# Log, guide and support

## Log

{registro} shows the program's operations and errors. It stays on your computer. The messages are in Italian.

[[registro]] The log

## Guide and videos

{guida_e_video} contains a quick guide that works without the Internet, and links to the videos and to this guide.

[[guida]] The quick guide

## Asking for help

1. Open {assistenza} and choose whether to report a problem, give an opinion or suggest an idea.
2. If you want an answer, leave your name and email. They are optional.
3. Write what you were doing, what happened and what you expected.
4. If useful, tick the box to attach the error log.
5. Click {vedi_che_cosa_invio} to read everything that will be sent.
6. Click {invia_a_wolmuti}.

Without the Internet, use {salva_su_file} and send us the file later at support@wolmuti.com.

[[assistenza]] The support page

# Appearance, language and terms

## Theme and language

In {impostazioni} › {aspetto_e_lingua} choose the light theme, the dark theme or the same as the computer, and one of the five languages. The choice applies to that computer only.

[[tema-scuro]] The dark theme

## About

{informazioni} shows the version, what's new, the terms of use and third-party components with their licences.

## The terms in brief

- The program belongs to Fly System di Toto Alex (wolmuti) and is free to use.
- It is a BETA version, provided without warranty. This does not affect cases where the law does not allow liability to be excluded.
- You are responsible for the documents being correct, for sending them and for backing up your data.
- Italian law applies.

The full text is what counts. You find it at first start and in {impostazioni} › {informazioni}.

# Frequently asked questions

### I forgot my password.
An administrator can reset it from {impostazioni} › {utenti} › {modifica}. If you were the only administrator, write to support@wolmuti.com.

### Login is blocked.
After too many wrong attempts, wait 15 minutes and try again.

### The VAT number field is red.
The number is not valid: check the 11 digits. For a foreign customer, choose the country first.

### I made a mistake in an invoice I already sent.
Open the invoice, click {crea_nota_di_credito} and then create the correct invoice.

### SDI rejected the invoice.
Read the reason in the receipt. Often the recipient code, VAT number or address is wrong. Correct it, create the XML file again and upload it again.

### An item's stock is wrong.
In {movimenti} record an inventory adjustment with the quantity you counted.

### A workstation does not connect to the server.
Check that the server is on with the program open, that the address is right and that the firewall allows the program on private networks.

### I am changing computer: how do I move my data?
On the old computer, make a backup on a USB stick. On the new one, install the program, complete the first start and click {ripristina_da_backup}.
