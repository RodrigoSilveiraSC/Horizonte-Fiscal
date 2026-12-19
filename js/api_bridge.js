(function () {
  const SUPABASE_URL = "https://plmrmwjwyfwibirvfyud.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsbXJtd2p3eWZ3aWJpcnZmeXVkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMzM3NjcsImV4cCI6MjExMTcwOTc2N30.c_oAgSYm6flTSUxCqVNvoe1TLM1OxjSNj-wunHETCm8";

  const STORAGE_KEY = "ibs_supabase_session_v1";
  const SCRIPT_VERSION = String(window.HF_ASSET_VERSION || "70");
  const DEFAULT_TIMEOUT_MS = 12000;
  const MAX_RETRIES = 2;
  const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);

  const SICONFI_FISCAL_TABELA = "siconfi_fiscal_anual";
  const SICONFI_FISCAL_COLUNAS_NUMERICAS = [
    "res_primario_unico",
    "res_primario_com_rpps",
    "res_primario_sem_rpps",
    "rcl",
    "dtp_leg",
    "lim_max_leg",
    "lim_prud_leg",
    "lim_alerta_leg",
    "dtp_exec",
    "lim_max_exec",
    "lim_prud_exec",
    "lim_alerta_exec",
    "rp_ant_vinc",
    "rp_ant_nvinc",
    "rp_ant_total",
    "caixa_liq_vinc",
    "caixa_liq_nvinc",
    "caixa_liq_total",
    "rp_exec_vinc",
    "rp_exec_nvinc",
    "rp_exec_total"
  ];

  window.IBS_API_BASE = "";

  // === IPM-ICMS SC 2026 vs. 2027 (295 municípios · consumido nativamente por engine.js) ===
  window.IPM_ICMS_SC_SUPABASE = {
    fonte: "IPM-ICMS SC · 2026 (SEF/SC) e 2027 (IPM 2027.xlsx, Planilha1) · 295 municípios",
    totalMunicipios: 295,
    porNome: {"ITAJAI":{"ipm2026":8.2216795,"ipm2027":8.2420595},"JOINVILLE":{"ipm2026":7.9045439,"ipm2027":7.8622476},"BLUMENAU":{"ipm2026":3.5713387,"ipm2027":3.5551033},"JARAGUA DO SUL":{"ipm2026":2.8078407,"ipm2027":2.7906214},"CHAPECO":{"ipm2026":2.4514509,"ipm2027":2.4831255},"FLORIANOPOLIS":{"ipm2026":2.3355858,"ipm2027":2.4533962},"SAO JOSE":{"ipm2026":1.9933681,"ipm2027":2.0222703},"BRUSQUE":{"ipm2026":1.7551339,"ipm2027":1.7352092},"CRICIUMA":{"ipm2026":1.6707858,"ipm2027":1.6579228},"PALHOCA":{"ipm2026":1.420892,"ipm2027":1.457632},"NAVEGANTES":{"ipm2026":1.3549535,"ipm2027":1.4268625},"ARAQUARI":{"ipm2026":1.4543389,"ipm2027":1.4190905},"LAGES":{"ipm2026":1.3110344,"ipm2027":1.2917555},"SAO FRANCISCO DO SUL":{"ipm2026":1.1812359,"ipm2027":1.112734},"CONCORDIA":{"ipm2026":1.0949596,"ipm2027":1.0849277},"BALNEARIO CAMBORIU":{"ipm2026":1.0214396,"ipm2027":1.0696009},"GASPAR":{"ipm2026":1.0409193,"ipm2027":1.0298177},"VIDEIRA":{"ipm2026":0.8984964,"ipm2027":0.9405726},"CACADOR":{"ipm2026":0.9566158,"ipm2027":0.9272348},"GUARAMIRIM":{"ipm2026":0.8846052,"ipm2027":0.8939885},"SAO BENTO DO SUL":{"ipm2026":0.8823209,"ipm2027":0.8894668},"CAMPOS NOVOS":{"ipm2026":0.9348319,"ipm2027":0.8960137},"INDAIAL":{"ipm2026":0.8557665,"ipm2027":0.8450569},"TIJUCAS":{"ipm2026":0.7455433,"ipm2027":0.7828221},"BIGUACU":{"ipm2026":0.7444233,"ipm2027":0.7465133},"POMERODE":{"ipm2026":0.7167867,"ipm2027":0.6936756},"ICARA":{"ipm2026":0.7184211,"ipm2027":0.7047221},"TUBARAO":{"ipm2026":0.662618,"ipm2027":0.6965824},"RIO DO SUL":{"ipm2026":0.6514203,"ipm2027":0.6508181},"MAFRA":{"ipm2026":0.6142446,"ipm2027":0.5736599},"TIMBO":{"ipm2026":0.5737115,"ipm2027":0.5647798},"CAMBORIU":{"ipm2026":0.5471412,"ipm2027":0.5801017},"XANXERE":{"ipm2026":0.5796131,"ipm2027":0.5548946},"ITAPEMA":{"ipm2026":0.5360711,"ipm2027":0.5558952},"TRES BARRAS":{"ipm2026":0.5370094,"ipm2027":0.5072086},"IMBITUBA":{"ipm2026":0.5330691,"ipm2027":0.5097623},"CANOINHAS":{"ipm2026":0.5209555,"ipm2027":0.5013063},"GARUVA":{"ipm2026":0.3603671,"ipm2027":0.5052653},"BRACO DO NORTE":{"ipm2026":0.4783198,"ipm2027":0.4971086},"MARAVILHA":{"ipm2026":0.4680188,"ipm2027":0.4780019},"XAXIM":{"ipm2026":0.4800885,"ipm2027":0.4660755},"SAO LOURENCO DO OESTE":{"ipm2026":0.4963833,"ipm2027":0.4667438},"ITAPOA":{"ipm2026":0.4849571,"ipm2027":0.4721841},"CURITIBANOS":{"ipm2026":0.4461151,"ipm2027":0.4679833},"ARARANGUA":{"ipm2026":0.4402048,"ipm2027":0.4317369},"RIO NEGRINHO":{"ipm2026":0.4191158,"ipm2027":0.4275814},"JOACABA":{"ipm2026":0.4060441,"ipm2027":0.4195465},"FRAIBURGO":{"ipm2026":0.4179816,"ipm2027":0.4212472},"SAO MIGUEL DO OESTE":{"ipm2026":0.379586,"ipm2027":0.4195076},"BARRA VELHA":{"ipm2026":0.4018914,"ipm2027":0.4151836},"PINHALZINHO":{"ipm2026":0.39663,"ipm2027":0.3893158},"CAPINZAL":{"ipm2026":0.3816564,"ipm2027":0.3857518},"SEARA":{"ipm2026":0.3721116,"ipm2027":0.3915804},"ITAPIRANGA":{"ipm2026":0.3815863,"ipm2027":0.3788346},"ITAIOPOLIS":{"ipm2026":0.3551185,"ipm2027":0.3575181},"GUABIRUBA":{"ipm2026":0.3392514,"ipm2027":0.3463652},"FORQUILHINHA":{"ipm2026":0.345748,"ipm2027":0.3417034},"BALNEARIO PICARRAS":{"ipm2026":0.3283283,"ipm2027":0.3476358},"PIRATUBA":{"ipm2026":0.3605494,"ipm2027":0.3191421},"ABELARDO LUZ":{"ipm2026":0.3298677,"ipm2027":0.3134377},"SAO JOAQUIM":{"ipm2026":0.3074285,"ipm2027":0.3204875},"COCAL DO SUL":{"ipm2026":0.3177855,"ipm2027":0.2953754},"ORLEANS":{"ipm2026":0.2997347,"ipm2027":0.296988},"ANTONIO CARLOS":{"ipm2026":0.2727312,"ipm2027":0.2937831},"PORTO BELO":{"ipm2026":0.2826331,"ipm2027":0.3036113},"SAO LUDGERO":{"ipm2026":0.2896483,"ipm2027":0.2902115},"URUSSANGA":{"ipm2026":0.3031839,"ipm2027":0.2908903},"FAXINAL DOS GUEDES":{"ipm2026":0.3137592,"ipm2027":0.2865234},"AGUA DOCE":{"ipm2026":0.2828114,"ipm2027":0.2837031},"CAPIVARI DE BAIXO":{"ipm2026":0.2867896,"ipm2027":0.2796173},"NOVA VENEZA":{"ipm2026":0.2938103,"ipm2027":0.2826002},"PENHA":{"ipm2026":0.2641896,"ipm2027":0.281219},"PALMITOS":{"ipm2026":0.284843,"ipm2027":0.2726555},"SAO CARLOS":{"ipm2026":0.2873715,"ipm2027":0.2723607},"PRESIDENTE GETULIO":{"ipm2026":0.2595152,"ipm2027":0.2726892},"OTACILIO COSTA":{"ipm2026":0.2831014,"ipm2027":0.275155},"ILHOTA":{"ipm2026":0.2422683,"ipm2027":0.2587536},"GOVERNADOR CELSO RAMOS":{"ipm2026":0.2331074,"ipm2027":0.2630358},"ITUPORANGA":{"ipm2026":0.285668,"ipm2027":0.2578228},"TAIO":{"ipm2026":0.2530513,"ipm2027":0.2488544},"SAO JOAO BATISTA":{"ipm2026":0.2559009,"ipm2027":0.2525018},"MORRO DA FUMACA":{"ipm2026":0.2606616,"ipm2027":0.2503341},"TANGARA":{"ipm2026":0.2558925,"ipm2027":0.2512324},"PORTO UNIAO":{"ipm2026":0.245398,"ipm2027":0.2425941},"TREZE TILIAS":{"ipm2026":0.2394381,"ipm2027":0.2446692},"PAPANDUVA":{"ipm2026":0.244823,"ipm2027":0.2430063},"GUATAMBU":{"ipm2026":0.2192499,"ipm2027":0.2424056},"MONDAI":{"ipm2026":0.2388032,"ipm2027":0.2413565},"IPUMIRIM":{"ipm2026":0.2441274,"ipm2027":0.2324454},"MASSARANDUBA":{"ipm2026":0.2448149,"ipm2027":0.2416436},"ITA":{"ipm2026":0.2505495,"ipm2027":0.2389048},"SOMBRIO":{"ipm2026":0.2315152,"ipm2027":0.2398154},"SCHROEDER":{"ipm2026":0.2361898,"ipm2027":0.2388661},"VARGEM BONITA":{"ipm2026":0.2447476,"ipm2027":0.2308137},"SAUDADES":{"ipm2026":0.2397222,"ipm2027":0.2253157},"CORUPA":{"ipm2026":0.2216675,"ipm2027":0.2289586},"SANTO AMARO DA IMPERATRIZ":{"ipm2026":0.2182898,"ipm2027":0.223411},"GUARACIABA":{"ipm2026":0.2303261,"ipm2027":0.2222783},"IPORA DO OESTE":{"ipm2026":0.2267337,"ipm2027":0.2204571},"CAMPO ALEGRE":{"ipm2026":0.2214449,"ipm2027":0.2211689},"HERVAL D OESTE":{"ipm2026":0.2162667,"ipm2027":0.2165481},"CUNHA PORA":{"ipm2026":0.2269113,"ipm2027":0.22085},"LUIZ ALVES":{"ipm2026":0.2231565,"ipm2027":0.2197633},"SAO JOAO DO OESTE":{"ipm2026":0.2101326,"ipm2027":0.2110211},"QUILOMBO":{"ipm2026":0.2137744,"ipm2027":0.2093388},"RIO DAS ANTAS":{"ipm2026":0.2105806,"ipm2027":0.2052891},"SANTA CECILIA":{"ipm2026":0.2001462,"ipm2027":0.2108357},"POUSO REDONDO":{"ipm2026":0.2115221,"ipm2027":0.2077312},"CORONEL FREITAS":{"ipm2026":0.2143902,"ipm2027":0.2074896},"BOMBINHAS":{"ipm2026":0.1980311,"ipm2027":0.2022125},"SIDEROPOLIS":{"ipm2026":0.2130539,"ipm2027":0.1991944},"SANGAO":{"ipm2026":0.202831,"ipm2027":0.2017207},"TURVO":{"ipm2026":0.2158329,"ipm2027":0.2010436},"GAROPABA":{"ipm2026":0.1903847,"ipm2027":0.1955442},"APIUNA":{"ipm2026":0.206135,"ipm2027":0.1881597},"LAURO MULLER":{"ipm2026":0.1940564,"ipm2027":0.1849622},"SAO JOSE DO CEDRO":{"ipm2026":0.1847201,"ipm2027":0.1932032},"JAGUARUNA":{"ipm2026":0.1846447,"ipm2027":0.1834424},"IPUACU":{"ipm2026":0.1948943,"ipm2027":0.1826824},"XAVANTINA":{"ipm2026":0.1853049,"ipm2027":0.1835322},"CORREIA PINTO":{"ipm2026":0.1833769,"ipm2027":0.17733},"ARABUTA":{"ipm2026":0.1869058,"ipm2027":0.1795649},"IBIRAMA":{"ipm2026":0.1824265,"ipm2027":0.1766612},"CATANDUVAS":{"ipm2026":0.1870525,"ipm2027":0.1829218},"IRINEOPOLIS":{"ipm2026":0.1794845,"ipm2027":0.1772263},"OURO":{"ipm2026":0.1780532,"ipm2027":0.1789107},"CORDILHEIRA ALTA":{"ipm2026":0.1817465,"ipm2027":0.174444},"AGROLANDIA":{"ipm2026":0.1665851,"ipm2027":0.1699448},"LEBON REGIS":{"ipm2026":0.1617836,"ipm2027":0.1654709},"RIO DOS CEDROS":{"ipm2026":0.1675253,"ipm2027":0.1708548},"LAGUNA":{"ipm2026":0.1708057,"ipm2027":0.165522},"CAMPO ERE":{"ipm2026":0.1691395,"ipm2027":0.1690042},"DIONISIO CERQUEIRA":{"ipm2026":0.1622136,"ipm2027":0.1653501},"DESCANSO":{"ipm2026":0.1710596,"ipm2027":0.1627765},"LINDOIA DO SUL":{"ipm2026":0.1615387,"ipm2027":0.1558691},"BOTUVERA":{"ipm2026":0.1562769,"ipm2027":0.1575591},"LONTRAS":{"ipm2026":0.1529945,"ipm2027":0.1579937},"SAO DOMINGOS":{"ipm2026":0.1733638,"ipm2027":0.1575278},"CAIBI":{"ipm2026":0.1549518,"ipm2027":0.1553513},"IRANI":{"ipm2026":0.1635872,"ipm2027":0.1595048},"IOMERE":{"ipm2026":0.1595515,"ipm2027":0.1559961},"SALETE":{"ipm2026":0.154281,"ipm2027":0.1522296},"TUNAPOLIS":{"ipm2026":0.1528223,"ipm2027":0.1513329},"GRAO PARA":{"ipm2026":0.144059,"ipm2027":0.154088},"NOVA TRENTO":{"ipm2026":0.1519847,"ipm2027":0.1490419},"JABORA":{"ipm2026":0.1520156,"ipm2027":0.1530343},"JACINTO MACHADO":{"ipm2026":0.151116,"ipm2027":0.1446634},"RIO DO OESTE":{"ipm2026":0.1450623,"ipm2027":0.1402863},"VIDAL RAMOS":{"ipm2026":0.1555083,"ipm2027":0.1466764},"ARMAZEM":{"ipm2026":0.1407598,"ipm2027":0.1438198},"MAJOR VIEIRA":{"ipm2026":0.147552,"ipm2027":0.1472837},"PINHEIRO PRETO":{"ipm2026":0.1396259,"ipm2027":0.1431545},"BENEDITO NOVO":{"ipm2026":0.1463189,"ipm2027":0.1417801},"PALMA SOLA":{"ipm2026":0.1421616,"ipm2027":0.1402237},"LUZERNA":{"ipm2026":0.1373034,"ipm2027":0.1369753},"NOVA ERECHIM":{"ipm2026":0.1451837,"ipm2027":0.136799},"RODEIO":{"ipm2026":0.1379712,"ipm2027":0.1355409},"PONTE SERRADA":{"ipm2026":0.1364406,"ipm2027":0.1371163},"SALTO VELOSO":{"ipm2026":0.1388405,"ipm2027":0.134795},"CANELINHA":{"ipm2026":0.1321469,"ipm2027":0.1335253},"VARGEAO":{"ipm2026":0.1344448,"ipm2027":0.1356315},"NOVA ITABERABA":{"ipm2026":0.1409885,"ipm2027":0.1325973},"MELEIRO":{"ipm2026":0.1354463,"ipm2027":0.1333657},"SAO JOAO DO ITAPERIU":{"ipm2026":0.1233551,"ipm2027":0.1330531},"IRACEMINHA":{"ipm2026":0.1303451,"ipm2027":0.1276152},"BOM JARDIM DA SERRA":{"ipm2026":0.1233548,"ipm2027":0.1250387},"PASSOS MAIA":{"ipm2026":0.1341811,"ipm2027":0.128338},"URUBICI":{"ipm2026":0.1243535,"ipm2027":0.1268079},"RIO FORTUNA":{"ipm2026":0.1238109,"ipm2027":0.1262283},"AURORA":{"ipm2026":0.1302889,"ipm2027":0.1270297},"PAULO LOPES":{"ipm2026":0.1179441,"ipm2027":0.1269682},"BELA VISTA DO TOLDO":{"ipm2026":0.1261235,"ipm2027":0.1230248},"ALFREDO WAGNER":{"ipm2026":0.1241084,"ipm2027":0.1231229},"PEDRAS GRANDES":{"ipm2026":0.1194123,"ipm2027":0.1199206},"SANTA TEREZINHA":{"ipm2026":0.1191636,"ipm2027":0.1233924},"CAMPO BELO DO SUL":{"ipm2026":0.1413973,"ipm2027":0.1191232},"IBICARE":{"ipm2026":0.1152424,"ipm2027":0.120711},"TROMBUDO CENTRAL":{"ipm2026":0.123188,"ipm2027":0.1195723},"ERVAL VELHO":{"ipm2026":0.120259,"ipm2027":0.1215158},"RIO DO CAMPO":{"ipm2026":0.1182053,"ipm2027":0.1198181},"LAURENTINO":{"ipm2026":0.1209271,"ipm2027":0.1175623},"SAO JOAO DO SUL":{"ipm2026":0.1204874,"ipm2027":0.1179152},"BOM RETIRO":{"ipm2026":0.1168549,"ipm2027":0.1141481},"CAXAMBU DO SUL":{"ipm2026":0.1166962,"ipm2027":0.1157537},"AGUAS DE CHAPECO":{"ipm2026":0.1211635,"ipm2027":0.1148147},"ANCHIETA":{"ipm2026":0.11681,"ipm2027":0.1158694},"SAO JOSE DO CERRITO":{"ipm2026":0.1149106,"ipm2027":0.1166226},"ARVOREDO":{"ipm2026":0.1208945,"ipm2027":0.1147285},"PASSO DE TORRES":{"ipm2026":0.1072802,"ipm2027":0.1150326},"MARACAJA":{"ipm2026":0.1134713,"ipm2027":0.1181101},"GUARUJA DO SUL":{"ipm2026":0.1131838,"ipm2027":0.1126303},"GRAVATAL":{"ipm2026":0.1086385,"ipm2027":0.1151437},"MODELO":{"ipm2026":0.1158212,"ipm2027":0.1120801},"AGUAS FRIAS":{"ipm2026":0.1188254,"ipm2027":0.1111125},"IMBUIA":{"ipm2026":0.1161418,"ipm2027":0.1121631},"BRACO DO TROMBUDO":{"ipm2026":0.1163091,"ipm2027":0.109501},"LACERDOPOLIS":{"ipm2026":0.1104244,"ipm2027":0.1103043},"ABDON BATISTA":{"ipm2026":0.1172269,"ipm2027":0.1093904},"RIQUEZA":{"ipm2026":0.1095564,"ipm2027":0.1104323},"TREZE DE MAIO":{"ipm2026":0.1101678,"ipm2027":0.1159707},"TREVISO":{"ipm2026":0.1052978,"ipm2027":0.1055612},"PETROLANDIA":{"ipm2026":0.1075596,"ipm2027":0.1104181},"MAREMA":{"ipm2026":0.1126211,"ipm2027":0.1083483},"CUNHATAI":{"ipm2026":0.1088949,"ipm2027":0.108759},"MONTE CARLO":{"ipm2026":0.107597,"ipm2027":0.1021971},"MONTE CASTELO":{"ipm2026":0.101514,"ipm2027":0.1038274},"ASCURRA":{"ipm2026":0.1044713,"ipm2027":0.1045187},"VARGEM":{"ipm2026":0.1081419,"ipm2027":0.1054488},"TIMBO GRANDE":{"ipm2026":0.1106701,"ipm2027":0.1061073},"BALNEARIO RINCAO":{"ipm2026":0.1002808,"ipm2027":0.106757},"CAPAO ALTO":{"ipm2026":0.1067412,"ipm2027":0.1019867},"ARROIO TRINTA":{"ipm2026":0.1022199,"ipm2027":0.1058494},"UNIAO DO OESTE":{"ipm2026":0.102321,"ipm2027":0.1023814},"ERMO":{"ipm2026":0.1255554,"ipm2027":0.0996057},"SANTA ROSA DO SUL":{"ipm2026":0.0994614,"ipm2027":0.1071554},"TIMBE DO SUL":{"ipm2026":0.1002742,"ipm2027":0.1013329},"AGRONOMICA":{"ipm2026":0.101302,"ipm2027":0.1008972},"PERITIBA":{"ipm2026":0.0975563,"ipm2027":0.1008955},"SAO CRISTOVAO DO SUL":{"ipm2026":0.1008636,"ipm2027":0.0997256},"MORRO GRANDE":{"ipm2026":0.0976302,"ipm2027":0.1001745},"BALNEARIO GAIVOTA":{"ipm2026":0.0941239,"ipm2027":0.1026036},"PARAISO":{"ipm2026":0.0955239,"ipm2027":0.0967209},"ZORTEA":{"ipm2026":0.0970476,"ipm2027":0.0968502},"GALVAO":{"ipm2026":0.0955246,"ipm2027":0.0950064},"SALTINHO":{"ipm2026":0.0963774,"ipm2027":0.0965223},"SUL BRASIL":{"ipm2026":0.0945424,"ipm2027":0.0939443},"IBIAM":{"ipm2026":0.0963826,"ipm2027":0.0942363},"OURO VERDE":{"ipm2026":0.0989026,"ipm2027":0.0933072},"PRAIA GRANDE":{"ipm2026":0.0966919,"ipm2027":0.0943164},"ANITA GARIBALDI":{"ipm2026":0.0897429,"ipm2027":0.0965418},"BANDEIRANTE":{"ipm2026":0.0937414,"ipm2027":0.0904896},"IPIRA":{"ipm2026":0.0936685,"ipm2027":0.0943117},"SERRA ALTA":{"ipm2026":0.0938826,"ipm2027":0.0946933},"PRINCESA":{"ipm2026":0.0903791,"ipm2027":0.0945329},"PONTE ALTA":{"ipm2026":0.0921794,"ipm2027":0.0921438},"AGUAS MORNAS":{"ipm2026":0.0921954,"ipm2027":0.0914176},"WITMARSUM":{"ipm2026":0.0898663,"ipm2027":0.0939795},"LAJEADO GRANDE":{"ipm2026":0.0900107,"ipm2027":0.0911133},"BRUNOPOLIS":{"ipm2026":0.0906426,"ipm2027":0.0913335},"ROMELANDIA":{"ipm2026":0.0909892,"ipm2027":0.0944883},"PRESIDENTE CASTELLO BRANCO":{"ipm2026":0.0918883,"ipm2027":0.0913189},"PALMEIRA":{"ipm2026":0.0918228,"ipm2027":0.0900346},"BALNEARIO BARRA DO SUL":{"ipm2026":0.0875088,"ipm2027":0.0951961},"IMARUI":{"ipm2026":0.0887312,"ipm2027":0.0928667},"BOM JESUS":{"ipm2026":0.0884902,"ipm2027":0.0880308},"FORMOSA DO SUL":{"ipm2026":0.0885202,"ipm2027":0.0868063},"VITOR MEIRELES":{"ipm2026":0.0866971,"ipm2027":0.0846013},"CALMON":{"ipm2026":0.088991,"ipm2027":0.0939331},"SAO MARTINHO":{"ipm2026":0.0862568,"ipm2027":0.086787},"BALNEARIO ARROIO DO SILVA":{"ipm2026":0.0842634,"ipm2027":0.0946217},"JOSE BOITEUX":{"ipm2026":0.0842873,"ipm2027":0.0848726},"SANTA HELENA":{"ipm2026":0.0869349,"ipm2027":0.0872669},"JARDINOPOLIS":{"ipm2026":0.0867237,"ipm2027":0.0856621},"ALTO BELA VISTA":{"ipm2026":0.0854392,"ipm2027":0.0852884},"PLANALTO ALEGRE":{"ipm2026":0.0860581,"ipm2027":0.088623},"NOVO HORIZONTE":{"ipm2026":0.0852582,"ipm2027":0.085217},"DONA EMMA":{"ipm2026":0.082858,"ipm2027":0.0839508},"DOUTOR PEDRINHO":{"ipm2026":0.0840319,"ipm2027":0.0831548},"SAO BERNARDINO":{"ipm2026":0.0823808,"ipm2027":0.0822664},"MACIEIRA":{"ipm2026":0.0833296,"ipm2027":0.0803899},"CORONEL MARTINS":{"ipm2026":0.0829851,"ipm2027":0.0816066},"BOM JESUS DO OESTE":{"ipm2026":0.0855169,"ipm2027":0.0831942},"SAO PEDRO DE ALCANTARA":{"ipm2026":0.0810621,"ipm2027":0.0852798},"PESCARIA BRAVA":{"ipm2026":0.0783269,"ipm2027":0.081325},"ENTRE RIOS":{"ipm2026":0.0839983,"ipm2027":0.0784117},"FLOR DO SERTAO":{"ipm2026":0.0792527,"ipm2027":0.0808237},"MIRIM DOCE":{"ipm2026":0.0816038,"ipm2027":0.0802849},"FREI ROGERIO":{"ipm2026":0.0807637,"ipm2027":0.0817332},"BOCAINA DO SUL":{"ipm2026":0.0743999,"ipm2027":0.0830819},"BELMONTE":{"ipm2026":0.0791359,"ipm2027":0.0786796},"PAIAL":{"ipm2026":0.0813935,"ipm2027":0.0790924},"JUPIA":{"ipm2026":0.0821382,"ipm2027":0.0804001},"ANITAPOLIS":{"ipm2026":0.079833,"ipm2027":0.0771954},"PONTE ALTA DO NORTE":{"ipm2026":0.0745982,"ipm2027":0.078064},"CHAPADAO DO LAGEADO":{"ipm2026":0.0785539,"ipm2027":0.0777856},"IRATI":{"ipm2026":0.075446,"ipm2027":0.0766293},"ANGELINA":{"ipm2026":0.079888,"ipm2027":0.0777178},"RANCHO QUEIMADO":{"ipm2026":0.0765461,"ipm2027":0.0779556},"LEOBERTO LEAL":{"ipm2026":0.0766793,"ipm2027":0.0767375},"ATALANTA":{"ipm2026":0.0772484,"ipm2027":0.0764201},"MATOS COSTA":{"ipm2026":0.0766683,"ipm2027":0.076377},"SANTA TEREZINHA DO PROGRESSO":{"ipm2026":0.0754677,"ipm2027":0.0805494},"SAO BONIFACIO":{"ipm2026":0.0742175,"ipm2027":0.0773677},"SAO MIGUEL DA BOA VISTA":{"ipm2026":0.0743721,"ipm2027":0.0753922},"CERRO NEGRO":{"ipm2026":0.0774876,"ipm2027":0.0763762},"MAJOR GERCINO":{"ipm2026":0.0750956,"ipm2027":0.0749704},"TIGRINHOS":{"ipm2026":0.0739298,"ipm2027":0.0739452},"URUPEMA":{"ipm2026":0.0719212,"ipm2027":0.0744282},"PAINEL":{"ipm2026":0.0716035,"ipm2027":0.0723803},"CELSO RAMOS":{"ipm2026":0.0720541,"ipm2027":0.0721923},"SANTA ROSA DE LIMA":{"ipm2026":0.0717787,"ipm2027":0.0729537},"SANTIAGO DO SUL":{"ipm2026":0.0708446,"ipm2027":0.0718525},"PRESIDENTE NEREU":{"ipm2026":0.0686053,"ipm2027":0.070203},"BARRA BONITA":{"ipm2026":0.0690226,"ipm2027":0.0699382},"RIO RUFINO":{"ipm2026":0.0651378,"ipm2027":0.0649734}}
  };


  const overlay = document.getElementById("ibsBootOverlay");
  const prog = document.getElementById("ibsBootProg");
  const msg = document.getElementById("ibsBootMsg");
  const statusBadge = document.getElementById("ibsApiStatus");

  const bootTitle = document.getElementById("ibsBootTitulo");
  const macToolbar = document.getElementById("ibsMacToolbar");

  let authSession = null;
  let refreshPromise = null;
  let iniciarPainelPromise = null;
  let jaInicializado = false;
  let modoLocalAtivo = false;
  let geracaoSessao = 0;
  let validacaoEmCurso = null;
  let revisaoAcesso = null;
  let abasConfirmadas = [];
  let saidaEmCurso = false;

  const cacheMalha = new Map();
  const leiturasEmCurso = new Map();
  const catalogosReceita = new Map();
  const cacheAuditoria = new Map();
  const cachePiramide = new Map();
  const cacheSiconfiFiscalMunicipio = new Map();
  const cacheSiconfiFiscalAno = new Map();
  const cacheProjecaoPessoal2026 = new Map();
  const promessaProjecaoPessoal2026 = new Map();
  let vwProjecao2026Indisponivel = false;
  let tabelaProjecao2026Indisponivel = false;
  const cacheReceitasMsc2026 = new Map();
  const promessaReceitasMsc2026 = new Map();
  let tabelaReceitasMsc2026Indisponivel = false;
  const cachePerfilExtra = new Map();
  let perfilExtraIndisponivel = false;
  const cacheDespesaCorrente = new Map();
  let dimDespesaCache = null;
  let dimDespesaPromise = null;
  let despesaSupabaseIndisponivel = false;
  let cacheRankingRpc25 = null;
  let promessaRankingRpc25 = null;
  let rankingRpc25Indisponivel = false;
  let cacheDemografiaMeta = null;
  let promessaDemografiaMeta = null;
  let cacheFpNacional = null;
  let fpNacionalPromise = null;
  const cachePessoalCompilado = new Map();
  const cacheEvolucaoRec = new Map();
  const promessaEvolucaoRec = new Map();
  const cacheEvolucaoDesp = new Map();
  const promessaEvolucaoDesp = new Map();
  let cacheEvolucaoBench = null;
  let promessaEvolucaoBench = null;
  const cachePibMunicipio = new Map();
  const promessaPibMunicipio = new Map();
  const cachePibRanking = new Map();
  const promessaPibRanking = new Map();
  const cachePoderConsumoPibCaged = new Map();
  const promessaPoderConsumoPibCaged = new Map();
  const cachePoderConsumoIR = new Map();
  const colIdEvolucaoPorTabela = new Map();
  let snapshotsIndisponivel = false;
  let motivosCache = {};

  const IDB_NOME = "ibs_painel_cache_v1";
  const IDB_STORE = "kv";
  const SNAPSHOT_TTL_MS = 6 * 60 * 60 * 1000;
  const SNAPSHOT_REVALIDAR_MS = 5 * 60 * 1000;
  const DIM_DESPESA_STORAGE_KEY = `ibs_dim_despesa_v1_${SCRIPT_VERSION}`;
  const DEMOGRAFIA_META_STORAGE_KEY = `ibs_demografia_meta_v1_${SCRIPT_VERSION}`;
  const IR_PESOS_UF_PREFIX = `ibs_ir_pesos_uf_v1_${SCRIPT_VERSION}_`;
  const cacheSnapshotsMem = new Map();

  const idbCache = (() => {
    let dbPromise = null;
    function abrir() {
      if (dbPromise) return dbPromise;
      if (typeof indexedDB === "undefined") return Promise.resolve(null);
      dbPromise = new Promise((resolve) => {
        try {
          const req = indexedDB.open(IDB_NOME, 1);
          req.onupgradeneeded = () => {
            if (!req.result.objectStoreNames.contains(IDB_STORE)) {
              req.result.createObjectStore(IDB_STORE);
            }
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(null);
          req.onblocked = () => resolve(null);
        } catch (_) {
          resolve(null);
        }
      });
      return dbPromise;
    }
    return {
      async get(chave) {
        const db = await abrir();
        if (!db) return null;
        return new Promise((resolve) => {
          try {
            const tx = db.transaction(IDB_STORE, "readonly");
            const req = tx.objectStore(IDB_STORE).get(chave);
            req.onsuccess = () => resolve(req.result ?? null);
            req.onerror = () => resolve(null);
          } catch (_) {
            resolve(null);
          }
        });
      },
      async set(chave, valor) {
        const db = await abrir();
        if (!db) return;
        return new Promise((resolve) => {
          try {
            const tx = db.transaction(IDB_STORE, "readwrite");
            tx.objectStore(IDB_STORE).put(valor, chave);
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          } catch (_) {
            resolve();
          }
        });
      },
      async clear() {
        const db = await abrir();
        if (!db) return;
        return new Promise((resolve) => {
          try {
            const tx = db.transaction(IDB_STORE, "readwrite");
            tx.objectStore(IDB_STORE).clear();
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          } catch (_) {
            resolve();
          }
        });
      }
    };
  })();

  function escopoCacheUsuario() {
    return (authSession || carregarSessaoSalva())?.user?.id || "anon";
  }

  function setStatus(texto, pct = null, isError = false) {
    if (msg) {
      msg.textContent = texto || "";
      msg.style.color = isError ? "#fecaca" : "#bde4da";
    }
    if (prog && typeof pct === "number" && Number.isFinite(pct)) {
      prog.style.width = `${Math.max(0, Math.min(100, pct))}%`;
    }
  }

  function setBadge(texto) {
    if (statusBadge && texto) {
      statusBadge.textContent = texto;
    }
  }

  let localDetectionDone = false;
  let localDetectionPromise = null;

  function salvarSessao(sess, persistir = null) {
    if (!sess || authSession?.user?.id !== sess.user?.id) {
      geracaoSessao++;
      abasConfirmadas = [];
      leiturasEmCurso.clear();
      catalogosReceita.clear();
      cacheSnapshotsMem.clear();
      cacheFpNacional = fpNacionalPromise = null;
      for (const cache of [cachePessoalCompilado, cacheEvolucaoRec, cacheEvolucaoDesp,
        promessaEvolucaoRec, promessaEvolucaoDesp,
        cachePibMunicipio, promessaPibMunicipio, cachePibRanking, promessaPibRanking,
        cachePoderConsumoPibCaged, promessaPoderConsumoPibCaged, cachePoderConsumoIR,
        cacheReceitasMsc2026, promessaReceitasMsc2026]) cache.clear();
    }
    authSession = sess && sess.access_token ? sess : null;
    try {
      if (authSession) {
        const serialized = JSON.stringify(authSession);
        sessionStorage.setItem(STORAGE_KEY, serialized);
        if (persistir === true) {
          localStorage.setItem(STORAGE_KEY, serialized);
        } else if (persistir === false) {
          localStorage.removeItem(STORAGE_KEY);
        } else if (localStorage.getItem(STORAGE_KEY)) {
          localStorage.setItem(STORAGE_KEY, serialized);
        }
      } else {
        sessionStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(STORAGE_KEY);
        sessionStorage.removeItem("observatorio_ibs_user");
      }
    } catch (_) {}
    if (!authSession) {
      if (revisaoAcesso) clearTimeout(revisaoAcesso);
      revisaoAcesso = null;
      validacaoEmCurso = null;
      window.__HF_USER_ATUAL__ = null;
      window.hfAccessControl?.resetar?.();
      dimDespesaCache = null;
      cacheDemografiaMeta = null;
      promessaDemografiaMeta = null;
      try {
        localStorage.removeItem(DIM_DESPESA_STORAGE_KEY);
        localStorage.removeItem(DEMOGRAFIA_META_STORAGE_KEY);
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const k = localStorage.key(i);
          if (k && k.startsWith(IR_PESOS_UF_PREFIX)) localStorage.removeItem(k);
        }
      } catch (_) {}
      idbCache.clear().catch(() => {});
    }
  }

  function carregarSessaoSalva() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY) || localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.access_token !== "string" || !parsed.access_token) {
        return null;
      }
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function sessaoPertoDeExpirar(sess, margemSegundos = 45) {
    if (!sess || !sess.expires_at) return false;
    const agoraSeg = Math.floor(Date.now() / 1000);
    return Number(sess.expires_at) <= agoraSeg + margemSegundos;
  }

  function criarErroEstruturado(mensagem, { code = "ERRO_REDE", status = null, retryable = false, cause = null } = {}) {
    const err = new Error(mensagem);
    err.code = code;
    err.status = status;
    err.retryable = retryable;
    if (cause) err.cause = cause;
    return err;
  }

  function dormir(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function paraNumeroOuNulo(val) {
    if (val === null || val === undefined || val === "") return null;
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  }

  function normalizarRegistroSiconfiFiscal(row) {
    if (!row || typeof row !== "object") return null;

    const item = {
      cod_ibge: paraNumeroOuNulo(row.cod_ibge),
      ano: paraNumeroOuNulo(row.ano)
    };

    for (const col of SICONFI_FISCAL_COLUNAS_NUMERICAS) {
      item[col] = paraNumeroOuNulo(row[col]);
    }

    item.res_primario_padrao =
      item.res_primario_com_rpps !== null ? item.res_primario_com_rpps : item.res_primario_unico;
    item.pct_dtp_exec =
      item.rcl && item.dtp_exec !== null ? (item.dtp_exec / item.rcl) * 100 : null;
    item.pct_dtp_leg =
      item.rcl && item.dtp_leg !== null ? (item.dtp_leg / item.rcl) * 100 : null;
    item.pct_dtp_total =
      item.rcl && item.dtp_exec !== null && item.dtp_leg !== null
        ? ((item.dtp_exec + item.dtp_leg) / item.rcl) * 100
        : null;

    return item;
  }

  async function fetchComTimeout(url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } catch (err) {
      if (err && err.name === "AbortError") {
        throw criarErroEstruturado(
          `Tempo limite excedido (${Math.round(timeoutMs / 1000)}s) ao acessar o servidor.`,
          { code: "TIMEOUT", retryable: true, cause: err }
        );
      }
      throw criarErroEstruturado(
        "Falha de conexão de rede ao comunicar com o Supabase.",
        { code: "REDE", retryable: true, cause: err }
      );
    } finally {
      clearTimeout(timer);
    }
  }

  async function renovarTokenSeNecessario(forcar = false) {
    const geracao = geracaoSessao;
    const atual = authSession || carregarSessaoSalva();
    if (!atual) return null;

    if (!forcar && !sessaoPertoDeExpirar(atual)) {
      authSession = atual;
      return atual;
    }

    if (!atual.refresh_token) {
      if (forcar || sessaoPertoDeExpirar(atual, 0)) {
        salvarSessao(null);
        return null;
      }
      authSession = atual;
      return atual;
    }

    if (refreshPromise) {
      return refreshPromise;
    }

    refreshPromise = (async () => {
      try {
        const resp = await fetchComTimeout(
          `${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`,
          {
            method: "POST",
            headers: {
              apikey: SUPABASE_ANON_KEY,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({ refresh_token: atual.refresh_token })
          },
          DEFAULT_TIMEOUT_MS
        );

        const data = await resp.json().catch(() => ({}));
        if (!resp.ok || !data.access_token) {
          throw criarErroEstruturado(
            data.error_description || data.msg || "Sessão expirada. Faça login novamente.",
            { code: "AUTH_REFRESH_FAILED", status: resp.status, retryable: false }
          );
        }

        const novaSessao = {
          ...atual,
          ...data,
          refresh_token: data.refresh_token || atual.refresh_token
        };
        if (geracao !== geracaoSessao || atual.user?.id !== novaSessao.user?.id) {
          throw criarErroEstruturado("A sessão foi encerrada.", { code: "AUTH_CANCELLED" });
        }
        salvarSessao(novaSessao);
        return novaSessao;
      } catch (err) {
        if (geracao === geracaoSessao && !err.retryable) {
          salvarSessao(null);
        }
        throw err;
      } finally {
        refreshPromise = null;
      }
    })();

    return refreshPromise;
  }

  async function obterTokenValido() {
    if (!authSession) {
      const salva = carregarSessaoSalva();
      if (salva) authSession = salva;
    }
    if (!authSession) return SUPABASE_ANON_KEY;

    try {
      const sess = await renovarTokenSeNecessario(false);
      return (sess && sess.access_token) ? sess.access_token : SUPABASE_ANON_KEY;
    } catch (err) {
      if (!err.retryable) {
        mostrarTelaLogin("Sessão expirada. Entre novamente para continuar.");
      }
      return authSession ? authSession.access_token : SUPABASE_ANON_KEY;
    }
  }

  async function getHeaders(extra = {}) {
    const token = await obterTokenValido();
    return {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...extra
    };
  }

  async function loginComEmailSenha(email, password, persistir = true) {
    const emailLimpo = String(email || "").trim();
    if (!emailLimpo || !password) {
      throw criarErroEstruturado("Informe e-mail e senha para entrar.", {
        code: "VALIDACAO_LOGIN",
        retryable: false
      });
    }

    const geracao = geracaoSessao;
    const resp = await fetchComTimeout(
      `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
      {
        method: "POST",
        headers: {
          apikey: SUPABASE_ANON_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email: emailLimpo, password })
      },
      DEFAULT_TIMEOUT_MS
    );

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.access_token) {
      let detalhe = data.error_description || data.msg || data.message || "";
      if (resp.status === 429) {
        detalhe = "Muitas tentativas de login. Aguarde alguns instantes e tente novamente.";
      } else if (!detalhe) {
        detalhe = `Falha na autenticação (HTTP ${resp.status}).`;
      }
      throw criarErroEstruturado(detalhe, {
        code: "AUTH_LOGIN_FAILED",
        status: resp.status,
        retryable: RETRYABLE_STATUS.has(resp.status)
      });
    }

    if (geracao !== geracaoSessao || saidaEmCurso || !data.user?.id) {
      throw criarErroEstruturado("Não foi possível confirmar a identidade da sessão.", { code: "AUTH_CANCELLED" });
    }
    salvarSessao(data, !!persistir);
    return data;
  }

  function exigirAcesso(geracao = geracaoSessao) {
    if (geracao !== geracaoSessao) throw criarErroEstruturado("A sessão mudou.", { code: "AUTH_CANCELLED" });
    if (!modoLocalAtivo && (saidaEmCurso || !window.hfAccessControl?.acessoValidado?.() ||
        !window.hfAccessControl.podeVerAba?.("diagnosticoMunicipal"))) {
      throw criarErroEstruturado("Confirme sua assinatura para acessar o painel.", { code: "AUTH_FORBIDDEN" });
    }
  }

  // Os dados do navegador servem apenas para apresentação. O banco valida cada leitura por RLS.
  async function validarVinculo(opcoes = {}) {
    if (validacaoEmCurso) return validacaoEmCurso;
    const pedido = (async () => {
      await window.__HF_SCRIPTS_READY__;
      const controle = window.hfAccessControl;
      if (!controle?.carregarPerfilUsuario || !controle.acessoValidado || saidaEmCurso) {
        throw criarErroEstruturado("Não foi possível validar o acesso.", { code: "AUTH_FORBIDDEN" });
      }
      const sessao = modoLocalAtivo ? null : await renovarTokenSeNecessario();
      if (!modoLocalAtivo && !sessao?.user?.id) {
        throw criarErroEstruturado("Entre novamente para validar sua assinatura.", { code: "AUTH_FORBIDDEN" });
      }
      const geracao = geracaoSessao;
      const perfil = await controle.carregarPerfilUsuario(sessao?.user?.email || opcoes.email || "", opcoes);
      if (!perfil || geracao !== geracaoSessao || !controle.acessoValidado()) {
        throw criarErroEstruturado("Não foi possível confirmar o vínculo da conta.", { code: "AUTH_FORBIDDEN" });
      }
      if (!modoLocalAtivo) {
        const novasAbas = Array.isArray(perfil.permissoes_abas) ? perfil.permissoes_abas.slice() : [];
        if ((jaInicializado || iniciarPainelPromise) && abasConfirmadas.some(aba => !novasAbas.includes(aba))) {
          // Uma aba revogada pode conter uma série já carregada na memória do motor.
          await encerrarSessao();
          throw criarErroEstruturado("Seu acesso mudou. Entre novamente.", { code: "AUTH_FORBIDDEN" });
        }
        abasConfirmadas = novasAbas;
        if (revisaoAcesso) clearTimeout(revisaoAcesso);
        revisaoAcesso = setTimeout(() => {
          if (geracao !== geracaoSessao || saidaEmCurso) return;
          validarVinculo({ manterSessao: perfil.manterSessao }).catch(() => encerrarSessao());
        }, 300000);
      }
      return perfil;
    })();
    validacaoEmCurso = pedido;
    try { return await pedido; }
    finally { if (validacaoEmCurso === pedido) validacaoEmCurso = null; }
  }

  async function encerrarSessao(recarregar = true) {
    if (saidaEmCurso) return;
    saidaEmCurso = true;
    const token = (authSession || carregarSessaoSalva())?.access_token;
    salvarSessao(null);
    for (const cache of [cacheMalha, cacheAuditoria, cachePiramide, cacheSiconfiFiscalMunicipio,
      cacheSiconfiFiscalAno, cacheProjecaoPessoal2026, cachePerfilExtra, cacheDespesaCorrente,
      cachePibMunicipio, promessaPibMunicipio, cachePibRanking, promessaPibRanking,
      cachePoderConsumoPibCaged, promessaPoderConsumoPibCaged, cachePoderConsumoIR,
      cacheReceitasMsc2026, promessaReceitasMsc2026]) cache.clear();
    const descartar = recarregar || jaInicializado || !!iniciarPainelPromise;
    if (descartar) {
      window.__PAINEL_IBS_PRONTO__ = false;
      for (const el of document.querySelectorAll?.('script[type="application/json"]') || []) el.textContent = "{}";
      for (const id of ["hfDashboardView","hfAdminView","hfInitialHubView"]) {
        const el = document.getElementById(id);
        if (el) el.hidden = true;
      }
      try { history.replaceState(null, "", location.pathname + location.search); } catch (_) {}
    }
    try {
      if (token && !modoLocalAtivo) {
        const resp = await fetchComTimeout(`${SUPABASE_URL}/auth/v1/logout?scope=local`, {
          method: "POST", headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` }
        }, 3500);
        if (!resp.ok && resp.status !== 401) throw new Error();
      }
    } catch (_) {
      console.warn("Sessão local limpa. O encerramento remoto não pôde ser confirmado.");
    } finally {
      if (descartar) location.reload();
      else saidaEmCurso = false;
    }
  }

  function mostrarTelaLogin(mensagemErro = "") {
    if (overlay) {
      overlay.classList.remove("pronto");
      overlay.style.display = "flex";
    }
    setBadge("Login necessário");

    let box = document.getElementById("ibsAuthBox");
    if (!box) {
      box = document.createElement("div");
      box.id = "ibsAuthBox";
      box.style.cssText = [
        "position:fixed",
        "inset:0",
        "z-index:99999",
        "display:flex",
        "align-items:center",
        "justify-content:center",
        "background:rgba(15,23,42,0.86)",
        "backdrop-filter:blur(6px)",
        "font-family:var(--hf-font-family);font-feature-settings:'lnum' 1;font-variant-numeric:lining-nums",
        "padding:20px"
      ].join(";");

      box.innerHTML = `
        <div style="width:100%;max-width:380px;background:#ffffff;color:#0f172a;border-radius:14px;padding:28px;box-shadow:0 20px 50px rgba(0,0,0,0.35);">
          <h2 style="margin:0 0 6px 0;font-size:var(--hf-fs-janela);font-weight:700;">Acesso Restrito · Painel IBS</h2>
          <p style="margin:0 0 18px 0;font-size:var(--hf-fs-texto);color:#475569;">Entre com seu e-mail e senha cadastrados no Supabase para carregar os dados.</p>
          <form id="ibsAuthForm">
            <label style="display:block;font-size:var(--hf-fs-nota);font-weight:600;margin-bottom:4px;color:#334155;">E-mail</label>
            <input id="ibsAuthEmail" type="email" required autocomplete="username" placeholder="seu@email.com"
              style="width:100%;box-sizing:border-box;padding:10px 12px;margin-bottom:12px;border:1px solid #cbd5e1;border-radius:8px;font-size:var(--hf-fs-texto);" />
            <label style="display:block;font-size:var(--hf-fs-nota);font-weight:600;margin-bottom:4px;color:#334155;">Senha</label>
            <input id="ibsAuthPass" type="password" required autocomplete="current-password" placeholder="••••••••"
              style="width:100%;box-sizing:border-box;padding:10px 12px;margin-bottom:14px;border:1px solid #cbd5e1;border-radius:8px;font-size:var(--hf-fs-texto);" />
            <div id="ibsAuthErro" role="alert" style="min-height:18px;font-size:var(--hf-fs-nota);color:#dc2626;margin-bottom:10px;"></div>
            <button id="ibsAuthBtn" type="submit"
              style="width:100%;padding:11px 14px;background:#0f172a;color:#ffffff;font-weight:600;font-size:var(--hf-fs-texto);border:none;border-radius:8px;cursor:pointer;">
              Entrar
            </button>
          </form>
        </div>
      `;

      document.body.appendChild(box);

      const form = box.querySelector("#ibsAuthForm");
      form.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const emailEl = box.querySelector("#ibsAuthEmail");
        const passEl = box.querySelector("#ibsAuthPass");
        const erroEl = box.querySelector("#ibsAuthErro");
        const btnEl = box.querySelector("#ibsAuthBtn");

        erroEl.textContent = "";
        btnEl.disabled = true;
        btnEl.textContent = "Autenticando...";

        try {
          await loginComEmailSenha(emailEl.value, passEl.value);
          passEl.value = "";
          await validarVinculo({ manterSessao: true });
          setStatus("Autenticado. Carregando dados do Supabase...", 10, false);
          await window.SupabaseIBS.iniciarPainel();
          box.remove();
        } catch (err) {
          await encerrarSessao(false);
          erroEl.textContent = err.message || "Não foi possível entrar.";
          btnEl.disabled = false;
          btnEl.textContent = "Entrar";
        }
      });
    } else {
      box.style.display = "flex";
    }

    const erroEl = box.querySelector("#ibsAuthErro");
    if (erroEl && mensagemErro) erroEl.textContent = mensagemErro;
  }

  async function fetchSupabaseComRetry(url, headersExtra = {}, timeoutMs = DEFAULT_TIMEOUT_MS, retries = MAX_RETRIES) {
    let tentativa = 0;
    let jaTentouRefresh = false;

    while (true) {
      const headers = await getHeaders(headersExtra);
      try {
        const resp = await fetchComTimeout(url, { method: "GET", headers, cache: "no-store" }, timeoutMs);

        if (resp.status === 416) {
          return { ok: true, status: 416, data: [], headers: resp.headers };
        }

        if (resp.status === 401 && !jaTentouRefresh && authSession && authSession.refresh_token) {
          jaTentouRefresh = true;
          try {
            await renovarTokenSeNecessario(true);
            continue;
          } catch (_) {
            salvarSessao(null);
            mostrarTelaLogin("Sessão expirada. Faça login novamente.");
            throw criarErroEstruturado("Sessão expirada no Supabase.", {
              code: "AUTH_EXPIRED",
              status: 401,
              retryable: false
            });
          }
        }

        if (resp.status === 401) {
          salvarSessao(null);
          mostrarTelaLogin("Sessão expirada. Faça login novamente.");
          throw criarErroEstruturado("Sessão expirada ou inválida no Supabase (HTTP 401).", {
            code: "AUTH_EXPIRED",
            status: 401,
            retryable: false
          });
        }

        if (resp.status === 403) {
          const corpo403 = await resp.json().catch(() => ({}));
          const detalhe403 = corpo403.message || corpo403.msg || "Permissão negada na tabela (HTTP 403)";
          throw criarErroEstruturado(`Acesso negado na consulta Supabase (${detalhe403}).`, {
            code: "TABLE_FORBIDDEN",
            status: 403,
            retryable: false
          });
        }

        if (!resp.ok) {
          const corpoErro = await resp.json().catch(() => ({}));
          const detalhe = corpoErro.message || corpoErro.msg || `HTTP ${resp.status}`;
          const podeRepetir = RETRYABLE_STATUS.has(resp.status);
          throw criarErroEstruturado(`Erro na consulta Supabase (${detalhe}).`, {
            code: "HTTP_ERROR",
            status: resp.status,
            retryable: podeRepetir
          });
        }

        const data = await resp.json().catch(() => {
          throw criarErroEstruturado("Resposta JSON inválida recebida do Supabase.", {
            code: "JSON_INVALIDO",
            status: resp.status,
            retryable: false
          });
        });

        return { ok: true, status: resp.status, data, headers: resp.headers };
      } catch (err) {
        const podeRepetir = Boolean(err && err.retryable) && tentativa < retries;
        if (!podeRepetir) throw err;
        tentativa += 1;
        await dormir(250 * tentativa);
      }
    }
  }

  function _injetarScriptUnico(src, timeoutMs) {
    return new Promise((resolve, reject) => {
      const existente = document.querySelector(`script[src="${src}"]`);
      if (existente && existente.dataset.loaded === "true") {
        resolve();
        return;
      }

      const s = document.createElement("script");
      s.src = src;
      s.async = false;

      const timer = setTimeout(() => {
        s.onload = null;
        s.onerror = null;
        reject(criarErroEstruturado(`Tempo limite ao carregar script: ${src}`, { code: "SCRIPT_TIMEOUT" }));
      }, timeoutMs);

      s.onload = () => {
        clearTimeout(timer);
        s.dataset.loaded = "true";
        resolve();
      };

      s.onerror = () => {
        clearTimeout(timer);
        s.remove();
        reject(criarErroEstruturado(`Falha ao carregar script: ${src}`, { code: "SCRIPT_ERRO" }));
      };

      document.body.appendChild(s);
    });
  }

  async function carregarScript(src, timeoutMs = DEFAULT_TIMEOUT_MS) {
    try {
      return await _injetarScriptUnico(src, timeoutMs);
    } catch (err) {
      if (typeof src === "string" && src.startsWith("js/")) {
        const alt = src.slice(3);
        try {
          return await _injetarScriptUnico(alt, timeoutMs);
        } catch (_) {}
      }
      throw err;
    }
  }

  // Baixa múltiplos scripts em paralelo garantindo execução em ordem (async = false)
  const ALIAS_MODULOS_MSC_SC = new Set([
    "msc_referencias",
    "msc_consulta",
    "msc_complementos",
    "msc_conciliacao",
    "recursos_540",
    "previdencia_referencias"
  ]);
  function instalarAliasModulosConsolidados() {
    if (typeof window.hfGarantirModulo !== "function" || window.hfGarantirModulo.__hfAliasMscSc) return;
    const orig = window.hfGarantirModulo;
    const wrapped = function (nome) {
      const alvo = ALIAS_MODULOS_MSC_SC.has(nome) ? "msc_sc_apoio" : nome;
      return orig.call(this, alvo);
    };
    wrapped.__hfAliasMscSc = true;
    window.hfGarantirModulo = wrapped;
  }

  async function carregarScriptsOrdenados(lista, timeoutMs = DEFAULT_TIMEOUT_MS) {
    const promessas = (lista || []).map((src) => carregarScript(src, timeoutMs));
    await Promise.all(promessas);
  }

  let pdfLibPromise = null;
  async function carregarPdfLib() {
    if (typeof window.PDFLib !== "undefined") return window.PDFLib;
    if (pdfLibPromise) return pdfLibPromise;
    pdfLibPromise = carregarScript(`js/pdf-lib.min.js?v=${SCRIPT_VERSION}`, 20000)
      .then(() => {
        if (typeof window.PDFLib === "undefined") {
          throw criarErroEstruturado("Biblioteca pdf-lib carregou sem expor PDFLib.", { code: "PDFLIB_ERRO" });
        }
        return window.PDFLib;
      })
      .finally(() => {
        if (typeof window.PDFLib === "undefined") pdfLibPromise = null;
      });
    return pdfLibPromise;
  }

  let pesosConsumoPromise = null;
  function carregarPesosConsumoOpcional() {
    if (window.PESOS_UNIFICADOS_RECAL_PADRAO) return Promise.resolve(true);
    if (pesosConsumoPromise) return pesosConsumoPromise;
    pesosConsumoPromise = carregarScript(`js/pesos_4pilares_hibrido50.js?v=${SCRIPT_VERSION}`, 15000)
      .then(() => true)
      .catch((err) => {
        console.warn("pesos_4pilares_hibrido50.js opcional não carregado:", err && err.message);
        return false;
      });
    return pesosConsumoPromise;
  }

  async function runPool(items, concurrency, fn) {
    if (!items.length) return [];
    const results = new Array(items.length);
    let nextIndex = 0;

    async function worker() {
      while (true) {
        const current = nextIndex++;
        if (current >= items.length) break;
        results[current] = await fn(items[current], current);
      }
    }

    const workers = Array.from({ length: Math.min(concurrency, items.length) }, worker);
    await Promise.all(workers);
    return results;
  }

  // Uma leitura por consulta simultânea. Os catálogos comuns à receita e à
  // CAPAG ficam em cache por usuário e são descartados ao encerrar a sessão.
  function sbFetchAll(tabela, select = "*", filtro = "", pageSize = 1000, concurrency = 6) {
    const chave = JSON.stringify([tabela, select, filtro, pageSize]);
    const catalogo = (tabela === "dim_receita_coluna" || tabela === "dim_receita_conta") && filtro === "order=id.asc";
    if (catalogo && catalogosReceita.has(chave)) return Promise.resolve(catalogosReceita.get(chave));
    if (leiturasEmCurso.has(chave)) return leiturasEmCurso.get(chave);

    const geracao = geracaoSessao;
    const chaveIdb = catalogo ? `cat:${SCRIPT_VERSION}:${escopoCacheUsuario()}:${chave}` : null;

    const leitura = (async () => {
      if (chaveIdb) {
        const salvo = await idbCache.get(chaveIdb);
        if (salvo && Array.isArray(salvo.rows) && salvo.rows.length && (Date.now() - salvo.savedAt) < SNAPSHOT_TTL_MS) {
          if (geracao === geracaoSessao) catalogosReceita.set(chave, salvo.rows);
          return salvo.rows;
        }
      }
      const rows = await lerPaginasSupabase(tabela, select, filtro, pageSize, concurrency);
      if (catalogo && rows.length && geracao === geracaoSessao) {
        catalogosReceita.set(chave, rows);
        idbCache.set(chaveIdb, { savedAt: Date.now(), rows }).catch(() => {});
      }
      return rows;
    })().finally(() => {
      if (leiturasEmCurso.get(chave) === leitura) leiturasEmCurso.delete(chave);
    });

    leiturasEmCurso.set(chave, leitura);
    return leitura;
  }

  async function lerPaginasSupabase(tabela, select, filtro, pageSize, concurrency) {
    const filtroLimpo = String(filtro || "").replace(/^&+/, "");
    const qs = `select=${encodeURIComponent(select)}${filtroLimpo ? `&${filtroLimpo}` : ""}`;
    const temPaginacaoManual = /(?:^|&)(limit|offset)=/i.test(filtroLimpo);
    const montarUrl = (off) =>
      temPaginacaoManual
        ? `${SUPABASE_URL}/rest/v1/${tabela}?${qs}`
        : `${SUPABASE_URL}/rest/v1/${tabela}?${qs}&limit=${pageSize}&offset=${off}`;

    const headersPrimeira = {
      Accept: "application/json",
      ...(!temPaginacaoManual && concurrency > 1 ? { Prefer: "count=exact" } : {})
    };

    const first = await fetchSupabaseComRetry(montarUrl(0), headersPrimeira);
    const firstBatch = Array.isArray(first.data) ? first.data : [];
    if (temPaginacaoManual || firstBatch.length < pageSize) return firstBatch;

    const contentRange = first.headers.get("content-range") || "";
    const matchTotal = contentRange.match(/\/(\d+)$/);

    if (matchTotal) {
      const total = Number(matchTotal[1]);
      if (total <= firstBatch.length) return firstBatch;

      const offsets = [];
      for (let off = pageSize; off < total; off += pageSize) {
        offsets.push(off);
      }

      const restBatches = await runPool(offsets, concurrency, async (off) => {
        const res = await fetchSupabaseComRetry(montarUrl(off), { Accept: "application/json" });
        return Array.isArray(res.data) ? res.data : [];
      });

      const todos = firstBatch.slice();
      for (const lote of restBatches) {
        if (lote.length) todos.push(...lote);
      }
      return todos;
    }

    const todos = firstBatch.slice();
    let offset = pageSize;
    while (true) {
      const res = await fetchSupabaseComRetry(montarUrl(offset), { Accept: "application/json" });
      const lote = Array.isArray(res.data) ? res.data : [];
      if (!lote.length) break;
      todos.push(...lote);
      if (lote.length < pageSize) break;
      offset += pageSize;
    }
    return todos;
  }

  async function buscarSiconfiFiscalPorMunicipio(codIbge, { forceRefresh = false } = {}) {
    const codNum = Number(String(codIbge || "").replace(/\D/g, ""));
    if (!Number.isFinite(codNum) || codNum <= 0) return [];

    const chave = String(codNum);
    if (!forceRefresh && cacheSiconfiFiscalMunicipio.has(chave)) {
      return cacheSiconfiFiscalMunicipio.get(chave);
    }

    const rows = await sbFetchAll(
      SICONFI_FISCAL_TABELA,
      "*",
      `cod_ibge=eq.${encodeURIComponent(chave)}&order=ano.asc`,
      1000,
      1
    );

    const registros = rows.map(normalizarRegistroSiconfiFiscal).filter(Boolean);
    cacheSiconfiFiscalMunicipio.set(chave, registros);
    return registros;
  }

  async function buscarSiconfiFiscalPorAno(ano, { forceRefresh = false } = {}) {
    const anoNum = Number(ano);
    if (!Number.isFinite(anoNum) || anoNum < 2018) return [];

    const chave = String(anoNum);
    if (!forceRefresh && cacheSiconfiFiscalAno.has(chave)) {
      return cacheSiconfiFiscalAno.get(chave);
    }

    const rows = await sbFetchAll(
      SICONFI_FISCAL_TABELA,
      "*",
      `ano=eq.${encodeURIComponent(chave)}&order=cod_ibge.asc`,
      1000,
      6
    );

    const registros = rows.map(normalizarRegistroSiconfiFiscal).filter(Boolean);
    cacheSiconfiFiscalAno.set(chave, registros);
    return registros;
  }

  async function buscarSiconfiFiscal(params = {}) {
    const {
      codIbge = null,
      codigo_ibge = null,
      cod_ibge = null,
      codigosIbge = null,
      ano = null,
      anoInicio = null,
      anoFim = null,
      forceRefresh = false
    } = params || {};

    const codUnico = codIbge ?? codigo_ibge ?? cod_ibge;
    const temListaCodigos = Array.isArray(codigosIbge) && codigosIbge.length > 0;
    const temFaixaAno = anoInicio !== null && anoInicio !== undefined || anoFim !== null && anoFim !== undefined;

    if (codUnico !== null && codUnico !== undefined && ano === null && !temListaCodigos && !temFaixaAno) {
      return buscarSiconfiFiscalPorMunicipio(codUnico, { forceRefresh });
    }

    if (ano !== null && ano !== undefined && codUnico === null && !temListaCodigos && !temFaixaAno) {
      return buscarSiconfiFiscalPorAno(ano, { forceRefresh });
    }

    const filtros = [];
    if (codUnico !== null && codUnico !== undefined && String(codUnico).trim() !== "") {
      const codNum = Number(String(codUnico).replace(/\D/g, ""));
      if (Number.isFinite(codNum) && codNum > 0) {
        filtros.push(`cod_ibge=eq.${encodeURIComponent(String(codNum))}`);
      }
    } else if (temListaCodigos) {
      const limpos = codigosIbge
        .map((c) => Number(String(c).replace(/\D/g, "")))
        .filter((n) => Number.isFinite(n) && n > 0);
      if (limpos.length) {
        filtros.push(`cod_ibge=in.(${limpos.join(",")})`);
      }
    }

    if (ano !== null && ano !== undefined && String(ano).trim() !== "") {
      const anoNum = Number(ano);
      if (Number.isFinite(anoNum)) {
        filtros.push(`ano=eq.${encodeURIComponent(String(anoNum))}`);
      }
    } else {
      if (anoInicio !== null && anoInicio !== undefined && String(anoInicio).trim() !== "") {
        const ini = Number(anoInicio);
        if (Number.isFinite(ini)) filtros.push(`ano=gte.${encodeURIComponent(String(ini))}`);
      }
      if (anoFim !== null && anoFim !== undefined && String(anoFim).trim() !== "") {
        const fim = Number(anoFim);
        if (Number.isFinite(fim)) filtros.push(`ano=lte.${encodeURIComponent(String(fim))}`);
      }
    }

    filtros.push("order=cod_ibge.asc,ano.asc");

    const rows = await sbFetchAll(SICONFI_FISCAL_TABELA, "*", filtros.join("&"), 1000, 6);
    return rows.map(normalizarRegistroSiconfiFiscal).filter(Boolean);
  }

  function limparCacheSiconfiFiscal() {
    cacheSiconfiFiscalMunicipio.clear();
    cacheSiconfiFiscalAno.clear();
  }

  const PIB_FATO_TABELA = "fato_pib_municipal_anual";
  const PIB_VIEW_ANUAL = "vw_pib_municipal_anual";
  const PIB_FATO_SELECT =
    "codigo_ibge,ano_inicio,ano_fim,pib_total_rs,pib_per_capita_centavos,part_uf_pct,part_br_pct," +
    "va_agro_rs,va_industria_rs,va_servicos_rs,va_adm_publica_rs,impostos_rs";

  function _pctSetorPib(valorSetor, pibTotal) {
    if (valorSetor === null || pibTotal === null || pibTotal === 0) return null;
    return Number(((valorSetor / pibTotal) * 100).toFixed(2));
  }

  function normalizarPibMunicipal(row) {
    if (!row || typeof row !== "object") return null;

    const codigoIbge = paraNumeroOuNulo(row.codigo_ibge);
    const anoInicio = paraNumeroOuNulo(row.ano_inicio) ?? 2010;
    const anoFim = paraNumeroOuNulo(row.ano_fim) ?? 2023;
    const totalAnos = Math.max(0, anoFim - anoInicio + 1);

    const arrPib = Array.isArray(row.pib_total_rs) ? row.pib_total_rs : [];
    const arrPc = Array.isArray(row.pib_per_capita_centavos) ? row.pib_per_capita_centavos : [];
    const arrUf = Array.isArray(row.part_uf_pct) ? row.part_uf_pct : [];
    const arrBr = Array.isArray(row.part_br_pct) ? row.part_br_pct : [];
    const arrAgro = Array.isArray(row.va_agro_rs) ? row.va_agro_rs : [];
    const arrInd = Array.isArray(row.va_industria_rs) ? row.va_industria_rs : [];
    const arrServ = Array.isArray(row.va_servicos_rs) ? row.va_servicos_rs : [];
    const arrAdm = Array.isArray(row.va_adm_publica_rs) ? row.va_adm_publica_rs : [];
    const arrImp = Array.isArray(row.impostos_rs) ? row.impostos_rs : [];

    const serie = [];
    const porAno = {};

    for (let i = 0; i < totalAnos; i++) {
      const pibTotal = paraNumeroOuNulo(arrPib[i]);
      if (pibTotal === null) continue;

      const ano = anoInicio + i;
      const pcCent = paraNumeroOuNulo(arrPc[i]);
      const vaAgro = paraNumeroOuNulo(arrAgro[i]);
      const vaInd = paraNumeroOuNulo(arrInd[i]);
      const vaServ = paraNumeroOuNulo(arrServ[i]);
      const vaAdm = paraNumeroOuNulo(arrAdm[i]);
      const impostos = paraNumeroOuNulo(arrImp[i]);
      const temSetores =
        vaAgro !== null || vaInd !== null || vaServ !== null || vaAdm !== null || impostos !== null;

      const item = {
        ano,
        pib_total_rs: pibTotal,
        pib_per_capita_rs: pcCent !== null ? Number((pcCent / 100).toFixed(2)) : null,
        part_uf_pct: paraNumeroOuNulo(arrUf[i]),
        part_br_pct: paraNumeroOuNulo(arrBr[i]),
        tem_abertura_setorial: temSetores,
        va_agro_rs: vaAgro,
        va_industria_rs: vaInd,
        va_servicos_rs: vaServ,
        va_adm_publica_rs: vaAdm,
        impostos_rs: impostos,
        pct_agro: _pctSetorPib(vaAgro, pibTotal),
        pct_industria: _pctSetorPib(vaInd, pibTotal),
        pct_servicos: _pctSetorPib(vaServ, pibTotal),
        pct_adm_publica: _pctSetorPib(vaAdm, pibTotal),
        pct_impostos: _pctSetorPib(impostos, pibTotal)
      };

      serie.push(item);
      porAno[ano] = item;
    }

    const primeiro = serie[0] || null;
    const ultimo = serie[serie.length - 1] || null;
    let ultimoSetorial = null;
    for (let i = serie.length - 1; i >= 0; i--) {
      if (serie[i].tem_abertura_setorial) {
        ultimoSetorial = serie[i];
        break;
      }
    }

    const spanAnos = primeiro && ultimo ? ultimo.ano - primeiro.ano : 0;
    const variacaoTotalPct =
      primeiro && ultimo && primeiro.pib_total_rs > 0
        ? Number((((ultimo.pib_total_rs / primeiro.pib_total_rs) - 1) * 100).toFixed(2))
        : null;
    const cagrPct =
      primeiro && ultimo && spanAnos > 0 && primeiro.pib_total_rs > 0 && ultimo.pib_total_rs > 0
        ? Number(((Math.pow(ultimo.pib_total_rs / primeiro.pib_total_rs, 1 / spanAnos) - 1) * 100).toFixed(2))
        : null;

    return {
      codigo_ibge: codigoIbge,
      codigo_uf: codigoIbge !== null ? Math.trunc(codigoIbge / 100000) : null,
      ano_inicio: anoInicio,
      ano_fim: anoFim,
      ultimo_ano: ultimo,
      ultimo_ano_setorial: ultimoSetorial,
      variacao_total_pct: variacaoTotalPct,
      cagr_pct: cagrPct,
      serie,
      porAno
    };
  }

  async function buscarPibMunicipal(codIbge, { forceRefresh = false } = {}) {
    const codNum = Number(String(codIbge || "").replace(/\D/g, ""));
    if (!Number.isFinite(codNum) || codNum <= 0) return null;

    const chave = String(codNum);
    if (!forceRefresh && cachePibMunicipio.has(chave)) {
      return cachePibMunicipio.get(chave);
    }
    if (!forceRefresh && promessaPibMunicipio.has(chave)) {
      return promessaPibMunicipio.get(chave);
    }

    const geracao = geracaoSessao;
    const prom = (async () => {
      const url =
        `${SUPABASE_URL}/rest/v1/${PIB_FATO_TABELA}` +
        `?select=${encodeURIComponent(PIB_FATO_SELECT)}` +
        `&codigo_ibge=eq.${encodeURIComponent(chave)}&limit=1`;

      const res = await fetchSupabaseComRetry(url, { Accept: "application/json" }, 10000);
      if (geracao !== geracaoSessao) return null;

      const rows = Array.isArray(res.data) ? res.data : [];
      const norm = rows.length ? normalizarPibMunicipal(rows[0]) : null;
      cachePibMunicipio.set(chave, norm);
      return norm;
    })().finally(() => {
      if (geracao === geracaoSessao) promessaPibMunicipio.delete(chave);
    });

    promessaPibMunicipio.set(chave, prom);
    return prom;
  }

  async function buscarPibRanking({
    ano = 2023,
    codigoUf = null,
    incluirSetores = false,
    ordenarPor = "pib_total_rs.desc",
    limit = null,
    forceRefresh = false
  } = {}) {
    const anoNum = Number(ano);
    if (!Number.isFinite(anoNum) || anoNum < 2000 || anoNum > 2100) return [];

    const ufNum =
      codigoUf !== null && codigoUf !== undefined && String(codigoUf).trim() !== ""
        ? Number(String(codigoUf).replace(/\D/g, ""))
        : null;
    const limNum =
      limit !== null && limit !== undefined && Number(limit) > 0
        ? Math.trunc(Number(limit))
        : null;

    const ordemPermitida = new Set([
      "pib_total_rs.desc", "pib_total_rs.asc",
      "pib_per_capita_rs.desc", "pib_per_capita_rs.asc",
      "part_uf_pct.desc", "part_br_pct.desc",
      "codigo_ibge.asc"
    ]);
    const ordem = ordemPermitida.has(ordenarPor) ? ordenarPor : "pib_total_rs.desc";

    const chave = JSON.stringify([anoNum, ufNum, Boolean(incluirSetores), ordem, limNum]);
    if (!forceRefresh && cachePibRanking.has(chave)) {
      return cachePibRanking.get(chave);
    }
    if (!forceRefresh && promessaPibRanking.has(chave)) {
      return promessaPibRanking.get(chave);
    }

    const selectCols = incluirSetores
      ? "codigo_ibge,codigo_uf,ano,pib_total_rs,pib_per_capita_rs,part_uf_pct,part_br_pct," +
        "va_agro_rs,va_industria_rs,va_servicos_rs,va_adm_publica_rs,impostos_rs," +
        "pct_agro,pct_industria,pct_servicos,pct_adm_publica,pct_impostos"
      : "codigo_ibge,codigo_uf,ano,pib_total_rs,pib_per_capita_rs,part_uf_pct,part_br_pct";

    const filtros = [`ano=eq.${anoNum}`];
    if (Number.isFinite(ufNum) && ufNum > 0) filtros.push(`codigo_uf=eq.${ufNum}`);
    filtros.push(`order=${ordem}`);

    const geracao = geracaoSessao;
    const prom = (async () => {
      let rows;
      if (limNum && limNum <= 1000) {
        const url =
          `${SUPABASE_URL}/rest/v1/${PIB_VIEW_ANUAL}` +
          `?select=${encodeURIComponent(selectCols)}&${filtros.join("&")}&limit=${limNum}`;
        const res = await fetchSupabaseComRetry(url, { Accept: "application/json" }, 12000);
        rows = Array.isArray(res.data) ? res.data : [];
      } else {
        rows = await sbFetchAll(
          PIB_VIEW_ANUAL,
          selectCols,
          filtros.join("&"),
          1000,
          ufNum ? 1 : 6
        );
        if (limNum) rows = rows.slice(0, limNum);
      }

      if (geracao !== geracaoSessao) return [];
      cachePibRanking.set(chave, rows);
      return rows;
    })().finally(() => {
      if (geracao === geracaoSessao) promessaPibRanking.delete(chave);
    });

    promessaPibRanking.set(chave, prom);
    return prom;
  }

  function limparCachePibMunicipal() {
    cachePibMunicipio.clear();
    promessaPibMunicipio.clear();
    cachePibRanking.clear();
    promessaPibRanking.clear();
  }

  // Os pesos nacionais de 2025 são frações e já incluem Exterior. Para a UF,
  // cada tributo tem seu próprio denominador. O prefixo IBGE exclui Exterior (0).
  async function lerPesosIRPorUF(uf) {
    const storageKey = `${IR_PESOS_UF_PREFIX}${uf}`;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.rows) && parsed.rows.length > 0 &&
            Number.isFinite(parsed.pfUF) && Number.isFinite(parsed.pjUF)) {
          const municipios = new Map();
          for (const item of parsed.rows) {
            if (Array.isArray(item) && item.length === 3) {
              municipios.set(Number(item[0]), { pf: Number(item[1]), pj: Number(item[2]) });
            }
          }
          if (municipios.size === parsed.rows.length) {
            return { municipios, pfUF: parsed.pfUF, pjUF: parsed.pjUF };
          }
        }
      }
    } catch (_) {}

    const inicio = uf * 100000;
    const url = `${SUPABASE_URL}/rest/v1/ir_federal_pesos_2025?select=codigo_ibge,peso_pf,peso_pj` +
      `&codigo_ibge=gte.${inicio}&codigo_ibge=lt.${inicio + 100000}`;
    const { data, headers } = await fetchSupabaseComRetry(url, { Prefer: "count=exact" });
    // A maior UF tem 853 registros. Nunca use um lote parcial como total estadual.
    const total = Number(headers.get("content-range")?.split("/").pop());
    if (!data.length || total !== data.length) throw new Error("Base de IR incompleta para a UF.");
    const municipios = new Map();
    const compactRows = [];
    let pfUF = 0, pjUF = 0;
    for (const {codigo_ibge, peso_pf, peso_pj} of data) {
      const pf = paraNumeroOuNulo(peso_pf), pj = paraNumeroOuNulo(peso_pj);
      if (pf === null || pj === null || Math.trunc(codigo_ibge / 100000) !== uf || municipios.has(codigo_ibge)) {
        throw new Error("Pesos de IR inconsistentes para a UF.");
      }
      municipios.set(codigo_ibge, {pf, pj});
      compactRows.push([codigo_ibge, pf, pj]);
      pfUF += pf;
      pjUF += pj;
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify({ pfUF, pjUF, rows: compactRows }));
    } catch (_) {}
    return {municipios, pfUF, pjUF};
  }

  async function buscarPoderConsumoIR(codIbge) {
    const codigo = Number(codIbge);
    if (!Number.isInteger(codigo) || codigo < 1000000 || codigo > 5999999) return null;
    const uf = Math.trunc(codigo / 100000);
    const geracao = geracaoSessao;
    if (!cachePoderConsumoIR.has(uf)) {
      const leitura = lerPesosIRPorUF(uf).catch(err => {
        if (cachePoderConsumoIR.get(uf) === leitura) cachePoderConsumoIR.delete(uf);
        throw err;
      });
      cachePoderConsumoIR.set(uf, leitura);
    }
    const {municipios, pfUF, pjUF} = await cachePoderConsumoIR.get(uf);
    const local = municipios.get(codigo);
    if (geracao !== geracaoSessao || !local) return null;
    return {
      codigo_ibge: codigo,
      irpf_br_pct: local.pf * 100, irpj_br_pct: local.pj * 100,
      irpf_uf_pct: pfUF > 0 ? local.pf / pfUF * 100 : null,
      irpj_uf_pct: pjUF > 0 ? local.pj / pjUF * 100 : null
    };
  }

  const PODER_CONSUMO_PIB_CAGED_VIEW = "vw_poder_consumo_pib_caged";
  const PODER_CONSUMO_PIB_CAGED_SELECT_BASE =
    "codigo_ibge,pib_ano_inicio,pib_ano_fim,pib_total_rs,pib_per_capita_centavos,part_uf_pct,part_br_pct," +
    "caged_ano_inicio,caged_ano_fim,caged_ultima_competencia,empregos_anual";
  const PODER_CONSUMO_PIB_CAGED_SELECT =
    PODER_CONSUMO_PIB_CAGED_SELECT_BASE + "," +
    "va_agro_rs,va_industria_rs,va_servicos_rs,va_adm_publica_rs,impostos_rs," +
    "part_ind_uf_pct,part_ind_br_pct,part_serv_uf_pct,part_serv_br_pct," +
    "part_agro_uf_pct,part_agro_br_pct,part_adm_uf_pct,part_adm_br_pct," +
    "part_imp_uf_pct,part_imp_br_pct,part_caged_uf_pct,part_caged_br_pct";
  let vwPoderConsumoExpandidaIndisponivel = false;
  const MESES_PT_ABREV = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

  function _formatarCompetenciaPt(isoDate) {
    if (!isoDate) return null;
    const m = String(isoDate).match(/^(\d{4})-(\d{2})/);
    if (!m) return String(isoDate);
    const mesIdx = Number(m[2]) - 1;
    const mesNome = MESES_PT_ABREV[mesIdx] || m[2];
    return `${mesNome}/${m[1]}`;
  }

  function normalizarPoderConsumoPibCaged(row) {
    if (!row || typeof row !== "object") return null;

    const codigoIbge = paraNumeroOuNulo(row.codigo_ibge);
    const pibInicio = paraNumeroOuNulo(row.pib_ano_inicio);
    const pibFim = paraNumeroOuNulo(row.pib_ano_fim);
    const cagedInicio = paraNumeroOuNulo(row.caged_ano_inicio) ?? 2020;
    const cagedFim = paraNumeroOuNulo(row.caged_ano_fim) ?? 2026;
    const cagedUltComp = row.caged_ultima_competencia ? String(row.caged_ultima_competencia).slice(0, 10) : null;
    const cagedUltLabel = _formatarCompetenciaPt(cagedUltComp);

    const arrPib = Array.isArray(row.pib_total_rs) ? row.pib_total_rs : [];
    const arrPc = Array.isArray(row.pib_per_capita_centavos) ? row.pib_per_capita_centavos : [];
    const arrUf = Array.isArray(row.part_uf_pct) ? row.part_uf_pct : [];
    const arrBr = Array.isArray(row.part_br_pct) ? row.part_br_pct : [];
    const arrAgro = Array.isArray(row.va_agro_rs) ? row.va_agro_rs : [];
    const arrInd = Array.isArray(row.va_industria_rs) ? row.va_industria_rs : [];
    const arrServ = Array.isArray(row.va_servicos_rs) ? row.va_servicos_rs : [];
    const arrAdm = Array.isArray(row.va_adm_publica_rs) ? row.va_adm_publica_rs : [];
    const arrImp = Array.isArray(row.impostos_rs) ? row.impostos_rs : [];
    const arrEmp = Array.isArray(row.empregos_anual) ? row.empregos_anual : [];

    const pibPorAno = new Map();
    if (pibInicio !== null && pibFim !== null && arrPib.length) {
      const nPib = Math.max(0, pibFim - pibInicio + 1);
      for (let i = 0; i < nPib; i++) {
        const v = paraNumeroOuNulo(arrPib[i]);
        if (v === null) continue;
        const pc = paraNumeroOuNulo(arrPc[i]);
        const vaAgro = paraNumeroOuNulo(arrAgro[i]);
        const vaInd = paraNumeroOuNulo(arrInd[i]);
        const vaServ = paraNumeroOuNulo(arrServ[i]);
        const vaAdm = paraNumeroOuNulo(arrAdm[i]);
        const impostos = paraNumeroOuNulo(arrImp[i]);
        const temSetores =
          vaAgro !== null || vaInd !== null || vaServ !== null || vaAdm !== null || impostos !== null;
        pibPorAno.set(pibInicio + i, {
          pib_total_rs: v,
          pib_per_capita_rs: pc !== null ? Number((pc / 100).toFixed(2)) : null,
          part_uf_pct: paraNumeroOuNulo(arrUf[i]),
          part_br_pct: paraNumeroOuNulo(arrBr[i]),
          tem_abertura_setorial: temSetores,
          va_agro_rs: vaAgro,
          va_industria_rs: vaInd,
          va_servicos_rs: vaServ,
          va_adm_publica_rs: vaAdm,
          impostos_rs: impostos,
          pct_agro: _pctSetorPib(vaAgro, v),
          pct_industria: _pctSetorPib(vaInd, v),
          pct_servicos: _pctSetorPib(vaServ, v),
          pct_adm_publica: _pctSetorPib(vaAdm, v),
          pct_impostos: _pctSetorPib(impostos, v)
        });
      }
    }

    const cagedPorAno = new Map();
    const nCaged = Math.max(0, cagedFim - cagedInicio + 1);
    for (let i = 0; i < nCaged; i++) {
      const emp = paraNumeroOuNulo(arrEmp[i]);
      if (emp === null) continue;
      const ano = cagedInicio + i;
      const isParcial = ano === cagedFim && cagedUltComp && !cagedUltComp.endsWith("-12-01");
      cagedPorAno.set(ano, {
        empregos_formais: emp,
        competencia_label: ano === cagedFim && cagedUltLabel ? cagedUltLabel : `Dez/${ano}`,
        parcial: Boolean(isParcial)
      });
    }

    const anosPresentes = Array.from(new Set([...pibPorAno.keys(), ...cagedPorAno.keys()])).sort((a, b) => a - b);
    const anoMin = anosPresentes.length ? anosPresentes[0] : (pibInicio ?? cagedInicio);
    const anoMax = anosPresentes.length ? anosPresentes[anosPresentes.length - 1] : Math.max(pibFim ?? cagedFim, cagedFim);

    const serie = [];
    const porAno = {};
    let primeiroPib = null;
    let ultimoPib = null;
    let primeiroCaged = null;
    let ultimoCaged = null;

    for (let ano = anoMin; ano <= anoMax; ano++) {
      const p = pibPorAno.get(ano) || null;
      const c = cagedPorAno.get(ano) || null;
      const item = {
        ano,
        label_eixo: c && c.parcial ? `${ano}*` : String(ano),
        pib_total_rs: p ? p.pib_total_rs : null,
        pib_per_capita_rs: p ? p.pib_per_capita_rs : null,
        part_uf_pct: p ? p.part_uf_pct : null,
        part_br_pct: p ? p.part_br_pct : null,
        tem_abertura_setorial: p ? Boolean(p.tem_abertura_setorial) : false,
        va_agro_rs: p ? p.va_agro_rs : null,
        va_industria_rs: p ? p.va_industria_rs : null,
        va_servicos_rs: p ? p.va_servicos_rs : null,
        va_adm_publica_rs: p ? p.va_adm_publica_rs : null,
        impostos_rs: p ? p.impostos_rs : null,
        pct_agro: p ? p.pct_agro : null,
        pct_industria: p ? p.pct_industria : null,
        pct_servicos: p ? p.pct_servicos : null,
        pct_adm_publica: p ? p.pct_adm_publica : null,
        pct_impostos: p ? p.pct_impostos : null,
        empregos_formais: c ? c.empregos_formais : null,
        caged_competencia_label: c ? c.competencia_label : null,
        caged_parcial: c ? c.parcial : false
      };
      serie.push(item);
      porAno[ano] = item;

      if (p) {
        if (!primeiroPib) primeiroPib = { ano, ...p };
        ultimoPib = { ano, ...p };
      }
      if (c) {
        if (!primeiroCaged) primeiroCaged = { ano, ...c };
        ultimoCaged = { ano, ...c };
      }
    }

    const spanPib = primeiroPib && ultimoPib ? ultimoPib.ano - primeiroPib.ano : 0;
    const pibVarPct =
      primeiroPib && ultimoPib && primeiroPib.pib_total_rs > 0
        ? Number((((ultimoPib.pib_total_rs / primeiroPib.pib_total_rs) - 1) * 100).toFixed(2))
        : null;
    const pibCagrPct =
      primeiroPib && ultimoPib && spanPib > 0 && primeiroPib.pib_total_rs > 0 && ultimoPib.pib_total_rs > 0
        ? Number(((Math.pow(ultimoPib.pib_total_rs / primeiroPib.pib_total_rs, 1 / spanPib) - 1) * 100).toFixed(2))
        : null;

    const cagedSaldo =
      primeiroCaged && ultimoCaged ? ultimoCaged.empregos_formais - primeiroCaged.empregos_formais : null;
    const cagedVarPct =
      primeiroCaged && ultimoCaged && primeiroCaged.empregos_formais > 0
        ? Number((((ultimoCaged.empregos_formais / primeiroCaged.empregos_formais) - 1) * 100).toFixed(2))
        : null;

    let ultimoSetorial = null;
    for (let i = serie.length - 1; i >= 0; i--) {
      if (serie[i].tem_abertura_setorial) {
        ultimoSetorial = serie[i];
        break;
      }
    }

    return {
      codigo_ibge: codigoIbge,
      codigo_uf: codigoIbge !== null ? Math.trunc(codigoIbge / 100000) : null,
      caged_ultima_competencia: cagedUltComp,
      caged_ultima_competencia_label: cagedUltLabel,
      pib_ultimo: ultimoPib,
      pib_ultimo_setorial: ultimoSetorial,
      pib_primeiro: primeiroPib,
      pib_variacao_pct: pibVarPct,
      pib_cagr_pct: pibCagrPct,
      caged_ultimo: ultimoCaged,
      caged_primeiro: primeiroCaged,
      caged_saldo_periodo: cagedSaldo,
      caged_variacao_pct: cagedVarPct,
      fatias: {
        pib_ano: ultimoPib ? ultimoPib.ano : 2023,
        pib_uf_pct: ultimoPib ? ultimoPib.part_uf_pct : null,
        pib_br_pct: ultimoPib ? ultimoPib.part_br_pct : null,
        setor_ano: ultimoSetorial ? ultimoSetorial.ano : 2021,
        ind_uf_pct: paraNumeroOuNulo(row.part_ind_uf_pct),
        ind_br_pct: paraNumeroOuNulo(row.part_ind_br_pct),
        serv_uf_pct: paraNumeroOuNulo(row.part_serv_uf_pct),
        serv_br_pct: paraNumeroOuNulo(row.part_serv_br_pct),
        agro_uf_pct: paraNumeroOuNulo(row.part_agro_uf_pct),
        agro_br_pct: paraNumeroOuNulo(row.part_agro_br_pct),
        adm_uf_pct: paraNumeroOuNulo(row.part_adm_uf_pct),
        adm_br_pct: paraNumeroOuNulo(row.part_adm_br_pct),
        imp_uf_pct: paraNumeroOuNulo(row.part_imp_uf_pct),
        imp_br_pct: paraNumeroOuNulo(row.part_imp_br_pct),
        caged_comp: cagedUltLabel || "Out/2026",
        caged_uf_pct: paraNumeroOuNulo(row.part_caged_uf_pct),
        caged_br_pct: paraNumeroOuNulo(row.part_caged_br_pct)
      },
      serie,
      porAno
    };
  }

  // Leitura unificada e econômica para "Poder de Consumo": PIB (2010–2023) + CAGED (2020–2026) em 1 requisição (~850 bytes)
  async function buscarPoderConsumoPibCaged(codIbge, { forceRefresh = false } = {}) {
    const codNum = Number(String(codIbge || "").replace(/\D/g, ""));
    if (!Number.isFinite(codNum) || codNum <= 0) return null;

    const chave = String(codNum);
    if (!forceRefresh && cachePoderConsumoPibCaged.has(chave)) {
      return cachePoderConsumoPibCaged.get(chave);
    }
    if (!forceRefresh && promessaPoderConsumoPibCaged.has(chave)) {
      return promessaPoderConsumoPibCaged.get(chave);
    }

    const geracao = geracaoSessao;
    const prom = (async () => {
      let row = null;
      if (!vwPoderConsumoExpandidaIndisponivel) {
        try {
          const url =
            `${SUPABASE_URL}/rest/v1/${PODER_CONSUMO_PIB_CAGED_VIEW}` +
            `?select=${encodeURIComponent(PODER_CONSUMO_PIB_CAGED_SELECT)}` +
            `&codigo_ibge=eq.${encodeURIComponent(chave)}&limit=1`;
          const res = await fetchSupabaseComRetry(url, { Accept: "application/json" }, 10000);
          if (geracao !== geracaoSessao) return null;
          const rows = Array.isArray(res.data) ? res.data : [];
          row = rows.length ? rows[0] : null;
        } catch (err) {
          if (err && (err.status === 400 || err.status === 404)) {
            vwPoderConsumoExpandidaIndisponivel = true;
          } else {
            throw err;
          }
        }
      }

      // Fallback automático caso a view vw_poder_consumo_pib_caged ainda esteja na versão sem setores/fatias
      if (vwPoderConsumoExpandidaIndisponivel) {
        const [resBase, resSet] = await Promise.all([
          fetchSupabaseComRetry(
            `${SUPABASE_URL}/rest/v1/${PODER_CONSUMO_PIB_CAGED_VIEW}` +
            `?select=${encodeURIComponent(PODER_CONSUMO_PIB_CAGED_SELECT_BASE)}` +
            `&codigo_ibge=eq.${encodeURIComponent(chave)}&limit=1`,
            { Accept: "application/json" },
            10000
          ),
          fetchSupabaseComRetry(
            `${SUPABASE_URL}/rest/v1/${PIB_FATO_TABELA}` +
            `?select=va_agro_rs,va_industria_rs,va_servicos_rs,va_adm_publica_rs,impostos_rs` +
            `&codigo_ibge=eq.${encodeURIComponent(chave)}&limit=1`,
            { Accept: "application/json" },
            10000
          ).catch(() => ({ data: [] }))
        ]);
        if (geracao !== geracaoSessao) return null;
        const baseRows = Array.isArray(resBase.data) ? resBase.data : [];
        const setRows = Array.isArray(resSet.data) ? resSet.data : [];
        if (baseRows.length) {
          row = { ...baseRows[0], ...(setRows[0] || {}) };
        }
      }

      const norm = row ? normalizarPoderConsumoPibCaged(row) : null;
      cachePoderConsumoPibCaged.set(chave, norm);
      return norm;
    })().finally(() => {
      if (geracao === geracaoSessao) promessaPoderConsumoPibCaged.delete(chave);
    });

    promessaPoderConsumoPibCaged.set(chave, prom);
    return prom;
  }

  function limparCachePoderConsumoPibCaged() {
    cachePoderConsumoPibCaged.clear();
    promessaPoderConsumoPibCaged.clear();
  }

  function normalizarRegistroProjecao2026(row) {
    if (!row || typeof row !== "object") return null;

    const item = {
      cod_ibge: paraNumeroOuNulo(row.cod_ibge),
      municipio: row.municipio ? String(row.municipio) : "",
      uf: row.uf ? String(row.uf) : "",
      ano_referencia: paraNumeroOuNulo(row.ano_referencia) ?? 2026,
      is_projetado: row.is_projetado !== false,
      ultimo_mes_msc_2026: paraNumeroOuNulo(row.ultimo_mes_msc_2026),
      bimestre_rreo_2026: paraNumeroOuNulo(row.bimestre_rreo_2026),
      mes_fim_rreo_2026: paraNumeroOuNulo(row.mes_fim_rreo_2026),
      tipo_conta_rcl_2026: row.tipo_conta_rcl_2026 ? String(row.tipo_conta_rcl_2026) : null,
      status_coleta: row.status_coleta ? String(row.status_coleta) : null,
      pessoal_31_ytd_2026: paraNumeroOuNulo(row.pessoal_31_ytd_2026),
      pessoal_31_proj_2026: paraNumeroOuNulo(row.pessoal_31_proj_2026),
      pessoal_31_anual_2025: paraNumeroOuNulo(row.pessoal_31_anual_2025),
      rcl_ajustada_ytd_2026: paraNumeroOuNulo(row.rcl_ajustada_ytd_2026),
      rcl_ajustada_12m_rreo_2026: paraNumeroOuNulo(row.rcl_ajustada_12m_rreo_2026),
      rcl_ajustada_proj_2026: paraNumeroOuNulo(row.rcl_ajustada_proj_2026),
      rcl_ajustada_anual_2025: paraNumeroOuNulo(row.rcl_ajustada_anual_2025),
      fator_sazonal_rcl_mun: paraNumeroOuNulo(row.fator_sazonal_rcl_mun),
      fator_sazonal_31_mun: paraNumeroOuNulo(row.fator_sazonal_31_mun),
      fator_sazonal_rcl_aplicado: paraNumeroOuNulo(row.fator_sazonal_rcl_aplicado),
      fator_sazonal_31_aplicado: paraNumeroOuNulo(row.fator_sazonal_31_aplicado),
      origem_fator_rcl: row.origem_fator_rcl ? String(row.origem_fator_rcl) : null,
      origem_fator_31: row.origem_fator_31 ? String(row.origem_fator_31) : null,
      pct_31_sobre_rcl_proj_2026: paraNumeroOuNulo(row.pct_31_sobre_rcl_proj_2026),
      pct_31_sobre_rcl_12m_rreo_2026: paraNumeroOuNulo(row.pct_31_sobre_rcl_12m_rreo_2026),
      var_rcl_proj_2026_vs_2025_pct: paraNumeroOuNulo(row.var_rcl_proj_2026_vs_2025_pct),
      var_pessoal_31_proj_2026_vs_2025_pct: paraNumeroOuNulo(row.var_pessoal_31_proj_2026_vs_2025_pct),
      faixa_proxy_31_rcl_ente: row.faixa_proxy_31_rcl_ente ? String(row.faixa_proxy_31_rcl_ente) : null,
      atualizado_em: row.atualizado_em || null
    };

    const rclPainel = paraNumeroOuNulo(row.rcl_ajustada_painel_2026);
    item.rcl_ajustada_painel_2026 =
      rclPainel !== null
        ? rclPainel
        : (item.rcl_ajustada_proj_2026 !== null ? item.rcl_ajustada_proj_2026 : item.rcl_ajustada_12m_rreo_2026);

    item.metodo_rcl_painel_2026 =
      row.metodo_rcl_painel_2026 ||
      (item.rcl_ajustada_proj_2026 !== null
        ? "PROJECAO_SAZONAL_2026"
        : (item.rcl_ajustada_12m_rreo_2026 !== null ? "RCL_12M_RREO_FALLBACK" : "INDISPONIVEL"));

    const pctPainel = paraNumeroOuNulo(row.pct_pessoal_rcl_painel_2026);
    item.pct_pessoal_rcl_painel_2026 =
      pctPainel !== null
        ? pctPainel
        : (item.pct_31_sobre_rcl_proj_2026 !== null
          ? item.pct_31_sobre_rcl_proj_2026
          : item.pct_31_sobre_rcl_12m_rreo_2026);

    if (row.fonte_resumo_2026) {
      item.fonte_resumo_2026 = String(row.fonte_resumo_2026);
    } else {
      const mscParte = `MSC mês ${item.ultimo_mes_msc_2026 ?? "-"}`;
      const rclParte = item.bimestre_rreo_2026 !== null
        ? `RREO ${item.bimestre_rreo_2026}º Bim`
        : (item.tipo_conta_rcl_2026 === "MSC_2026_RCL_AJUSTADA" ? "RCL via MSC" : "RREO indisponível");
      item.fonte_resumo_2026 = `${mscParte} + ${rclParte}`;
    }

    return item;
  }

  async function buscarProjecaoPessoalRcl2026(codIbge, { forceRefresh = false } = {}) {
    const codNum = Number(String(codIbge || "").replace(/\D/g, ""));
    if (!Number.isFinite(codNum) || codNum <= 0) return null;

    const chave = String(codNum);
    if (!forceRefresh && cacheProjecaoPessoal2026.has(chave)) {
      return cacheProjecaoPessoal2026.get(chave);
    }
    if (!forceRefresh && tabelaProjecao2026Indisponivel && vwProjecao2026Indisponivel) {
      return null;
    }
    if (!forceRefresh && promessaProjecaoPessoal2026.has(chave)) {
      return promessaProjecaoPessoal2026.get(chave);
    }

    const consultarRecurso = async (recurso) => {
      const url = `${SUPABASE_URL}/rest/v1/${recurso}?select=*&cod_ibge=eq.${encodeURIComponent(chave)}&limit=1`;
      const enviar = async () => {
        const headers = await getHeaders({ Accept: "application/json" });
        return fetchComTimeout(url, { method: "GET", headers, cache: "no-store" }, 10000);
      };
      let resp = await enviar();
      if ((resp.status === 401 || resp.status === 403) && authSession && authSession.refresh_token) {
        try {
          await renovarTokenSeNecessario(true);
          resp = await enviar();
        } catch (_) {}
      }
      return resp;
    };

    const prom = (async () => {
      try {
        let resp = null;
        if (!vwProjecao2026Indisponivel) {
          resp = await consultarRecurso("vw_painel_projecao_pessoal_2026");
          if (resp.status === 404 || resp.status === 400) {
            vwProjecao2026Indisponivel = true;
            resp = null;
          }
        }
        if (!resp && !tabelaProjecao2026Indisponivel) {
          resp = await consultarRecurso("projecao_pessoal_rcl_2026");
          if (resp.status === 404 || resp.status === 400) {
            tabelaProjecao2026Indisponivel = true;
            return null;
          }
        }
        if (!resp || !resp.ok) return null;
        const rows = await resp.json().catch(() => []);
        const reg = Array.isArray(rows) && rows.length ? normalizarRegistroProjecao2026(rows[0]) : null;
        cacheProjecaoPessoal2026.set(chave, reg);
        return reg;
      } catch (err) {
        console.warn("[Projecao 2026] Falha ao consultar projeção RREO + MSC no Supabase:", err && err.message);
        return null;
      } finally {
        promessaProjecaoPessoal2026.delete(chave);
      }
    })();

    promessaProjecaoPessoal2026.set(chave, prom);
    return prom;
  }

  function limparCacheProjecaoPessoal2026() {
    cacheProjecaoPessoal2026.clear();
    vwProjecao2026Indisponivel = false;
    tabelaProjecao2026Indisponivel = false;
  }

  const RECEITAS_MSC_2026_SELECT =
    "cod_ibge,ano,municipio,mes_referencia,tipo_matriz,metodo_projecao," +
    "total_bruta_ytd,total_liq_ytd,total_bruta_proj,total_liq_proj,contas_json,atualizado_em";

  function normalizarReceitasMsc2026(row) {
    if (!row || typeof row !== "object") return null;
    let contas = row.contas_json;
    if (typeof contas === "string") {
      try { contas = JSON.parse(contas); } catch (_) { contas = {}; }
    }
    if (!contas || typeof contas !== "object" || Array.isArray(contas)) {
      contas = {};
    }
    return {
      cod_ibge: paraNumeroOuNulo(row.cod_ibge),
      ano: paraNumeroOuNulo(row.ano) ?? 2026,
      municipio: row.municipio ? String(row.municipio) : "",
      mes_referencia: paraNumeroOuNulo(row.mes_referencia),
      tipo_matriz: row.tipo_matriz ? String(row.tipo_matriz) : "MSCC",
      metodo_projecao: row.metodo_projecao ? String(row.metodo_projecao) : "sazonal_por_tributo_v1",
      total_bruta_ytd: paraNumeroOuNulo(row.total_bruta_ytd) ?? 0,
      total_liq_ytd: paraNumeroOuNulo(row.total_liq_ytd) ?? 0,
      total_bruta_proj: paraNumeroOuNulo(row.total_bruta_proj) ?? 0,
      total_liq_proj: paraNumeroOuNulo(row.total_liq_proj) ?? 0,
      contas_json: contas,
      atualizado_em: row.atualizado_em || null
    };
  }

  // Consulta unificada (SC + Brasil · 2.624 municípios com MSC ou RREO 5º Bim em 2026)
  // Seleciona apenas as colunas leves (omite rreo_out_json) para economizar banda.
  async function buscarReceitasMsc2026(codIbge, { ano = 2026, forceRefresh = false } = {}) {
    const codNum = Number(String(codIbge || "").replace(/\D/g, ""));
    const anoNum = Number(ano) || 2026;
    if (!Number.isFinite(codNum) || codNum < 1100000 || codNum > 5399999) return null;

    const chave = `${codNum}_${anoNum}`;
    if (!forceRefresh && cacheReceitasMsc2026.has(chave)) {
      return cacheReceitasMsc2026.get(chave);
    }
    if (!forceRefresh && tabelaReceitasMsc2026Indisponivel) {
      return null;
    }
    if (!forceRefresh && promessaReceitasMsc2026.has(chave)) {
      return promessaReceitasMsc2026.get(chave);
    }

    const geracao = geracaoSessao;
    const prom = (async () => {
      try {
        const url =
          `${SUPABASE_URL}/rest/v1/msc_receita_premissas_sc_2026` +
          `?select=${encodeURIComponent(RECEITAS_MSC_2026_SELECT)}` +
          `&cod_ibge=eq.${encodeURIComponent(String(codNum))}` +
          `&ano=eq.${encodeURIComponent(String(anoNum))}&limit=1`;

        const enviar = async () => {
          const headers = await getHeaders({ Accept: "application/json" });
          return fetchComTimeout(url, { method: "GET", headers, cache: "no-store" }, 10000);
        };

        let resp = await enviar();
        if ((resp.status === 401 || resp.status === 403) && authSession && authSession.refresh_token) {
          try {
            await renovarTokenSeNecessario(true);
            resp = await enviar();
          } catch (_) {}
        }
        if (resp.status === 404 || resp.status === 400) {
          tabelaReceitasMsc2026Indisponivel = true;
          return null;
        }
        if (!resp.ok) return null;

        const rows = await resp.json().catch(() => []);
        if (geracao !== geracaoSessao) return null;

        const reg = Array.isArray(rows) && rows.length ? normalizarReceitasMsc2026(rows[0]) : null;
        cacheReceitasMsc2026.set(chave, reg);
        return reg;
      } catch (err) {
        console.warn("[Receitas 2026] Falha ao consultar msc_receita_premissas_sc_2026:", err && err.message);
        return null;
      } finally {
        if (geracao === geracaoSessao) promessaReceitasMsc2026.delete(chave);
      }
    })();

    promessaReceitasMsc2026.set(chave, prom);
    return prom;
  }

  function limparCacheReceitasMsc2026() {
    cacheReceitasMsc2026.clear();
    promessaReceitasMsc2026.clear();
    tabelaReceitasMsc2026Indisponivel = false;
  }

  // O diagnóstico pede uma UF de cada vez na mesma rodada de renderização.
  // Agrupa somente as UFs solicitadas, em até três lotes para o Brasil.
  let loteMalha = null;
  const malhasPendentes = new Map();

  function buscarMalha(codigo, sigla) {
    const porCodigo = /^[0-9]{2}$/.test(codigo);
    if (!porCodigo && !/^[A-Z]{2}$/.test(sigla)) return null;
    const chave = porCodigo ? codigo : sigla;
    if (cacheMalha.has(chave)) return cacheMalha.get(chave);
    if (malhasPendentes.has(chave)) return malhasPendentes.get(chave);

    const coluna = porCodigo ? "codigo_uf" : "uf";
    if (!loteMalha || loteMalha.coluna !== coluna || loteMalha.ufs.length >= 9) {
      const lote = { coluna, ufs: [] };
      loteMalha = lote;
      lote.promessa = Promise.resolve().then(async () => {
        if (loteMalha === lote) loteMalha = null;
        const filtro = lote.ufs.length === 1 ? "eq." + lote.ufs[0] : "in.(" + lote.ufs.join(",") + ")";
        const rows = await sbFetchAll("malha_municipal",
          "codigo_uf,uf,qtd_municipios,payload_json", coluna + "=" + filtro);
        for (const row of rows) {
          if (!Array.isArray(row.payload_json) || !row.payload_json.length) continue;
          const obj = { codigo_uf: row.codigo_uf, uf: row.uf,
            qtd_municipios: row.qtd_municipios, poligonos: row.payload_json };
          cacheMalha.set(String(row.codigo_uf), obj);
          cacheMalha.set(row.uf, obj);
        }
      });
    }
    loteMalha.ufs.push(chave);
    const leitura = loteMalha.promessa.then(() => cacheMalha.get(chave))
      .finally(() => malhasPendentes.delete(chave));
    malhasPendentes.set(chave, leitura);
    return leitura;
  }

  let lotePiramide = null;
  const piramidesPendentes = new Map();

  function buscarPiramidePorCodigo(cod) {
    const chave = String(cod || "").trim();
    if (!chave) return Promise.resolve(null);
    if (cachePiramide.has(chave)) return Promise.resolve(cachePiramide.get(chave));
    if (piramidesPendentes.has(chave)) return piramidesPendentes.get(chave);

    if (!lotePiramide || lotePiramide.codigos.length >= 20) {
      const lote = { codigos: [] };
      lotePiramide = lote;
      lote.promessa = Promise.resolve().then(async () => {
        if (lotePiramide === lote) lotePiramide = null;
        const unicos = Array.from(new Set(lote.codigos));
        const filtro = unicos.length === 1
          ? `codigo_ibge=eq.${encodeURIComponent(unicos[0])}`
          : `codigo_ibge=in.(${unicos.map(encodeURIComponent).join(",")})`;
        const rows = await sbFetchAll(
          "piramide_projecao_2030_2100",
          "codigo_ibge,esfera,uf,nome,fonte,qtd_anos,payload_json",
          filtro,
          1000,
          1
        );
        for (const row of rows) {
          if (row && row.codigo_ibge != null) {
            cachePiramide.set(String(row.codigo_ibge), row);
          }
        }
      });
    }

    lotePiramide.codigos.push(chave);
    const leitura = lotePiramide.promessa
      .then(() => cachePiramide.get(chave) || null)
      .finally(() => piramidesPendentes.delete(chave));
    piramidesPendentes.set(chave, leitura);
    return leitura;
  }

  async function buscarSnapshotPainel(chave, timeoutMs = 20000) {
    if (snapshotsIndisponivel) return null;
    const geracao = geracaoSessao;
    const chaveIdb = `snap:${SCRIPT_VERSION}:${escopoCacheUsuario()}:${chave}`;

    if (cacheSnapshotsMem.has(chaveIdb)) {
      return cacheSnapshotsMem.get(chaveIdb);
    }

    const baixarDaRede = async () => {
      const url = `${SUPABASE_URL}/rest/v1/cache_painel_snapshots?select=payload_json&chave=eq.${encodeURIComponent(chave)}&limit=1`;
      const tentar = async () => {
        const headers = await getHeaders({ Accept: "application/json" });
        return fetchComTimeout(url, { method: "GET", headers, cache: "no-store" }, timeoutMs);
      };
      let resp = await tentar();
      if ((resp.status === 401 || resp.status === 403) && authSession && authSession.refresh_token) {
        try {
          await renovarTokenSeNecessario(true);
          resp = await tentar();
        } catch (_) {}
      }
      if (resp.status === 404 || resp.status === 400) {
        snapshotsIndisponivel = true;
        return null;
      }
      if (!resp.ok) return null;
      const rows = await resp.json().catch(() => []);
      if (!Array.isArray(rows) || !rows.length || !rows[0] || !rows[0].payload_json) {
        return null;
      }
      const payload = rows[0].payload_json;
      if (geracao === geracaoSessao) {
        cacheSnapshotsMem.set(chaveIdb, payload);
        idbCache.set(chaveIdb, { savedAt: Date.now(), payload }).catch(() => {});
      }
      return payload;
    };

    try {
      const salvo = await idbCache.get(chaveIdb);
      if (salvo && salvo.payload && (Date.now() - salvo.savedAt) < SNAPSHOT_TTL_MS) {
        cacheSnapshotsMem.set(chaveIdb, salvo.payload);
        if ((Date.now() - salvo.savedAt) > SNAPSHOT_REVALIDAR_MS) {
          baixarDaRede().catch(() => {});
        }
        return salvo.payload;
      }
      return await baixarDaRede();
    } catch (_) {
      return null;
    }
  }

  async function carregarFpSegundoPlano() {
    if (cacheFpNacional) return cacheFpNacional;
    if (fpNacionalPromise) return fpNacionalPromise;

    const geracao = geracaoSessao;
    fpNacionalPromise = (async () => {
      const snap = await buscarSnapshotPainel("fp_nacional_v1", 20000);
      exigirAcesso(geracao);
      if (snap && typeof snap === "object" && !Array.isArray(snap) && Object.keys(snap).length > 100) {
        cacheFpNacional = snap;
        return cacheFpNacional;
      }

      const rows = await sbFetchAll(
        "fp_nacional",
        "codigo_ibge,ano,fonte,dtp_executivo,rcl_ajustada",
        "order=codigo_ibge.asc,ano.asc",
        1000,
        8
      );

      exigirAcesso(geracao);
      const agrupado = {};
      for (const row of rows) {
        const k = String(row.codigo_ibge);
        if (!agrupado[k]) agrupado[k] = Array(11).fill(null);
        const idx = Number(row.ano) - 2015;
        if (idx >= 0 && idx < 11) {
          agrupado[k][idx] = [row.fonte, row.dtp_executivo, row.rcl_ajustada];
        }
      }
      if (!Object.keys(agrupado).length) {
        throw criarErroEstruturado("Série fiscal nacional indisponível.", { code: "FP_VAZIO" });
      }
      cacheFpNacional = agrupado;
      return cacheFpNacional;
    })().finally(() => {
      if (geracao === geracaoSessao) fpNacionalPromise = null;
    });

    return fpNacionalPromise;
  }

  async function buscarEvolucaoMunicipio(tabela, codIbge, cacheMap, promMap) {
    const codNum = Number(String(codIbge || "").replace(/\D/g, ""));
    if (!Number.isFinite(codNum) || codNum <= 0) return null;
    const chave = String(codNum);

    if (cacheMap.has(chave)) return cacheMap.get(chave);
    if (promMap.has(chave)) return promMap.get(chave);
    const geracao = geracaoSessao;

    const prom = (async () => {
      const consultarPorColuna = async (colNome) => {
        const url = `${SUPABASE_URL}/rest/v1/${tabela}?select=*&${colNome}=eq.${encodeURIComponent(chave)}&limit=1`;
        const enviar = async () => {
          const headers = await getHeaders({ Accept: "application/json" });
          return fetchComTimeout(url, { method: "GET", headers, cache: "no-store" }, 10000);
        };
        let resp = await enviar();
        if ((resp.status === 401 || resp.status === 403) && authSession && authSession.refresh_token) {
          try {
            await renovarTokenSeNecessario(true);
            resp = await enviar();
          } catch (_) {}
        }
        return resp;
      };

      const colPreferida = colIdEvolucaoPorTabela.get(tabela) || "codigo_ibge";
      let resp = await consultarPorColuna(colPreferida);

      if (resp.status === 400 && !colIdEvolucaoPorTabela.has(tabela)) {
        const altCol = colPreferida === "codigo_ibge" ? "cod_ibge" : "codigo_ibge";
        const respAlt = await consultarPorColuna(altCol);
        if (respAlt.ok) {
          colIdEvolucaoPorTabela.set(tabela, altCol);
          resp = respAlt;
        }
      } else if (resp.ok && !colIdEvolucaoPorTabela.has(tabela)) {
        colIdEvolucaoPorTabela.set(tabela, colPreferida);
      }

      if (!resp.ok) return null;
      const rows = await resp.json().catch(() => []);
      if (geracao !== geracaoSessao) return null;
      if (!Array.isArray(rows) || !rows.length) {
        cacheMap.set(chave, null);
        return null;
      }

      const row = rows[0];
      if (row && typeof row.payload_json === "string") {
        try { row.payload_json = JSON.parse(row.payload_json); } catch (_) {}
      }
      cacheMap.set(chave, row);
      return row;
    })().catch((err) => {
      console.warn(`[Evolução] Falha ao consultar ${tabela} (${chave}):`, err && err.message);
      return null;
    }).finally(() => {
      if (geracao === geracaoSessao) promMap.delete(chave);
    });

    promMap.set(chave, prom);
    return prom;
  }

  async function buscarEvolucaoBenchmarks() {
    if (cacheEvolucaoBench) return cacheEvolucaoBench;
    if (promessaEvolucaoBench) return promessaEvolucaoBench;

    promessaEvolucaoBench = (async () => {
      try {
        const rows = await sbFetchAll("evolucao_benchmarks", "*", "", 1000, 1);
        if (!Array.isArray(rows) || !rows.length) return [];
        cacheEvolucaoBench = rows.map((row) => {
          if (row && typeof row.payload_json === "string") {
            try { return { ...row, payload_json: JSON.parse(row.payload_json) }; } catch (_) {}
          }
          return row;
        });
        return cacheEvolucaoBench;
      } catch (err) {
        console.warn("[Evolução] Falha ao consultar evolucao_benchmarks:", err && err.message);
        return [];
      } finally {
        promessaEvolucaoBench = null;
      }
    })();

    return promessaEvolucaoBench;
  }

  const origFetch = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const url = typeof input === "string" ? input : (input && input.url) || "";
    if (!url.includes("/api/v1/")) {
      return origFetch(input, init);
    }

    const jsonResponse = (status, obj) =>
      new Response(JSON.stringify(obj), {
        status,
        headers: { "Content-Type": "application/json" }
      });

    if (url.includes("/api/v1/siconfi-fiscal")) {
      if (modoLocalAtivo) {
        try {
          const localResp = await origFetch(input, init);
          if (localResp.ok) return localResp;
        } catch (_) {}
      }

      try {
        const parsed = new URL(url, location.href);
        const path = parsed.pathname.replace(/\/+$/, "");
        const qs = parsed.searchParams;

        const matchMun = path.match(/\/api\/v1\/siconfi-fiscal\/municipio\/(\d+)$/);
        if (matchMun) {
          const cod = Number(matchMun[1]);
          const registros = await buscarSiconfiFiscalPorMunicipio(cod);
          return jsonResponse(200, { cod_ibge: cod, registros });
        }

        const matchAno = path.match(/\/api\/v1\/siconfi-fiscal\/ano\/(\d{4})$/);
        if (matchAno) {
          const ano = Number(matchAno[1]);
          const registros = await buscarSiconfiFiscalPorAno(ano);
          return jsonResponse(200, { ano, registros });
        }

        const codParam = qs.get("cod_ibge") || qs.get("codigo_ibge");
        const codsParam = qs.get("codigos_ibge");
        const anoParam = qs.get("ano");
        const anoIniParam = qs.get("ano_inicio");
        const anoFimParam = qs.get("ano_fim");

        const registros = await buscarSiconfiFiscal({
          codIbge: codParam,
          codigosIbge: codsParam ? codsParam.split(",") : null,
          ano: anoParam,
          anoInicio: anoIniParam,
          anoFim: anoFimParam
        });

        return jsonResponse(200, {
          cod_ibge: codParam ? Number(codParam) : null,
          ano: anoParam ? Number(anoParam) : null,
          total: registros.length,
          registros
        });
      } catch (err) {
        return jsonResponse(err && err.status ? err.status : 503, {
          erro: (err && err.message) || "Falha ao consultar siconfi_fiscal_anual no Supabase"
        });
      }
    }

    if (url.includes("/api/v1/pib-municipal")) {
      if (modoLocalAtivo) {
        try {
          const localResp = await origFetch(input, init);
          if (localResp.ok) return localResp;
        } catch (_) {}
      }

      try {
        const parsed = new URL(url, location.href);
        const path = parsed.pathname.replace(/\/+$/, "");
        const qs = parsed.searchParams;

        if (path.endsWith("/ranking")) {
          const registros = await buscarPibRanking({
            ano: qs.get("ano") || 2023,
            codigoUf: qs.get("codigo_uf"),
            incluirSetores: qs.get("setores") === "1" || qs.get("setores") === "true",
            ordenarPor: qs.get("order") || "pib_total_rs.desc",
            limit: qs.get("limit")
          });
          return jsonResponse(200, { total: registros.length, registros });
        }

        const matchMun = path.match(/\/api\/v1\/pib-municipal(?:\/municipio)?\/(\d+)$/);
        const cod = matchMun ? matchMun[1] : (qs.get("codigo_ibge") || qs.get("cod_ibge"));
        const dados = await buscarPibMunicipal(cod);
        if (dados) return jsonResponse(200, dados);
        return jsonResponse(404, { erro: "Série do PIB municipal não encontrada." });
      } catch (err) {
        return jsonResponse(err && err.status ? err.status : 503, {
          erro: (err && err.message) || "Falha ao consultar fato_pib_municipal_anual no Supabase"
        });
      }
    }

    if (url.includes("/api/v1/poder-consumo/pib-caged")) {
      if (modoLocalAtivo) {
        try {
          const localResp = await origFetch(input, init);
          if (localResp.ok) return localResp;
        } catch (_) {}
      }

      try {
        const parsed = new URL(url, location.href);
        const path = parsed.pathname.replace(/\/+$/, "");
        const qs = parsed.searchParams;
        const matchMun = path.match(/\/api\/v1\/poder-consumo\/pib-caged(?:\/municipio)?\/(\d+)$/);
        const cod = matchMun ? matchMun[1] : (qs.get("codigo_ibge") || qs.get("cod_ibge"));
        const dados = await buscarPoderConsumoPibCaged(cod);
        if (dados) return jsonResponse(200, dados);
        return jsonResponse(404, { erro: "Série PIB + CAGED não encontrada para o município." });
      } catch (err) {
        return jsonResponse(err && err.status ? err.status : 503, {
          erro: (err && err.message) || "Falha ao consultar vw_poder_consumo_pib_caged no Supabase"
        });
      }
    }

    if (modoLocalAtivo) {
      return origFetch(input, init);
    }

    try {
      if (url.includes("/api/v1/mapa/malha")) {
        const qs = new URL(url, location.href).searchParams;
        const malha = await buscarMalha(qs.get("codigo_uf") || "", (qs.get("uf") || "").toUpperCase());
        if (malha) return jsonResponse(200, malha);
        return jsonResponse(404, { erro: "UF não encontrada", poligonos: [] });
      }

      if (url.includes("/api/v1/auditoria/")) {
        const cod = url.split("/api/v1/auditoria/")[1].split("?")[0].replace(/\//g, "");
        if (cacheAuditoria.has(cod)) {
          return jsonResponse(200, cacheAuditoria.get(cod));
        }

        const rows = await sbFetchAll(
          "auditoria_municipios",
          "payload_json",
          `codigo_ibge=eq.${encodeURIComponent(cod)}`
        );
        const bundle = (rows[0] && rows[0].payload_json) || { registros: [] };
        bundle.codigo_ibge = Number(cod);
        bundle.motivos = motivosCache;
        cacheAuditoria.set(cod, bundle);
        return jsonResponse(200, bundle);
      }

      if (url.includes("/api/v1/equilibrio-fiscal/serie-nacional")) {
        if (cacheFpNacional) {
          return jsonResponse(200, cacheFpNacional);
        }
        await carregarFpSegundoPlano();
        return jsonResponse(200, cacheFpNacional || {});
      }

      if (url.includes("/api/v1/evolucao/benchmarks")) {
        const rows = await buscarEvolucaoBenchmarks();
        if (rows && rows.length) {
          return jsonResponse(200, rows);
        }
        return jsonResponse(404, { erro: "Benchmarks indisponíveis no Supabase" });
      }

      if (url.includes("/api/v1/evolucao-receita/")) {
        const cod = url.split("/api/v1/evolucao-receita/")[1].split("?")[0].replace(/\//g, "");
        const row = await buscarEvolucaoMunicipio("evolucao_receita_mun", cod, cacheEvolucaoRec, promessaEvolucaoRec);
        if (row && row.payload_json) {
          return jsonResponse(200, row);
        }
        return jsonResponse(404, { erro: "Série de evolução da receita não encontrada" });
      }

      if (url.includes("/api/v1/evolucao-despesa/")) {
        const cod = url.split("/api/v1/evolucao-despesa/")[1].split("?")[0].replace(/\//g, "");
        const row = await buscarEvolucaoMunicipio("evolucao_despesa_mun", cod, cacheEvolucaoDesp, promessaEvolucaoDesp);
        if (row && row.payload_json) {
          return jsonResponse(200, row);
        }
        return jsonResponse(404, { erro: "Série de evolução da despesa não encontrada" });
      }

      if (url.includes("/api/v1/demografia/meta")) {
        if (cacheDemografiaMeta) {
          return jsonResponse(200, cacheDemografiaMeta);
        }
        try {
          const rawMeta = localStorage.getItem(DEMOGRAFIA_META_STORAGE_KEY);
          if (rawMeta) {
            const parsedMeta = JSON.parse(rawMeta);
            if (parsedMeta && typeof parsedMeta === "object") {
              cacheDemografiaMeta = parsedMeta;
              return jsonResponse(200, cacheDemografiaMeta);
            }
          }
        } catch (_) {}
        if (!promessaDemografiaMeta) {
          promessaDemografiaMeta = sbFetchAll("demografia_meta", "chave,valor_json", "chave=eq.resumo&limit=1", 1000, 1)
            .then(rows => {
              if (Array.isArray(rows) && rows.length && rows[0].valor_json) {
                cacheDemografiaMeta = rows[0].valor_json;
                try {
                  localStorage.setItem(DEMOGRAFIA_META_STORAGE_KEY, JSON.stringify(cacheDemografiaMeta));
                } catch (_) {}
                return cacheDemografiaMeta;
              }
              return null;
            })
            .finally(() => { promessaDemografiaMeta = null; });
        }
        const metaRes = await promessaDemografiaMeta;
        if (metaRes) {
          return jsonResponse(200, metaRes);
        }
        return jsonResponse(404, { erro: "Metadados de demografia não encontrados no Supabase" });
      }

      if (url.includes("/api/v1/demografia/piramide")) {
        const qs = new URL(url, location.href).searchParams;
        const cod = (qs.get("codigo_ibge") || "").trim();
        const uf = (qs.get("uf") || "").trim().toUpperCase();
        const esfera = (qs.get("esfera") || "").trim();
        const cacheKey = cod !== "" ? cod : `${esfera}:${uf}`;

        if (cachePiramide.has(cacheKey)) {
          return jsonResponse(200, cachePiramide.get(cacheKey));
        }

        let rows = [];
        if (cod !== "") {
          const hit = await buscarPiramidePorCodigo(cod);
          if (hit) rows = [hit];
        }
        if (!rows.length && uf && esfera) {
          rows = await sbFetchAll(
            "piramide_projecao_2030_2100",
            "codigo_ibge,esfera,uf,nome,fonte,qtd_anos,payload_json",
            `uf=eq.${encodeURIComponent(uf)}&esfera=ilike.${encodeURIComponent(esfera + "*")}`
          );
        }
        if (!rows.length && uf) {
          rows = await sbFetchAll(
            "piramide_projecao_2030_2100",
            "codigo_ibge,esfera,uf,nome,fonte,qtd_anos,payload_json",
            `uf=eq.${encodeURIComponent(uf)}&codigo_ibge=lt.100`
          );
        }
        if (rows.length) {
          const row = rows[0];
          cachePiramide.set(String(row.codigo_ibge), row);
          cachePiramide.set(cacheKey, row);
          return jsonResponse(200, row);
        }
        return jsonResponse(404, { erro: "Pirâmide etária não encontrada para o ente solicitado." });
      }

      return jsonResponse(404, { erro: "Rota não suportada no modo Supabase" });
    } catch (err) {
      return jsonResponse(err && err.status ? err.status : 503, {
        erro: (err && err.message) || "Falha ao consultar Supabase"
      });
    }
  };

  async function buscarPerfilMunicipioExtra(codIbge, { forceRefresh = false } = {}) {
    const codNum = Number(String(codIbge || "").replace(/\D/g, ""));
    if (!Number.isFinite(codNum) || codNum <= 0) return null;
    if (perfilExtraIndisponivel && !forceRefresh) return null;

    const chave = String(codNum);
    if (!forceRefresh && cachePerfilExtra.has(chave)) {
      return cachePerfilExtra.get(chave);
    }

    try {
      const headers = await getHeaders({ Accept: "application/json" });
      const url = `${SUPABASE_URL}/rest/v1/perfil_municipios_extras?select=*&cod_ibge=eq.${encodeURIComponent(chave)}&limit=1`;
      const resp = await fetchComTimeout(url, { method: "GET", headers, cache: "no-store" }, 8000);
      if (resp.status === 404 || resp.status === 400) {
        perfilExtraIndisponivel = true;
        return null;
      }
      if (!resp.ok) return null;
      const rows = await resp.json().catch(() => []);
      const row = Array.isArray(rows) && rows.length ? rows[0] : null;
      cachePerfilExtra.set(chave, row);
      return row;
    } catch (_) {
      return null;
    }
  }

  function _normContaDesp(raw) {
    const s = String(raw ?? "").trim().split(/\s*-\s*/)[0].trim();
    const digits = s.replace(/\D/g, "");
    if (digits.length === 10 && digits.endsWith("00")) return digits.slice(0, 8);
    if (digits.length === 9 && digits.endsWith("0")) return digits.slice(0, 8);
    return digits;
  }

  function _prioColunaDesp(col) {
    const nome = String(col?.nome || col?.coluna || "")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    if (nome.includes("liquidad")) return 3;
    if (nome.includes("empenhad")) return 2;
    if (nome.includes("pag")) return 1;
    return 0;
  }

  async function _carregarDimDespesa() {
    if (dimDespesaCache) return dimDespesaCache;
    try {
      const raw = localStorage.getItem(DIM_DESPESA_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.colPrio) && Array.isArray(parsed.dcContaIds) && parsed.dcContaIds.length) {
          dimDespesaCache = {
            colPrio: new Map(parsed.colPrio),
            dcContaIds: new Set(parsed.dcContaIds)
          };
          return dimDespesaCache;
        }
      }
    } catch (_) {}

    if (dimDespesaPromise) return dimDespesaPromise;
    dimDespesaPromise = (async () => {
      const headers = await getHeaders({ Accept: "application/json" });
      const [rCol, rConta] = await Promise.all([
        fetchComTimeout(`${SUPABASE_URL}/rest/v1/dim_despesa_coluna?select=*&limit=200`, { method: "GET", headers, cache: "no-store" }, 8000),
        fetchComTimeout(`${SUPABASE_URL}/rest/v1/dim_despesa_conta?select=*&limit=2000`, { method: "GET", headers, cache: "no-store" }, 10000)
      ]);
      if (rCol.status === 404 || rCol.status === 400 || rConta.status === 404 || rConta.status === 400) {
        despesaSupabaseIndisponivel = true;
        return null;
      }
      if (!rCol.ok || !rConta.ok) return null;
      const [cols, contas] = await Promise.all([rCol.json().catch(() => []), rConta.json().catch(() => [])]);
      const colPrio = new Map();
      for (const c of (Array.isArray(cols) ? cols : [])) {
        const p = _prioColunaDesp(c);
        if (p > 0) colPrio.set(Number(c.id), p);
      }
      const dcContaIds = new Set();
      for (const ct of (Array.isArray(contas) ? contas : [])) {
        const norm = _normContaDesp(ct.codigo_conta || ct.conta_original || ct.cod_conta);
        const desc = String(ct.descricao_conta || ct.conta_original || "")
          .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
        if (norm === "30000000" || norm === "300000" || desc === "despesas correntes" || desc.endsWith("- despesas correntes")) {
          dcContaIds.add(Number(ct.id));
        }
      }
      if (!dcContaIds.size) {
        despesaSupabaseIndisponivel = true;
        return null;
      }
      dimDespesaCache = { colPrio, dcContaIds };
      try {
        localStorage.setItem(DIM_DESPESA_STORAGE_KEY, JSON.stringify({
          colPrio: Array.from(colPrio.entries()),
          dcContaIds: Array.from(dcContaIds)
        }));
      } catch (_) {}
      return dimDespesaCache;
    })().catch(() => null).finally(() => {
      dimDespesaPromise = null;
    });
    return dimDespesaPromise;
  }

  async function buscarDespesaCorrenteRecente(codIbge, { forceRefresh = false } = {}) {
    const codNum = Number(String(codIbge || "").replace(/\D/g, ""));
    if (!Number.isFinite(codNum) || codNum <= 0) return null;
    if (despesaSupabaseIndisponivel && !forceRefresh) return null;

    const chave = String(codNum);
    if (!forceRefresh && cacheDespesaCorrente.has(chave)) {
      return cacheDespesaCorrente.get(chave);
    }

    const extrairMelhor = (rows, dims) => {
      for (const row of rows) {
        const cols = Array.isArray(row.coluna_ids) ? row.coluna_ids : [];
        const contas = Array.isArray(row.conta_ids) ? row.conta_ids : [];
        const vals = Array.isArray(row.valores_centavos) ? row.valores_centavos : [];
        const n = Math.min(cols.length, contas.length, vals.length);
        let melhorPrio = 0;
        let melhorValMi = null;
        for (let i = 0; i < n; i++) {
          if (!dims.dcContaIds.has(Number(contas[i]))) continue;
          const prio = dims.colPrio.get(Number(cols[i])) || 0;
          const valMi = Number(vals[i]) / 1e8; // centavos -> R$ milhões
          if (prio > 0 && Number.isFinite(valMi) && valMi > 0 && prio >= melhorPrio) {
            melhorPrio = prio;
            melhorValMi = valMi;
          }
        }
        if (melhorValMi != null) {
          return { ano: Number(row.ano), valorMi: melhorValMi, fonte: "SICONFI" };
        }
      }
      return null;
    };

    try {
      const headers = await getHeaders({ Accept: "application/json" });
      const base = `${SUPABASE_URL}/rest/v1/fato_despesa_municipal_anual?select=cod_ibge,ano,coluna_ids,conta_ids,valores_centavos&cod_ibge=eq.${encodeURIComponent(chave)}`;
      // Busca dimensões e o fato de 2025 em paralelo (elimina 1 round-trip).
      const [dims, resp2025] = await Promise.all([
        _carregarDimDespesa(),
        fetchComTimeout(`${base}&ano=eq.2025&order=ano.desc`, { method: "GET", headers, cache: "no-store" }, 9000)
      ]);
      if (!dims) return null;
      if (resp2025.status === 404 || resp2025.status === 400) {
        despesaSupabaseIndisponivel = true;
        return null;
      }

      let resultado = null;
      if (resp2025.ok) {
        const rows2025 = await resp2025.json().catch(() => []);
        if (Array.isArray(rows2025)) resultado = extrairMelhor(rows2025, dims);
      }

      if (!resultado) {
        const respHist = await fetchComTimeout(`${base}&ano=gte.2019&ano=lte.2024&order=ano.desc`, { method: "GET", headers, cache: "no-store" }, 9000);
        if (respHist.status === 404 || respHist.status === 400) {
          despesaSupabaseIndisponivel = true;
          return null;
        }
        if (respHist.ok) {
          const rowsHist = await respHist.json().catch(() => []);
          if (Array.isArray(rowsHist)) resultado = extrairMelhor(rowsHist, dims);
        }
      }

      cacheDespesaCorrente.set(chave, resultado);
      return resultado;
    } catch (_) {
      return null;
    }
  }

  async function buscarRankingReceitaPerCapita2025({ forceRefresh = false } = {}) {
    if (!forceRefresh && cacheRankingRpc25) return cacheRankingRpc25;
    if (!forceRefresh && rankingRpc25Indisponivel) return null;
    if (!forceRefresh && promessaRankingRpc25) return promessaRankingRpc25;

    const normalizarLinhaRpc = (r) => {
      if (Array.isArray(r)) {
        return {
          cod_ibge: Number(r[0]),
          nome: String(r[1] || ""),
          uf: String(r[2] || ""),
          pop_2025: paraNumeroOuNulo(r[3]),
          porte_ibge: String(r[4] || ""),
          has_dca_2025: Boolean(r[5]),
          pc_rc: paraNumeroOuNulo(r[6]),
          pc_rcl: paraNumeroOuNulo(r[7]),
          pc_iss: paraNumeroOuNulo(r[8]),
          pc_iptu: paraNumeroOuNulo(r[9]),
          pc_itbi: paraNumeroOuNulo(r[10]),
          pc_icms: paraNumeroOuNulo(r[11]),
          pc_melhoria: paraNumeroOuNulo(r[12]),
          pc_taxas: paraNumeroOuNulo(r[13])
        };
      }
      return {
        cod_ibge: Number(r.cod_ibge),
        nome: String(r.nome || ""),
        uf: String(r.uf || ""),
        pop_2025: paraNumeroOuNulo(r.pop_2025),
        porte_ibge: String(r.porte_ibge || ""),
        has_dca_2025: Boolean(r.has_dca_2025),
        pc_rc: paraNumeroOuNulo(r.pc_rc),
        pc_rcl: paraNumeroOuNulo(r.pc_rcl),
        pc_iss: paraNumeroOuNulo(r.pc_iss),
        pc_iptu: paraNumeroOuNulo(r.pc_iptu),
        pc_itbi: paraNumeroOuNulo(r.pc_itbi),
        pc_icms: paraNumeroOuNulo(r.pc_icms),
        pc_melhoria: paraNumeroOuNulo(r.pc_melhoria),
        pc_taxas: paraNumeroOuNulo(r.pc_taxas)
      };
    };

    promessaRankingRpc25 = (async () => {
      try {
        // Via rápida: 1 única requisição ao snapshot compactado (em vez de 6 páginas)
        const snap = await buscarSnapshotPainel("ranking_rpc_2025_v1", 20000);
        const snapRows = Array.isArray(snap) ? snap : (snap && Array.isArray(snap.rows) ? snap.rows : null);
        if (snapRows && snapRows.length > 0) {
          cacheRankingRpc25 = snapRows.map(normalizarLinhaRpc);
          return cacheRankingRpc25;
        }

        const rows = await sbFetchAll(
          "ranking_receita_per_capita_2025",
          "cod_ibge,nome,uf,pop_2025,porte_ibge,has_dca_2025,pc_rc,pc_rcl,pc_iss,pc_iptu,pc_itbi,pc_icms,pc_melhoria,pc_taxas",
          "order=cod_ibge.asc",
          1000,
          6
        );
        if (!Array.isArray(rows) || !rows.length) return null;
        cacheRankingRpc25 = rows.map(normalizarLinhaRpc);
        return cacheRankingRpc25;
      } catch (err) {
        if (err && (err.status === 404 || err.status === 400)) {
          rankingRpc25Indisponivel = true;
        }
        return null;
      } finally {
        promessaRankingRpc25 = null;
      }
    })();

    return promessaRankingRpc25;
  }

  async function sbRequest(tabela, opts = {}) {
    const method = String(opts.method || "GET").toUpperCase();
    const query = opts.query ? `?${opts.query}` : "";
    const url = `${SUPABASE_URL}/rest/v1/${tabela}${query}`;
    const extra = { Accept: "application/json" };
    if (opts.prefer) extra.Prefer = opts.prefer;
    else if (method === "POST" || method === "PATCH" || method === "DELETE") {
      extra.Prefer = "return=representation";
    }
    if (opts.headers) Object.assign(extra, opts.headers);

    const enviar = async () => {
      const headers = await getHeaders(extra);
      const fetchOpts = { method, headers, cache: "no-store" };
      if (opts.body !== undefined && method !== "GET" && method !== "HEAD") {
        fetchOpts.body = typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body);
      }
      return fetchComTimeout(url, fetchOpts, opts.timeoutMs || DEFAULT_TIMEOUT_MS);
    };

    let resp = await enviar();
    if ((resp.status === 401 || resp.status === 403) && authSession && authSession.refresh_token) {
      try {
        await renovarTokenSeNecessario(true);
        resp = await enviar();
      } catch (_) {}
    }

    const texto = await resp.text().catch(() => "");
    let parsed = null;
    if (texto) {
      try { parsed = JSON.parse(texto); } catch (_) { parsed = texto; }
    }

    if (!resp.ok) {
      const detalhe = (parsed && (parsed.message || parsed.msg || parsed.hint || parsed.details)) || `HTTP ${resp.status}`;
      throw criarErroEstruturado(detalhe, {
        code: (parsed && parsed.code) || "HTTP_ERROR",
        status: resp.status,
        retryable: RETRYABLE_STATUS.has(resp.status)
      });
    }
    return parsed;
  }

  async function cadastrarUsuarioAuth(email, password, metadata = {}) {
    const emailLimpo = String(email || "").trim();
    if (!emailLimpo || !password || String(password).length < 6) {
      throw criarErroEstruturado("Informe e-mail válido e senha com pelo menos 6 caracteres.", {
        code: "VALIDACAO_SIGNUP"
      });
    }
    const resp = await fetchComTimeout(
      `${SUPABASE_URL}/auth/v1/signup`,
      {
        method: "POST",
        headers: {
          apikey: SUPABASE_ANON_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: emailLimpo,
          password: String(password),
          data: metadata || {}
        })
      },
      DEFAULT_TIMEOUT_MS
    );
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw criarErroEstruturado(
        data.msg || data.error_description || data.message || `Falha ao cadastrar conta Auth (HTTP ${resp.status}).`,
        { code: "AUTH_SIGNUP_FAILED", status: resp.status }
      );
    }
    return data;
  }

  window.SupabaseIBS = {
    // A compilação recebe cópias dos dados já lidos do Supabase. Apenas a
    // sessão com acesso à respectiva aba pode reutilizar o histórico.
    lerSerieCompilada(aba, codigo) {
      const controle = window.hfAccessControl;
      const chave = String(codigo);
      if (modoLocalAtivo || !/^\d{7}$/.test(chave) || !controle?.acessoValidado?.() ||
          !controle.podeVerAba("diagnosticoMunicipal") || !controle.podeVerAba(aba)) return null;
      let serie;
      if (aba === "evolucaoReceita") serie = cacheEvolucaoRec.get(chave)?.payload_json;
      if (aba === "evolucaoDespesa") serie = cacheEvolucaoDesp.get(chave)?.payload_json;
      if (aba === "equilibrioFiscal") serie = cacheFpNacional?.[chave] || cachePessoalCompilado.get(chave);
      return serie ? JSON.parse(JSON.stringify(serie)) : null;
    },
    // Acesso direto às planilhas sem exigir a visita prévia aos gráficos.
    // A consulta fiscal direta pede somente o município da simulação.
    async carregarSerieCompilada(aba, codigo) {
      const chave = String(codigo), geracao = geracaoSessao;
      if (modoLocalAtivo || !/^[1-9]\d{6}$/.test(chave) ||
          !["evolucaoReceita", "evolucaoDespesa", "equilibrioFiscal"].includes(aba)) return null;
      exigirAcesso(geracao);
      if (!window.hfAccessControl.podeVerAba(aba)) return null;
      const armazenada = this.lerSerieCompilada(aba, chave);
      if (armazenada) return armazenada;
      if (aba === "equilibrioFiscal") {
        const linhas = await sbRequest("fp_nacional", {
          method: "GET",
          query: "select=codigo_ibge,ano,fonte,dtp_executivo,rcl_ajustada&codigo_ibge=eq." +
            chave + "&ano=gte.2015&ano=lte.2025&order=ano.asc"
        });
        exigirAcesso(geracao);
        if (!window.hfAccessControl.podeVerAba(aba)) return null;
        const serie = Array(11).fill(null);
        for (const linha of linhas || []) {
          const i = Number(linha.ano) - 2015;
          if (String(linha.codigo_ibge) === chave && Number.isInteger(i) && i >= 0 && i < serie.length)
            serie[i] = [linha.fonte, linha.dtp_executivo, linha.rcl_ajustada];
        }
        if (serie.some(Boolean)) cachePessoalCompilado.set(chave, serie);
      } else if (aba === "evolucaoReceita") {
        await buscarEvolucaoMunicipio("evolucao_receita_mun", chave, cacheEvolucaoRec, promessaEvolucaoRec);
      } else {
        await buscarEvolucaoMunicipio("evolucao_despesa_mun", chave, cacheEvolucaoDesp, promessaEvolucaoDesp);
      }
      exigirAcesso(geracao);
      return this.lerSerieCompilada(aba, chave);
    },
    supabaseUrl: SUPABASE_URL,
    anonKey: SUPABASE_ANON_KEY,
    sbFetchAll,
    sbRequest,
    buscarSiconfiFiscal,
    buscarSiconfiFiscalPorMunicipio,
    buscarSiconfiFiscalPorAno,
    limparCacheSiconfiFiscal,
    buscarProjecaoPessoalRcl2026,
    limparCacheProjecaoPessoal2026,
    buscarReceitasMsc2026,
    limparCacheReceitasMsc2026,
    buscarPerfilMunicipioExtra,
    buscarDespesaCorrenteRecente,
    buscarRankingReceitaPerCapita2025,
    buscarPibMunicipal,
    buscarPibRanking,
    limparCachePibMunicipal,
    buscarPoderConsumoPibCaged,
    buscarPoderConsumoIR,
    limparCachePoderConsumoPibCaged,
    carregarPdfLib,
    async login(email, password, persistir = true) {
      return loginComEmailSenha(email, password, persistir);
    },
    async signup(email, password, metadata = {}) {
      return cadastrarUsuarioAuth(email, password, metadata);
    },
    getAccessToken() {
      const s = authSession || carregarSessaoSalva();
      return s && s.access_token ? s.access_token : null;
    },
    getSession() {
      return authSession || carregarSessaoSalva();
    },
    clearSession() {
      salvarSessao(null);
    },
    validarVinculo,
    isLocalMode() {
      return modoLocalAtivo;
    },
    async aguardarDeteccaoLocal() {
      if (localDetectionDone) return modoLocalAtivo;
      if (localDetectionPromise) {
        try { await localDetectionPromise; } catch (_) {}
        return modoLocalAtivo;
      }
      const h = await detectarServidorLocal();
      localDetectionDone = true;
      modoLocalAtivo = Boolean(h);
      return modoLocalAtivo;
    },
    async iniciarPainel() {
      exigirAcesso();
      if (jaInicializado && window.__PAINEL_IBS_PRONTO__) return;
      if (modoLocalAtivo) return;
      if (iniciarPainelPromise) return iniciarPainelPromise;
      iniciarPainelPromise = iniciarDadosEAbas().finally(() => {
        iniciarPainelPromise = null;
      });
      return iniciarPainelPromise;
    },
    logout: encerrarSessao,
    async projetarNoServidor(codigo, cenario) {
      // O piloto aceita somente premissas. Nem o objeto do modelo, nem os conjuntos de dados
      // do navegador são parte da requisição. Uma falha não inicia o caminho de carga legado.
      const geracao = geracaoSessao;
      const conferir = () => {
        exigirAcesso(geracao);
        const acesso = window.hfAccessControl;
        if (window.HF_MOTOR_PRIVADO !== true || modoLocalAtivo || !acesso?.isAdmin?.() ||
            !acesso.podeVerAba?.("projecao")) {
          throw criarErroEstruturado("Conferência restrita à administração.", {code:"AUTH_FORBIDDEN"});
        }
      };
      conferir();
      if (!Number.isSafeInteger(codigo) || cenario?.tipoBase !== "realizado") {
        throw criarErroEstruturado("Município ou cenário incompatível.", {code:"CENARIO_INVALIDO"});
      }
      const opcoes = {edicaoAnual:0};
      for (const chave of ["categoria","modo","modoPop","modoCrescimento","tipoBase","baseDestino",
        "ipca","receitaNacional","iss","icms","variacaoMunicipal","variacaoEstadual",
        "localMunicipal","localEstadual","participacao"]) {
        const v = cenario[chave];
        if (!Number.isFinite(v) && typeof v !== "string") {
          throw criarErroEstruturado("Revise as premissas.", {code:"CENARIO_INVALIDO"});
        }
        opcoes[chave] = v;
      }
      const sessao = await renovarTokenSeNecessario();
      conferir();
      if (!sessao?.access_token) throw criarErroEstruturado("Sessão expirada.", {code:"AUTH_EXPIRED"});
      const resposta = await fetchComTimeout(`${SUPABASE_URL}/functions/v1/hf-projecao`, {
        method:"POST", cache:"no-store", credentials:"omit", redirect:"error", referrerPolicy:"no-referrer",
        headers:{ apikey:SUPABASE_ANON_KEY, Authorization:`Bearer ${sessao.access_token}`, "Content-Type":"application/json" },
        body:JSON.stringify({codigo,cenario:opcoes})
      }, 35000);
      conferir();
      if (!resposta.ok) throw criarErroEstruturado("Conferência indisponível.", {
        code: [401,403].includes(resposta.status) ? "AUTH_FORBIDDEN" : "MOTOR_INDISPONIVEL",
        status: resposta.status
      });
      const resultado = await resposta.json();
      conferir();
      if (resultado?.codigo !== codigo || !Array.isArray(resultado.annual)) {
        throw criarErroEstruturado("Resposta de projeção inválida.", {code:"MOTOR_INVALIDO"});
      }
      return resultado;
    },
    async buscarBiConsumo(uf = "") {
      const filtro = uf ? `uf=eq.${encodeURIComponent(uf)}` : "";
      return sbFetchAll("bi_consumo_2026", "*", filtro);
    },
    async buscarDespesasItajai({ tabela = "fato_itajai_despesa_ug", ano = null, ugCod = null, order = undefined } = {}) {
      const permitidas = new Set([
        "fato_itajai_despesa_ug",
        "fato_itajai_despesa_stn",
        "dim_itajai_ug",
        "dim_itajai_uo",
        "dim_itajai_natureza",
        "dim_itajai_fonte_local",
        "dim_itajai_fonte_stn"
      ]);
      const tab = permitidas.has(tabela) ? tabela : "fato_itajai_despesa_ug";
      const filtros = [];
      if (ano !== null && ano !== undefined && String(ano).trim() !== "") {
        filtros.push(`ano=eq.${encodeURIComponent(String(Number(ano)))}`);
      }
      if (ugCod !== null && ugCod !== undefined && String(ugCod).trim() !== "") {
        filtros.push(`ug_cod=eq.${encodeURIComponent(String(Number(ugCod)))}`);
      }
      const ordemEfetiva = order !== undefined ? order : (tab.startsWith("fato_") ? "competencia.asc" : null);
      if (ordemEfetiva) filtros.push(`order=${encodeURIComponent(ordemEfetiva)}`);
      return sbFetchAll(tab, "*", filtros.join("&"), 1000, 6);
    },
    async obterUrlParquetItajai(arquivo = "itajai_empenhos_2019_2026.parquet", expiresIn = 300) {
      const geracao = geracaoSessao;
      function verificarExportacao() {
        if (geracao !== geracaoSessao || !window.hfAccessControl?.podeExportar?.()) {
          throw criarErroEstruturado("Exportação não autorizada.", { code: "AUTH_FORBIDDEN" });
        }
      }
      verificarExportacao();
      const limpo = String(arquivo || "").replace(/^\/+/, "");
      const permitidos = new Set([
        "itajai/itajai_despesa_ug_2019_2026.parquet",
        "itajai/itajai_fontes_stn_2019_2026.parquet",
        "itajai/itajai_empenhos_2019_2026.parquet"
      ]);
      const caminho = limpo.startsWith("itajai/") ? limpo : `itajai/${limpo}`;
      if (!permitidos.has(caminho)) {
        throw criarErroEstruturado("Arquivo Parquet de Itajaí não reconhecido.", { code: "PARQUET_INVALIDO" });
      }
      const token = await obterTokenValido();
      const resp = await fetchComTimeout(
        `${SUPABASE_URL}/storage/v1/object/sign/despesas_municipais/${caminho}`,
        {
          method: "POST",
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ expiresIn: Math.min(300, Math.max(1, Math.trunc(Number(expiresIn)) || 300)) })
        },
        DEFAULT_TIMEOUT_MS
      );
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw criarErroEstruturado(data.message || data.error || `HTTP ${resp.status}`, {
          code: "STORAGE_SIGN_ERR",
          status: resp.status
        });
      }
      verificarExportacao();
      if (data.signedURL) {
        return data.signedURL.startsWith("http") ? data.signedURL : `${SUPABASE_URL}/storage/v1${data.signedURL}`;
      }
      if (data.signedUrl) {
        return data.signedUrl.startsWith("http") ? data.signedUrl : `${SUPABASE_URL}/storage/v1${data.signedUrl}`;
      }
      return null;
    }
  };

  window.hfCarregarPdfLib = carregarPdfLib;
  window.ApiBridge = window.ApiBridge || {};
  window.ApiBridge.fetchProjecaoPessoalRcl2026 = buscarProjecaoPessoalRcl2026;
  window.ApiBridge.fetchReceitasMsc2026 = buscarReceitasMsc2026;
  window.ApiBridge.fetchPibMunicipal = buscarPibMunicipal;
  window.ApiBridge.fetchPibRanking = buscarPibRanking;
  window.ApiBridge.fetchPoderConsumoPibCaged = buscarPoderConsumoPibCaged;

  window.PainelAutoAPI = {
    async consultarBiConsumo(params = {}) {
      const filtro = params.uf ? `uf=eq.${encodeURIComponent(params.uf)}` : "";
      const dados = await sbFetchAll("bi_consumo_2026", "*", filtro);
      return { dados };
    },
    async consultarSiconfiFiscal(params = {}) {
      const dados = await buscarSiconfiFiscal(params);
      return { dados };
    },
    async consultarPibMunicipal(params = {}) {
      const cod = params.codigo_ibge ?? params.cod_ibge ?? params.codIbge;
      if (cod) return { dados: await buscarPibMunicipal(cod) };
      return { dados: await buscarPibRanking(params) };
    },
    async consultarPoderConsumoPibCaged(params = {}) {
      const cod = params.codigo_ibge ?? params.cod_ibge ?? params.codIbge;
      return { dados: await buscarPoderConsumoPibCaged(cod) };
    },
    async renderizarWidgetsCustomizados() {}
  };

  async function montarBootstrapSupabase() {
    setStatus("Conectando ao Supabase (base nacional)...", 20, false);

    // Via rápida: 2 requisições paralelas aos snapshots pré-consolidados (em vez de ~30 paginadas)
    try {
      const [snapCore, snapPerfis] = await Promise.all([
        buscarSnapshotPainel("bootstrap_core_v1", 20000),
        buscarSnapshotPainel("bootstrap_perfis_v1", 20000)
      ]);
      if (
        snapCore &&
        Array.isArray(snapCore.base) &&
        snapCore.base.length > 0 &&
        snapPerfis &&
        Array.isArray(snapPerfis.perfisMunicipais) &&
        snapPerfis.perfisMunicipais.length > 0
      ) {
        setStatus("Base consolidada recebida. Inicializando motor...", 68, false);
        motivosCache = (snapCore.auditoriaReceitas && snapCore.auditoriaReceitas.motivos) || {};
        return {
          ...snapCore,
          perfisMunicipais: snapPerfis.perfisMunicipais
        };
      }
    } catch (errSnap) {
      console.warn("Snapshot consolidado indisponível, usando carregamento paginado padrão:", errSnap && errSnap.message);
    }

    const consultas = [
      ["parametros_padrao", () => sbFetchAll("parametros_padrao", "chave,payload_json")],
      ["ipm_ibs_2027", () => sbFetchAll("ipm_ibs_2027", "codigo_ibge,ipm")],
      ["fp_conferidos", () => sbFetchAll("fp_conferidos", "codigo_ibge,dados_json")],
      ["auditoria_meta", () => sbFetchAll("auditoria_meta", "chave,valor_json")],
      ["auditoria_municipios", () => sbFetchAll("auditoria_municipios", "payload_json", "codigo_ibge=eq.4208203")],
      ["base_entes", () => sbFetchAll("base_entes", "*")],
      ["perfis_municipais", () => sbFetchAll("perfis_municipais", "*")],
      ["pesos_unificados", () => sbFetchAll("pesos_unificados", "esfera,chave,peso")],
      ["nacional_2026_entes", () => sbFetchAll("nacional_2026_entes", "codigo_ibge,bruto_json")]
    ];

    const settled = await Promise.allSettled(consultas.map(([, fn]) => fn()));

    const errosCriticos = [];
    const dadosPorTabela = {};

    settled.forEach((resultado, idx) => {
      const nomeTabela = consultas[idx][0];
      if (resultado.status === "fulfilled") {
        dadosPorTabela[nomeTabela] = resultado.value;
      } else {
        dadosPorTabela[nomeTabela] = [];
        const motivo = resultado.reason && resultado.reason.message ? resultado.reason.message : "Erro desconhecido";
        errosCriticos.push(`${nomeTabela}: ${motivo}`);
      }
    });

    if (errosCriticos.length === consultas.length || !dadosPorTabela.base_entes.length) {
      throw criarErroEstruturado(
        `Falha ao carregar base essencial do Supabase (${errosCriticos[0] || "sem registros em base_entes"}).`,
        { code: "BOOTSTRAP_INCOMPLETO" }
      );
    }

    if (errosCriticos.length > 0) {
      console.warn("Algumas tabelas auxiliares retornaram erro no bootstrap:", errosCriticos);
    }

    setStatus("Montando estruturas do motor de cálculo...", 65, false);

    const params = {};
    for (const r of dadosPorTabela.parametros_padrao) {
      params[r.chave] = r.payload_json;
    }

    const ordemBase = Array.isArray(params.base_ordem) ? params.base_ordem : [];
    const baseMap = new Map();
    for (const r of dadosPorTabela.base_entes) {
      baseMap.set(r.codigo_ibge, [
        r.uf, r.esfera, r.nome, r.base_principal, r.fundo_extra,
        r.ibs_destino_ref, r.populacao_media, r.ibs_proprio_ref,
        r.codigo_ibge, r.cota_icms_media, r.receita_2026_total, r.cota_icms_2026
      ]);
    }
    const baseList = [];
    const seenB = new Set();
    for (const c of ordemBase) {
      if (baseMap.has(c)) {
        baseList.push(baseMap.get(c));
        seenB.add(c);
      }
    }
    for (const [c, val] of baseMap.entries()) {
      if (!seenB.has(c)) baseList.push(val);
    }

    const ordemPerfis = Array.isArray(params.perfis_ordem) ? params.perfis_ordem : [];
    const perfisMap = new Map();
    for (const r of dadosPorTabela.perfis_municipais) {
      const item = {
        codigo: r.codigo_ibge,
        nome: r.nome,
        chave: r.chave,
        receitas: r.receitas_json || [],
        pop: [r.pop_2024, r.pop_2025],
        uf: r.uf,
        pop2026: r.pop_2026
      };
      if (r.brasao_b64 != null) item.brasao = r.brasao_b64;
      if (r.parcial_json != null) item.parcial = r.parcial_json;
      if (r.anterior_json != null) item.anterior = r.anterior_json;
      if (r.nota_historica != null) item.notaHistorica = r.nota_historica;
      if (r.fonte_parcial != null) item.fonteParcial = r.fonte_parcial;
      perfisMap.set(r.codigo_ibge, item);
    }
    const perfisList = [];
    for (const c of ordemPerfis) {
      if (perfisMap.has(c)) perfisList.push(perfisMap.get(c));
    }

    const pesosM = {};
    const pesosE = {};
    let pesoDF = 0.0;
    for (const r of dadosPorTabela.pesos_unificados) {
      if (r.esfera === "M") pesosM[r.chave] = r.peso;
      else if (r.esfera === "E") pesosE[r.chave] = r.peso;
      else if (r.esfera === "DF_M") pesoDF = r.peso;
    }

    const ipm = {};
    for (const r of dadosPorTabela.ipm_ibs_2027) {
      ipm[String(r.codigo_ibge)] = r.ipm;
    }

    const nac = { ...(params.nacional2026_meta || {}) };
    const porEnte = {};
    for (const r of dadosPorTabela.nacional_2026_entes) {
      porEnte[String(r.codigo_ibge)] = r.bruto_json;
    }
    nac.porEnte = porEnte;

    const fpConf = {};
    for (const r of dadosPorTabela.fp_conferidos) {
      fpConf[String(r.codigo_ibge)] = r.dados_json;
    }

    const audMeta = {};
    for (const r of dadosPorTabela.auditoria_meta) {
      audMeta[r.chave] = r.valor_json;
    }
    motivosCache = audMeta.motivos || {};
    const audItajai = (dadosPorTabela.auditoria_municipios[0] && dadosPorTabela.auditoria_municipios[0].payload_json) || {};
    const audLight = {
      resumo: audMeta.resumo || {},
      motivos: motivosCache,
      estimativas: audItajai.estimativas != null ? { "4208203": audItajai.estimativas } : {},
      matrizes: audItajai.matrizes != null ? { "4208203": audItajai.matrizes } : {},
      repassesFecam: audItajai.repassesFecam != null ? { "4208203": audItajai.repassesFecam } : {},
      siope: audItajai.siope != null ? { "4208203": audItajai.siope } : {},
      fontesLocais: audItajai.fontesLocais != null ? { "4208203": audItajai.fontesLocais } : {},
      registros: { "4208203": audItajai.registros || [] }
    };

    return {
      base: baseList,
      "memoria-historica": params["memoria-historica"] || {},
      perfisMunicipais: perfisList,
      dadosCeara: params.dadosCeara || {},
      dadosBahia: params.dadosBahia || {},
      pesosUnificados: { municipal: pesosM, estadual: pesosE, pesoDFMunicipal: pesoDF },
      ipmIBS2027: ipm,
      nacional2026: nac,
      dadosDiagnostico: params.dadosDiagnostico || {},
      ipcaPadrao: params.ipcaPadrao || {},
      empenhosAgostoItajai: params.empenhosAgostoItajai || {},
      rgfItajai: params.rgfItajai || {},
      fpConferidos: fpConf,
      auditoriaReceitas: audLight
    };
  }

  function exibirBotaoTentarNovamente(mensagemErro) {
    setStatus(mensagemErro, null, true);
    setBadge("Erro Supabase");

    if (!overlay) return;
    overlay.classList.remove("pronto");
    overlay.style.display = "flex";

    let btnRetry = document.getElementById("ibsBootRetryBtn");
    if (!btnRetry) {
      btnRetry = document.createElement("button");
      btnRetry.id = "ibsBootRetryBtn";
      btnRetry.type = "button";
      btnRetry.textContent = "Tentar novamente";
      btnRetry.style.cssText = [
        "margin-top:8px",
        "padding:8px 16px",
        "border:0",
        "border-radius:999px",
        "background:#007F73",
        "color:#fff",
        "font-weight:600",
        "font-size:var(--hf-fs-controle)",
        "cursor:pointer"
      ].join(";");
      btnRetry.addEventListener("click", () => {
        btnRetry.disabled = true;
        btnRetry.textContent = "Tentando...";
        inicializar().finally(() => {
          if (btnRetry.isConnected) {
            btnRetry.disabled = false;
            btnRetry.textContent = "Tentar novamente";
          }
        });
      });
      overlay.appendChild(btnRetry);
    } else {
      btnRetry.style.display = "inline-block";
    }
  }

  function removerBotaoTentarNovamente() {
    const btnRetry = document.getElementById("ibsBootRetryBtn");
    if (btnRetry) btnRetry.remove();
  }

  // A DCA I-C de Navegantes reuniu IPTU, ISS e ITBI. O perfil de projeção
  // tinha um acerto arredondado. Usar o ISS líquido da MSC e do RREO 03
  // na série de trabalho, sem reescrever o perfil de origem ou sua auditoria.
  function perfisParaProjecao(perfis) {
    if (!Array.isArray(perfis)) return perfis;
    const i = perfis.findIndex(p => Number(p?.codigo) === 4211306);
    const perfil = perfis[i];
    if (!Array.isArray(perfil?.receitas)) return perfis;
    const linha = perfil.receitas.find(r => Number(r?.[0]) === 2022);
    if (!linha || Number(linha[1]) !== 57850000) return perfis;
    const receitas = perfil.receitas.map(r => r === linha ? [r[0], 57850862.48, ...r.slice(2)] : r);
    const copia = perfis.slice();
    copia[i] = { ...perfil, receitas,
      notaHistorica: "Em Navegantes, o ISS líquido de 2022 é de R$ 57.850.862,48, conforme a MSC e o Anexo 3 do RREO." };
    return copia;
  }

  function carregarDadosDoPainel(boot) {
    for (const [id, val] of Object.entries(boot)) {
      const tag = document.getElementById(id);
      if (tag) tag.textContent = JSON.stringify(id === "perfisMunicipais" ? perfisParaProjecao(val) : val);
    }
  }

  async function iniciarDadosEAbas() {
    exigirAcesso();
    const geracao = geracaoSessao;
    const t0 = performance.now();
    removerBotaoTentarNovamente();
    if (bootTitle) bootTitle.textContent = "Carregando Observatório IBS...";
    if (overlay && !window.__PAINEL_IBS_PRONTO__) {
      overlay.classList.remove("pronto");
      overlay.style.display = "flex";
    }
    if (macToolbar) macToolbar.hidden = true;

    const pesosPromise = carregarPesosConsumoOpcional();
    const boot = await montarBootstrapSupabase();
    exigirAcesso(geracao);

    setStatus("Hidratando motor de cálculo...", 78, false);
    carregarDadosDoPainel(boot);

    if (!jaInicializado) {
      setStatus("Inicializando gráficos SVG e tabelas...", 90, false);
      await pesosPromise;
      exigirAcesso(geracao);
      await carregarScriptsOrdenados([
        `js/engine.js?v=${SCRIPT_VERSION}`,
        `js/app.js?v=${SCRIPT_VERSION}`,
        `js/hf-modern.js?v=${SCRIPT_VERSION}`
      ]);
      instalarAliasModulosConsolidados();
      exigirAcesso(geracao);
      jaInicializado = true;
    }

    const ms = Math.round(performance.now() - t0);
    setBadge(`Supabase (autenticado) · ${ms} ms`);
    setStatus("Painel pronto!", 100, false);

    if (overlay) {
      overlay.classList.add("pronto");
      setTimeout(() => {
        if (overlay.classList.contains("pronto")) {
          overlay.style.display = "none";
        }
      }, 350);
    }

    window.__PAINEL_IBS_PRONTO__ = true;
    window.dispatchEvent(new CustomEvent("painel-ibs-pronto", { detail: { ms } }));
  }

  async function detectarServidorLocal() {
    if (!["http:", "https:"].includes(location.protocol) ||
        !["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) return null;
    try {
      const resp = await fetchComTimeout("/api/health", { method: "GET" }, 1800);
      if (!resp.ok) return null;
      const data = await resp.json().catch(() => null);
      if (data && data.status === "ok" && data.banco) {
        return data;
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  async function iniciarModoLocal(healthInfo) {
    const t0 = performance.now();
    modoLocalAtivo = true;
    window.dispatchEvent(new CustomEvent("hf:servidor-local"));
    if (macToolbar) macToolbar.hidden = false;
    if (bootTitle) bootTitle.textContent = "Carregando Painel IBS (SQLite local)...";
    removerBotaoTentarNovamente();
    setStatus("Conectado ao SQLite local no Mac. Carregando base nacional...", 25, false);

    const pesosPromise = carregarPesosConsumoOpcional();
    const resp = await fetchComTimeout("/api/v1/bootstrap", { method: "GET" }, 30000);
    if (!resp.ok) {
      throw criarErroEstruturado(`Falha ao carregar /api/v1/bootstrap do servidor local (HTTP ${resp.status}).`, {
        code: "LOCAL_BOOTSTRAP_ERR",
        status: resp.status
      });
    }
    const boot = await resp.json();

    setStatus("Hidratando motor de cálculo (SQLite local)...", 78, false);
    carregarDadosDoPainel(boot);

    window.PainelAutoAPI = {
      async consultarBiConsumo(params = {}) {
        const q = params.uf ? `?uf=${encodeURIComponent(params.uf)}` : "";
        const r = await origFetch(`/api/v1/bi-consumo${q}`);
        return r.json();
      },
      async consultarSiconfiFiscal(params = {}) {
        const dados = await buscarSiconfiFiscal(params);
        return { dados };
      },
      async consultarPibMunicipal(params = {}) {
        const cod = params.codigo_ibge ?? params.cod_ibge ?? params.codIbge;
        if (cod) return { dados: await buscarPibMunicipal(cod) };
        return { dados: await buscarPibRanking(params) };
      },
      async consultarPoderConsumoPibCaged(params = {}) {
        const cod = params.codigo_ibge ?? params.cod_ibge ?? params.codIbge;
        return { dados: await buscarPoderConsumoPibCaged(cod) };
      },
      async renderizarWidgetsCustomizados() {}
    };

    if (!jaInicializado) {
      setStatus("Inicializando gráficos SVG, pirâmide etária e tabelas...", 90, false);
      await pesosPromise;
      await carregarScriptsOrdenados([
        `js/engine.js?v=${SCRIPT_VERSION}`,
        `js/app.js?v=${SCRIPT_VERSION}`,
        `js/hf-modern.js?v=${SCRIPT_VERSION}`
      ]);
      instalarAliasModulosConsolidados();
      carregarScript(`js/autotest.js?v=${SCRIPT_VERSION}`).catch(() => {});
      jaInicializado = true;
    }

    const ms = Math.round(performance.now() - t0);
    const tamMb = healthInfo && healthInfo.tamanho_banco_mb ? ` · ${healthInfo.tamanho_banco_mb} MB` : "";
    setBadge(`SQLite Local (Mac)${tamMb} · ${ms} ms`);
    setStatus("Painel pronto (servidor local)!", 100, false);

    if (overlay) {
      overlay.classList.add("pronto");
      setTimeout(() => {
        if (overlay.classList.contains("pronto")) {
          overlay.style.display = "none";
        }
      }, 350);
    }

    window.__PAINEL_IBS_PRONTO__ = true;
    window.dispatchEvent(new CustomEvent("painel-ibs-pronto", { detail: { ms, modo: "local" } }));
  }

  async function inicializar() {
    try {
      if (macToolbar) macToolbar.hidden = true;
      if (bootTitle) bootTitle.textContent = "Carregando Observatório IBS...";
      setStatus("Inicializando plataforma...", 8, false);
      localDetectionPromise = detectarServidorLocal();
      const localHealth = await localDetectionPromise;
      localDetectionDone = true;
      if (localHealth) {
        await iniciarModoLocal(localHealth);
        return;
      }

      modoLocalAtivo = false;
      // A página pública não usa a base nacional. O fluxo de entrada chama
      // iniciarPainel após autenticar, mesmo quando já existe sessão salva.
      if (document.body?.classList.contains("is-landing-mode")) {
        if (overlay) overlay.style.display = "none";
        if (location.hash && carregarSessaoSalva()?.user?.id) {
          try {
            await validarVinculo({ manterSessao: !!localStorage.getItem(STORAGE_KEY) });
            window.dispatchEvent(new CustomEvent("hf:acesso-validado"));
          } catch (_) { await encerrarSessao(false); }
        }
        return;
      }
      const sessaoSalva = carregarSessaoSalva();
      if (!sessaoSalva) {
        mostrarTelaLogin();
        return;
      }

      authSession = sessaoSalva;
      if (sessaoPertoDeExpirar(sessaoSalva)) {
        setStatus("Renovando sessão no Supabase...", 12, false);
        await renovarTokenSeNecessario(true);
      }

      await validarVinculo();
      await window.SupabaseIBS.iniciarPainel();
    } catch (err) {
      const mensagem = (err && err.message) || "Erro inesperado ao carregar o painel.";
      if (!modoLocalAtivo && err && (err.code === "AUTH_REFRESH_FAILED" || err.code === "AUTH_FORBIDDEN")) {
        mostrarTelaLogin(mensagem);
        return;
      }
      const origem = modoLocalAtivo ? "servidor local (Mac)" : "Supabase";
      exibirBotaoTentarNovamente(`Erro ao carregar dados do ${origem}: ${mensagem}`);
      console.error("Falha na inicialização do painel:", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", inicializar);
  } else {
    inicializar();
  }
})();
