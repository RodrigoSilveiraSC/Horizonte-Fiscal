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
    fonte: "SEF/SC · IPM-ICMS 2026 vs. 2027 (295 municípios)",
    totalMunicipios: 295,
    porNome: {"ITAJAI":{"ipm2026":8.2216795,"ipm2027":8.1866922},"JOINVILLE":{"ipm2026":7.9045439,"ipm2027":7.9171386},"BLUMENAU":{"ipm2026":3.5713387,"ipm2027":3.5841127},"JARAGUA DO SUL":{"ipm2026":2.8078407,"ipm2027":2.7787652},"CHAPECO":{"ipm2026":2.4514509,"ipm2027":2.5033351},"FLORIANOPOLIS":{"ipm2026":2.3355858,"ipm2027":2.4017223},"SAO JOSE":{"ipm2026":1.9933681,"ipm2027":2.0066554},"BRUSQUE":{"ipm2026":1.7551339,"ipm2027":1.7516786},"CRICIUMA":{"ipm2026":1.6707858,"ipm2027":1.6706264},"PALHOCA":{"ipm2026":1.420892,"ipm2027":1.4353472},"NAVEGANTES":{"ipm2026":1.3549535,"ipm2027":1.4240524},"ARAQUARI":{"ipm2026":1.4543389,"ipm2027":1.4213696},"LAGES":{"ipm2026":1.3110344,"ipm2027":1.2892071},"SAO FRANCISCO DO SUL":{"ipm2026":1.1812359,"ipm2027":1.1115688},"CONCORDIA":{"ipm2026":1.0949596,"ipm2027":1.0831785},"BALNEARIO CAMBORIU":{"ipm2026":1.0214396,"ipm2027":1.0488577},"GASPAR":{"ipm2026":1.0409193,"ipm2027":1.0384849},"VIDEIRA":{"ipm2026":0.8984964,"ipm2027":0.9497173},"CACADOR":{"ipm2026":0.9566158,"ipm2027":0.9431395},"GUARAMIRIM":{"ipm2026":0.8846052,"ipm2027":0.9088352},"SAO BENTO DO SUL":{"ipm2026":0.8823209,"ipm2027":0.9035103},"CAMPOS NOVOS":{"ipm2026":0.9348319,"ipm2027":0.8943346},"INDAIAL":{"ipm2026":0.8557665,"ipm2027":0.8534104},"TIJUCAS":{"ipm2026":0.7455433,"ipm2027":0.7535093},"BIGUACU":{"ipm2026":0.7444233,"ipm2027":0.7518595},"POMERODE":{"ipm2026":0.7167867,"ipm2027":0.7016027},"ICARA":{"ipm2026":0.7184211,"ipm2027":0.7006726},"TUBARAO":{"ipm2026":0.662618,"ipm2027":0.6951535},"RIO DO SUL":{"ipm2026":0.6514203,"ipm2027":0.6548076},"MAFRA":{"ipm2026":0.6142446,"ipm2027":0.5750476},"TIMBO":{"ipm2026":0.5737115,"ipm2027":0.5693494},"CAMBORIU":{"ipm2026":0.5471412,"ipm2027":0.5689126},"XANXERE":{"ipm2026":0.5796131,"ipm2027":0.5524794},"ITAPEMA":{"ipm2026":0.5360711,"ipm2027":0.5517299},"TRES BARRAS":{"ipm2026":0.5370094,"ipm2027":0.5184164},"IMBITUBA":{"ipm2026":0.5330691,"ipm2027":0.5162426},"CANOINHAS":{"ipm2026":0.5209555,"ipm2027":0.5114099},"GARUVA":{"ipm2026":0.3603671,"ipm2027":0.4947446},"BRACO DO NORTE":{"ipm2026":0.4783198,"ipm2027":0.4933861},"MARAVILHA":{"ipm2026":0.4680188,"ipm2027":0.4824094},"XAXIM":{"ipm2026":0.4800885,"ipm2027":0.4797237},"SAO LOURENCO DO OESTE":{"ipm2026":0.4963833,"ipm2027":0.4699243},"ITAPOA":{"ipm2026":0.4849571,"ipm2027":0.4669832},"CURITIBANOS":{"ipm2026":0.4461151,"ipm2027":0.4602554},"ARARANGUA":{"ipm2026":0.4402048,"ipm2027":0.4339814},"RIO NEGRINHO":{"ipm2026":0.4191158,"ipm2027":0.4296164},"JOACABA":{"ipm2026":0.4060441,"ipm2027":0.4267758},"FRAIBURGO":{"ipm2026":0.4179816,"ipm2027":0.4206776},"SAO MIGUEL DO OESTE":{"ipm2026":0.379586,"ipm2027":0.4140668},"BARRA VELHA":{"ipm2026":0.4018914,"ipm2027":0.4031064},"PINHALZINHO":{"ipm2026":0.39663,"ipm2027":0.39106},"CAPINZAL":{"ipm2026":0.3816564,"ipm2027":0.3896482},"SEARA":{"ipm2026":0.3721116,"ipm2027":0.3873682},"ITAPIRANGA":{"ipm2026":0.3815863,"ipm2027":0.3778086},"ITAIOPOLIS":{"ipm2026":0.3551185,"ipm2027":0.3605489},"GUABIRUBA":{"ipm2026":0.3392514,"ipm2027":0.3465581},"FORQUILHINHA":{"ipm2026":0.345748,"ipm2027":0.3437049},"BALNEARIO PICARRAS":{"ipm2026":0.3283283,"ipm2027":0.3274551},"PIRATUBA":{"ipm2026":0.3605494,"ipm2027":0.3222978},"ABELARDO LUZ":{"ipm2026":0.3298677,"ipm2027":0.3198523},"SAO JOAQUIM":{"ipm2026":0.3074285,"ipm2027":0.3150452},"COCAL DO SUL":{"ipm2026":0.3177855,"ipm2027":0.2974477},"ORLEANS":{"ipm2026":0.2997347,"ipm2027":0.2959621},"ANTONIO CARLOS":{"ipm2026":0.2727312,"ipm2027":0.2939761},"PORTO BELO":{"ipm2026":0.2826331,"ipm2027":0.2916861},"SAO LUDGERO":{"ipm2026":0.2896483,"ipm2027":0.2911631},"URUSSANGA":{"ipm2026":0.3031839,"ipm2027":0.2910259},"FAXINAL DOS GUEDES":{"ipm2026":0.3137592,"ipm2027":0.2901973},"AGUA DOCE":{"ipm2026":0.2828114,"ipm2027":0.2853352},"CAPIVARI DE BAIXO":{"ipm2026":0.2867896,"ipm2027":0.2843184},"NOVA VENEZA":{"ipm2026":0.2938103,"ipm2027":0.2825594},"PENHA":{"ipm2026":0.2641896,"ipm2027":0.2811401},"PALMITOS":{"ipm2026":0.284843,"ipm2027":0.2743792},"SAO CARLOS":{"ipm2026":0.2873715,"ipm2027":0.2725358},"PRESIDENTE GETULIO":{"ipm2026":0.2595152,"ipm2027":0.2695954},"OTACILIO COSTA":{"ipm2026":0.2831014,"ipm2027":0.2681968},"ILHOTA":{"ipm2026":0.2422683,"ipm2027":0.2617959},"GOVERNADOR CELSO RAMOS":{"ipm2026":0.2331074,"ipm2027":0.2583826},"ITUPORANGA":{"ipm2026":0.285668,"ipm2027":0.2566939},"TAIO":{"ipm2026":0.2530513,"ipm2027":0.2555867},"SAO JOAO BATISTA":{"ipm2026":0.2559009,"ipm2027":0.2547744},"MORRO DA FUMACA":{"ipm2026":0.2606616,"ipm2027":0.2541088},"TANGARA":{"ipm2026":0.2558925,"ipm2027":0.248017},"PORTO UNIAO":{"ipm2026":0.245398,"ipm2027":0.2442034},"TREZE TILIAS":{"ipm2026":0.2394381,"ipm2027":0.2432794},"PAPANDUVA":{"ipm2026":0.244823,"ipm2027":0.2427161},"GUATAMBU":{"ipm2026":0.2192499,"ipm2027":0.2417269},"MONDAI":{"ipm2026":0.2388032,"ipm2027":0.2403272},"IPUMIRIM":{"ipm2026":0.2441274,"ipm2027":0.2399604},"MASSARANDUBA":{"ipm2026":0.2448149,"ipm2027":0.2392741},"ITA":{"ipm2026":0.2505495,"ipm2027":0.2383611},"SOMBRIO":{"ipm2026":0.2315152,"ipm2027":0.2368827},"SCHROEDER":{"ipm2026":0.2361898,"ipm2027":0.2347777},"VARGEM BONITA":{"ipm2026":0.2447476,"ipm2027":0.2307012},"SAUDADES":{"ipm2026":0.2397222,"ipm2027":0.2274201},"CORUPA":{"ipm2026":0.2216675,"ipm2027":0.2258356},"SANTO AMARO DA IMPERATRIZ":{"ipm2026":0.2182898,"ipm2027":0.223374},"GUARACIABA":{"ipm2026":0.2303261,"ipm2027":0.2233273},"IPORA DO OESTE":{"ipm2026":0.2267337,"ipm2027":0.2227927},"CAMPO ALEGRE":{"ipm2026":0.2214449,"ipm2027":0.2217158},"HERVAL D OESTE":{"ipm2026":0.2162667,"ipm2027":0.220855},"CUNHA PORA":{"ipm2026":0.2269113,"ipm2027":0.2189624},"LUIZ ALVES":{"ipm2026":0.2231565,"ipm2027":0.218236},"SAO JOAO DO OESTE":{"ipm2026":0.2101326,"ipm2027":0.2147922},"QUILOMBO":{"ipm2026":0.2137744,"ipm2027":0.2130063},"RIO DAS ANTAS":{"ipm2026":0.2105806,"ipm2027":0.2108049},"SANTA CECILIA":{"ipm2026":0.2001462,"ipm2027":0.2098256},"POUSO REDONDO":{"ipm2026":0.2115221,"ipm2027":0.209194},"CORONEL FREITAS":{"ipm2026":0.2143902,"ipm2027":0.208778},"BOMBINHAS":{"ipm2026":0.1980311,"ipm2027":0.208012},"SIDEROPOLIS":{"ipm2026":0.2130539,"ipm2027":0.2005943},"SANGAO":{"ipm2026":0.202831,"ipm2027":0.2002683},"TURVO":{"ipm2026":0.2158329,"ipm2027":0.2001573},"GAROPABA":{"ipm2026":0.1903847,"ipm2027":0.198243},"APIUNA":{"ipm2026":0.206135,"ipm2027":0.1910532},"LAURO MULLER":{"ipm2026":0.1940564,"ipm2027":0.1900925},"SAO JOSE DO CEDRO":{"ipm2026":0.1847201,"ipm2027":0.1872115},"JAGUARUNA":{"ipm2026":0.1846447,"ipm2027":0.1871827},"IPUACU":{"ipm2026":0.1948943,"ipm2027":0.1839778},"XAVANTINA":{"ipm2026":0.1853049,"ipm2027":0.1832075},"CORREIA PINTO":{"ipm2026":0.1833769,"ipm2027":0.1822476},"ARABUTA":{"ipm2026":0.1869058,"ipm2027":0.1806485},"IBIRAMA":{"ipm2026":0.1824265,"ipm2027":0.1794944},"CATANDUVAS":{"ipm2026":0.1870525,"ipm2027":0.1791953},"IRINEOPOLIS":{"ipm2026":0.1794845,"ipm2027":0.1790209},"OURO":{"ipm2026":0.1780532,"ipm2027":0.1780451},"CORDILHEIRA ALTA":{"ipm2026":0.1817465,"ipm2027":0.1769891},"AGROLANDIA":{"ipm2026":0.1665851,"ipm2027":0.172705},"LEBON REGIS":{"ipm2026":0.1617836,"ipm2027":0.1699362},"RIO DOS CEDROS":{"ipm2026":0.1675253,"ipm2027":0.168066},"LAGUNA":{"ipm2026":0.1708057,"ipm2027":0.1672717},"CAMPO ERE":{"ipm2026":0.1691395,"ipm2027":0.1656061},"DIONISIO CERQUEIRA":{"ipm2026":0.1622136,"ipm2027":0.1653151},"DESCANSO":{"ipm2026":0.1710596,"ipm2027":0.1642898},"LINDOIA DO SUL":{"ipm2026":0.1615387,"ipm2027":0.1592922},"BOTUVERA":{"ipm2026":0.1562769,"ipm2027":0.1579207},"LONTRAS":{"ipm2026":0.1529945,"ipm2027":0.1577778},"SAO DOMINGOS":{"ipm2026":0.1733638,"ipm2027":0.1573515},"CAIBI":{"ipm2026":0.1549518,"ipm2027":0.1561157},"IRANI":{"ipm2026":0.1635872,"ipm2027":0.1559778},"IOMERE":{"ipm2026":0.1595515,"ipm2027":0.1531825},"SALETE":{"ipm2026":0.154281,"ipm2027":0.152739},"TUNAPOLIS":{"ipm2026":0.1528223,"ipm2027":0.1520458},"GRAO PARA":{"ipm2026":0.144059,"ipm2027":0.1513822},"NOVA TRENTO":{"ipm2026":0.1519847,"ipm2027":0.1497765},"JABORA":{"ipm2026":0.1520156,"ipm2027":0.1495098},"JACINTO MACHADO":{"ipm2026":0.151116,"ipm2027":0.1464988},"RIO DO OESTE":{"ipm2026":0.1450623,"ipm2027":0.1461993},"VIDAL RAMOS":{"ipm2026":0.1555083,"ipm2027":0.1460105},"ARMAZEM":{"ipm2026":0.1407598,"ipm2027":0.1452965},"MAJOR VIEIRA":{"ipm2026":0.147552,"ipm2027":0.1447581},"PINHEIRO PRETO":{"ipm2026":0.1396259,"ipm2027":0.1436071},"BENEDITO NOVO":{"ipm2026":0.1463189,"ipm2027":0.1422026},"PALMA SOLA":{"ipm2026":0.1421616,"ipm2027":0.1421508},"LUZERNA":{"ipm2026":0.1373034,"ipm2027":0.1408352},"NOVA ERECHIM":{"ipm2026":0.1451837,"ipm2027":0.1396467},"RODEIO":{"ipm2026":0.1379712,"ipm2027":0.1387708},"PONTE SERRADA":{"ipm2026":0.1364406,"ipm2027":0.1374385},"SALTO VELOSO":{"ipm2026":0.1388405,"ipm2027":0.1355896},"CANELINHA":{"ipm2026":0.1321469,"ipm2027":0.1351568},"VARGEAO":{"ipm2026":0.1344448,"ipm2027":0.1346116},"NOVA ITABERABA":{"ipm2026":0.1409885,"ipm2027":0.1335922},"MELEIRO":{"ipm2026":0.1354463,"ipm2027":0.1335206},"SAO JOAO DO ITAPERIU":{"ipm2026":0.1233551,"ipm2027":0.1302206},"IRACEMINHA":{"ipm2026":0.1303451,"ipm2027":0.1278973},"BOM JARDIM DA SERRA":{"ipm2026":0.1233548,"ipm2027":0.1276398},"PASSOS MAIA":{"ipm2026":0.1341811,"ipm2027":0.1264676},"URUBICI":{"ipm2026":0.1243535,"ipm2027":0.126094},"RIO FORTUNA":{"ipm2026":0.1238109,"ipm2027":0.1259581},"AURORA":{"ipm2026":0.1302889,"ipm2027":0.1254281},"PAULO LOPES":{"ipm2026":0.1179441,"ipm2027":0.1249366},"BELA VISTA DO TOLDO":{"ipm2026":0.1261235,"ipm2027":0.1245667},"ALFREDO WAGNER":{"ipm2026":0.1241084,"ipm2027":0.1232202},"PEDRAS GRANDES":{"ipm2026":0.1194123,"ipm2027":0.1230348},"SANTA TEREZINHA":{"ipm2026":0.1191636,"ipm2027":0.1229343},"CAMPO BELO DO SUL":{"ipm2026":0.1413973,"ipm2027":0.1209311},"IBICARE":{"ipm2026":0.1152424,"ipm2027":0.1201811},"TROMBUDO CENTRAL":{"ipm2026":0.123188,"ipm2027":0.1197162},"ERVAL VELHO":{"ipm2026":0.120259,"ipm2027":0.1188703},"RIO DO CAMPO":{"ipm2026":0.1182053,"ipm2027":0.1188077},"LAURENTINO":{"ipm2026":0.1209271,"ipm2027":0.1181539},"SAO JOAO DO SUL":{"ipm2026":0.1204874,"ipm2027":0.1168711},"BOM RETIRO":{"ipm2026":0.1168549,"ipm2027":0.1157464},"CAXAMBU DO SUL":{"ipm2026":0.1166962,"ipm2027":0.1155924},"AGUAS DE CHAPECO":{"ipm2026":0.1211635,"ipm2027":0.1151231},"ANCHIETA":{"ipm2026":0.11681,"ipm2027":0.1150833},"SAO JOSE DO CERRITO":{"ipm2026":0.1149106,"ipm2027":0.1150636},"ARVOREDO":{"ipm2026":0.1208945,"ipm2027":0.1147198},"PASSO DE TORRES":{"ipm2026":0.1072802,"ipm2027":0.1145538},"MARACAJA":{"ipm2026":0.1134713,"ipm2027":0.1140153},"GUARUJA DO SUL":{"ipm2026":0.1131838,"ipm2027":0.1132899},"GRAVATAL":{"ipm2026":0.1086385,"ipm2027":0.1126908},"MODELO":{"ipm2026":0.1158212,"ipm2027":0.1126056},"AGUAS FRIAS":{"ipm2026":0.1188254,"ipm2027":0.1125455},"IMBUIA":{"ipm2026":0.1161418,"ipm2027":0.1119509},"BRACO DO TROMBUDO":{"ipm2026":0.1163091,"ipm2027":0.1114538},"LACERDOPOLIS":{"ipm2026":0.1104244,"ipm2027":0.1104656},"ABDON BATISTA":{"ipm2026":0.1172269,"ipm2027":0.1102191},"RIQUEZA":{"ipm2026":0.1095564,"ipm2027":0.1100847},"TREZE DE MAIO":{"ipm2026":0.1101678,"ipm2027":0.1091563},"TREVISO":{"ipm2026":0.1052978,"ipm2027":0.1083848},"PETROLANDIA":{"ipm2026":0.1075596,"ipm2027":0.1078835},"MAREMA":{"ipm2026":0.1126211,"ipm2027":0.1078265},"CUNHATAI":{"ipm2026":0.1088949,"ipm2027":0.107582},"MONTE CARLO":{"ipm2026":0.107597,"ipm2027":0.1075267},"MONTE CASTELO":{"ipm2026":0.101514,"ipm2027":0.1058224},"ASCURRA":{"ipm2026":0.1044713,"ipm2027":0.1052702},"VARGEM":{"ipm2026":0.1081419,"ipm2027":0.1051781},"TIMBO GRANDE":{"ipm2026":0.1106701,"ipm2027":0.104593},"BALNEARIO RINCAO":{"ipm2026":0.1002808,"ipm2027":0.1038913},"CAPAO ALTO":{"ipm2026":0.1067412,"ipm2027":0.103857},"ARROIO TRINTA":{"ipm2026":0.1022199,"ipm2027":0.102872},"UNIAO DO OESTE":{"ipm2026":0.102321,"ipm2027":0.1026641},"ERMO":{"ipm2026":0.1255554,"ipm2027":0.1022005},"SANTA ROSA DO SUL":{"ipm2026":0.0994614,"ipm2027":0.1018255},"TIMBE DO SUL":{"ipm2026":0.1002742,"ipm2027":0.1016967},"AGRONOMICA":{"ipm2026":0.101302,"ipm2027":0.1010155},"PERITIBA":{"ipm2026":0.0975563,"ipm2027":0.0998247},"SAO CRISTOVAO DO SUL":{"ipm2026":0.1008636,"ipm2027":0.099731},"MORRO GRANDE":{"ipm2026":0.0976302,"ipm2027":0.0991342},"BALNEARIO GAIVOTA":{"ipm2026":0.0941239,"ipm2027":0.0982389},"PARAISO":{"ipm2026":0.0955239,"ipm2027":0.0968834},"ZORTEA":{"ipm2026":0.0970476,"ipm2027":0.0962658},"GALVAO":{"ipm2026":0.0955246,"ipm2027":0.0958523},"SALTINHO":{"ipm2026":0.0963774,"ipm2027":0.0948343},"SUL BRASIL":{"ipm2026":0.0945424,"ipm2027":0.0947315},"IBIAM":{"ipm2026":0.0963826,"ipm2027":0.0947213},"OURO VERDE":{"ipm2026":0.0989026,"ipm2027":0.0941771},"PRAIA GRANDE":{"ipm2026":0.0966919,"ipm2027":0.0941115},"ANITA GARIBALDI":{"ipm2026":0.0897429,"ipm2027":0.094098},"BANDEIRANTE":{"ipm2026":0.0937414,"ipm2027":0.0936275},"IPIRA":{"ipm2026":0.0936685,"ipm2027":0.093625},"SERRA ALTA":{"ipm2026":0.0938826,"ipm2027":0.0929803},"PRINCESA":{"ipm2026":0.0903791,"ipm2027":0.0927649},"PONTE ALTA":{"ipm2026":0.0921794,"ipm2027":0.0919949},"AGUAS MORNAS":{"ipm2026":0.0921954,"ipm2027":0.0919416},"WITMARSUM":{"ipm2026":0.0898663,"ipm2027":0.091639},"LAJEADO GRANDE":{"ipm2026":0.0900107,"ipm2027":0.091461},"BRUNOPOLIS":{"ipm2026":0.0906426,"ipm2027":0.0912663},"ROMELANDIA":{"ipm2026":0.0909892,"ipm2027":0.0911176},"PRESIDENTE CASTELLO BRANCO":{"ipm2026":0.0918883,"ipm2027":0.0908964},"PALMEIRA":{"ipm2026":0.0918228,"ipm2027":0.090603},"BALNEARIO BARRA DO SUL":{"ipm2026":0.0875088,"ipm2027":0.0898126},"IMARUI":{"ipm2026":0.0887312,"ipm2027":0.0897957},"BOM JESUS":{"ipm2026":0.0884902,"ipm2027":0.0880507},"FORMOSA DO SUL":{"ipm2026":0.0885202,"ipm2027":0.0878645},"VITOR MEIRELES":{"ipm2026":0.0866971,"ipm2027":0.0878601},"CALMON":{"ipm2026":0.088991,"ipm2027":0.0878453},"SAO MARTINHO":{"ipm2026":0.0862568,"ipm2027":0.0872479},"BALNEARIO ARROIO DO SILVA":{"ipm2026":0.0842634,"ipm2027":0.0872438},"JOSE BOITEUX":{"ipm2026":0.0842873,"ipm2027":0.0867228},"SANTA HELENA":{"ipm2026":0.0869349,"ipm2027":0.0860916},"JARDINOPOLIS":{"ipm2026":0.0867237,"ipm2027":0.0857672},"ALTO BELA VISTA":{"ipm2026":0.0854392,"ipm2027":0.0852127},"PLANALTO ALEGRE":{"ipm2026":0.0860581,"ipm2027":0.0852023},"NOVO HORIZONTE":{"ipm2026":0.0852582,"ipm2027":0.084461},"DONA EMMA":{"ipm2026":0.082858,"ipm2027":0.0841769},"DOUTOR PEDRINHO":{"ipm2026":0.0840319,"ipm2027":0.0840692},"SAO BERNARDINO":{"ipm2026":0.0823808,"ipm2027":0.0840348},"MACIEIRA":{"ipm2026":0.0833296,"ipm2027":0.0836701},"CORONEL MARTINS":{"ipm2026":0.0829851,"ipm2027":0.0831058},"BOM JESUS DO OESTE":{"ipm2026":0.0855169,"ipm2027":0.082978},"SAO PEDRO DE ALCANTARA":{"ipm2026":0.0810621,"ipm2027":0.0823461},"PESCARIA BRAVA":{"ipm2026":0.0783269,"ipm2027":0.0819517},"ENTRE RIOS":{"ipm2026":0.0839983,"ipm2027":0.0813751},"FLOR DO SERTAO":{"ipm2026":0.0792527,"ipm2027":0.0808195},"MIRIM DOCE":{"ipm2026":0.0816038,"ipm2027":0.080505},"FREI ROGERIO":{"ipm2026":0.0807637,"ipm2027":0.0803204},"BOCAINA DO SUL":{"ipm2026":0.0743999,"ipm2027":0.0801131},"BELMONTE":{"ipm2026":0.0791359,"ipm2027":0.0800964},"PAIAL":{"ipm2026":0.0813935,"ipm2027":0.080016},"JUPIA":{"ipm2026":0.0821382,"ipm2027":0.0798146},"ANITAPOLIS":{"ipm2026":0.079833,"ipm2027":0.0795373},"PONTE ALTA DO NORTE":{"ipm2026":0.0745982,"ipm2027":0.0794707},"CHAPADAO DO LAGEADO":{"ipm2026":0.0785539,"ipm2027":0.0785456},"IRATI":{"ipm2026":0.075446,"ipm2027":0.0783935},"ANGELINA":{"ipm2026":0.079888,"ipm2027":0.078157},"RANCHO QUEIMADO":{"ipm2026":0.0765461,"ipm2027":0.0775594},"LEOBERTO LEAL":{"ipm2026":0.0766793,"ipm2027":0.0767486},"ATALANTA":{"ipm2026":0.0772484,"ipm2027":0.0767152},"MATOS COSTA":{"ipm2026":0.0766683,"ipm2027":0.0765188},"SANTA TEREZINHA DO PROGRESSO":{"ipm2026":0.0754677,"ipm2027":0.0761844},"SAO BONIFACIO":{"ipm2026":0.0742175,"ipm2027":0.0755078},"SAO MIGUEL DA BOA VISTA":{"ipm2026":0.0743721,"ipm2027":0.0753667},"CERRO NEGRO":{"ipm2026":0.0774876,"ipm2027":0.0750402},"MAJOR GERCINO":{"ipm2026":0.0750956,"ipm2027":0.0744188},"TIGRINHOS":{"ipm2026":0.0739298,"ipm2027":0.0740638},"URUPEMA":{"ipm2026":0.0719212,"ipm2027":0.0735554},"PAINEL":{"ipm2026":0.0716035,"ipm2027":0.0732783},"CELSO RAMOS":{"ipm2026":0.0720541,"ipm2027":0.0729723},"SANTA ROSA DE LIMA":{"ipm2026":0.0717787,"ipm2027":0.0702943},"SANTIAGO DO SUL":{"ipm2026":0.0708446,"ipm2027":0.0702234},"PRESIDENTE NEREU":{"ipm2026":0.0686053,"ipm2027":0.0701259},"BARRA BONITA":{"ipm2026":0.0690226,"ipm2027":0.0680264},"RIO RUFINO":{"ipm2026":0.0651378,"ipm2027":0.0660971}}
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
  let backgroundPreloadStarted = false;
  let modoLocalAtivo = false;

  const cacheMalha = new Map();
  const cacheAuditoria = new Map();
  const cachePiramide = new Map();
  const cacheSiconfiFiscalMunicipio = new Map();
  const cacheSiconfiFiscalAno = new Map();
  const cacheProjecaoPessoal2026 = new Map();
  const promessaProjecaoPessoal2026 = new Map();
  let vwProjecao2026Indisponivel = false;
  let tabelaProjecao2026Indisponivel = false;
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
  let cacheFpNacional = null;
  let fpNacionalPromise = null;
  const cacheEvolucaoRec = new Map();
  const promessaEvolucaoRec = new Map();
  const cacheEvolucaoDesp = new Map();
  const promessaEvolucaoDesp = new Map();
  let cacheEvolucaoBench = null;
  let promessaEvolucaoBench = null;
  const colIdEvolucaoPorTabela = new Map();
  let snapshotsIndisponivel = false;
  let motivosCache = {};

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

  function appendBadgeSuffix(suffix) {
    if (!statusBadge || !suffix) return;
    if (!statusBadge.textContent.includes(suffix)) {
      statusBadge.textContent = `${statusBadge.textContent} · ${suffix}`;
    }
  }

  let localDetectionDone = false;
  let localDetectionPromise = null;

  function salvarSessao(sess, persistir = null) {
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
      }
    } catch (_) {}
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
        salvarSessao(novaSessao);
        return novaSessao;
      } catch (err) {
        if (!err.retryable) {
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

    salvarSessao(data, !!persistir);
    return data;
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
        "font-family:'Rawline','Raleway',system-ui,-apple-system,sans-serif;font-feature-settings:'lnum' 1;font-variant-numeric:lining-nums",
        "padding:20px"
      ].join(";");

      box.innerHTML = `
        <div style="width:100%;max-width:380px;background:#ffffff;color:#0f172a;border-radius:14px;padding:28px;box-shadow:0 20px 50px rgba(0,0,0,0.35);">
          <h2 style="margin:0 0 6px 0;font-size:20px;font-weight:700;">Acesso Restrito · Painel IBS</h2>
          <p style="margin:0 0 18px 0;font-size:13px;color:#475569;">Entre com seu e-mail e senha cadastrados no Supabase para carregar os dados.</p>
          <form id="ibsAuthForm">
            <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;color:#334155;">E-mail</label>
            <input id="ibsAuthEmail" type="email" required autocomplete="username" placeholder="seu@email.com"
              style="width:100%;box-sizing:border-box;padding:10px 12px;margin-bottom:12px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px;" />
            <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;color:#334155;">Senha</label>
            <input id="ibsAuthPass" type="password" required autocomplete="current-password" placeholder="••••••••"
              style="width:100%;box-sizing:border-box;padding:10px 12px;margin-bottom:14px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px;" />
            <div id="ibsAuthErro" role="alert" style="min-height:18px;font-size:12px;color:#dc2626;margin-bottom:10px;"></div>
            <button id="ibsAuthBtn" type="submit"
              style="width:100%;padding:11px 14px;background:#0f172a;color:#ffffff;font-weight:600;font-size:14px;border:none;border-radius:8px;cursor:pointer;">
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
          box.remove();
          setStatus("Autenticado. Carregando dados do Supabase...", 10, false);
          await iniciarDadosEAbas();
        } catch (err) {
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

  async function sbFetchAll(tabela, select = "*", filtro = "", pageSize = 1000, concurrency = 6) {
    const qs = `select=${encodeURIComponent(select)}${filtro ? `&${filtro}` : ""}`;
    const baseUrl = `${SUPABASE_URL}/rest/v1/${tabela}?${qs}`;

    const first = await fetchSupabaseComRetry(baseUrl, {
      Range: `0-${pageSize - 1}`,
      Prefer: "count=exact"
    });

    const firstBatch = Array.isArray(first.data) ? first.data : [];
    if (firstBatch.length < pageSize) return firstBatch;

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
        const res = await fetchSupabaseComRetry(baseUrl, {
          Range: `${off}-${off + pageSize - 1}`
        });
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
      const res = await fetchSupabaseComRetry(baseUrl, {
        Range: `${offset}-${offset + pageSize - 1}`
      });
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

  async function carregarMalhaSegundoPlano() {
    const blocos = ["0-8", "9-17", "18-26"];
    const resultados = await Promise.allSettled(
      blocos.map(async (rng) => {
        const url = `${SUPABASE_URL}/rest/v1/malha_municipal?select=codigo_uf,uf,qtd_municipios,payload_json&order=codigo_uf.asc`;
        const res = await fetchSupabaseComRetry(url, { Range: rng });
        return Array.isArray(res.data) ? res.data : [];
      })
    );

    let falhas = 0;
    for (const item of resultados) {
      if (item.status === "fulfilled") {
        for (const row of item.value) {
          cacheMalha.set(String(row.codigo_uf), {
            codigo_uf: row.codigo_uf,
            uf: row.uf,
            qtd_municipios: row.qtd_municipios,
            poligonos: row.payload_json
          });
        }
      } else {
        falhas += 1;
        console.warn("Falha ao carregar bloco da malha municipal:", item.reason && item.reason.message);
      }
    }

    if (falhas > 0 && cacheMalha.size === 0) {
      throw criarErroEstruturado("Não foi possível pré-carregar a malha municipal.", { code: "MALHA_ERRO" });
    }
  }

  async function buscarSnapshotPainel(chave, timeoutMs = 20000) {
    if (snapshotsIndisponivel) return null;
    const url = `${SUPABASE_URL}/rest/v1/cache_painel_snapshots?select=payload_json&chave=eq.${encodeURIComponent(chave)}&limit=1`;

    const tentar = async () => {
      const headers = await getHeaders({ Accept: "application/json" });
      return fetchComTimeout(url, { method: "GET", headers, cache: "no-store" }, timeoutMs);
    };

    try {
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
      return rows[0].payload_json;
    } catch (_) {
      return null;
    }
  }

  async function carregarFpSegundoPlano() {
    if (cacheFpNacional) return cacheFpNacional;
    if (fpNacionalPromise) return fpNacionalPromise;

    fpNacionalPromise = (async () => {
      const snap = await buscarSnapshotPainel("fp_nacional_v1", 20000);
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

      const agrupado = {};
      for (const row of rows) {
        const k = String(row.codigo_ibge);
        if (!agrupado[k]) agrupado[k] = Array(11).fill(null);
        const idx = Number(row.ano) - 2015;
        if (idx >= 0 && idx < 11) {
          agrupado[k][idx] = [row.fonte, row.dtp_executivo, row.rcl_ajustada];
        }
      }
      cacheFpNacional = agrupado;
      return cacheFpNacional;
    })().finally(() => {
      fpNacionalPromise = null;
    });

    return fpNacionalPromise;
  }

  async function buscarEvolucaoMunicipio(tabela, codIbge, cacheMap, promMap) {
    const codNum = Number(String(codIbge || "").replace(/\D/g, ""));
    if (!Number.isFinite(codNum) || codNum <= 0) return null;
    const chave = String(codNum);

    if (cacheMap.has(chave)) return cacheMap.get(chave);
    if (promMap.has(chave)) return promMap.get(chave);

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
      promMap.delete(chave);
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

  async function preCarregarAbasEmSegundoPlano() {
    if (backgroundPreloadStarted) return;
    backgroundPreloadStarted = true;

    async function carregarDemografiaBaseSegundoPlano() {
      try {
        if (!cacheDemografiaMeta) {
          const mRows = await sbFetchAll("demografia_meta", "chave,valor_json", "chave=eq.resumo");
          if (mRows.length && mRows[0].valor_json) cacheDemografiaMeta = mRows[0].valor_json;
        }
        const pRows = await sbFetchAll(
          "piramide_projecao_2030_2100",
          "codigo_ibge,esfera,uf,nome,fonte,qtd_anos,payload_json",
          "codigo_ibge=in.(0,42,4208203)"
        );
        for (const row of pRows) {
          cachePiramide.set(String(row.codigo_ibge), row);
        }
      } catch (err) {
        console.warn("Pré-carregamento da demografia pendente:", err && err.message);
      }
    }

    async function carregarSiconfiFiscalReferenciaSegundoPlano() {
      try {
        await Promise.all([
          buscarSiconfiFiscalPorMunicipio(4208203),
          buscarProjecaoPessoalRcl2026(4208203)
        ]);
      } catch (err) {
        console.warn("Pré-carregamento do SICONFI fiscal pendente:", err && err.message);
      }
    }

    const tasks = await Promise.allSettled([
      carregarMalhaSegundoPlano(),
      carregarDemografiaBaseSegundoPlano(),
      carregarSiconfiFiscalReferenciaSegundoPlano()
    ]);

    const algumErro = tasks.some((t) => t.status === "rejected");
    if (!algumErro) {
      appendBadgeSuffix("abas prontas");
    } else {
      appendBadgeSuffix("alguns dados complementares pendentes");
    }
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
        const parsed = new URL(url, location.origin);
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

    if (modoLocalAtivo) {
      return origFetch(input, init);
    }

    try {
      if (url.includes("/api/v1/mapa/malha")) {
        const m = url.match(/codigo_uf=([^&]+)/);
        const codUf = m ? decodeURIComponent(m[1]) : "";
        if (cacheMalha.has(codUf)) {
          return jsonResponse(200, cacheMalha.get(codUf));
        }

        const rows = await sbFetchAll(
          "malha_municipal",
          "codigo_uf,uf,qtd_municipios,payload_json",
          `codigo_uf=eq.${encodeURIComponent(codUf)}`
        );
        if (rows.length) {
          const row = rows[0];
          const obj = {
            codigo_uf: row.codigo_uf,
            uf: row.uf,
            qtd_municipios: row.qtd_municipios,
            poligonos: row.payload_json
          };
          cacheMalha.set(codUf, obj);
          return jsonResponse(200, obj);
        }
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
        const rows = await sbFetchAll("demografia_meta", "chave,valor_json", "chave=eq.resumo");
        if (rows.length && rows[0].valor_json) {
          cacheDemografiaMeta = rows[0].valor_json;
          return jsonResponse(200, cacheDemografiaMeta);
        }
        return jsonResponse(404, { erro: "Metadados de demografia não encontrados no Supabase" });
      }

      if (url.includes("/api/v1/demografia/piramide")) {
        const qs = new URL(url, location.origin).searchParams;
        const cod = (qs.get("codigo_ibge") || "").trim();
        const uf = (qs.get("uf") || "").trim().toUpperCase();
        const esfera = (qs.get("esfera") || "").trim();
        const cacheKey = cod !== "" ? cod : `${esfera}:${uf}`;

        if (cachePiramide.has(cacheKey)) {
          return jsonResponse(200, cachePiramide.get(cacheKey));
        }

        let rows = [];
        if (cod !== "") {
          rows = await sbFetchAll(
            "piramide_projecao_2030_2100",
            "codigo_ibge,esfera,uf,nome,fonte,qtd_anos,payload_json",
            `codigo_ibge=eq.${encodeURIComponent(cod)}`
          );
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

    try {
      const dims = await _carregarDimDespesa();
      if (!dims) return null;
      const headers = await getHeaders({ Accept: "application/json" });
      const url = `${SUPABASE_URL}/rest/v1/fato_despesa_municipal_anual?select=cod_ibge,ano,coluna_ids,conta_ids,valores_centavos&cod_ibge=eq.${encodeURIComponent(chave)}&ano=gte.2019&ano=lte.2025&order=ano.desc`;
      const resp = await fetchComTimeout(url, { method: "GET", headers, cache: "no-store" }, 9000);
      if (resp.status === 404 || resp.status === 400) {
        despesaSupabaseIndisponivel = true;
        return null;
      }
      if (!resp.ok) return null;
      const rows = await resp.json().catch(() => []);
      if (!Array.isArray(rows) || !rows.length) {
        cacheDespesaCorrente.set(chave, null);
        return null;
      }
      let resultado = null;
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
          resultado = { ano: Number(row.ano), valorMi: melhorValMi, fonte: "SICONFI" };
          break;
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
    buscarPerfilMunicipioExtra,
    buscarDespesaCorrenteRecente,
    buscarRankingReceitaPerCapita2025,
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
      if (jaInicializado && window.__PAINEL_IBS_PRONTO__) return;
      if (modoLocalAtivo) return;
      if (iniciarPainelPromise) return iniciarPainelPromise;
      iniciarPainelPromise = iniciarDadosEAbas().finally(() => {
        iniciarPainelPromise = null;
      });
      return iniciarPainelPromise;
    },
    logout() {
      salvarSessao(null);
      location.reload();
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
          body: JSON.stringify({ expiresIn: Number(expiresIn) || 300 })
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
        "font-size:13px",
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

  async function iniciarDadosEAbas() {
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

    setStatus("Hidratando motor de cálculo...", 78, false);
    for (const [id, val] of Object.entries(boot)) {
      const tag = document.getElementById(id);
      if (tag) {
        tag.textContent = JSON.stringify(val);
      }
    }

    if (!jaInicializado) {
      setStatus("Inicializando gráficos SVG e tabelas...", 90, false);
      await pesosPromise;
      await carregarScriptsOrdenados([
        `js/engine.js?v=${SCRIPT_VERSION}`,
        `js/app.js?v=${SCRIPT_VERSION}`,
        `js/hf-modern.js?v=${SCRIPT_VERSION}`
      ]);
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

    setTimeout(() => {
      preCarregarAbasEmSegundoPlano().catch((err) => {
        console.warn("Pré-carregamento em segundo plano falhou:", err && err.message);
      });
    }, 150);
  }

  async function detectarServidorLocal() {
    if (location.protocol === "file:") return null;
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
    for (const [id, val] of Object.entries(boot)) {
      const tag = document.getElementById(id);
      if (tag) {
        tag.textContent = JSON.stringify(val);
      }
    }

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
      const sessaoSalva = carregarSessaoSalva();
      if (!sessaoSalva) {
        if (document.body && document.body.classList.contains("is-landing-mode")) {
          if (overlay) overlay.style.display = "none";
          return;
        }
        mostrarTelaLogin();
        return;
      }

      authSession = sessaoSalva;
      if (sessaoPertoDeExpirar(sessaoSalva)) {
        setStatus("Renovando sessão no Supabase...", 12, false);
        await renovarTokenSeNecessario(true);
      }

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
