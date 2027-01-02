---
lang: pt
titolo: Wolmuti Gestionale Base
sottotitolo: Manual de utilização
descrizione: O programa de gestão gratuito para pequenas empresas italianas: clientes, stock, orçamentos, guias de transporte, faturas eletrónicas, vencimentos e cópias de segurança.
versione: Versão
data: Janeiro de 2027
indice: Índice
file: Manual-Wolmuti-Gestionale-Base
---
# Introdução

! Versão BETA | É uma versão de teste gratuita e pode conter erros. Faz cópias de segurança regulares e verifica os documentos antes de os enviares. O programa é fornecido sem garantia, nos limites da lei (capítulo 17).

O **Wolmuti Gestionale Base** destina-se a artesãos, lojas, profissionais e pequenas empresas com número de IVA italiano. Funciona em Windows, macOS e Linux, em italiano, inglês, francês, português e espanhol. Para trabalhar não precisas de assinatura nem de Internet.

## O que podes fazer

- Manter a lista de **clientes e fornecedores**, com verificação do número de IVA e do código fiscal italianos.
- Gerir **artigos e stock**: preços, IVA, quantidades e stock mínimo.
- Criar **orçamentos, guias de transporte, faturas e notas de crédito**, passando de um para outro sem reescrever.
- Preparar o ficheiro XML da **fatura eletrónica** italiana (FatturaPA).
- Imprimir os documentos ou guardá-los em PDF com o teu logótipo.
- Controlar **recebimentos e pagamentos** e os respetivos vencimentos.
- Trabalhar com **várias pessoas**, cada uma com o seu acesso, mesmo a partir de vários computadores em rede.
- Fazer **cópias de segurança** e exportar todos os dados.

## Onde estão os teus dados

Clientes, artigos e faturas ficam no teu computador, num só ficheiro (`gestionale.db`). No Windows está em `C:\ProgramData\Gestionale Base`, se não escolheres outra pasta. Em rede, os dados estão no computador que serve de servidor.

> Se usavas o «Basic Business Manager» | É o mesmo programa com um nome novo. Quando atualizas, os dados ficam onde estão. Na primeira abertura tens de aceitar as novas condições de utilização.

> Os ecrãs deste manual | Mostram uma empresa inventada, «Arredi Esempio Srl», com clientes e valores inventados.

# Instalação

Descarrega o ficheiro adequado ao teu computador em wolmuti.com. Cada ficheiro também existe em .zip, com instruções e licenças.

| Sistema | Ficheiro | Como se instala
| Windows 10 e 11 | `windows_x64-setup.exe`. Para PC com processador ARM: `windows_arm64-setup.exe` | Faz duplo clique, escolhe o idioma, lê as condições e segue os passos.
| macOS (Apple Silicon e Intel) | `macos_universal.dmg` | Abre o ficheiro e arrasta o programa para Aplicações.
| Ubuntu, Debian, Mint | `.deb` | Duplo clique, ou `sudo apt install ./nome-do-ficheiro.deb`
| Fedora, openSUSE | `.rpm` | Duplo clique, ou `sudo dnf install ./nome-do-ficheiro.rpm`
| Outras versões de Linux | `.AppImage` | Torna o ficheiro executável nas suas propriedades e depois abre-o.

! Avisos na primeira abertura | O programa ainda não tem assinatura digital. No Windows, se aparecer «O Windows protegeu o seu PC», clica em «Mais informações» e depois em «Executar mesmo assim». No macOS, se o programa não abrir, vai a Definições do Sistema › Privacidade e segurança e clica em «Abrir mesmo assim». Descarrega o programa apenas em wolmuti.com.

## Atualizar

Quando sai uma nova versão aparece um aviso no topo: clica em {aggiorna_ora}. Também podes verificar em {impostazioni} › {informazioni} com {cerca_e_installa_aggiornamenti}. Antes de atualizar, o programa guarda uma cópia dos dados na pasta das cópias de segurança.

! Se trabalhas em rede | Atualiza em conjunto o servidor e todos os postos. Versões diferentes podem não funcionar bem entre si.

## Desinstalar

Se desinstalares o programa, os dados ficam no computador. No Windows podes escolher eliminá-los: o programa pede confirmação duas vezes, porque não se recuperam.

# Primeira abertura

Na primeira vez, o programa guia-te em três passos. Podes escolher o idioma no canto superior direito.

## Condições de utilização

Lê as condições e marca as duas caixas obrigatórias: a aceitação e a aprovação das cláusulas indicadas. A terceira caixa é facultativa e ativa as estatísticas de utilização (capítulo 15). Clica em {accetto_e_continuo}. Se não concordares, clica em {non_accetto_chiudi}.

[[licenza|piccola]] As condições de utilização na primeira abertura

## Como queres usar o programa

| Opção | Quando usar
| {uso_su_un_solo_computer} | Trabalhas num só posto. É a opção mais comum.
| {server_per_piu_postazioni} | Este computador guarda os dados e partilha-os com os outros do escritório. Tem de ficar ligado enquanto os outros trabalham.
| {postazione_collegata_a_un_server} | Os dados estão noutro computador do escritório, já configurado como servidor. Precisas do endereço dele.

Podes manter a pasta de dados proposta ou escolher outra com {sfoglia}.

[[modalita|piccola]] A escolha do modo de utilização

## Criar o administrador

O administrador gere os dados da empresa, os utilizadores e as cópias de segurança. Escolhe o nome de utilizador, escreve o nome completo e uma palavra-passe de pelo menos 8 caracteres e clica em {crea_e_accedi}.

[[amministratore|piccola]] A criação do administrador

! Guarda bem a palavra-passe | As palavras-passe não se podem ler nem recuperar. Um administrador pode repor a dos outros utilizadores, mas pelo menos um administrador tem de se lembrar da sua.

# Acesso e página inicial

Escreve o nome de utilizador e a palavra-passe e clica em {accedi}. Depois de 5 tentativas erradas, o acesso fica bloqueado durante 15 minutos.

[[accesso|piccola]] O ecrã de acesso

## O menu

À esquerda estão as funções de trabalho: {inizio}, {clienti}, {fornitori}, {articoli}, {movimenti}, {preventivi}, {ddt}, {fatture}, {note_di_credito} e {scadenzario}. Por baixo estão {registro}, {guida_e_video}, {impostazioni} e {assistenza}. No fundo está o teu nome com o botão {esci}.

A barra inferior mostra a versão, a ligação para comunicar um problema, as atualizações e o idioma.

## A página inicial

- A **faturação** do ano e do mês, sem IVA.
- Quanto há **a receber** e, a vermelho, os **recebimentos em atraso** a reclamar.
- Quanto há **a pagar aos fornecedores** e quantos orçamentos estão abertos.
- O gráfico da faturação mês a mês.
- Os artigos **abaixo do stock mínimo**, a encomendar.

[[inizio]] A página inicial

# Dados da empresa, logótipo e cor

Antes de criares documentos, abre {impostazioni} e preenche {dati_aziendali}. Estes dados aparecem nos documentos impressos e na fatura eletrónica.

1. Escreve a designação social ou, para um empresário em nome individual, o nome e o apelido.
2. Escreve o número de IVA e o código fiscal. Se estiverem errados, o campo fica vermelho.
3. Escolhe o regime fiscal. Com o regime forfetário (RF19), as novas linhas são criadas sem IVA, com natureza N2.2, e a impressão inclui a menção legal. Se tens receitas entre 85 000 e 100 000 € e tens de aplicar o IVA, ativa {forfettario_con_iva}.
4. Completa a morada, o registo REA, os contactos, a PEC (email certificado), o IBAN e o banco. O IBAN aparece nas faturas pagas por transferência.
5. Nas notas de rodapé podes escrever as condições de venda.
6. Clica em {salva_impostazioni}.

[[impostazioni]] Os dados da empresa

## Logótipo e cor

Em {logo_e_colori} clica em {scegli_logo} e seleciona uma imagem PNG, JPG, SVG ou WebP. Depois escolhe a cor dos documentos impressos. O logótipo aparece também no topo do menu. No fim, clica em {salva_impostazioni}.

[[logo-utenti]] Logótipo, cor dos documentos e utilizadores

# Clientes e fornecedores

{clienti} e {fornitori} funcionam da mesma forma. No topo podes pesquisar por nome, número de IVA ou localidade. Com {esporta_csv} abres a lista no Excel ou no LibreOffice.

[[clienti]] A lista de clientes

## Adicionar um cliente

1. Clica em {nuovo_cliente}.
2. Para uma empresa, escreve a designação social. Para um particular, escreve nome, apelido e código fiscal.
3. Completa o número de IVA, a morada, o código postal, a localidade e a sigla da província.
4. Para a fatura eletrónica, escreve o código de destinatário SDI (7 caracteres) ou a PEC. O SDI é o sistema de intercâmbio da autoridade fiscal italiana. Se não os tiveres, deixa vazio: o programa usa 0000000.
5. Escolhe o pagamento predefinido e os dias para pagamento. Servem para calcular o vencimento das faturas.
6. Clica em {salva}.

[[cliente]] A ficha de um cliente

> Cliente e fornecedor ao mesmo tempo | Se uma empresa for ambas as coisas, no campo {tipo} escolhe {cliente_e_fornitore_2}: aparecerá nas duas listas. Para clientes estrangeiros, muda o país: as verificações italianas não se aplicam.

Para alterares uma ficha, clica na linha. Um cliente ou fornecedor com documentos associados não pode ser eliminado.

# Artigos e stock

{articoli} contém produtos e serviços com preço, IVA e stock. O stock aparece a verde se chegar, a vermelho se for preciso encomendar.

[[articoli]] A lista de artigos

Clica em {nuovo_articolo} e preenche:

- **código**, que tem de ser único, **descrição** e **unidade de medida** (PZ para peças, KG, H para horas…);
- **preço de venda** sem IVA e, se quiseres, o custo de compra;
- **taxa de IVA**. Com IVA a 0%, indica também a natureza, por exemplo N2.2 para o regime forfetário;
- **tipo**: produto, se quiseres controlar o stock, ou serviço;
- **stock mínimo** e **stock inicial**, só para produtos;
- **fornecedor habitual**.

[[articolo]] A ficha de um artigo

## Movimentos de stock

As guias de transporte e as faturas reduzem o stock automaticamente. Em {movimenti} registas tudo o resto.

| Operação | Exemplo | Efeito
| Entrada | Mercadoria recebida ou devolvida | Aumenta o stock
| Saída | Uso interno, mercadoria partida ou perdida | Diminui o stock
| Acerto de inventário | Contagem de fim de ano | Escreve a quantidade contada: o programa calcula a diferença

Escolhe o artigo, a operação, a quantidade, a data e o motivo e clica em {registra_movimento}. Os movimentos criados por um documento só mudam se alterares ou eliminares o documento.

[[movimenti]] Os movimentos de stock

## Importar das faturas recebidas

Se um fornecedor te envia a fatura eletrónica, não precisas de reescrever os artigos. Em {articoli} prime {importa_da_fatture}.

1. Prime {scegli_le_fatture} e seleciona os ficheiros, mesmo muitos de uma vez. Servem os ficheiros .xml e os assinados .xml.p7m.
2. Abre cada fatura com {vedi_righe}. Para cada linha o programa propõe um novo artigo ou o que já tens. Despesas, descontos e notas ficam em {non_importare}.
3. Se for preciso, muda o artigo, o código ou a quantidade. Por exemplo, para 2 embalagens de 100 peças escreve 200: o custo é recalculado.
4. Escolhe se queres carregar as quantidades em armazém e atualizar os custos. Para os novos artigos podes indicar uma margem para o preço de venda.
5. Prime o botão para importar as faturas.

[[importa]] As linhas de uma fatura recebida, antes de as importar

- O preço na fatura vai para o **custo de compra**, com os descontos de linha incluídos. Os preços de venda que já tens não mudam.
- A mesma fatura não se importa duas vezes, nem a partir de outro posto.
- O programa lembra-se dos artigos que escolhes e propõe-os na fatura seguinte do mesmo fornecedor.
- Com {annulla_importazione} retiras as entradas de uma fatura. Artigos e custos ficam.
- As notas de crédito não se importam: se devolveste a mercadoria, regista uma saída em {movimenti}.

! Verifica antes de importar | Se já carregaste à mão a mercadoria de uma fatura, desmarca {carica_quantita}. O programa lê os ficheiros assinados, mas não verifica a assinatura.

# Orçamentos, guias de transporte, faturas e notas de crédito

Cada tipo de documento tem a sua lista. Podes escolher o ano, pesquisar por cliente ou número e exportar em CSV.

[[fatture]] A lista de faturas, com o pagamento e o estado da fatura eletrónica

## Criar um documento

1. Abre a lista e clica no botão para criar um novo.
2. Escolhe o cliente. O pagamento e o vencimento vêm da sua ficha.
3. Verifica a data. O número é atribuído quando guardas.
4. Escreve o assunto ou motivo. Nas faturas aparece também no ficheiro XML.
5. Clica em {aggiungi_riga}. Escolhe um artigo, ou deixa «livre» e escreve a descrição.
6. Indica quantidade, desconto e IVA. Os totais atualizam-se automaticamente.
7. Clica em {salva}.

[[preventivo]] Um orçamento

## De um documento para outro

- De um orçamento: {crea_ddt} ou {crea_fattura}.
- De uma guia de transporte: {crea_fattura}.
- De uma fatura: {crea_nota_di_credito}, já associada à fatura de origem.

O stock é reduzido uma só vez: com a guia de transporte, se existir, ou então com a fatura. A nota de crédito repõe a mercadoria no stock.

## Os campos de cada documento

| Documento | Campos adicionais
| Orçamento | Estado: aberto, enviado, aceite, recusado, concluído
| Guia de transporte | Motivo do transporte, número de volumes, aspeto dos bens, portes
| Fatura | Pagamento, vencimento, estado do envio ao SDI, imposto do selo
| Nota de crédito | Número e data da fatura a que se refere

> Numeração | Todos os anos a numeração recomeça em 1. As faturas e as notas de crédito usam a mesma numeração. O programa não permite dois números iguais.

> Idioma dos documentos | Os documentos impressos e a fatura eletrónica ficam sempre em italiano, mesmo que uses o programa noutro idioma.

# Fatura eletrónica

O programa prepara o ficheiro XML no formato FatturaPA (FPR12) da autoridade fiscal italiana (Agenzia delle Entrate). **Não o envia sozinho**: és tu que o carregas.

[[fattura]] Uma fatura com os botões para a imprimir e criar o ficheiro XML

1. Abre a fatura guardada e clica em {genera_xml_fatturapa}.
2. Se faltar um dado obrigatório, o programa diz-te qual. Corrige-o e tenta de novo.
3. Escolhe onde guardar o ficheiro. O nome já é o correto, por exemplo `IT04123456784_00001.xml`.
4. Carrega o ficheiro no portal «Fatture e Corrispettivi» da autoridade fiscal italiana, ou entrega-o ao teu intermediário ou contabilista.
5. Na fatura, atualiza {stato_invio_sdi}: Enviada, depois Entregue ou Rejeitada.

! Faturas já enviadas | Uma fatura enviada ou entregue não pode ser eliminada: para a corrigires, cria uma nota de crédito. Se o SDI a rejeitar, corrige os dados, cria de novo o ficheiro e volta a carregá-lo.

## Casos especiais

- **Regime forfetário:** linhas sem IVA, natureza N2.2 e menção legal na impressão. A partir de 2027, acima de 85 000 € de receitas, o IVA pode ser devido: pergunta ao contabilista e, se for preciso, ativa {forfettario_con_iva} em {impostazioni}.
- **Imposto do selo de 2 €:** marca a caixa no fundo da fatura. O programa aconselha-o quando as operações sem IVA ultrapassam 77,47 €.
- **Clientes estrangeiros:** o programa usa o código de destinatário XXXXXXX.
- **Particulares:** código fiscal em vez do número de IVA e código de destinatário 0000000.
- **Novidades do IVA em 2027:** para documentos com data a partir de 1 de janeiro de 2027, o programa cita os artigos do novo código italiano do IVA. O regime RF21 pode ser usado a partir de 11 de janeiro de 2027.

> Confirma sempre com o contabilista | O programa ajuda-te a preencher, mas a exatidão e o envio dos documentos continuam a ser da tua responsabilidade.

# Impressão e PDF

Num documento guardado, clica em {stampa_pdf}. Vês a pré-visualização com o teu logótipo, as linhas, o resumo do IVA e os dados de pagamento. Clica em {stampa_o_salva_pdf} e escolhe a impressora ou «Guardar como PDF».

[[stampa]] Uma fatura impressa

> Cópia de cortesia | O PDF de uma fatura é só uma cópia para o cliente. O original é o ficheiro XML transmitido ao SDI.

# Vencimentos

Esta página reúne o que tens a receber e o que tens a pagar. No topo vês os totais e o saldo previsto.

- Os vencimentos das faturas emitidas criam-se automaticamente.
- Podes adicionar faturas de fornecedores, impostos, rendas e outros: preenche o quadro e clica em {aggiungi}.
- Quando o dinheiro entra ou sai, clica em {segna_saldato}. Com {riapri} anulas.
- Os vencimentos passados e não pagos aparecem a vermelho.

[[scadenzario]] Os vencimentos

# Utilizadores e permissões

É melhor cada pessoa ter o seu próprio utilizador.

| Função | O que pode fazer
| Administrador | Tudo: dados da empresa, utilizadores, rede, cópias de segurança e trabalho diário
| Operador | Clientes, fornecedores, stock, documentos e vencimentos. Em {il_mio_account} muda a sua palavra-passe, o idioma e o tema

Em {impostazioni} › {utenti} clica em {nuovo_utente}, preenche os campos e clica em {salva_utente}. Com {modifica} mudas a função, repões a palavra-passe ou desativas o utilizador sem o eliminar.

Cada um pode mudar a sua palavra-passe em {cambia_la_tua_password}. Depois da mudança, os outros computadores ligados com esse utilizador têm de iniciar sessão de novo.

# Trabalhar em rede

Um computador serve de **servidor** e guarda os dados. Os outros são **postos** e ligam-se a ele. Podes misturar Windows, macOS e Linux.

## Preparar o servidor

1. Na primeira abertura escolhe {server_per_piu_postazioni}. Se já usas o programa, vai a {impostazioni} › {rete} e clica em {trasforma_questo_pc_in_server}.
2. Deixa a porta 8765, se não tiveres necessidades especiais.
3. Se o Windows pedir para permitir o acesso à rede, permite-o para as redes privadas.
4. Em {impostazioni} › {rete} lê o endereço do servidor, por exemplo `192.168.1.20:8765`.

## Ligar um posto

1. Instala o programa no outro computador.
2. Na primeira abertura escolhe {postazione_collegata_a_un_server} e escreve o endereço do servidor.
3. Inicia sessão com um utilizador criado no servidor.

[[rete]] As definições de rede

! Usa só a rede do teu escritório | Nesta versão, os dados entre o servidor e os postos não são cifrados. Não uses Wi-Fi público e não tornes o servidor acessível a partir da Internet.

O servidor tem de ficar ligado enquanto os outros trabalham. As cópias de segurança fazem-se no servidor.

# Cópias de segurança e exportação

[[backup]] As cópias de segurança e as informações sobre o programa

## Cópia automática

Todos os dias, na primeira abertura, o programa guarda uma cópia dos dados e conserva as últimas 15. Para as veres, clica em {apri_cartella_backup_automatici}.

## Cópia noutro disco

Em {impostazioni} › {backup} clica em {crea_backup_ora} e escolhe onde a guardar, por exemplo numa pen USB.

! Fá-lo pelo menos uma vez por semana | As cópias automáticas estão no mesmo computador. Se o disco avariar, perdes também essas.

## Restaurar

Clica em {ripristina_da_backup} e escolhe o ficheiro. O restauro **substitui todos os dados atuais**. É também a forma de passar para um computador novo.

## Exportar tudo

{esporta_tutti_i_dati} guarda clientes, artigos, documentos e vencimentos num ficheiro JSON, um formato aberto que outros programas podem ler.

## Mover os dados

Com {sposta_i_dati_in_un_altra} escolhes outra pasta ou outro disco. Os ficheiros anteriores ficam como cópia.

# Estatísticas e privacidade

O programa é gratuito. Para saber quantas vezes é instalado, e em que sistemas, envia à wolmuti informações anónimas.

| O quê | Instalações e atualizações | Estatísticas de utilização diárias
| Quando | Uma vez por cada instalação ou atualização | No máximo uma vez por dia
| O que contêm | Versão, sistema operativo, processador, idioma e país definido no computador | Um código aleatório, versão, sistema operativo, modo de utilização e país definido no computador
| No início | Ativas, podes desativá-las | Desligadas: só começam se as ativares

O endereço IP não é registado. Clientes, fornecedores, artigos e faturas nunca são enviados. Mudas as opções em {impostazioni} › {statistiche}. Se desativares as estatísticas diárias, o programa pede também a eliminação dos dados já enviados.

[[lingua-statistiche]] Aspeto, idioma e estatísticas

A política de privacidade completa está em wolmuti.com e em {impostazioni} › {informazioni}.

# Registo, guia e assistência

## Registo

{registro} mostra as operações e os erros do programa. Fica no teu computador. As mensagens estão em italiano.

[[registro]] O registo

## Guia e vídeos

{guida_e_video} contém um guia rápido que funciona sem Internet e as ligações para os vídeos e para este manual.

[[guida]] O guia rápido

## Pedir ajuda

1. Abre {assistenza} e escolhe se queres comunicar um problema, dar uma opinião ou propor uma ideia.
2. Se quiseres resposta, deixa o nome e o email. São facultativos.
3. Escreve o que estavas a fazer, o que aconteceu e o que esperavas.
4. Se for útil, marca a caixa para anexar o registo de erros.
5. Clica em {vedi_che_cosa_invio} para leres tudo o que é enviado.
6. Clica em {invia_a_wolmuti}.

Sem Internet, usa {salva_su_file} e envia-nos o ficheiro mais tarde para support@wolmuti.com.

[[assistenza]] A página de assistência

# Aspeto, idioma e condições

## Tema e idioma

Em {impostazioni} › {aspetto_e_lingua} escolhe o tema claro, escuro ou igual ao do computador, e um dos cinco idiomas. A escolha só vale para esse computador.

[[tema-scuro]] O tema escuro

## Informações

{informazioni} mostra a versão, as novidades, as condições de utilização e os componentes de terceiros com as suas licenças.

## As condições em resumo

- O programa é de Fly System di Toto Alex (wolmuti) e usa-se gratuitamente.
- É uma versão BETA, fornecida sem garantia. Ressalvam-se os casos em que a lei não permite excluir a responsabilidade.
- És tu o responsável pela exatidão dos documentos, pelo seu envio e pelas cópias dos teus dados.
- Aplica-se a lei italiana.

Vale o texto completo, que encontras na primeira abertura e em {impostazioni} › {informazioni}.

# Perguntas frequentes

### Esqueci-me da palavra-passe.
Um administrador pode repô-la em {impostazioni} › {utenti} › {modifica}. Se não houver outro administrador, escreve para support@wolmuti.com.

### O acesso está bloqueado.
Depois de demasiadas tentativas erradas, espera 15 minutos e tenta de novo.

### O campo do número de IVA está vermelho.
O número não é válido: verifica os 11 algarismos. Para um cliente estrangeiro, escolhe primeiro o país.

### Enganei-me numa fatura já enviada.
Abre a fatura, clica em {crea_nota_di_credito} e depois cria a fatura correta.

### O SDI rejeitou a fatura.
Lê o motivo no recibo. Muitas vezes está errado o código de destinatário, o número de IVA ou a morada. Corrige, cria de novo o ficheiro XML e volta a carregá-lo.

### O stock de um artigo está errado.
Em {movimenti} regista um acerto de inventário com a quantidade que contaste.

### Um posto não se liga ao servidor.
Verifica se o servidor está ligado com o programa aberto, se o endereço está certo e se a firewall permite o programa nas redes privadas.

### Vou mudar de computador: como levo os dados?
No computador antigo, faz uma cópia numa pen USB. No novo, instala o programa, completa a primeira abertura e clica em {ripristina_da_backup}.
