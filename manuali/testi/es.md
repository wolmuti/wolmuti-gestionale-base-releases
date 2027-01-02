---
lang: es
titolo: Wolmuti Gestionale Base
sottotitolo: Manual de uso
descrizione: El programa de gestión gratuito para pequeñas empresas italianas: clientes, almacén, presupuestos, albaranes, facturas electrónicas, vencimientos y copias de seguridad.
versione: Versión
data: Enero de 2027
indice: Índice
file: Manual-Wolmuti-Gestionale-Base
---
# Introducción

! Versión BETA | Es una versión de prueba gratuita y puede contener errores. Haz copias de seguridad periódicas y revisa los documentos antes de enviarlos. El programa se ofrece sin garantía, dentro de los límites de la ley (capítulo 17).

**Wolmuti Gestionale Base** está pensado para artesanos, tiendas, profesionales y pequeñas empresas con número de IVA italiano. Funciona en Windows, macOS y Linux, en italiano, inglés, francés, portugués y español. Para trabajar no hacen falta suscripciones ni Internet.

## Qué puedes hacer

- Llevar la lista de **clientes y proveedores**, con control del número de IVA y del código fiscal italianos.
- Gestionar **artículos y almacén**: precios, IVA, existencias y stock mínimo.
- Crear **presupuestos, albaranes, facturas y notas de crédito**, pasando de uno a otro sin volver a escribir.
- Preparar el archivo XML de la **factura electrónica** italiana (FatturaPA).
- Imprimir los documentos o guardarlos en PDF con tu logotipo.
- Controlar **cobros y pagos** y sus vencimientos.
- Trabajar entre **varias personas**, cada una con su acceso, también desde varios ordenadores en red.
- Hacer **copias de seguridad** y exportar todos los datos.

## Dónde están tus datos

Clientes, artículos y facturas se quedan en tu ordenador, en un solo archivo (`gestionale.db`). En Windows está en `C:\ProgramData\Gestionale Base`, si no eliges otra carpeta. En red, los datos están en el ordenador que hace de servidor.

> Si usabas «Basic Business Manager» | Es el mismo programa con un nombre nuevo. Al actualizar, los datos se quedan donde están. La primera vez que lo abras tienes que aceptar las nuevas condiciones de uso.

> Las pantallas de este manual | Muestran una empresa inventada, «Arredi Esempio Srl», con clientes e importes inventados.

# Instalación

Descarga el archivo adecuado para tu ordenador desde wolmuti.com. Cada archivo está también en formato .zip, con instrucciones y licencias.

| Sistema | Archivo | Cómo se instala
| Windows 10 y 11 | `windows_x64-setup.exe`. Para PC con procesador ARM: `windows_arm64-setup.exe` | Haz doble clic, elige el idioma, lee las condiciones y sigue los pasos.
| macOS (Apple Silicon e Intel) | `macos_universal.dmg` | Abre el archivo y arrastra el programa a Aplicaciones.
| Ubuntu, Debian, Mint | `.deb` | Doble clic, o `sudo apt install ./nombre-del-archivo.deb`
| Fedora, openSUSE | `.rpm` | Doble clic, o `sudo dnf install ./nombre-del-archivo.rpm`
| Otras versiones de Linux | `.AppImage` | Haz ejecutable el archivo desde sus propiedades y luego ábrelo.

! Avisos la primera vez | El programa aún no tiene firma digital. En Windows, si aparece «Windows protegió su PC», pulsa «Más información» y después «Ejecutar de todas formas». En macOS, si el programa no se abre, ve a Ajustes del Sistema › Privacidad y seguridad y pulsa «Abrir igualmente». Descarga el programa solo desde wolmuti.com.

## Actualizar

Cuando sale una versión nueva aparece un aviso arriba: pulsa {aggiorna_ora}. También puedes comprobarlo en {impostazioni} › {informazioni} con {cerca_e_installa_aggiornamenti}. Antes de actualizar, el programa guarda una copia de los datos en la carpeta de copias de seguridad.

! Si trabajas en red | Actualiza a la vez el servidor y todos los puestos. Versiones distintas pueden no funcionar bien entre sí.

## Desinstalar

Si desinstalas el programa, los datos se quedan en el ordenador. En Windows puedes elegir eliminarlos: el programa pide confirmación dos veces, porque no se pueden recuperar.

# Primer inicio

La primera vez, el programa te guía en tres pasos. Arriba a la derecha puedes elegir el idioma.

## Condiciones de uso

Lee las condiciones y marca las dos casillas obligatorias: la aceptación y la aprobación de las cláusulas indicadas. La tercera casilla es opcional y activa las estadísticas de uso (capítulo 15). Pulsa {accetto_e_continuo}. Si no estás de acuerdo, pulsa {non_accetto_chiudi}.

[[licenza|piccola]] Las condiciones de uso en el primer inicio

## Cómo quieres usar el programa

| Opción | Cuándo usarla
| {uso_su_un_solo_computer} | Trabajas en un solo puesto. Es la opción más común.
| {server_per_piu_postazioni} | Este ordenador guarda los datos y los comparte con los demás de la oficina. Debe permanecer encendido mientras los demás trabajan.
| {postazione_collegata_a_un_server} | Los datos están en otro ordenador de la oficina, ya configurado como servidor. Necesitas su dirección.

Puedes dejar la carpeta de datos propuesta o elegir otra con {sfoglia}.

[[modalita|piccola]] La elección del modo de uso

## Crear el administrador

El administrador gestiona los datos de la empresa, los usuarios y las copias de seguridad. Elige el nombre de usuario, escribe el nombre y los apellidos y una contraseña de al menos 8 caracteres, y pulsa {crea_e_accedi}.

[[amministratore|piccola]] La creación del administrador

! Guarda bien la contraseña | Las contraseñas no se pueden leer ni recuperar. Un administrador puede restablecer la de los demás usuarios, pero al menos un administrador debe recordar la suya.

# Acceso y página de inicio

Escribe el nombre de usuario y la contraseña y pulsa {accedi}. Tras 5 intentos fallidos, el acceso se bloquea durante 15 minutos.

[[accesso|piccola]] La pantalla de acceso

## El menú

A la izquierda están las funciones de trabajo: {inizio}, {clienti}, {fornitori}, {articoli}, {movimenti}, {preventivi}, {ddt}, {fatture}, {note_di_credito} y {scadenzario}. Debajo están {registro}, {guida_e_video}, {impostazioni} y {assistenza}. Al fondo está tu nombre con el botón {esci}.

La barra inferior muestra la versión, el enlace para comunicar un problema, las actualizaciones y el idioma.

## La página de inicio

- La **facturación** del año y del mes, sin IVA.
- Cuánto hay **por cobrar** y, en rojo, los **cobros vencidos** que reclamar.
- Cuánto hay **por pagar a proveedores** y cuántos presupuestos están abiertos.
- El gráfico de la facturación mes a mes.
- Los artículos **por debajo del stock mínimo**, para reponer.

[[inizio]] La página de inicio

# Datos de la empresa, logotipo y color

Antes de crear documentos, abre {impostazioni} y rellena {dati_aziendali}. Estos datos aparecen en los documentos impresos y en la factura electrónica.

1. Escribe la razón social o, si eres autónomo, el nombre y los apellidos.
2. Escribe el número de IVA y el código fiscal. Si son incorrectos, el campo se pone rojo.
3. Elige el régimen fiscal. Con el régimen a tanto alzado (RF19), las líneas nuevas se crean sin IVA, con naturaleza N2.2, y la impresión incluye la mención legal. Si tus ingresos están entre 85 000 y 100 000 € y debes aplicar el IVA, activa {forfettario_con_iva}.
4. Completa la dirección, el registro REA, los contactos, la PEC (correo certificado), el IBAN y el banco. El IBAN aparece en las facturas pagadas por transferencia.
5. En las notas a pie de página puedes escribir las condiciones de venta.
6. Pulsa {salva_impostazioni}.

[[impostazioni]] Los datos de la empresa

## Logotipo y color

En {logo_e_colori} pulsa {scegli_logo} y selecciona una imagen PNG, JPG, SVG o WebP. Después elige el color de los documentos impresos. El logotipo aparece también arriba en el menú. Al final pulsa {salva_impostazioni}.

[[logo-utenti]] Logotipo, color de los documentos y usuarios

# Clientes y proveedores

{clienti} y {fornitori} funcionan igual. Arriba puedes buscar por nombre, número de IVA o municipio. Con {esporta_csv} abres la lista en Excel o LibreOffice.

[[clienti]] La lista de clientes

## Añadir un cliente

1. Pulsa {nuovo_cliente}.
2. Para una empresa, escribe la razón social. Para un particular, escribe nombre, apellidos y código fiscal.
3. Completa el número de IVA, la dirección, el código postal, el municipio y la sigla de la provincia.
4. Para la factura electrónica, escribe el código de destinatario SDI (7 caracteres) o la PEC. El SDI es el sistema de intercambio de la agencia tributaria italiana. Si no los tienes, déjalo vacío: el programa usa 0000000.
5. Elige el pago predeterminado y los días para el pago. Sirven para calcular el vencimiento de las facturas.
6. Pulsa {salva}.

[[cliente]] La ficha de un cliente

> Cliente y proveedor a la vez | Si una empresa es ambas cosas, en el campo {tipo} elige {cliente_e_fornitore_2}: aparecerá en las dos listas. Para clientes extranjeros, cambia el país: los controles italianos no se aplican.

Para modificar una ficha, haz clic en su línea. Un cliente o proveedor con documentos vinculados no se puede eliminar.

# Artículos y almacén

{articoli} contiene productos y servicios con precio, IVA y existencias. Las existencias salen en verde si bastan y en rojo si hay que reponer el artículo.

[[articoli]] La lista de artículos

Pulsa {nuovo_articolo} y rellena:

- **código**, que debe ser único, **descripción** y **unidad de medida** (PZ para piezas, KG, H para horas…);
- **precio de venta** sin IVA y, si quieres, el coste de compra;
- **tipo de IVA**. Con IVA al 0 % indica también la naturaleza, por ejemplo N2.2 para el régimen a tanto alzado;
- **tipo**: producto, si quieres controlar sus existencias, o servicio;
- **stock mínimo** y **existencias iniciales**, solo para productos;
- **proveedor habitual**.

[[articolo]] La ficha de un artículo

## Movimientos de almacén

Los albaranes y las facturas descuentan las existencias automáticamente. En {movimenti} registras todo lo demás.

| Operación | Ejemplo | Efecto
| Entrada | Mercancía recibida o devuelta | Aumenta las existencias
| Salida | Uso interno, mercancía rota o perdida | Reduce las existencias
| Ajuste de inventario | Recuento de fin de año | Escribe la cantidad contada: el programa calcula la diferencia

Elige el artículo, la operación, la cantidad, la fecha y el motivo, y pulsa {registra_movimento}. Los movimientos creados por un documento solo cambian si modificas o eliminas el documento.

[[movimenti]] Los movimientos de almacén

## Importar desde las facturas recibidas

Si un proveedor te envía la factura electrónica no tienes que volver a escribir los artículos. En {articoli} pulsa {importa_da_fatture}.

1. Pulsa {scegli_le_fatture} y selecciona los archivos, incluso muchos a la vez. Sirven los archivos .xml y los firmados .xml.p7m.
2. Abre cada factura con {vedi_righe}. Para cada línea el programa propone un artículo nuevo o el que ya tienes. Gastos, descuentos y notas quedan en {non_importare}.
3. Si hace falta, cambia el artículo, el código o la cantidad. Por ejemplo, para 2 cajas de 100 piezas escribe 200: el coste se recalcula.
4. Elige si quieres cargar las cantidades en el almacén y actualizar los costes. Para los artículos nuevos puedes indicar un recargo para el precio de venta.
5. Pulsa el botón para importar las facturas.

[[importa]] Las líneas de una factura recibida, antes de importarlas

- El precio de la factura va al **coste de compra**, con los descuentos de línea incluidos. Los precios de venta que ya tienes no cambian.
- La misma factura no se importa dos veces, ni siquiera desde otro puesto.
- El programa recuerda los artículos que eliges y los propone en la siguiente factura del mismo proveedor.
- Con {annulla_importazione} quitas las entradas de una factura. Los artículos y los costes se quedan.
- Las notas de crédito no se importan: si has devuelto la mercancía registra una salida en {movimenti}.

! Comprueba antes de importar | Si ya has cargado a mano la mercancía de una factura, desmarca {carica_quantita}. El programa lee los archivos firmados, pero no verifica la firma.

# Presupuestos, albaranes, facturas y notas de crédito

Cada tipo de documento tiene su lista. Puedes elegir el año, buscar por cliente o número y exportar en CSV.

[[fatture]] La lista de facturas, con el pago y el estado de la factura electrónica

## Crear un documento

1. Abre la lista y pulsa el botón para crear uno nuevo.
2. Elige el cliente. El pago y el vencimiento vienen de su ficha.
3. Comprueba la fecha. El número se asigna al guardar.
4. Escribe el asunto o motivo. En las facturas aparece también en el archivo XML.
5. Pulsa {aggiungi_riga}. Elige un artículo, o deja «libre» y escribe la descripción.
6. Indica cantidad, descuento e IVA. Los totales se actualizan automáticamente.
7. Pulsa {salva}.

[[preventivo]] Un presupuesto

## De un documento a otro

- Desde un presupuesto: {crea_ddt} o {crea_fattura}.
- Desde un albarán: {crea_fattura}.
- Desde una factura: {crea_nota_di_credito}, ya vinculada a la factura de origen.

Las existencias se descuentan una sola vez: con el albarán, si lo hay, o si no con la factura. La nota de crédito devuelve la mercancía al almacén.

## Los campos de cada documento

| Documento | Campos adicionales
| Presupuesto | Estado: abierto, enviado, aceptado, rechazado, completado
| Albarán | Motivo del transporte, número de bultos, aspecto de los bienes, portes
| Factura | Pago, vencimiento, estado del envío al SDI, impuesto de timbre
| Nota de crédito | Número y fecha de la factura a la que se refiere

> Numeración | Cada año la numeración vuelve a empezar desde 1. Las facturas y las notas de crédito usan la misma numeración. El programa no permite dos números iguales.

> Idioma de los documentos | Los documentos impresos y la factura electrónica están siempre en italiano, aunque uses el programa en otro idioma.

# Factura electrónica

El programa prepara el archivo XML en el formato FatturaPA (FPR12) de la agencia tributaria italiana (Agenzia delle Entrate). **No lo envía por sí solo**: lo subes tú.

[[fattura]] Una factura con los botones para imprimirla y crear el archivo XML

1. Abre la factura guardada y pulsa {genera_xml_fatturapa}.
2. Si falta un dato obligatorio, el programa te dice cuál. Corrígelo y vuelve a intentarlo.
3. Elige dónde guardar el archivo. El nombre ya es el correcto, por ejemplo `IT04123456784_00001.xml`.
4. Sube el archivo al portal «Fatture e Corrispettivi» de la agencia tributaria italiana, o entrégalo a tu intermediario o asesor.
5. En la factura, actualiza {stato_invio_sdi}: Enviada, después Entregada o Rechazada.

! Facturas ya enviadas | Una factura enviada o entregada no se puede eliminar: para corregirla, crea una nota de crédito. Si el SDI la rechaza, corrige los datos, crea de nuevo el archivo y vuelve a subirlo.

## Casos especiales

- **Régimen a tanto alzado:** líneas sin IVA, naturaleza N2.2 y mención legal en la impresión. Desde 2027, por encima de 85 000 € de ingresos puede haber que aplicar IVA: pregunta a tu asesor y, si hace falta, activa {forfettario_con_iva} en {impostazioni}.
- **Impuesto de timbre de 2 €:** marca la casilla al final de la factura. El programa lo aconseja cuando las operaciones sin IVA superan los 77,47 €.
- **Clientes extranjeros:** el programa usa el código de destinatario XXXXXXX.
- **Particulares:** código fiscal en lugar del número de IVA y código de destinatario 0000000.
- **Novedades del IVA en 2027:** para documentos con fecha a partir del 1 de enero de 2027, el programa cita los artículos del nuevo código italiano del IVA. El régimen RF21 se puede usar desde el 11 de enero de 2027.

> Consúltalo siempre con tu asesor | El programa te ayuda a rellenar los documentos, pero su exactitud y su envío siguen siendo responsabilidad tuya.

# Impresión y PDF

En un documento guardado, pulsa {stampa_pdf}. Verás la vista previa con tu logotipo, las líneas, el resumen del IVA y los datos de pago. Pulsa {stampa_o_salva_pdf} y elige la impresora o «Guardar como PDF».

[[stampa]] Una factura impresa

> Copia de cortesía | El PDF de una factura es solo una copia para el cliente. El original es el archivo XML transmitido al SDI.

# Vencimientos

Esta página reúne lo que tienes que cobrar y lo que tienes que pagar. Arriba ves los totales y el saldo previsto.

- Los vencimientos de las facturas emitidas se crean automáticamente.
- Puedes añadir facturas de proveedores, impuestos, alquileres y otros: rellena el recuadro y pulsa {aggiungi}.
- Cuando el dinero entra o sale, pulsa {segna_saldato}. Con {riapri} lo anulas.
- Los vencimientos pasados y no pagados aparecen en rojo.

[[scadenzario]] Los vencimientos

# Usuarios y permisos

Es mejor que cada persona tenga su propio usuario.

| Rol | Qué puede hacer
| Administrador | Todo: datos de la empresa, usuarios, red, copias de seguridad y trabajo diario
| Operador | Clientes, proveedores, almacén, documentos y vencimientos. En {il_mio_account} cambia su contraseña, el idioma y el tema

En {impostazioni} › {utenti} pulsa {nuovo_utente}, rellena los campos y pulsa {salva_utente}. Con {modifica} cambias el rol, restableces la contraseña o desactivas al usuario sin eliminarlo.

Cada uno puede cambiar su contraseña en {cambia_la_tua_password}. Después del cambio, los demás ordenadores conectados con ese usuario tienen que volver a iniciar sesión.

# Trabajar en red

Un ordenador hace de **servidor** y guarda los datos. Los demás son **puestos** y se conectan a él. Puedes mezclar Windows, macOS y Linux.

## Preparar el servidor

1. En el primer inicio elige {server_per_piu_postazioni}. Si ya usas el programa, ve a {impostazioni} › {rete} y pulsa {trasforma_questo_pc_in_server}.
2. Deja el puerto 8765, si no tienes necesidades especiales.
3. Si Windows pide permiso para acceder a la red, permítelo para las redes privadas.
4. En {impostazioni} › {rete} lee la dirección del servidor, por ejemplo `192.168.1.20:8765`.

## Conectar un puesto

1. Instala el programa en el otro ordenador.
2. En el primer inicio elige {postazione_collegata_a_un_server} y escribe la dirección del servidor.
3. Inicia sesión con un usuario creado en el servidor.

[[rete]] Los ajustes de red

! Usa solo la red de tu oficina | En esta versión, los datos entre el servidor y los puestos no están cifrados. No uses redes wifi públicas y no hagas accesible el servidor desde Internet.

El servidor debe permanecer encendido mientras los demás trabajan. Las copias de seguridad se hacen en el servidor.

# Copias de seguridad y exportación

[[backup]] Las copias de seguridad y la información del programa

## Copia automática

Cada día, al abrirse por primera vez, el programa guarda una copia de los datos y conserva las últimas 15. Para verlas, pulsa {apri_cartella_backup_automatici}.

## Copia en otro disco

En {impostazioni} › {backup} pulsa {crea_backup_ora} y elige dónde guardarla, por ejemplo en una memoria USB.

! Hazlo al menos una vez por semana | Las copias automáticas están en el mismo ordenador. Si el disco se estropea, también las pierdes.

## Restaurar

Pulsa {ripristina_da_backup} y elige el archivo. La restauración **sustituye todos los datos actuales**. Es también la forma de pasar a un ordenador nuevo.

## Exportar todo

{esporta_tutti_i_dati} guarda clientes, artículos, documentos y vencimientos en un archivo JSON, un formato abierto que otros programas pueden leer.

## Mover los datos

Con {sposta_i_dati_in_un_altra} eliges otra carpeta u otro disco. Los archivos anteriores se quedan como copia.

# Estadísticas y privacidad

El programa es gratuito. Para saber cuántas veces se instala, y en qué sistemas, envía a wolmuti información anónima.

| Qué | Instalaciones y actualizaciones | Estadísticas de uso diarias
| Cuándo | Una vez por cada instalación o actualización | Como máximo una vez al día
| Qué contienen | Versión, sistema operativo, procesador, idioma y país configurado en el ordenador | Un código aleatorio, versión, sistema operativo, modo de uso y país configurado en el ordenador
| Al principio | Activas, se pueden desactivar | Apagadas: solo empiezan si las activas tú

La dirección IP no se registra. Clientes, proveedores, artículos y facturas no se envían nunca. Cambias las opciones en {impostazioni} › {statistiche}. Si desactivas las estadísticas diarias, el programa pide también que se eliminen los datos ya enviados.

[[lingua-statistiche]] Aspecto, idioma y estadísticas

La política de privacidad completa está en wolmuti.com y en {impostazioni} › {informazioni}.

# Registro, guía y asistencia

## Registro

{registro} muestra las operaciones y los errores del programa. Se queda en tu ordenador. Los mensajes están en italiano.

[[registro]] El registro

## Guía y vídeos

{guida_e_video} contiene una guía rápida que funciona sin Internet y los enlaces a los vídeos y a este manual.

[[guida]] La guía rápida

## Pedir ayuda

1. Abre {assistenza} y elige si quieres comunicar un problema, dar una opinión o proponer una idea.
2. Si quieres respuesta, deja tu nombre y tu correo. Son opcionales.
3. Escribe qué estabas haciendo, qué ha pasado y qué esperabas.
4. Si hace falta, marca la casilla para adjuntar el registro de errores.
5. Pulsa {vedi_che_cosa_invio} para leer todo lo que se envía.
6. Pulsa {invia_a_wolmuti}.

Sin Internet, usa {salva_su_file} y envíanos el archivo más tarde a support@wolmuti.com.

[[assistenza]] La página de asistencia

# Aspecto, idioma y condiciones

## Tema e idioma

En {impostazioni} › {aspetto_e_lingua} elige el tema claro, oscuro o igual al del ordenador, y uno de los cinco idiomas. La elección solo vale para ese ordenador.

[[tema-scuro]] El tema oscuro

## Información

{informazioni} muestra la versión, las novedades, las condiciones de uso y los componentes de terceros con sus licencias.

## Las condiciones en resumen

- El programa es de Fly System di Toto Alex (wolmuti) y se usa gratuitamente.
- Es una versión BETA, ofrecida sin garantía. Quedan a salvo los casos en que la ley no permite excluir la responsabilidad.
- Tú respondes de la exactitud de los documentos, de su envío y de las copias de tus datos.
- Se aplica la ley italiana.

Vale el texto completo, que encuentras en el primer inicio y en {impostazioni} › {informazioni}.

# Preguntas frecuentes

### He olvidado la contraseña.
Un administrador puede restablecerla desde {impostazioni} › {utenti} › {modifica}. Si no hay otro administrador, escribe a support@wolmuti.com.

### El acceso está bloqueado.
Tras demasiados intentos fallidos, espera 15 minutos y vuelve a intentarlo.

### El campo del número de IVA está en rojo.
El número no es válido: comprueba las 11 cifras. Para un cliente extranjero, elige primero el país.

### Me he equivocado en una factura ya enviada.
Abre la factura, pulsa {crea_nota_di_credito} y después crea la factura correcta.

### El SDI ha rechazado la factura.
Lee el motivo en el recibo. A menudo está mal el código de destinatario, el número de IVA o la dirección. Corrige, crea de nuevo el archivo XML y vuelve a subirlo.

### Las existencias de un artículo no son correctas.
En {movimenti} registra un ajuste de inventario con la cantidad que has contado.

### Un puesto no se conecta al servidor.
Comprueba que el servidor esté encendido con el programa abierto, que la dirección sea correcta y que el cortafuegos permita el programa en las redes privadas.

### Cambio de ordenador: ¿cómo llevo los datos?
En el ordenador antiguo, haz una copia en una memoria USB. En el nuevo, instala el programa, completa el primer inicio y pulsa {ripristina_da_backup}.
